// Two "devices" sign in to a real PocketBase serving the built game. Needs PB_BIN and Playwright's Chromium.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from './pb.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const game = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const page = join(mkdtempSync(join(tmpdir(), 'nk-page-')), 'index.html');
writeFileSync(page, game.replace('<head>', '<head>\n<meta name="nk-accounts">'));

const s = await startServer({ page });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const step = m => console.log('  ok', m);
async function device() {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 800 } });
  ctx.setDefaultTimeout(90000);
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(s.url); await p.waitForFunction(() => window.__game);
  return p;
}
const play = async p => { if (await p.locator('#back').isVisible()) await p.click('#back'); await p.click('#go'); await p.waitForFunction(() => window.__game.state.started); };
const pause = p => p.evaluate(() => window.__game.setPaused(true));      // Esc pauses through pointer lock, which headless lacks
const cash = p => p.evaluate(() => window.__game.state.cash);
const earn = (p, n) => p.evaluate(n => { window.__game.state.cash = n; window.__game.users.save(); }, n);
const server = async () => (await s.api('/api/collections/saves/records', { token: s.admin })).body.items[0];
const until = async (what, fn) => { for (let i = 0; i < 600; i++) { if (await fn()) return; await new Promise(r => setTimeout(r, 200)); } throw new Error('timed out: ' + what); };
const account = async p => { if (await p.locator('[data-view=player]').isVisible()) await p.click('[data-view=player]'); };
const signIn = async (p, who) => { s.mock.who = who; await account(p); await p.click('#a_oidc'); };
const msg = p => p.textContent('#aMsg');
const ANI = { sub: 'a1', name: 'Ani', email: 'ani@test.local' };

try {
  const a = await device();
  await account(a); await a.waitForSelector('#a_oidc');
  assert.equal(await a.textContent('#a_oidc'), 'Continue with Test'); step('providers are offered');

  await a.evaluate(() => { window.open = () => null; }); await a.click('#a_oidc');
  assert.match(await msg(a), /blocked the sign-in window/); step('blocked pop-up is explained');
  assert.equal(await a.evaluate(() => window.__game.state.started), false); step('using the account panel does not start the game');
  await a.reload(); await a.waitForFunction(() => window.__game); await account(a); await a.waitForSelector('#a_oidc');

  s.mock.denied = true; await signIn(a, ANI);
  await until('refusal message', async () => /did not finish/.test(await msg(a)));
  s.mock.denied = false; step('a cancelled sign-in is explained and can be retried');

  await play(a); await earn(a, 500); await pause(a);
  const loaded = a.waitForEvent('load');
  await signIn(a, ANI); await loaded; await a.waitForFunction(() => window.__game);
  await until('first upload', async () => (await server())?.data.cash === 500);
  await account(a); await a.waitForSelector('#aOut'); await play(a); assert.equal(await cash(a), 500); step('first sign-in takes the guest progress to the account');

  const b = await device();
  await signIn(b, ANI);
  await until('second device loads', () => b.evaluate(() => /500/.test(document.querySelector('#uInfo').textContent)));
  await play(b); assert.equal(await cash(b), 500); step('a second device gets the progress');

  await earn(b, 900); await b.evaluate(() => window.__game.account.flush());
  assert.equal((await server()).data.cash, 900); step('progress uploads');
  await pause(b);      // left on the main page while the first device plays on

  const reloaded = a.waitForEvent('load');
  await earn(a, 100); await a.evaluate(() => { window.__game.account.flush(); }); await reloaded;
  await a.waitForFunction(() => window.__game); await until('note', async () => /newer progress/.test(await msg(a)));
  await play(a); assert.equal(await cash(a), 900); assert.equal((await server()).data.cash, 900); step('an older device takes the newer copy and does not overwrite it');

  await a.route('**/api/**', r => r.abort()); await earn(a, 950); await a.evaluate(() => window.__game.account.flush());
  await pause(a); await account(a); await a.evaluate(() => window.__game.account.flush());
  assert.match(await msg(a), /Cannot reach the server/); assert.equal(await cash(a), 950); await a.unroute('**/api/**');
  await a.evaluate(() => window.__game.account.flush()); assert.equal((await server()).data.cash, 950); step('works offline and uploads later');

  await account(b); const out = b.waitForEvent('load'); await b.click('#aOut'); await out; await b.waitForFunction(() => window.__game); await account(b); await b.waitForSelector('#a_oidc');
  await play(b); assert.equal(await cash(b), 50000);      // a new game, not the 900 of the account
  assert.ok(!(await b.evaluate(() => localStorage.getItem('nk_users'))).includes('"acct"')); step('sign out leaves nothing of the account on a shared computer');

  await account(a); await a.click('#aDelete'); assert.match(await msg(a), /cannot be undone/);
  await a.click('#aDelete'); await a.waitForSelector('#a_oidc');
  assert.equal(await server(), undefined);
  assert.equal((await s.api('/api/collections/users/records', { token: s.admin })).body.totalItems, 0);
  assert.equal(await cash(a), 950); step('delete removes the account and save, progress stays on the device');

  await a.context().close(); await b.context().close();
  const ctx = await browser.newContext(), c = await ctx.newPage(), asked = []; ctx.setDefaultTimeout(90000);
  c.on('request', r => { if (r.url().includes('/api/')) asked.push(r.url()); });
  c.on('pageerror', e => errors.push(e.message));
  await c.route(s.url + '/plain', r => r.fulfill({ contentType: 'text/html', body: game }));
  await c.goto(s.url + '/plain'); await c.waitForFunction(() => window.__game, null, { timeout: 90000 });
  assert.equal(await c.locator('#accountPanel').count(), 0); assert.deepEqual(asked, []); step('the plain page shows no account panel and contacts nothing');

  assert.deepEqual(errors, []); step('no page errors');
  console.log('PASS');
} finally { await browser.close(); s.stop(); }
