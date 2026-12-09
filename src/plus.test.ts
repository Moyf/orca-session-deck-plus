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
  assert.equal(row.title,"Basic");assert.equal(row.navigation,undefined);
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
