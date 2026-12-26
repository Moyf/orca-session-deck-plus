// Session Deck Plus Bot workspace navigation via the actual panel handler.
// Synthetic local owner inventory; never read profile files or real transcripts.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { registerHooks } = require('node:module');
const { createLocalRuntime } = require('../src/plus/local-runtime.cjs');

test('a terminal in a Bot workspace resolves the exact native pane, never the Bot chat', async t => {
  const hook = registerHooks?.({resolve(s, c, next) {
    if (c.parentURL?.includes('/src/') && s.startsWith('.') && !/\.\w+$/.test(s)) s += '.ts';
    return next(s, c);
  }});
  t.after(() => hook?.deregister());
  const { createDeckWorker } = await import('../src/plus/deck-worker.ts');
  const { createPlusAdapter } = await import('../src/plus/adapter.ts');
  const wid = 'folder:w', paneKey = 'tab:leaf', title = 'Manual';
  const home = {hostId:'local', worktreeId:wid, displayName:'Demo', botHome:true, bot:'One',
    agents:[{paneKey, orcaSessionId:'orca_session_id:kept', conversationName:title, state:'done', stateStartedAt:99}]};
  const surface = {type:'terminal',id:'surface',parentTabId:'tab',leafId:'leaf',ptyId:'pty-1',incarnationId:'one'};
  const live = {handle:'term_fixture',tabId:'tab',leafId:'leaf',ptyId:'pty-1',incarnationId:'one',worktreeId:wid,connected:true};
  let writes = [], lookups = 0;
  const runtime = createLocalRuntime(async () => ({metadata:{runtimeId:'test-runtime'},read:async (m,p)=>{
    if(m==='worktree.ps') return {worktrees:[home]};
    if(m==='session.tabs.listAll') return {snapshots:[{worktree:wid,tabs:[surface]}]};
    if(m==='agentActivity.orchestration') return {contexts:{}};
    if(m==='agentActivity.marks') return {marks:null};
    if(m==='bots.list') return {bots:[]};
    if(m==='terminal.resolvePane') { lookups++; assert.deepEqual(p,{paneKey,worktreeId:wid});return {terminal:live}; }
    throw Error('unexpected '+m);
  }}));
  const handlers = new Map();
  const api={grantedCapabilities:['agent:read','workspace:read','workspace:write'],events:{on:()=>({dispose(){}})},commands:{register(){}},
    panels:{handle:(n,h)=>handlers.set(n,h),post(){}},host:{call:async(n,p)=>{
      if(n==='workspace.readContext')return {workspaceId:wid};
      if(n==='statusBar.update')return {};
      if(n==='terminal.focus'){ writes.push(p);return {focused:true}; }
      throw Error(n);
    }}};
  const worker=createDeckWorker(()=>createPlusAdapter(api,{runtime}));worker.activate(api);t.after(worker.deactivate);
  const signal=new AbortController().signal, get=()=>handlers.get('deck.get')({refresh:true}), click=id=>handlers.get('deck.open')({id,reviewTurn:99},{signal});
  const first=(await get()).sessions[0];
  assert.equal(first.terminalId,'term_fixture');assert.equal(first.terminalPane,true);assert.equal(first.botId,undefined);
  assert.equal((await click(first.id)).exact,true);assert.deepEqual(writes,[{terminalId:'term_fixture'}]);
  // Same title, same pane, but a different process now. The original displayed row must not focus it.
  surface.incarnationId='two';live.incarnationId='two';
  assert.equal((await click(first.id)).ok,false);assert.equal(writes.length,1);
  live.worktreeId='folder:elsewhere';
  const stale=(await get()).sessions[0];assert.equal(stale.terminalId,null);
  assert.equal((await click(stale.id)).ok,false);assert.equal(writes.length,1);assert.ok(lookups>=3);
});

test('only collapse an absent predecessor whose host-verified canonical Bot target points to a displayed successor',async()=>{
  const wid='folder:w',bot={id:'b',name:'Bot',hostId:'local',folderWorkspaceId:'w'};
  const pane=id=>'structured-agent-session-'+id+':leaf';
  let wrongPlace=false, snapshot=[];
  const data={worktreeId:wid,hostId:'local',botHome:true,bot:'Bot',agents:['old','current','different'].map((id,i)=>({
    paneKey:pane(id),conversationName:'Same title',state:'done',stateStartedAt:i+1,activity:{unread:id==='old'}}))};
  const fixture=createLocalRuntime(async()=>({metadata:{runtimeId:'r'},read:async(m,p)=>{
    if(m==='worktree.ps')return {worktrees:[data]};
    if(m==='session.tabs.listAll')return {snapshots:[{worktree:wid,tabs:snapshot}]};
    if(m==='agentActivity.orchestration')return {contexts:{}};
    if(m==='agentActivity.marks')return {marks:null};
    if(m==='bots.list')return {bots:[bot]};
    if(m==='bots.chats')return {bot:'Bot',chats:[{id:'root',closed:false},{id:'separate',closed:false}]};
    if(m==='agent.show'){const id=p.id.split(':').pop(),current=id==='old'?'current':id;
      return {kind:'chat',orcaSessionId:'orca_session_id:'+(id==='different'?'separate':'root'),
        places:[{hostId:wrongPlace&&id==='old'?'other':'local',worktreeId:wid,paneKey:pane(current)}]};}
    throw Error(m);
  }}));
  let rows=(await fixture.inventory()).sessions;
  assert.deepEqual(rows.map(r=>r.sessionId),['current','different']);assert.ok(rows.every(r=>r.botId==='b'));
  assert.equal(rows[0].unread,false);assert.equal(rows[0].stateChangedAt,2);
  wrongPlace=true;assert.equal((await fixture.inventory()).sessions.length,3);
  wrongPlace=false;snapshot=[{type:'agent-session',sessionId:'old',id:'still-open'}];
  assert.equal((await fixture.inventory()).sessions.length,3);
});
