// Two "devices" sign in to a real PocketBase serving the built game. Needs PB_BIN and Playwright's Chromium.
// It takes several minutes; the halves do not depend on each other: node test/e2e.mjs devices | tabs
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
async function device(phone) {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 640 }, deviceScaleFactor: 0.25, ...(phone && { isMobile: true, hasTouch: true }) });
  ctx.setDefaultTimeout(90000);
  await ctx.addInitScript(() => { let g; Object.defineProperty(window, '__game', { configurable: true, get: () => g, set: v => { g = v; g.renderer.render = () => {}; } }); });      // the game runs but draws nothing: there is no graphics card here, and accounts do not depend on the picture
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

const part = process.argv[2] || 'all';
try {
  if (part !== 'tabs') {
  const a = await device();
  await account(a); await a.waitForSelector('#a_oidc');
  assert.equal(await a.textContent('#a_oidc'), 'Continue with Test'); assert.match(await a.textContent('#accountPanel'), /makes your account/); step('providers are offered');

  await a.evaluate(() => { window.open = () => null; }); await a.click('#a_oidc');
  assert.match(await msg(a), /blocked the sign-in window/); step('blocked pop-up is explained');
  assert.equal(await a.evaluate(() => window.__game.state.started), false); step('using the account panel does not start the game');
  await a.reload(); await a.waitForFunction(() => window.__game); await account(a); await a.waitForSelector('#a_oidc');

  s.mock.denied = true; await signIn(a, ANI);
  await until('refusal message', async () => /did not finish/.test(await msg(a)));
  s.mock.denied = false; step('a cancelled sign-in is explained and can be retried');

  // a phone goes to the provider and back in the same tab
  const ph = await device(true); let windows = 0; ph.context().on('page', () => windows++);
  const home = async () => { await ph.waitForURL(u => u.origin === new URL(s.url).origin && !u.pathname.startsWith('/api')); await ph.waitForFunction(() => window.__game && !location.search); await account(ph); };
  s.mock.denied = true; await signIn(ph, { sub: 'p1', name: 'Putu', email: 'putu@test.local' }); await until('phone refusal', async () => { await home(); return /did not finish/.test(await msg(ph)); }); s.mock.denied = false;
  await ph.goto(s.url + '/api/oauth2-redirect?code=' + Buffer.from(JSON.stringify({ sub: 'evil', name: 'Evil', email: 'evil@test.local' })).toString('base64url') + '&state=page.forged'); await home();
  assert.match(await msg(ph), /did not finish/); assert.equal(await ph.locator('#aOut').count(), 0); step('on a phone a cancelled or forged sign-in changes nothing');
  await ph.waitForSelector('#a_oidc'); await signIn(ph, { sub: 'p1', name: 'Putu', email: 'putu@test.local' }); await until('phone signed in', async () => (await server())?.data !== undefined); await home();
  await ph.waitForSelector('#aOut'); assert.match(await ph.textContent('#accountPanel'), /Signed in as Putu/); assert.equal(windows, 0); step('a phone signs up without a second window');
  ph.on('dialog', d => d.accept()); await ph.click('#aDelete'); await ph.click('#aDelete'); await until('phone account gone', async () => !(await server())); await ph.context().close();

  await play(a); await earn(a, 500); await pause(a);
  const loaded = a.waitForEvent('load');
  await signIn(a, ANI); await loaded; await a.waitForFunction(() => window.__game);
  await until('first upload', async () => (await server())?.data.cash === 500);
  assert.ok(await a.evaluate(() => JSON.parse(localStorage.getItem('nk_users')).list.find(q => q.acct).tag), 'the upload tag exists before any tab needs it');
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
  }
  if (part !== 'devices') {

  const CARA = { sub: 'c1', name: 'Cara', email: 'cara@test.local' };
  const ready = async p => { await p.waitForFunction(() => window.__game); };
  const enter = async (p, who) => { const l = p.waitForEvent('load'); await signIn(p, who); await l; await ready(p); };      // from a paused game: it reloads as that player
  const cara = async () => (await s.api('/api/collections/saves/records', { token: s.admin })).body.items[0];
  const elsewhere = async n => { const r = await cara(); await s.api(`/api/collections/saves/records/${r.id}`, { method: 'PATCH', token: s.admin, body: { data: { v: 1, cash: n }, rev: r.rev + 1 } }); };
  const stored = p => p.evaluate(() => localStorage.getItem('nk_users'));

  // two tabs of one browser
  const one = await device(); await play(one); await earn(one, 500); await pause(one); await enter(one, CARA);
  await until('cara uploaded', async () => (await cara())?.data.cash === 500);
  await play(one); await pause(one);
  const two = await one.context().newPage(); two.on('pageerror', x => errors.push(x.message)); await two.goto(s.url); await ready(two);
  await elsewhere(99000); await two.evaluate(() => window.__game.account.pull());
  await until('second tab has the newer copy', async () => /99000/.test(await stored(two)));
  await one.evaluate(async () => { await window.__game.account?.pull(); }).catch(() => {});
  await until('old tab reloaded', async () => one.evaluate(() => window.__game && !window.__game.state.started).catch(() => false));
  await two.close();
  await one.evaluate(() => window.__game.account.flush());
  assert.equal((await cara()).data.cash, 99000); await play(one); assert.equal(await cash(one), 99000); step('an old tab cannot put old progress back');

  // the upload arrives but the reply is lost
  const patch = '**/api/collections/saves/records/*';
  await one.route(patch, async r => { if (r.request().method() !== 'PATCH') return r.continue(); await r.fetch(); await r.abort(); });
  await earn(one, 600); await one.evaluate(() => window.__game.account.flush());
  assert.equal((await cara()).data.cash, 600); await one.unroute(patch);
  await earn(one, 5000); await one.evaluate(() => window.__game.account.flush()); await one.waitForTimeout(1500);
  assert.equal(await cash(one), 5000); assert.equal((await cara()).data.cash, 5000); step('a lost reply does not undo later play');

  // another tab uploaded, and this one has not seen the new revision number yet
  await one.evaluate(() => { const d = JSON.parse(localStorage.getItem('nk_users')); d.list.find(q => q.acct).rev--; localStorage.setItem('nk_users', JSON.stringify(d)); });
  await earn(one, 5050); await one.evaluate(() => window.__game.account.flush()); await one.waitForTimeout(1500);
  assert.equal((await cara()).data.cash, 5050); assert.equal(await cash(one), 5050); step('a late view of the revision number loses nothing');

  // the first conversation with the server fails
  await one.route('**/api/collections/saves/**', r => r.abort());
  await one.reload(); await ready(one); await one.waitForTimeout(1500); await play(one); await one.unroute('**/api/collections/saves/**');
  await earn(one, 5100); await one.evaluate(() => window.__game.account.flush());
  assert.equal((await cara()).data.cash, 5100); step('uploading resumes after a failed first sync');

  // signed out without a connection: the next person starts fresh
  await one.route('**/api/**', r => r.abort()); await earn(one, 7777); await pause(one); await account(one);
  const gone = one.waitForEvent('load'); await one.click('#aOut'); await gone; await ready(one);
  await play(one); assert.equal(await cash(one), 500); assert.match(await stored(one), /7777/);      // the device's own guest, not the account
  await one.unroute('**/api/**'); await pause(one); await enter(one, CARA);
  await until('held progress uploads', async () => (await cara()).data.cash === 7777); step('signed out offline, nobody else can play that progress, and it uploads on return');

  // the sign-in has ended
  await play(one); await pause(one);
  await one.evaluate(() => localStorage.removeItem('pocketbase_auth')); await one.reload(); await ready(one);
  assert.doesNotMatch(await one.textContent('#hWho'), /Cara/); await play(one); assert.equal(await cash(one), 500); step('after a sign-in ends the next visit starts as a guest');
  await one.context().close();
  const ctx = await browser.newContext({ deviceScaleFactor: 0.25 }), c = await ctx.newPage(), asked = []; ctx.setDefaultTimeout(90000);
  c.on('request', r => { if (r.url().includes('/api/')) asked.push(r.url()); });
  c.on('pageerror', e => errors.push(e.message));
  await c.route(s.url + '/plain', r => r.fulfill({ contentType: 'text/html', body: game }));
  await c.goto(s.url + '/plain'); await c.waitForFunction(() => window.__game, null, { timeout: 90000 });
  assert.equal(await c.locator('#accountPanel').count(), 0); assert.deepEqual(asked, []); step('the plain page shows no account panel and contacts nothing');
  }

  assert.deepEqual(errors, []); step('no page errors');
  console.log('PASS');
} finally { await browser.close(); s.stop(); }
