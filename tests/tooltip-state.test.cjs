'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { tooltipState } = require('../src/plus/classic/tooltip-state.ts');

test('tooltip states retain the actual labels and separately identify read state', () => {
  const expected = { working:'⏳ Working', waiting:'❓ Needs you', done:'✅ Done',
    error:'Failed', idle:'Idle', offline:'Offline', unknown:'❔ Unknown' };
  for (const [status, label] of Object.entries(expected)) {
    for (const [unread, suffix] of [[true,' · 📩 Unread'], [false,''], [null,''], [undefined,'']]) {
      assert.equal(tooltipState({status, unread, botNeedsYou:false}), `${label}${suffix}`);
    }
  }
  assert.equal(tooltipState({status:'working', unread:false, botNeedsYou:true}), '❓ Needs you · ⏳ Working');
  assert.equal(tooltipState({status:'working', unread:null, botNeedsYou:true}), '❓ Needs you · ⏳ Working');
  assert.equal(tooltipState({status:'working', unread:true, botNeedsYou:true}), '❓ Needs you · ⏳ Working · 📩 Unread');
  assert.equal(tooltipState({status:'done', unread:true, botNeedsYou:true}), '❓ Needs you · 📩 Unread');
});
