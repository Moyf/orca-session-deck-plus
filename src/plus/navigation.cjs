'use strict';
const path=require('node:path');
const fs=require('node:fs');
const {execFile}=require('node:child_process');
const {uuid,safePath,localAbsolute}=require('./metadata.cjs');
function packagedCli(env=process.env, execPath=process.execPath, platform=process.platform) {
  if(platform!=='win32' || !localAbsolute(env.ORCA_USER_DATA_PATH) || !localAbsolute(execPath) ||
      !/^orca\.exe$/i.test(path.basename(execPath))) return null;
  // Worker is forked by the running Orca Electron binary. Use only its own packaged native CLI.
  // No PATH search, shell, alternate profile, downloaded helper or inherited remote selector.
  const exe=path.join(path.dirname(execPath),'resources','bin','orca.exe');
  try { return safePath(execPath) && safePath(exe) && fs.statSync(exe).isFile() ? exe : null; } catch { return null; }
}
function focusBot(target, signal, deps={}) {
  const exe=(deps.cli ?? packagedCli)();
  const profile=deps.profile ?? process.env.ORCA_USER_DATA_PATH;
  if(!exe || !localAbsolute(profile) || !uuid(target?.botId) || !uuid(target.chatId) || !uuid(target.sessionId) || signal.aborted)
    return Promise.resolve(false);
  const run=deps.run ?? execFile;
  // Do not pass workspace-controlled environment, plugin IPC, pairings, network credentials or
  // agent caller claims. Keep the host-selected active profile and native OS lookup essentials.
  const env={ORCA_USER_DATA_PATH:profile};
  for(const key of ['SystemRoot','WINDIR','TEMP','TMP','LOCALAPPDATA','APPDATA','USERPROFILE','HOME','PATH'])
    if(process.env[key])env[key]=process.env[key];
  return new Promise(resolve=>{
    run(exe,['bot','chats','open',target.chatId,'--bot',target.botId,'--focus','--environment','local','--json'],
      {encoding:'utf8', windowsHide:true,shell:false,timeout:6000,maxBuffer:32*1024,signal,env},(err,stdout)=>{
        if(err||signal.aborted)return resolve(false);
        try {
          const {ok,result}=JSON.parse(stdout);
          resolve(ok===true && result?.focused===true && result.chatId===target.chatId && result.sessionId===target.sessionId);
        }catch{resolve(false);}
      });
  });
}
module.exports={packagedCli,focusBot};
