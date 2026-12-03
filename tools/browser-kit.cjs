// Optional browser smoke checks. Run after tools/verify.py and building a new deck.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const local = file => pathToFileURL(path.join(root, file)).href;

async function check() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
    for (const name of new Set(['starter', ...process.argv.slice(2)])) {
      await page.goto(local('dist/' + name + '.html') + '?motion=static#1');
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('.slide.active h1').count(), 1);
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#counter').textContent(), '2 / 2');
      assert.equal(await page.locator('.slide.active figure img').evaluate(img => img.complete && img.naturalWidth > 0), true);
      await page.keyboard.press('Home');
      assert.equal(await page.locator('#counter').textContent(), '1 / 2');
    }
    await page.goto(local('library/icons/index.html'));
    const entries = JSON.parse(fs.readFileSync(path.join(root,'library/icons/index.json'),'utf8'));
    assert.equal(await page.locator('#cards li').count(), entries.length);
    await page.locator('#section').selectOption('best-practices');
    const examples = entries.filter(icon => icon.section === 'best-practices');
    assert.equal(await page.locator('#cards li').count(), examples.length);
    await page.locator('#query').fill('building-community');
    assert.equal(await page.locator('#cards li').count(), examples.filter(icon => icon.name.includes('building-community')).length);
    await page.locator('#cards img').evaluateAll(images => Promise.all(images.map(im => im.decode())));
    await page.locator('#cards .svg').first().click();
    assert.equal(await page.locator('svg').count(), 1);
    assert.deepEqual(errors, []);
    console.log('Offline: starter, new project, keyboard navigation, images, both gallery sections, search and SVG links passed.');
  } finally { await browser.close(); }
}
check().catch(e => { console.error(e); process.exitCode=1; });
