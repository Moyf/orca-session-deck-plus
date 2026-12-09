'use strict';
// A closed native tab is not a provider transcript. Reveal only a known Orca record by
// primary key. Never search titles, start a provider, or pop the last closed tab.
const { join } = require('node:path');
const { safePath } = require('./metadata.cjs');
const openCode = agent => agent === 'opencode' || agent === 'opencode2';
const ordinary = w => w && w.hostId === 'local' && !w.botHome && !w.bot;
const key = r => JSON.stringify([r.workspaceId, r.sessionId]);
const canonical = r => typeof r.paneKey === 'string' && r.paneKey.startsWith('structured-agent-session-' + r.sessionId + ':') &&
  !r.paneKey.startsWith('structured-agent-session-bot-group-member-');
function recordProof(candidates) {
  const keys = new Set();
  if (!candidates.length) return keys;
  let db;
  try {
    const profile = process.env.ORCA_USER_DATA_PATH;
    if (!safePath(profile)) return keys;
    const filename = join(profile, 'agent-session-domain.db');
    if (!safePath(filename)) return keys;
    db = new (require('node:sqlite').DatabaseSync)(filename, { readOnly: true });
    const check = db.prepare(`SELECT 1 FROM agent_session_records WHERE session_id = ?
      AND json_extract(record_json, '$.provider') = ?
      AND json_extract(record_json, '$.location.workspaceId') = ?
      AND json_extract(record_json, '$.location.executionHostId') = 'local'
      AND json_extract(record_json, '$.location.wslDistro') IS NULL
      AND NOT (COALESCE(json_extract(record_json, '$.conversationCommand.command'), '') = 'clear'
               AND COALESCE(json_extract(record_json, '$.conversationCommand.phase'), '') = 'committed')`);
    for (const r of candidates) if (check.get(r.sessionId, r.provider, r.workspaceId)) keys.add(key(r));
  } catch { return new Set(); } finally { db?.close(); }
  return keys;
}
function ordinaryChats(verify = recordProof) {
  const observed = new Map();
  let runtimeId, eligible = new Map();
  function qualify(rows, inv, snapshots, runtime) {
    if (runtime !== runtimeId) observed.clear();
    runtimeId = runtime; eligible = new Map();
    if (inv.truncated || !runtime) return;
    const places = new Map();
    for (const w of inv.worktrees) places.set(w.worktreeId, places.has(w.worktreeId) ? null : w);
    const count = new Map();
    for (const r of rows) count.set(r.sessionId, (count.get(r.sessionId) || 0) + 1);
    const visible = new Set(snapshots.flatMap(s => s.tabs.filter(t => t.type === 'agent-session').map(t => t.sessionId)));
    const closed = [];
    for (const r of rows) {
      if (!ordinary(places.get(r.workspaceId)) || !r.sessionId || !openCode(r.provider) ||
          r.terminalId || count.get(r.sessionId) !== 1) continue;
      if (r.tabId) {
        const views = snapshots.filter(s => s.worktree === r.workspaceId);
        const matches = views.flatMap(s => s.tabs.filter(t => t.type === 'agent-session' && t.sessionId === r.sessionId));
        if (matches.length === 1 && matches[0].id === r.tabId && matches[0].agent === r.provider) {
          r.ordinaryTarget = true;
          observed.delete(key(r));
          observed.set(key(r), { id: JSON.stringify(['observed-closed',r.workspaceId,r.sessionId]), source:'orca',
            workspaceId:r.workspaceId, workspace:r.workspace, hostId:'local', runtimeId:runtime, title:r.title, provider:r.provider,
            sessionId:r.sessionId, terminalId:null, tabId:null, tabOnly:true, status:'unknown', unread:null, stateChangedAt:0 });
          if (observed.size > 128) observed.delete(observed.keys().next().value);
        }
      } else if (canonical(r) && !visible.has(r.sessionId)) closed.push(r);
    }
    for (const [k,r] of observed) {
      if (!ordinary(places.get(r.workspaceId))) { observed.delete(k); continue; }
      if (!count.has(r.sessionId) && !visible.has(r.sessionId)) closed.push(r);
    }
    const exact = verify(closed);
    for (const r of closed) {
      if (!exact.has(key(r))) { observed.delete(key(r)); continue; }
      const row = { ...r, ordinaryTarget:true, canReopenChat:true };
      eligible.set(key(r), row);
      if (r.tabOnly) rows.push(row); else Object.assign(r, { ordinaryTarget:true, canReopenChat:true });
    }
  }
  const check = (r,w) => {
    const proof = eligible.get(key(r));
    return ordinary(w) && proof && r.hostId === 'local' && r.runtimeId === runtimeId &&
      r.provider === proof.provider && r.paneKey === proof.paneKey && !r.tabId && (!r.terminalId) &&
      verify([r]).has(key(r));
  };
  return { qualify, check };
}
module.exports = { ordinaryChats, recordProof, key };
