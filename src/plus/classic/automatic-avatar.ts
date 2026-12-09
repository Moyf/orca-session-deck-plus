import type { Session } from "./protocol";

type Entry = { source: string | null; retryAt: number };
const cached = new Map<string, Entry>();
const pending = new Set<string>();
const MAX_SOURCE = 874_000;

export function automaticAvatar(row: Session, repaint: () => void): string | null {
  if (row.hostId !== "local" || row.status === "offline" || !("botAvatarKey" in row) ||
      typeof row.botAvatarKey !== "string" || !/^[a-f0-9]{64}$/.test(row.botAvatarKey)) return null;
  const key = JSON.stringify([row.runtimeId, row.botAvatarKey]);
  const previous = cached.get(key);
  if (previous && previous.retryAt > Date.now()) return previous.source;
  if (cached.size >= 32 && !previous) {
    const expired = [...cached].find(([, value]) => value.retryAt <= Date.now());
    if (!expired) return null;
    cached.delete(expired[0]);
  }
  if (pending.size < 2 && !pending.has(key)) {
    pending.add(key);
    void orca.plugin.request("deck.avatar", { id: row.id }, { timeoutMs: 8500 })
      .then(result => {
        const src = result?.src;
        return typeof src === "string" && src.length <= MAX_SOURCE &&
          /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(src) ? src : null;
      }, () => null)
      .then(source => {
        cached.delete(key);
        if (cached.size >= 32) {
          const oldest = cached.keys().next();
          if (!oldest.done) cached.delete(oldest.value);
        }
        cached.set(key, { source, retryAt: Date.now() + (source ? 120_000 : 10_000) });
        pending.delete(key);
        repaint();
      });
  }
  return previous?.source ?? null;
}
