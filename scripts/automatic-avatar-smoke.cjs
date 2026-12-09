const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require(process.env.DECK_TEST_PLAYWRIGHT || 'playwright');
const esbuild = require(process.env.DECK_TEST_ESBUILD || 'esbuild');
const root = join(__dirname, '../src/plus/classic');
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const row = { id:'fixture-bot',botHome:true,botHomeChat:true,botName:'Fixture',title:'Home',workspaceId:'folder:fixture',workspace:'Fixture',hostId:'local',runtimeId:'fixture-host',provider:'codex',sessionId:'fixture-session',source:'orca',terminalId:null,tabId:'tab',status:'working',stateChangedAt:1,botAvatarKey:'a'.repeat(64) };
(async () => {
  const bundle = await esbuild.build({ entryPoints: [join(root,'dots.ts')],bundle:true,write:false,format:'esm',platform:'browser' });
  let missingLocal = 0, staticImages = 0;
  const server = createServer((request, response) => {
    if(request.url === '/dots.ts') { response.setHeader('Content-Type','text/javascript');return response.end(bundle.outputFiles[0].text); }
    if(request.url === '/dots.css') { response.setHeader('Content-Type','text/css');return response.end(readFileSync(join(root,'dots.css'))); }
    if(request.url === '/bot-layout.local.json' || request.url.startsWith('/avatars/')) {
      if(request.url === '/bot-layout.local.json') missingLocal++; else staticImages++;
      response.statusCode=404;
      return response.end();
    }
    response.setHeader('Content-Type','text/html; charset=utf-8');
    response.setHeader('Content-Security-Policy',"default-src 'self'; img-src data:; style-src 'self' 'unsafe-inline'");
    return response.end(readFileSync(join(root,'dots.html')));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({headless:true,executablePath:process.env.DECK_TEST_CHROME || undefined});
    const page = await browser.newPage();
    await page.addInitScript(({row,png}) => {
      window.fixture = { sessions:[row],checkedAt:Date.now(),focusedWorkspaceId:null,warnings:[],error:null };
      window.avatarIds = [];
      window.orca = {plugin:{ request:async (name,input) => {
        if(name === 'deck.avatar') {window.avatarIds.push(input.id);return {src:png};}
        if(name === 'deck.active') return {id:null};
        return window.fixture;
      },on:(_,callback)=>{window.postFixture=callback;return {dispose(){}};}}};
    }, {row,png});
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.waitForFunction(() => {
      const image = document.querySelector('#bot-deck img');
      return image?.naturalWidth === 1 && image.src.startsWith('data:image/png;base64,');
    });
    assert.deepEqual(await page.evaluate(()=>window.avatarIds),[row.id]);
    assert.equal(staticImages,0);
    assert.ok(missingLocal > 0);
    await page.evaluate(()=> {
      window.fixture.sessions[0] = {...window.fixture.sessions[0],status:'offline'};
      window.postFixture(window.fixture);
    });
    await page.waitForFunction(()=>!document.querySelector('#bot-deck img'));
    console.log('Automatic portrait decoded over the panel bridge under img-src data:, without a local layout or static avatar; offline removes it.');
  } finally {
    await browser?.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
