import type { OrcaWorkerApi } from "orca/worker";
import type { DeckAdapter } from "../deck-adapter";
import { createDirectoryAdapter, type WorkspaceLocator } from "../directory-adapter";
import { cleanTitle, sessionKey } from "../model";
import { collect, type Target } from "./metadata.cjs";
import { packagedCli, focusBot } from "./navigation.cjs";

const defaults = { collect, packagedCli, focusBot, directory: createDirectoryAdapter };
export function createPlusAdapter(orca: OrcaWorkerApi, helpers = defaults): DeckAdapter {
  let locations: readonly WorkspaceLocator[] = [];
  let targets = new Map<string, Target>();
  const base = helpers.directory(orca, rows => { locations = rows; });
  return {
    hostApiOnly: true,
    async inventory(previous, outcomes) {
      locations = []; targets = new Map();
      const baseOutcomes = new Map(outcomes);
      for (const row of previous.sessions) {
        const outcome = outcomes.get(row.id), key = sessionKey(row.workspaceId, row.terminalId, row.sessionId);
        if (key && outcome) baseOutcomes.set(key, outcome);
      }
      const inventory = await base.inventory(previous, baseOutcomes);
      const enabled = orca.grantedCapabilities.includes("settings:own") &&
        (await orca.settings.get("enablePlusMetadata").catch(() => false) ?? true) === true;
      const info = enabled ? helpers.collect(inventory.sessions, locations) : new Map();
      const cli = enabled && orca.grantedCapabilities.includes("workspace:write") && helpers.packagedCli();
      const sessions = inventory.sessions.map(row => {
        // Offline copies are not authoritative; do not retain a Plus route or label from them.
        if (row.status === "offline") return { ...row, navigation: undefined, title: "Offline session", titleExact: false };
        const metadata = info.get(row.id);
        const title = metadata?.title ? cleanTitle(metadata.title, row.title) : row.title;
        if (!cli || !metadata?.target) return { ...row, title };
        const target: Target = metadata.target;
        // Bind the clickable id to both the public row and the native lineage; a refresh
        // changing any link invalidates the old click instead of operating on a different chat.
        const id = JSON.stringify(["plus/bot", row.id, target.botId, target.chatId, target.sessionId]);
        targets.set(id, target);
        return { ...row, id, title, navigation: "bot" as const };
      });
      return { ...inventory, sessions };
    },
    async open(row, signal) {
      if (row.navigation !== "bot") return base.open(row, signal);
      const target = targets.get(row.id);
      const accepted = target && orca.grantedCapabilities.includes("workspace:write") && !signal.aborted && await helpers.focusBot(target, signal);
      return accepted && !signal.aborted
        ? { ok: true, exact: false, message: "Orca accepted the focus request for this Bot chat. Selected tab is not reported; the review reminder stays on." }
        : { ok: false, exact: false, message: "Orca did not confirm this Bot/chat identity and focus request. No fallback or retry was sent." };
    },
  };
}
