'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { registerHooks } = require('node:module');

// Use the production worker and its dependencies; only resolve the extensionless
// imports normally resolved by Orca's TS loader. No Orca profile or credentials.
test('native, cached and offline snapshots cross Orca’s JSON-only panel boundary', async t => {
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.endsWith('/src/plus/deck-worker.ts') &&
          ['../model', '../deck-adapter'].includes(specifier)) specifier += '.ts';
      return next(specifier, context);
    },
  });
  t.after(() => hook.deregister());
  const { createDeckWorker } = await import('../src/plus/deck-worker.ts');
  const handlers = new Map(), pushes = [];
  let failed = false;
  const snapshotRow = {id:'synthetic', status:'idle', createdAt:undefined, unread:false,
    lastMessageAt:123};
  const worker = createDeckWorker(() => ({
    hostApiOnly:undefined,
    async inventory() {
      if (failed) throw Object.assign(new Error('synthetic inventory failure'), {code:'unavailable'});
      return { sessions:[snapshotRow], warnings:[], focusedWorkspaceId:null, relations:[] };
    },
  }));
  worker.activate({
    grantedCapabilities:[], events:{on:()=>({dispose(){}})}, commands:{register(){}},
    panels:{handle:(n,h)=>handlers.set(n,h),post:(_n,snapshot)=>pushes.push(snapshot)},
    host:{call:async()=>null},
  });
  t.after(worker.deactivate);
  function jsonOnly(value) {
    // The real host checks z.json() after structured clone, not JSON.stringify()
    // (which would silently omit undefined and mask the original regression).
    assert.deepStrictEqual(structuredClone(value), JSON.parse(JSON.stringify(value)));
  }
  const get = refresh => handlers.get('deck.get')({refresh});
  const first = await get(true);
  jsonOnly(first); jsonOnly(await get(false));
  assert.equal(first.sessions[0].unread, false);
  assert.equal(first.focusedWorkspaceId, null);
  assert.equal(first.sessions[0].lastMessageAt, 123);
  failed = true;
  const offline = await get(true);
  jsonOnly(offline);
  assert.match(offline.error,/inventory unavailable \(unavailable\)/i);
  assert.equal(offline.sessions[0].status,'offline');
  assert.equal(offline.sessions[0].lastMessageAt,undefined);
  assert.equal(pushes.length,2);
  pushes.forEach(jsonOnly);
});
