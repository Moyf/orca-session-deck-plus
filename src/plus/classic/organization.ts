import type { Session } from "./protocol";

// Navigation IDs include transient tab handles. Keep a chat's preference when
// reopening it, but never transfer it across machines or replacement pairings.
export function identity(row: Session) {
  const terminal = row.terminalId || ("terminalPane" in row && row.terminalPane);
  return JSON.stringify([row.hostId, row.runtimeId, row.workspaceId,
    "pairingRevision" in row ? row.pairingRevision : null,
    terminal || !row.sessionId ? ["pane", row.id] : ["chat", row.sessionId]]);
}

type Baseline = { message: number; state: number; since: number };
const timestamp = (n: unknown): number => typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : 0;
const key = "session-deck.organization.v1";

export function organization() {
  const pins = new Set<string>();
  const hidden = new Map<string, Baseline>();
  function load() {
    pins.clear();
    hidden.clear();
    try {
      const data = JSON.parse(localStorage.getItem(key) || "null");
      if (Array.isArray(data?.pins)) for (const id of data.pins) if (typeof id === "string") pins.add(id);
      if (Array.isArray(data?.hidden)) for (const pair of data.hidden) {
        if (!Array.isArray(pair)) continue;
        const [id, value] = pair;
        if (typeof id === "string" && timestamp(value?.since))
          hidden.set(id, { message: timestamp(value.message), state: timestamp(value.state), since: value.since });
      }
    } catch { /* Storage can be unavailable in isolated panels. */ }
  }
  load();
  function save() {
    try { localStorage.setItem(key, JSON.stringify({ pins: [...pins], hidden: [...hidden] })); }
    catch { /* Keep the in-memory preferences. */ }
  }
  function change(row: Session, action: "pin" | "unpin" | "hide" | "restore") {
    const id = identity(row);
    if (action === "pin") pins.add(id);
    if (action === "unpin") pins.delete(id);
    if (action === "hide") hidden.set(id, {
      message: timestamp(row.lastMessageAt), state: timestamp(row.stateChangedAt), since: Date.now(),
    });
    if (action === "restore") hidden.delete(id);
    save();
  }
  // Only restore the specific identities supplied by the current inventory.
  // Other sources may be unavailable or have been switched off.
  function restoreSessions(rows: Session[]) {
    for (const row of rows) hidden.delete(identity(row));
    save();
  }
  function reconcile(rows: Session[]) {
    let changed = false;
    for (const row of rows) {
      const id = identity(row);
      const prior = hidden.get(id);
      if (!prior || row.status === "offline") continue;
      // Native journal observedAt and agent stateStartedAt are independent.
      // Missing evidence can later backfill; don't wake for pre-hide history.
      const message = timestamp(row.lastMessageAt);
      const state = timestamp(row.stateChangedAt);
      const active = ["working", "waiting", "done", "error"].includes(row.status);
      if (message > Math.max(prior.message, prior.since) ||
          (active && state > (row.hostId?.startsWith("runtime:") && prior.state
            ? prior.state : Math.max(prior.state, prior.since)))) {
        hidden.delete(id);
        changed = true;
      }
    }
    if (changed) save();
  }
  function partition(rows: Session[]) {
    const available = new Map<string, Session>();
    const concealed: Session[] = [];
    const ordinary: Session[] = [];
    for (const row of rows) {
      const id = identity(row);
      if (hidden.has(id)) concealed.push(row);
      else if (pins.has(id)) available.set(id, row);
      else ordinary.push(row);
    }
    const pinned = [...pins].flatMap(id => available.get(id) ?? []);
    return { pinned, concealed, ordinary };
  }
  return { key, load, change, restoreSessions, reconcile, partition, pinned: (row: Session) => pins.has(identity(row)) };
}
