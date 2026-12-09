import type { OrcaWorkerApi } from "orca/worker";
import type { DeckAdapter } from "../deck-adapter";
import { createDirectoryAdapter, type WorkspaceLocator } from "../directory-adapter";
import type { Navigation, Session } from "../protocol";
import { createLocalRuntime, type LocalRuntime } from "./local-runtime.cjs";
import { cleanTitle, sessionKey } from "../model";
import { collect, type Target } from "./metadata.cjs";
import { packagedCli, focusBot } from "./navigation.cjs";

const defaults = { collect, packagedCli, focusBot, directory: createDirectoryAdapter };
export interface PlusDeckAdapter extends DeckAdapter {
  open(row: Session, signal: AbortSignal, clickedAt?: number): Promise<Navigation>;
}
type Helpers = typeof defaults & { runtime?: LocalRuntime };
export function createPlusAdapter(orca: OrcaWorkerApi, overrides: Partial<Helpers> = {}): PlusDeckAdapter {
  const helpers = { ...defaults, ...overrides };
  const granted = (c: "agent:read" | "workspace:read" | "workspace:write" | "settings:own") => orca.grantedCapabilities.includes(c);
  const enabled = async () => granted("settings:own") && granted("agent:read") && granted("workspace:read") &&
    (await orca.settings.get("enablePlusMetadata").catch(() => false) ?? true) === true;
  const native = helpers.runtime ?? createLocalRuntime(undefined, {
    authorize: async write => (!write || granted("workspace:write")) && await enabled()
  });
  let usingNative = false;
  let locations: readonly WorkspaceLocator[] = [];
  let targets = new Map<string, Target>();
  const base = helpers.directory(orca, rows => { locations = rows; });
  return {
    get hostApiOnly() { return usingNative ? undefined : true as const; },
    async inventory(previous, outcomes) {
      locations = []; targets = new Map();
      usingNative = false;
      const plusEnabled = await enabled();
      let unavailable = false;
      if (plusEnabled) {
        try {
          const data = await native.inventory();
          const context = await orca.host.call("workspace.readContext").catch(() => null);
          // A cached panel click must never be rebound to a restarted runtime or replaced tab.
          const ids = new Map(data.sessions.map(row => [row.id, JSON.stringify(["plus/local", row.runtimeId, row.id, row.sessionId, row.tabId, row.terminalId, ...("botTargetKey" in row ? [row.botTargetKey] : [])])]));
          usingNative = true;
          return { ...data, focusedWorkspaceId: context?.workspaceId ?? null,
            sessions: data.sessions.map(row => ({ ...row, id: ids.get(row.id)! })),
            relations: data.relations.map(r => ({ ...r, from: ids.get(r.from)!, to: ids.get(r.to)! })) };
        } catch { unavailable = true; }
      }
      const baseOutcomes = new Map(outcomes);
      for (const row of previous.sessions) {
        const outcome = outcomes.get(row.id), key = sessionKey(row.workspaceId, row.terminalId, row.sessionId);
        if (key && outcome) baseOutcomes.set(key, outcome);
      }
      const inventory = await base.inventory({ ...previous, sessions: previous.sessions.filter(row => !row.runtimeId) }, baseOutcomes);
      const info = plusEnabled ? helpers.collect(inventory.sessions, locations) : new Map();
      const cli = plusEnabled && orca.grantedCapabilities.includes("workspace:write") && helpers.packagedCli();
      const sessions = inventory.sessions.map(row => {
        // Offline copies are not authoritative; do not retain a Plus route or label from them.
        if (row.status === "offline") return { ...row, navigation: undefined, title: "Offline session", titleExact: false };
        const metadata = info.get(row.id);
        const title = metadata?.title ? cleanTitle(metadata.title, row.title) : row.title;
        if (!cli || !metadata?.target) return { ...row, title, navigation: row.terminalId ? undefined : "workspace" as const };
        const target: Target = metadata.target;
        // Bind the clickable id to both the public row and the native lineage; a refresh
        // changing any link invalidates the old click instead of operating on a different chat.
        const id = JSON.stringify(["plus/bot", row.id, target.botId, target.chatId, target.sessionId]);
        targets.set(id, target);
        return { ...row, id, title, navigation: "bot" as const };
      });
      return { ...inventory, sessions, warnings: unavailable ? [...inventory.warnings,
        "Full local session data is unavailable. Using public Orca data; some indicators and exact chat links may be unavailable."] : inventory.warnings };
    },
    async active(snapshot) {
      if (!usingNative || !await enabled()) return null;
      const before = await orca.host.call("workspace.readContext");
      if (!before?.workspaceId) return null;
      const id = await native.activeSession(before.workspaceId, snapshot.sessions);
      const after = await orca.host.call("workspace.readContext");
      return before.workspaceId === after?.workspaceId ? id : null;
    },
    async open(row, signal, clickedAt) {
      if (!granted("workspace:write") || signal.aborted) return { ok: false, exact: false, message: "Workspace navigation is not permitted or was cancelled." };
      if (row.runtimeId) {
        if (!usingNative || !await enabled() || signal.aborted) return { ok: false, exact: false, message: "Full local session data is unavailable; no request sent." };
        if (row.terminalId) return base.open(row, signal);
        return native.open(row, signal, clickedAt);
      }
      if (row.navigation !== "bot") return base.open(row, signal);
      const target = targets.get(row.id);
      const accepted = target && await enabled() && !signal.aborted && await helpers.focusBot(target, signal);
      return accepted && !signal.aborted
        ? { ok: true, exact: false, message: "Orca accepted the focus request for this Bot chat. Selected tab was not reported; no read mark was sent." }
        : { ok: false, exact: false, message: "Orca did not confirm this Bot/chat identity and focus request. No fallback or retry was sent." };
    },
  };
}
