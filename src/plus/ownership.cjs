'use strict';
const { join } = require('node:path');
const { safePath, uuid } = require('./metadata.cjs');
const key = 'bot-ownership-v1';

// Orca removes completed edges from its presentation API. Its dispatch ledger
// retains native IDs, including the worktree selected at launch. No task text.
function readEvidence(profile, ids) {
  const { DatabaseSync } = require('node:sqlite');
  const open = name => {
    const path = join(profile, name + '.db');
    if (!safePath(profile) || !safePath(path)) throw Error('Invalid profile');
    return new DatabaseSync(path, { readOnly: true });
  };
  const domain = open('agent-session-domain');
  let ledger;
  try {
    ledger = open('orchestration');
    const location = domain.prepare(`SELECT CASE WHEN json_extract(record_json,'$.sessionId')=session_id
      AND json_extract(record_json,'$.location.executionHostId')='local'
      AND json_extract(record_json,'$.location.wslDistro') IS NULL
      THEN json_extract(record_json,'$.location.workspaceId') END workspace
      FROM agent_session_records WHERE session_id=?`);
    const workspaces = new Map();
    domain.exec('BEGIN');
    for (const id of ids) workspaces.set(id, location.get(id)?.workspace);
    domain.exec('COMMIT');
    const history = ledger.prepare(`SELECT c.creator_orca_session_id parent, c.assignee_orca_session_id child,
      w.worktree_id workspace, c.assignee_pane_key pane, json_extract(c.host_scope,'$.hostId') host,
      json_extract(c.host_scope,'$.kind') kind
      FROM dispatch_contexts c LEFT JOIN worker_dispatches w ON w.dispatch_id=c.id
      WHERE c.dispatched_at IS NOT NULL AND c.assignee_orca_session_id IN (SELECT value FROM json_each(?))`)
      .all(JSON.stringify([...ids]));
    return { workspaces, history };
  } finally { domain.close(); ledger?.close(); }
}

function reconcile(data, tabs, saved, { workspaces, history }) {
  const rows = new Map(), duplicates = new Set(), tabIds = new Set();
  for (const snapshot of tabs) for (const tab of snapshot.tabs) {
    if (tab.type !== 'agent-session') continue;
    if (tabIds.has(tab.sessionId)) duplicates.add(tab.sessionId);
    tabIds.add(tab.sessionId);
    if (snapshot.worktree !== workspaces.get(tab.sessionId)) duplicates.add(tab.sessionId);
  }
  for (const row of data.sessions) {
    if (rows.has(row.sessionId)) duplicates.add(row.sessionId);
    rows.set(row.sessionId, row);
  }
  for (const [id, row] of rows) {
    if (duplicates.has(id) || !uuid(id) || !row.workspaceId || row.workspaceId !== workspaces.get(id) ||
        row.hostId !== 'local' || row.terminalPane || row.terminalId || row.status === 'offline' ||
        !row.paneKey?.startsWith('structured-agent-session-' + id + ':')) rows.delete(id);
  }
  const cache = new Map(), conflicts = new Set();
  for (const entry of saved) {
    const [p, pw, c, cw] = entry;
    // Only a missing primary record proves deletion. A changed or unavailable
    // location blocks reuse without erasing the previous verified workspace.
    if (workspaces.get(p) === undefined || workspaces.get(c) === undefined) continue;
    if (workspaces.get(p) !== pw || workspaces.get(c) !== cw) conflicts.add(c);
    cache.set(c, entry);
  }
  const owners = new Map();
  for (const { parent, child, workspace, pane, host, kind } of history) {
    if (kind !== 'local' || host !== 'local' || workspace !== workspaces.get(child) ||
        !pane?.startsWith('structured-agent-session-' + child + ':') || !uuid(parent) ||
        (owners.has(child) && owners.get(child) !== parent)) conflicts.add(child);
    owners.set(child, parent);
  }
  const byId = new Map([...rows.values()].map(r => [r.id, r]));
  const bot = r => r?.botHome && r.botId && r.botTargetKey === JSON.stringify([r.botId, r.sessionId]);
  const incoming = new Map();
  for (const edge of data.relations) {
    incoming.set(edge.to, incoming.has(edge.to) ? null : byId.get(edge.from));
  }
  for (const [id, child] of rows) {
    if (child.botHome) continue;
    const live = incoming.has(child.id);
    const old = cache.get(id);
    const parent = live ? incoming.get(child.id) : rows.get(owners.get(id) || old?.[0]);
    if (!live && (child.parentPaneKey || conflicts.has(id) ||
        (old && owners.has(id) && old[0] !== owners.get(id)))) continue;
    if (!bot(parent)) {
      if (live && parent && !parent.botHome) cache.delete(id);
      continue;
    }
    cache.set(id, [parent.sessionId, parent.workspaceId, id, child.workspaceId]);
    if (!live) data.relations.push({ from: parent.id, to: child.id, kind: 'parent',
      label: 'Previously verified Orca dispatch' });
  }
  return [...cache.values()];
}

async function remember(profile, data, tabs, storage) {
  try {
    const saved = await storage.get(key) ?? [];
    if (!Array.isArray(saved) || !saved.every(e => Array.isArray(e) && e.length === 4 &&
        uuid(e[0]) && uuid(e[2]) && e.every(s => typeof s === 'string' && s))) return;
    if (new Set(saved.map(e => e[2])).size !== saved.length) return;
    const ids = new Set(data.sessions.map(r => r.sessionId).filter(uuid));
    for (const [p,,c] of saved) { ids.add(p); ids.add(c); }
    const next = reconcile(data, tabs, saved, readEvidence(profile, ids));
    if (JSON.stringify(saved) !== JSON.stringify(next)) await storage.set(key, next);
  } catch { /* Incompatible schema or unavailable storage: keep the live inventory. */ }
}
module.exports = { remember, reconcile };
