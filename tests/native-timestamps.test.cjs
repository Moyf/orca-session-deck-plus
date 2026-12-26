'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const source = fs.readFileSync(require.resolve('../src/plus/native-timestamps.cjs'), 'utf8');
function load(sqlite) {
  const module = {exports:{}};
  require('node:vm').runInNewContext(source,{module,require(id) {
    if (id === 'node:path') return path;
    if (id === './metadata.cjs') return {safePath:()=>true};
    return sqlite(id);
  }});
  return module.exports.readSessionTimestamps;
}
test('native dates use only verified local chat rows and visible messages since clear', () => {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE agent_session_records(session_id,record_json);
    CREATE TABLE journal_chat_state(session_id,workspace_id,epoch);
    CREATE TABLE journal_items(session_id,epoch,sequence,hidden,root,subagent_row,kind,message_role,context_clear,payload_json);
    INSERT INTO agent_session_records VALUES ('one','{"createdAt":123,"location":{"workspaceId":"w","executionHostId":"local"}}');
    INSERT INTO journal_chat_state VALUES ('one','w',2);
    INSERT INTO journal_items VALUES
      ('one',2,1,0,1,0,'message','user',0,'{"observedAt":999}'),
      ('one',2,2,0,1,0,'clear',NULL,1,'{}'),
      ('one',2,3,0,1,0,'message','assistant',0,'{"observedAt":456}'),
      ('one',2,4,1,1,0,'message','user',0,'{"observedAt":999}'),
      ('one',1,5,0,1,0,'message','user',0,'{"observedAt":999}');
    PRAGMA query_only=ON;
  `);
  const read = load(id => ({DatabaseSync: function(file, options) {
    assert.equal(id,'node:sqlite');
    assert.equal(options.readOnly,true);
    return db;
  }}));
  const row = {hostId:'local', workspaceId:'w', sessionId:'one', tabId:'t'};
  const excluded = [{...row,hostId:'runtime:remote'}, {...row,terminalPane:true}, {...row,workspaceId:'other'}];
  const [dated,...rest] = read('/fixture',[row,...excluded]);
  assert.deepEqual({...dated},{...row,createdAt:123,lastMessageAt:456});
  assert.deepEqual(rest,excluded);
});

test('unavailable node:sqlite leaves original rows intact without another database provider', () => {
  const calls = [];
  const read = load(id => { calls.push(id); throw Error('unavailable'); });
  const rows = [{hostId:'local', sessionId:'s', tabId:'t'}];
  assert.equal(read('/fixture',rows),rows);
  assert.deepEqual(calls,['node:sqlite']);
});
