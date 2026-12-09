'use strict';
// Only answer "does this proven local Bot chat need its human?"  The list RPC
// returns item content. Instead, read a boolean for the already-verified owner
// and chat from Orca's local metadata. Never enumerate items or return IDs.
const fs = require('node:fs');
const path = require('node:path');
const { safePath } = require('./metadata.cjs');
const bare = id => id.replace(/^orca_session_id:/, '');
const valid = id => typeof id === 'string' && id.length > 0 && id.length <= 512 && !/[\x00-\x1f]/.test(id);
function identity(row) {
  if (row.hostId !== 'local' || !row.botHome || row.terminalId || row.terminalPane || row.navigation !== 'bot' || !row.botTargetKey) return null;
  try {
    const pair = JSON.parse(row.botTargetKey);
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(valid) ||
        (row.botId && row.botId !== pair[0]) || !valid(bare(pair[1]))) return null;
    return [pair[0], bare(pair[1])];
  } catch { return null; }
}
function readChatAttention(profile, pairs, now) {
  const { DatabaseSync } = require('node:sqlite');
  const file = path.join(profile, 'bot-items.sqlite');
  if (!safePath(profile) || !safePath(file) || !fs.statSync(file).isFile()) throw Error('unavailable');
  for (const suffix of ['-shm', '-wal', '-journal']) {
    try {
      const stat = fs.lstatSync(file + suffix);
      if (!stat.isFile() || !safePath(file + suffix)) throw Error('unavailable');
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF; BEGIN');
    const query = db.prepare(`SELECT MAX(CASE WHEN snoozed_until IS NULL OR
      (typeof(snoozed_until)='integer' AND snoozed_until<=?) THEN 2
      WHEN typeof(snoozed_until)!='integer' THEN 1 ELSE 0 END) AS active
      FROM items INDEXED BY idx_items_owner_chat
      WHERE owner_bot_id=? AND chat_id IN (?,?) AND status='needs_you' AND acts_for_accounts IS NULL`);
    return new Map(pairs.map(([bot,id]) => {
      const {active} = query.get(now, bot, id, 'orca_session_id:' + id);
      return [JSON.stringify([bot,id]), active === 1 ? null : active === 2];
    }));
  } finally { db.close(); }
}
function annotateChatAttention(rows, read) {
  const keys = rows.map(identity), seen = new Map();
  for (const pair of keys) if (pair) {
    const k = JSON.stringify(pair); seen.set(k, (seen.get(k) || 0) + 1);
  }
  const pairs = keys.filter(pair => pair && seen.get(JSON.stringify(pair)) === 1).slice(0,1024);
  let result;
  if (pairs.length) try { result = read(pairs); } catch { /* Unknown is not false. */ }
  return rows.map((row, index) => {
    const key = keys[index];
    if (!key) return row;
    const value = result?.get(JSON.stringify(key));
    return { ...row, botId: key[0], botNeedsYou: typeof value === 'boolean' ? value : null };
  });
}
module.exports = { annotateChatAttention, readChatAttention };
