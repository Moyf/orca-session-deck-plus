const assert = require('node:assert/strict');
const { join } = require('node:path');

module.exports = async function organizationSmoke(browser, url) {
  const page = await browser.newPage({ viewport: { width: 252, height: 560 }, deviceScaleFactor: 2 });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const capture = async name => {
    if (process.env.DECK_TEST_SCREENSHOTS)
      await page.screenshot({ path: join(process.env.DECK_TEST_SCREENSHOTS, name + '.png') });
  };
  const lamp = id => page.locator('[data-id="' + id + '"]');
  const menu = page.locator('#session-actions');
  const hidden = page.locator('#hidden-sessions');
  const right = id => lamp(id).click({ button: 'right' });
  const ids = () => page.locator('.light-button').evaluateAll(nodes => nodes.map(node => node.dataset.id));
  const set = changes => page.evaluate(changes => {
    for (const [id, value] of Object.entries(changes)) {
      const control = document.getElementById(id);
      control[typeof value === 'boolean' ? 'checked' : 'value'] = value;
      control.dispatchEvent(new Event('input', { bubbles: true }));
      control.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, changes);
  await page.goto(url);
  await lamp('read').waitFor();
  await page.evaluate(() => {
    const request = window.orca.plugin.request;
    window.navigation = [];
    window.orca.plugin.request = (name, ...args) => {
      if (name === 'deck.ack' || name === 'deck.open') window.navigation.push(name);
      return request(name, ...args);
    };
  });
  // Use a dark, high-density sidebar with only synthetic labels.
  await page.addStyleTag({ content: `
    :root { color-scheme: dark; --orca-background:#272822; --orca-foreground:#f8f8f2;
      --orca-popover:#20211d; --orca-accent:#403f35; --orca-border:#47463c; }
  ` });
  await page.setViewportSize({ width: 360, height: 480 });
  for (const language of ['en', 'zh']) {
    await set({ language });
    await right('read');
    const metrics = await menu.evaluate(node => {
      const style = getComputedStyle(node);
      const buttons = [...node.children];
      const natural = buttons.map(button => {
        const range = document.createRange();
        range.selectNodeContents(button);
        const css = getComputedStyle(button);
        return range.getBoundingClientRect().width + parseFloat(css.paddingLeft) + parseFloat(css.paddingRight);
      });
      const width = node.getBoundingClientRect().width;
      const ideal = Math.max(...natural) + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
        + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
      return { width, ideal, heights: buttons.map(b => b.offsetHeight) };
    });
    console.log('Context menu', language, metrics);
    assert.ok(Math.abs(metrics.width - metrics.ideal) < 1);
    assert.ok(metrics.heights.every(h => h >= 30 && h === metrics.heights[0]));
    await page.keyboard.press('Escape');
  }
  await set({ language: 'en' });
  await right('read');
  await page.keyboard.press('Escape');
  assert.ok(await menu.isHidden());
  await lamp('read').press('Shift+F10');
  await page.keyboard.press('Enter');
  await right('owner');
  await menu.getByText('Pin', { exact: true }).click();
  await page.mouse.move(1, 1);
  await page.locator('#search').focus();
  assert.equal(await lamp('read').evaluate(el => getComputedStyle(el, '::before').content), 'none');
  assert.match(await lamp('read').getAttribute('aria-label'), /^Pinned/);
  await capture('compact-pins-en');
  await right('unread');
  await capture('compact-menu-en');
  await page.keyboard.press('Escape');
  await set({ 'show-names': false });
  assert.equal((await lamp('owner').boundingBox()).width, 32);
  assert.equal((await lamp('read').boundingBox()).width, 32);
  await set({ 'show-names': true });
  await page.setViewportSize({ width: 252, height: 560 });
  await page.evaluate(() => {
    const owner = window.fixture.sessions[1];
    Object.assign(owner, { lastMessageAt: Date.now() - 7200000, botId: 'o', botNeedsYou: false, unread: false });
    window.callbacks.forEach(fn => fn(window.fixture));
  });
  const filters = { state: 'working', completed: 'hide', search: 'absent', 'unread-only': true,
    'hide-paused-bots': true, 'hide-sleeping-workers': true, 'hide-inactive-bots': true };
  for (const [name, value] of Object.entries(filters)) {
    await set({ [name]: value });
    assert.deepEqual((await ids()).slice(0, 2), ['read', 'owner']);
    await set({ [name]: typeof value === 'boolean' ? false : name === 'search' ? '' : 'all' });
  }
  await set(filters);
  assert.deepEqual(await ids(), ['read', 'owner']);
  assert.equal(await page.locator('#inventory-count').textContent(), '2 / 5 sessions');
  await right('owner');
  await menu.getByText('Unpin').click();
  assert.deepEqual(await ids(), ['read']);
  await right('read');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.deepEqual(await ids(), []);
  assert.ok(await page.locator('#notice').isVisible());
  await hidden.click();
  assert.ok(await menu.getByText(/Restore/).isVisible());
  await capture('hidden-en-narrow');
  await page.locator('#search').click();
  assert.ok(await menu.isHidden());
  assert.deepEqual(await page.evaluate(() => window.navigation), []);
  await page.reload();
  await hidden.click();
  await menu.getByText(/Restore/).click();
  assert.deepEqual(await ids(), ['read']);
  await set({ language: 'zh', layout: 'grid', state: 'all', completed: 'all', 'unread-only': false,
    'hide-paused-bots': false, 'hide-sleeping-workers': false, 'hide-inactive-bots': false });
  await right('parent');
  await menu.getByText('置顶', { exact: true }).click();
  await right('parent');
  await menu.getByText('隐藏至下次活动').click();
  await page.evaluate(() => window.fixtureUpdate('parent', true));
  assert.ok(await lamp('parent').isHidden());
  await page.evaluate(() => {
    window.fixture.sessions[0].lastMessageAt = Date.now();
    window.fixtureUpdate('parent', true);
  });
  assert.deepEqual((await ids()).slice(0, 2), ['read', 'parent']);
  await right('parent');
  await capture('pin-zh-grid');
  await page.keyboard.press('Escape');
  for (const width of [228, 515]) for (const layout of ['grid', 'flow']) for (const language of ['zh', 'en']) {
    await page.setViewportSize({ width, height: 540 });
    await set({ layout, language, 'show-names': width > 228 });
    await lamp('parent').evaluate((button, x) => {
      button.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: x, clientY: 539 }));
    }, width - 2);
    const box = await menu.boundingBox();
    assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= 540, JSON.stringify({ width, layout, language, box, errors }));
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    await page.keyboard.press('Escape');
    await page.locator('#search').focus();
    await page.mouse.move(1, 1);
    assert.equal(await page.locator('#links path').count(), 0);
    if (layout === 'flow' && language === 'en') await capture('pin-en-' + width);
  }

  await page.evaluate(() => {
    window.fixture.sessions[0].hostId = 'runtime:paired';
    window.fixtureUpdate('parent', false);
  });
  assert.ok(!((await page.locator('#pin-deck [data-id="parent"]').count())));
  await right('parent');
  await menu.getByText('Pin', { exact: true }).click();
  await set({ paired: false });
  assert.ok(await lamp('parent').isHidden());
  await set({ language: 'zh', search: '', paired: true, 'show-names': true });
  await page.evaluate(() => {
    const [bot, owner, child, read, empty] = window.fixture.sessions;
    Object.assign(bot, { hostId: 'local', botName: '剪辑助手', title: '剪辑计划' });
    Object.assign(owner, { title: '脚本校对' });
    Object.assign(child, { title: '章节整理' });
    Object.assign(read, { title: '字幕检查' });
    Object.assign(empty, { title: '空白会话', status: 'unknown', stateChangedAt: 0 });
    window.callbacks.forEach(fn => fn(window.fixture));
  });
  await set({ search: '匹配不到的关键词' });
  assert.deepEqual(await ids(), ['read', 'parent']);
  await set({ search: '' });
  await right('unread');
  await menu.getByText('置顶', { exact: true }).click();
  await page.locator('#search').focus();
  await page.mouse.move(1, 1);
  assert.equal(await page.locator('#links path').count(), 1);
  await set({ 'show-connections': false });
  assert.equal(await page.locator('#links path').count(), 0);
  await set({ 'show-connections': true });
  assert.equal(await page.locator('#links path').count(), 1);
  await right('unread');
  await menu.getByText('取消置顶').click();
  await page.locator('#search').focus();
  await page.mouse.move(1, 1);
  assert.ok(await page.locator('#tooltip').isHidden());
  await capture('zh-pinned');
  await right('read');
  await capture('zh-menu');
  await page.keyboard.press('Escape');
  await right('unknown');
  await menu.getByText('隐藏至下次活动').click();
  await hidden.click();
  await capture('zh-restore');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.fixtureUpdate('unknown', true));
  assert.ok(await lamp('unknown').isHidden());
  await page.evaluate(() => {
    window.fixture.sessions[4].lastMessageAt = Date.now();
    window.fixtureUpdate('unknown', true);
  });
  assert.ok(await lamp('unknown').isVisible());
  // Count every session from the enabled sources, before display filters.
  await page.evaluate(() => {
    const request = window.orca.plugin.request;
    window.navigation = [];
    window.orca.plugin.request = (name, ...args) => {
      if (name === 'deck.ack' || name === 'deck.open') window.navigation.push(name);
      return request(name, ...args);
    };
  });
  const bulk = menu.getByText('恢复全部会话', { exact: false });
  await set({ language: 'zh', search: '', 'unread-only': false });
  assert.ok(await hidden.isHidden());
  const hide = async id => {
    await right(id);
    await menu.getByText('隐藏至下次活动').click();
  };
  await hide('parent');
  await hidden.click();
  assert.equal(await bulk.count(), 0);
  await page.keyboard.press('Escape');
  await hide('owner');
  await hidden.click();
  await capture('bots-zh');
  await bulk.click();
  assert.ok(await hidden.isHidden());
  assert.ok(await lamp('parent').isVisible() && await lamp('owner').isVisible());

  await hide('read');
  await hide('unknown');
  await hidden.click();
  assert.ok(await bulk.isVisible());
  await page.evaluate(() => {
    window.fixture.sessions[4].lastMessageAt = Date.now();
    window.fixtureUpdate('unknown', false);
  });
  await hidden.click();
  assert.equal(await bulk.count(), 0);
  await page.keyboard.press('Escape');
  await hide('unknown');
  await hidden.click();
  await bulk.click();
  assert.ok(await hidden.isHidden());

  await page.evaluate(() => {
    window.fixture.sessions.push({ ...window.fixture.sessions[0], id: 'remote', hostId: 'runtime:remote',
      runtimeId: 'other', pairingRevision: 2, botName: '远程助手', remoteLabel: 'Studio' });
    window.fixtureUpdate('remote', false);
  });
  await hide('remote');
  await set({ paired: false });
  assert.ok(await hidden.isHidden());
  await hide('parent');
  await hide('read');
  await set({ search: 'absent', 'unread-only': true });
  await hidden.click();
  assert.ok(await bulk.isVisible());
  assert.equal((await menu.boundingBox()).width, 232);
  await capture('bulk-zh');
  await bulk.click();
  assert.ok(await hidden.isHidden());
  assert.deepEqual(await ids(), ['read', 'parent']);
  await set({ paired: true, search: '', 'unread-only': false });
  await hidden.waitFor();
  assert.equal(await hidden.textContent(), '已隐藏 (1)');
  await hide('read');
  await set({ language: 'en', search: 'absent', 'unread-only': true });
  await page.setViewportSize({ width: 228, height: 340 });
  await hidden.click();
  assert.ok(await menu.getByText(/Unhide all sessions/).isVisible());
  assert.ok(await menu.evaluate(el => el.scrollWidth <= el.clientWidth));
  await capture('bulk-en');
  const before = await page.evaluate(() => localStorage.getItem('session-deck.controls.v1'));
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => localStorage.getItem('session-deck.controls.v1')), before);
  assert.deepEqual(await ids(), ['read', 'parent']);
  assert.ok(await hidden.isHidden());
  await set({ search: '', 'unread-only': false });
  assert.ok(await lamp('remote').isVisible());
  assert.equal(await page.evaluate(() => localStorage.getItem('session-deck.organization.v1').includes('剪辑助手')), false);
  assert.deepEqual(await page.evaluate(() => window.navigation), []);
  await page.reload();
  await lamp('read').waitFor();
  assert.deepEqual((await ids()).slice(0, 2), ['read', 'parent']);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('session-deck.organization.v1')).hidden.length), 0);
  assert.ok(await hidden.isHidden());
  assert.ok(await lamp('parent').isVisible());
  await set({ language: 'zh', 'unread-only': false, completed: 'all' });
  await page.setViewportSize({ width: 228, height: 330 });
  await page.evaluate(() => {
    const sample = window.fixture.sessions[4];
    for (let i = 0; i < 9; i++) window.fixture.sessions.push({ ...sample, title: '测试会话'.repeat(5) + i,
      id: 'long-' + i, sessionId: 'long-' + i });
    window.fixtureUpdate('unknown', false);
  });
  await right('read');
  await page.locator('#session-scroll').evaluate(el => { el.scrollTop = el.scrollHeight; });
  await menu.waitFor({ state: 'hidden' });
  for (let i = 0; i < 9; i++) {
    await right('long-' + i);
    await menu.getByText('隐藏至下次活动').click();
  }
  await hidden.click();
  await page.keyboard.press('End');
  assert.ok(await menu.evaluate(el => el.scrollTop > 0 && el.scrollWidth <= el.clientWidth));
  await page.keyboard.press('Enter');
  assert.ok(await lamp('long-8').isVisible());
  await hidden.click();
  await bulk.click();
  assert.ok(await hidden.isHidden());
  assert.ok(await lamp('long-0').isVisible());
  assert.deepEqual(errors, []);
  await page.close();
};
