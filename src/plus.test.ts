import { assert, mockHost, mountWorker, test } from "orca/testing";
import { createDeckWorker } from "./deck-worker";
import { createDirectoryAdapter } from "./directory-adapter";
import { createPlusAdapter } from "./plus/adapter";
import * as realWorker from "./worker";
const capabilities = ["workspace:read", "agent:read", "workspace:write", "settings:own"];
const workspace={id:"folder:demo",kind:"folder",name:"Demo",path:"/fiction",branch:null,hostId:"local"};
const chat={terminalId:null,title:"Basic",agent:"codex",state:"working",stateStartedAt:100,sessionId:"provider"};
const results={"workspace.list":{workspaces:[workspace],truncated:false},"workspace.readContext":{workspaceId:workspace.id,displayName:"Demo",branch:"",terminals:[]},"agents.list":{agents:[chat]},"workspace.open":{opened:true},"statusBar.update":{ok:true}};
const events=["agent.status.changed","workspace.changed","workspace.created","workspace.removed"];
test("entry point works without a profile and opens ordinary chats at workspace scope",async()=>{
 const host=mockHost({capabilities,results}), w=await mountWorker(realWorker,{host,events});
 try{
  const row=(await w.request("deck.get",{refresh:true})).sessions[0];
  assert.equal(row.title,"Basic");assert.equal(row.navigation,"workspace");
  assert.equal(host.callsOf("workspace.open").length,0);
  const r=await w.request("deck.open",{id:row.id});assert.equal(r.ok,true);assert.equal(r.exact,false);
 }finally{await w.deactivate();}
});
test("only intentional clicks target Bots; changing the identity invalidates the old click",async()=>{
 let current="one";let opens=0;
 const worker=createDeckWorker(orca=>createPlusAdapter(orca,{
  directory:createDirectoryAdapter, packagedCli:()=>"fixture-only",
  collect:rows=>new Map(rows.map(r=>[r.id,{title:"Named",target:{botId:"bot",chatId:"root",sessionId:current}}])),
  focusBot:async()=>{opens++;return true;}
 }));
 const host=mockHost({capabilities,results}),w=await mountWorker({default:worker.activate,deactivate:worker.deactivate},{host,events});
 try{
  const row=(await w.request("deck.get",{refresh:true})).sessions[0];assert.equal(row.navigation,"bot");assert.equal(row.title,"Named");assert.equal(opens,0);
  const result=await w.request("deck.open",{id:row.id});assert.equal(result.ok,true);assert.equal(result.exact,false);assert.equal(opens,1);
  current="two";assert.equal((await w.request("deck.open",{id:row.id})).ok,false);assert.equal(opens,1);
  assert.equal(host.callsOf("workspace.open").length,0);
 }finally{await w.deactivate();}
});

import type { OrcaWorkerApi } from "orca/worker";
import type { Session, Snapshot } from "./protocol";
import type { LocalRuntime } from "./plus/local-runtime.cjs";
test("Plus picks native inventory without public double enumeration, binds row identity, and honors revocation", async () => {
  let enabled=true, runtimeId="one", reads=0, opens=0, workspaceId=workspace.id, contextReads=0;
  const host = {
    grantedCapabilities: [...capabilities],
    settings: { get: async () => enabled },
    host: { call: async (name:string) => {
      if(name==="workspace.readContext"){contextReads++;return {workspaceId};}
      throw Error("Unexpected hosted method "+name);
    }}
  } as unknown as OrcaWorkerApi;
  const old: Session={source:"orca",id:"pane",workspaceId:workspace.id,workspace:"Demo",hostId:"local",
    title:"Native title",titleExact:true,provider:"codex",terminalId:null,sessionId:"stable-chat",
    status:"done",stateChangedAt:101,paneKey:"pane",tabId:"tab",unread:true,sleepingBot:true};
  const native:LocalRuntime={
    inventory:async()=>{reads++;return {sessions:[{...old,runtimeId}],relations:[],warnings:[],
      coverage:{workspaces:1,agentRows:1,missing:0,remote:0,ambiguous:0,noTab:0,unreadUnknown:0,botHomes:0,botRows:0,openChatTabs:1}};},
    activeSession:async(_w,rows)=>rows[0].id,
    open:async(_r,_s,turn)=>{assert.equal(turn,101); opens++;return {ok:true,exact:true,message:"fixture"};}
  };
  const empty:Snapshot={sessions:[],focusedWorkspaceId:null,checkedAt:0,warnings:[],error:null};
  const adapter=createPlusAdapter(host,{runtime:native,directory:()=>({
    inventory:async(previous)=>{assert.equal(previous.sessions.length,0);return {sessions:[{...old,id:"public",unread:undefined}],focusedWorkspaceId:null,warnings:[]};},
    open:async()=>({ok:false,exact:false,message:"fixture"})
  })});
  const first=await adapter.inventory(empty,new Map());const row=first.sessions[0];
  assert.equal(reads,1);assert.equal(adapter.hostApiOnly,undefined);assert.equal(row.unread,true);
  assert.equal(await adapter.active!({...empty,...first}),row.id);assert.equal(contextReads,3);
  const sig=new AbortController().signal;
  assert.equal((await adapter.open(row,sig,101)).exact,true);assert.equal(opens,1);
  enabled=false;
  assert.equal((await adapter.open(row,sig,101)).ok,false);assert.equal(opens,1);
  const fallback=await adapter.inventory({...empty,...first},new Map());
  assert.equal(fallback.sessions[0].navigation,"workspace");assert.equal(adapter.hostApiOnly,true);assert.equal(reads,1);
  enabled=true;runtimeId="two";
  const again=await adapter.inventory(empty,new Map());assert.ok(again.sessions[0].id!==row.id);
  (host.grantedCapabilities as string[]).splice(capabilities.indexOf("workspace:write"),1);
  assert.equal((await adapter.open(again.sessions[0],sig,101)).ok,false);assert.equal(opens,1);
});
