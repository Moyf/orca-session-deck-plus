const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { reconcile, remember } = require('../src/plus/ownership.cjs');

const row = (botHome = false, sessionId = randomUUID()) => ({
  sessionId, workspaceId: randomUUID(), id: randomUUID(), hostId: 'local', botHome,
  botId: botHome ? randomUUID() : undefined, paneKey: 'structured-agent-session-' + sessionId + ':' + randomUUID()
});
const a = row(true), b = row(true), c = row();
for (const r of [a,b]) r.botTargetKey = JSON.stringify([r.botId, r.sessionId]);
const workspaces = new Map([a,b,c].map(r => [r.sessionId, r.workspaceId]));
const link = (p, child = c) => ({ from:p.id, to:child.id, kind:'parent' });
const tuple = p => [p.sessionId,p.workspaceId,c.sessionId,c.workspaceId];
const history = p => ({ parent:p.sessionId, child:c.sessionId, workspace:c.workspaceId,
  host:'local', kind:'local', pane:c.paneKey });
function run({sessions=[a,b,c], tabs=[], relations=[], saved=[], records=[], locations=workspaces}={}) {
  const next = reconcile({sessions, relations}, tabs, saved, {workspaces: locations, history:records});
  return {next, relations};
}
test('live edge survives expiration, serialized reload and new pane leaves, without saving display data', () => {
  const saved = JSON.parse(JSON.stringify(run({relations:[link(a)]}).next));
  assert.deepEqual(saved,[tuple(a)]);
  const moved = [a,c].map(r => ({...r,id:randomUUID(),paneKey:row(false,r.sessionId).paneKey}));
  const restored = run({sessions:moved,saved});
  assert.equal(restored.relations.length,1);
  assert.deepEqual(restored.relations[0], {...link(...moved),label:'Previously verified Orca dispatch'});
});
test('live reassignment replaces prior owner and unresolved live hints block fallback', () => {
  const saved = [tuple(a)];
  const changed = run({saved,relations:[link(b)]});
  assert.deepEqual(changed,{next:[tuple(b)],relations:[link(b)]});
  assert.equal(run({saved:changed.next}).relations[0].from,b.id);
  assert.deepEqual(run({saved,sessions:[a,{...c,parentPaneKey:'missing'}]}),{next:saved,relations:[]});
});
test('only unique local ledger evidence can backfill', () => {
  assert.deepEqual(run({records:[history(a),history(a)]}).next,[tuple(a)]);
  for (const records of [[history(a),history(b)],[{...history(a),host:'remote'}],
    [{...history(a),workspace:'other'}],[{...history(a),pane:b.paneKey}]])
    assert.deepEqual(run({records}),{next:[],relations:[]});
});
test('ambiguous, absent, remote, terminal or moved endpoints do not draw or erase', () => {
  const saved = [tuple(a)];
  for (const sessions of [[a,c,{...c,id:'second'}],[c],[a,{...c,hostId:'remote'}],
    [a,{...c,terminalPane:true}],[a,{...c,workspaceId:'other'}],[{...a,botTargetKey:'changed'},c]])
    assert.deepEqual(run({sessions,saved}),{next:saved,relations:[]});
  const tab = {type:'agent-session', sessionId:c.sessionId};
  assert.deepEqual(run({saved,tabs:[{worktree:c.workspaceId,tabs:[tab,tab]}]}),{next:saved,relations:[]});
});
test('confirmed deletion purges only the affected edge', () => {
  const locations = new Map(workspaces);
  locations.delete(a.sessionId);
  assert.deepEqual(run({saved:[tuple(a)],locations,records:[history(a)]}),{next:[],relations:[]});
});

test('SQLite evidence and serialized storage restore an expired dispatch after reload', async () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const { DatabaseSync } = require('node:sqlite');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-ownership-synthetic-'));
  const domain = new DatabaseSync(path.join(profile, 'agent-session-domain.db'));
  domain.exec('CREATE TABLE agent_session_records (session_id TEXT, record_json TEXT)');
  const insert = domain.prepare('INSERT INTO agent_session_records VALUES (?, ?)');
  for (const r of [a,c]) insert.run(r.sessionId, JSON.stringify({
    sessionId:r.sessionId, location:{executionHostId:'local',workspaceId:r.workspaceId}
  }));
  domain.close();
  const ledger = new DatabaseSync(path.join(profile, 'orchestration.db'));
  ledger.exec('CREATE TABLE dispatch_contexts (id TEXT, creator_orca_session_id TEXT, assignee_orca_session_id TEXT, assignee_pane_key TEXT, host_scope TEXT, dispatched_at TEXT); CREATE TABLE worker_dispatches (dispatch_id TEXT, worktree_id TEXT)');
  ledger.prepare('INSERT INTO dispatch_contexts VALUES (?, ?, ?, ?, ?, ?)').run('dispatch', a.sessionId, c.sessionId, c.paneKey, JSON.stringify({kind:'local',hostId:'local'}), '1');
  ledger.prepare('INSERT INTO worker_dispatches VALUES (?, ?)').run('dispatch', c.workspaceId);
  ledger.close();
  let serialized;
  const storage = {
    async get() { return serialized && JSON.parse(serialized); },
    async set(key, value) { assert.equal(key, 'bot-ownership-v1'); serialized = JSON.stringify(value); }
  };
  const first = {sessions:[a,c], relations:[link(a)]};
  await remember(profile, first, [], storage);
  assert.deepEqual(JSON.parse(serialized), [tuple(a)]);
  const expired = new DatabaseSync(path.join(profile, 'orchestration.db'));
  expired.exec('DELETE FROM worker_dispatches; DELETE FROM dispatch_contexts');
  expired.close();
  const restored = {sessions:[a,c], relations:[]};
  await remember(profile, restored, [], storage);
  assert.deepEqual(restored.relations, [{...link(a),label:'Previously verified Orca dispatch'}]);
});
