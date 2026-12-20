const test = require('node:test');
const assert = require('node:assert/strict');
const { language, translate } = require('../src/plus/classic/language.ts');
const { tooltipState } = require('../src/plus/classic/tooltip-state.ts');

test('frame locale, preference and English fallback', () => {
  for (const tag of ['zh', 'zh-CN', 'ZH_hant', 'zh-HK']) assert.equal(language('auto', tag), 'zh');
  for (const tag of [undefined, '', 'zhx', 'ja', 'en-US']) assert.equal(language('auto', tag), 'en');
  assert.equal(language('en', 'zh'), 'en');
  assert.equal(language('zh', 'en'), 'zh');
});

test('translated states, details and diagnostics preserve names and codes', () => {
  const t = text => translate(text, 'zh');
  assert.equal(tooltipState({status: 'working', botNeedsYou: true, unread: true}, t), '❓ 需要处理 · ⏳ 工作中 · 📩 未读');
  assert.equal(t('Selected Working · Settings'), '已选择 Working · Settings');
  assert.equal(t('2 workspaces · 3 Bot chats'), '2 个工作区 · 3 个 Bot 对话');
  assert.match(t('Navigation was not confirmed (timeout); no request was repeated.'), /未确认跳转（timeout）/);
  assert.equal(t('unrecognized'), 'unrecognized');
  assert.equal(translate('Settings', 'en'), 'Settings');
});
