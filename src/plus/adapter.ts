import type { OrcaWorkerApi } from "orca/worker";
import type { DeckAdapter } from "../deck-adapter";
import { createDirectoryAdapter } from "../directory-adapter";
import type { Navigation, Session } from "../protocol";
import { createLocalRuntime, type LocalRuntime } from "./local-runtime.cjs";

export interface PlusDeckAdapter extends DeckAdapter {
  open(row: Session, signal: AbortSignal, clickedAt?: number): Promise<Navigation>;
  setPaired?(enabled: boolean, changed: () => void): boolean;
  avatar?(row: Session): Promise<string | null>;
}
export function createPlusAdapter(orca: OrcaWorkerApi, overrides: { runtime?: LocalRuntime } = {}): PlusDeckAdapter {
  const granted = (capability: "agent:read" | "workspace:read" | "workspace:write") =>
    orca.grantedCapabilities.includes(capability);
  const canRead = () => granted("agent:read") && granted("workspace:read");
  const canWrite = () => canRead() && granted("workspace:write");
  const context = async () => {
    if (!canRead()) return null;
    try {
      const result = await orca.host.call("workspace.readContext");
      return canRead() ? result : null;
    } catch { return null; }
  };
  const native = overrides.runtime ?? createLocalRuntime(undefined, {
    storage: orca.grantedCapabilities.includes("storage:own") ? orca.storage : undefined,
    authorize: async write => write ? canWrite() : canRead(),
    focused: async signal => {
      requireRead();
      const result = await orca.host.call("workspace.readContext", undefined, { signal });
      requireRead();
      return result?.workspaceId;
    },
    openFolder: async (workspaceId, signal) => canWrite() && !signal?.aborted &&
      (await orca.host.call("workspace.open", { workspaceId }, { signal }))?.opened === true && canWrite() && !signal?.aborted,
  });
  const requireRead = () => {
    if (!canRead()) throw Object.assign(new Error("Local read permission required"), { code: "capability_denied" });
  };
  const terminal = createDirectoryAdapter(orca);
  return {
    setPaired: native.setPaired,
    async inventory() {
      requireRead();
      const data = await native.inventory();
      const focused = await context();
      requireRead();
      // Cached panel clicks must not rebind across a replaced runtime, tab or Bot target.
      const ids = new Map(data.sessions.map(row => [row.id, row.hostId?.startsWith("runtime:") ? row.id
        : "ordinaryTarget" in row && row.ordinaryTarget === true
        ? JSON.stringify(["plus/ordinary", row.runtimeId, row.workspaceId, row.provider, row.sessionId,
          ...("workspaceInstance" in row ? [row.workspaceInstance] : [])])
        : JSON.stringify([
        "plus/local", row.runtimeId, row.id, row.sessionId, row.tabId, row.terminalId,
        ...("workspaceInstance" in row ? [row.workspaceInstance] : []),
        ...("terminalSurface" in row ? [row.terminalSurface] : []),
        ...("botTargetKey" in row ? [row.botTargetKey] : []),
      ])]));
      return { ...data, focusedWorkspaceId: focused?.workspaceId ?? null,
        sessions: data.sessions.map(row => ({ ...row, id: ids.get(row.id)! })),
        relations: data.relations.map(r => ({ ...r, from: ids.get(r.from)!, to: ids.get(r.to)! })) };
    },
    async active(snapshot) {
      if (!canRead()) return null;
      const before = await context();
      if (!before?.workspaceId) return null;
      const id = await native.activeSession(before.workspaceId, snapshot.sessions);
      const after = await context();
      return canRead() && before.workspaceId === after?.workspaceId ? id : null;
    },
    async avatar(row) {
      if (!canRead() || !row.runtimeId || row.status === "offline" || !native.avatar) return null;
      try {
        const src = await native.avatar(row);
        return canRead() ? src : null;
      } catch { return null; }
    },
    async open(row, signal, clickedAt) {
      if (!canWrite() || signal.aborted) return { ok: false, exact: false, message: "Workspace navigation is not permitted or was cancelled." };
      if (!row.runtimeId || row.status === "offline") return { ok: false, exact: false, message: "Full local session data is unavailable; no request sent." };
      const unconfirmed = { ok: false, exact: false, message: "Navigation not confirmed. Refresh before retrying." };
      // Never retry an unconfirmed mutation through another transport.
      try {
        const result = row.terminalId
          ? await terminal.open(row, signal)
          : await native.open(row, signal, clickedAt);
        return canWrite() && !signal.aborted && typeof result?.ok === "boolean" &&
          typeof result.exact === "boolean" ? result : unconfirmed;
      } catch { return unconfirmed; }
    },
  };
}
