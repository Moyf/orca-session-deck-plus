// Only an Orca-provided profile, public inventory rows, and confirmed physical Bot-home paths enter here.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const uuid = v => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const pathKey = p => process.platform === 'win32' ? p.toLowerCase() : p;
const equal = (a,b) => pathKey(a) === pathKey(b);
const localAbsolute = p => typeof p === 'string' && path.isAbsolute(p) && !/^[/\\]{2}/.test(p);
function safePath(p) {
  if (!localAbsolute(p) || !equal(fs.realpathSync.native(p),path.resolve(p))) return false;
  return !fs.lstatSync(p).isSymbolicLink();
}
function defaultBotRoot(profile, home=os.homedir(), appData=process.env.APPDATA) {
  if (!localAbsolute(profile) || !localAbsolute(home)) return null;
  const isDefault = [path.join(home,'.orca'), ...(localAbsolute(appData) ? ['orca','orca-dev'].map(n=>path.join(appData,n)) : [])]
    .some(p=>equal(path.resolve(p),path.resolve(profile)));
  return isDefault ? path.join(home,'.orca','bots') : path.join(profile,'bots');
}
function botIdFor(workspace, botRoot) {
  if (!workspace || workspace.kind !== 'folder' || ![null,'local'].includes(workspace.hostId)
    || !workspace.id.startsWith('folder:') || !uuid(workspace.id.slice(7)) || !localAbsolute(workspace.path) || !localAbsolute(botRoot)) return null;
  const dir = path.resolve(workspace.path);
  if (!equal(path.dirname(dir),path.resolve(botRoot))) return null;
  let file;
  try {
    if (!safePath(botRoot) || !safePath(dir)) return null;
    const manifest = path.join(dir,'bot.json');
    if (!safePath(manifest)) return null;
    file=fs.openSync(manifest, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    const stat=fs.fstatSync(file);
    if (!stat.isFile() || stat.size<2 || stat.size>64*1024) return null;
    const bytes=Buffer.alloc(stat.size+1);
    const count=fs.readSync(file,bytes,0,bytes.length,0);
    if (count!==stat.size || !equal(fs.realpathSync.native(manifest),manifest)) return null;
    const id=JSON.parse(bytes.subarray(0,count)).id;
    return uuid(id) ? id : null;
  } catch { return null; } finally { if(file!==undefined) fs.closeSync(file); }
}
const find = `SELECT session_id AS id,
  CASE WHEN json_extract(record_json,'$.conversationNameSource')='user'
       THEN substr(json_extract(record_json,'$.conversationName'),1,200) END AS title,
  json_extract(record_json,'$.conversationCommand.command') AS command,
  json_extract(record_json,'$.conversationCommand.phase') AS phase
  FROM agent_session_records INDEXED BY agent_session_records_adopted_native WHERE adopted_native_id=? AND json_extract(record_json,'$.provider')=?
  AND COALESCE(json_extract(record_json,'$.providerHandleChain[#-1].handle.provider'),
               json_extract(record_json,'$.providerHandleChain[#-1].handle.agent'))=?
  AND json_extract(record_json,'$.location.workspaceId')=?
  AND json_extract(record_json,'$.location.executionHostId')='local'
  AND json_extract(record_json,'$.location.wslDistro') IS NULL LIMIT 2`;
// Same indexed expression as Orca's idx_agent_session_clear_successor. Never scan transcript rows.
const predecessor = `SELECT session_id AS id, json_extract(record_json,'$.location.workspaceId') AS workspace,
 json_extract(record_json,'$.location.executionHostId') AS host, json_extract(record_json,'$.location.wslDistro') AS wsl
 FROM agent_session_records INDEXED BY idx_agent_session_clear_successor
 WHERE CASE WHEN json_valid(record_json) THEN json_extract(record_json,'$.conversationCommand.replacementSessionId') END=?
 AND json_extract(record_json,'$.conversationCommand.command')='clear'
 AND json_extract(record_json,'$.conversationCommand.phase')='committed' LIMIT 2`;
function canonicalRoot(cursor, workspace, query) {
  const seen=new Set([cursor]);
  for(let i=0;i<32;i++){
    const rows=query.all(cursor);
    if(!rows.length)return cursor;
    if(rows.length!==1)return null;
    const row=rows[0];
    if(row.workspace!==workspace || row.host!=='local' || row.wsl!=null || !uuid(row.id) || seen.has(row.id))return null;
    seen.add(row.id);cursor=row.id;
  }
  return null;
}
function collect(rows, workspaces, options={}) {
  const profile=options.profile ?? process.env.ORCA_USER_DATA_PATH;
  const out=new Map();
  if(!localAbsolute(profile))return out;
  let db;
  try {
    const loc=new Map(), duplicates=new Set();
    for(const row of workspaces){ if(loc.has(row.id)) duplicates.add(row.id); loc.set(row.id,row); }
    const botRoot=options.botRoot ?? defaultBotRoot(profile);
    const bots=new Map(), unique=new Map(), ambiguous=new Set();
    for(const row of rows){
      if(row.terminalId!==null || typeof row.sessionId!=='string' || !row.sessionId || !row.workspaceId || !row.provider || row.provider==='agent' || row.status==='offline' || duplicates.has(row.workspaceId))continue;
      const w=loc.get(row.workspaceId);
      if(!w || w.hostId!==row.hostId || ![null,'local'].includes(row.hostId))continue;
      if(!bots.has(w.id))bots.set(w.id,botIdFor(w,botRoot));
      // A host-null folder is not local by itself. Require a physical Bot home in the profile,
      // an exact folder UUID, and the matching explicitly local native DB record below.
      if(row.hostId===null && !bots.get(w.id))continue;
      const key=JSON.stringify([row.workspaceId,row.provider,row.sessionId]);
      if(unique.has(key))ambiguous.add(key);
      unique.set(key,row);
    }
    if(!unique.size)return out;
    const dbPath=path.join(profile,'agent-session-domain.db');
    if(!safePath(profile) || !safePath(dbPath))return out;
    const { DatabaseSync }=require('node:sqlite');
    db=new DatabaseSync(dbPath,{readOnly:true});
    db.exec('PRAGMA query_only=ON; BEGIN');
    const q=db.prepare(find);
    const parents=db.prepare(predecessor);
    for(const [key,row] of unique){
      if(ambiguous.has(key))continue;
      const matches=q.all(row.sessionId,row.provider,row.provider,row.workspaceId);
      if(matches.length!==1 || !uuid(matches[0].id) || matches[0].command==='clear' && matches[0].phase==='committed')continue;
      const m=matches[0], botId=bots.get(row.workspaceId);
      const title=typeof m.title==='string' && m.title.trim() ? m.title.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu,' ').trim() : undefined;
      const root=botId ? canonicalRoot(m.id,row.workspaceId,parents) : null;
      out.set(row.id,{...(title ? {title}:{}),...(root?{target:{botId,chatId:root,sessionId:m.id}}:{})});
    }
    return out;
  } catch { return new Map(); } finally { try{db?.close();}catch{} }
}
module.exports={collect,defaultBotRoot,botIdFor,uuid,localAbsolute,safePath};
