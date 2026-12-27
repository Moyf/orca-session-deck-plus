const assert = require('node:assert/strict');
const { join } = require('node:path');

module.exports = async function organizationSmoke(browser, url) {
  const page = await browser.newPage({ viewport: { width: 252, height: 560 } });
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
  await right('read');
  await page.keyboard.press('Escape');
  assert.ok(await menu.isHidden());
  await lamp('read').press('Shift+F10');
  await page.keyboard.press('Enter');
  await right('owner');
  await menu.getByText('Pin', { exact: true }).click();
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
    if (layout === 'flow' && language === 'en') await capture('pin-en-' + width);
  }
  await right('read');
  await page.locator('#session-scroll').dispatchEvent('scroll');
  assert.ok(await menu.isHidden());
  await page.evaluate(() => {
    window.fixture.sessions[0].hostId = 'runtime:paired';
    window.fixtureUpdate('parent', false);
  });
  assert.ok(!((await page.locator('#pin-deck [data-id="parent"]').count())));
  await right('parent');
  await menu.getByText('Pin', { exact: true }).click();
  await set({ paired: false });
  assert.ok(await lamp('parent').isHidden());
  assert.deepEqual(errors, []);
  await page.close();
};
