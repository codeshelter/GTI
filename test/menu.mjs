// The main page: one big Play button, everything else one step away. Needs Playwright's Chromium and a fresh build.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const step = m => console.log('  ok', m), errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 650 }, deviceScaleFactor: 0.25 });
  p.setDefaultTimeout(90000); p.on('pageerror', e => errors.push(e.message));
  const open = async () => { await p.goto(new URL('../index.html', import.meta.url).href); await p.waitForFunction(() => window.__game); };
  const seen = sel => p.locator(sel).isVisible();
  const started = () => p.evaluate(() => window.__game.state.started);
  const view = name => p.click(`[data-view=${name}]`);
  await open();

  assert.equal((await p.textContent('#go')).trim(), 'PLAY');
  for (const s of ['#userPanel', '#radioPanel', '#keys', '#map', '#cash', '#job', '#back']) assert.equal(await seen(s), false, `${s} is on the main page`);
  assert.equal(await p.locator('#overlay button:visible').count(), 5, 'Play and four pages');
  assert.ok(await p.evaluate(() => { const o = document.querySelector('#overlay'); return o.scrollHeight <= o.clientHeight; }), 'fits without scrolling');
  step('the main page shows only Play and four pages');

  await p.mouse.click(15, 15); assert.equal(await started(), false); step('clicking the background does not start the game');

  await view('player'); assert.ok(await seen('#userPanel')); assert.equal(await seen('#go'), false); await p.click('#back'); assert.ok(await seen('#go'));
  await view('radio'); assert.ok(await seen('#radioSel')); await p.keyboard.press('Escape'); assert.ok(await seen('#go'));
  await view('set'); assert.ok(await seen('#gfx')); assert.equal(await p.getAttribute('[data-gfx=auto]', 'aria-pressed'), 'true'); assert.match(await p.textContent('#gNow'), /fast/); assert.equal(await p.evaluate(() => window.__game.state.hq || window.__game.state.mid), false); await p.click('[data-gfx=high]'); assert.equal(await p.evaluate(() => window.__game.state.hq), true); await open(); await view('set'); assert.equal(await p.getAttribute('[data-gfx=high]', 'aria-pressed'), 'true'); assert.match(await p.textContent('#gNow'), /high/); await p.click('[data-gfx=auto]'); assert.match(await p.textContent('#gNow'), /fast/); await p.click('#back'); step('graphics are chosen under Settings and remembered');
  await view('help'); assert.ok(await seen('#keys')); assert.equal(await seen('#moreKeys'), false); await p.click('#help summary'); assert.ok(await seen('#moreKeys')); await p.click('#back');
  step('each page opens, and Back or Esc returns');

  await view('player'); await p.fill('#uName', 'Ani'); await p.fill('#uNewPin', '1234'); await p.click('text=New player'); await p.click('#back');
  assert.match(await p.textContent('#hWho'), /Ani/); step('the main page says who is playing');
  await open(); await p.click('#go');
  assert.equal(await started(), false); assert.ok(await seen('#uPin')); assert.equal(await p.evaluate(() => document.activeElement.id), 'uPin');
  await p.keyboard.type('1234'); await p.click('#back'); await p.click('#go'); await p.waitForFunction(() => window.__game.state.started);
  assert.equal(await seen('#overlay'), false); assert.ok(await seen('#cash')); step('a PIN player is asked for the PIN, then plays');

  await p.evaluate(() => window.__game.setPaused(true));
  assert.equal((await p.textContent('#go')).trim(), 'RESUME'); assert.equal(await seen('#cash'), false);
  await view('help'); await p.evaluate(() => { window.__game.setPaused(false); window.__game.setPaused(true); }); assert.ok(await seen('#go'));
  await p.click('#go'); assert.equal(await seen('#overlay'), false); assert.ok(await seen('#cash')); step('pause shows the same main page');

  assert.deepEqual(errors, []); step('no page errors');
  console.log('PASS');
} finally { await browser.close(); }
