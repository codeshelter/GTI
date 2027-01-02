import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from './pb.mjs';

const dirs = process.env.PB_INSTALL && { bin: `${process.env.PB_INSTALL}/pocketbase`, hooks: `${process.env.PB_INSTALL}/pb_hooks`, migrations: `${process.env.PB_INSTALL}/pb_migrations` };
let s, ani, budi;
const ANI = { sub: 'a1', name: 'Ani', email: 'ani@test.local' }, BUDI = { sub: 'b1', name: 'Budi', email: 'budi@test.local' };
const saves = '/api/collections/saves/records';
const post = (user, body) => s.api(saves, { method: 'POST', token: user.token, body });
const patch = (user, id, body) => s.api(`${saves}/${id}`, { method: 'PATCH', token: user.token, body });
let rec;

before(async () => { s = await startServer({ dirs, providers: ['oidc', 'oidc2', 'microsoft'] }); ani = (await s.signIn(ANI)).body; budi = (await s.signIn(BUDI)).body; });
after(() => s?.stop());

test('rate limiting and the tunnel client address are on by default', () => {
  assert.equal(s.settings.rateLimits.enabled, true);
  assert.deepEqual(s.settings.trustedProxy.headers, ['CF-Connecting-IP']);
});

test('accounts come only from a sign-in provider', async () => {
  assert.ok(ani.token && budi.token);
  const r = await s.api('/api/collections/users/records', { method: 'POST', body: { email: 'x@test.local', password: 'password-123', passwordConfirm: 'password-123' } });
  assert.ok(r.status >= 400, `password sign-up returned ${r.status}`);
});

test('a player has one save, their own', async () => {
  assert.equal((await post(ani, { owner: ani.record.id, data: { cash: 5 }, rev: 2 })).status, 400, 'first rev must be 1');
  assert.equal((await post(budi, { owner: ani.record.id, data: {}, rev: 1 })).status, 400, 'cannot create for someone else');
  const made = await post(ani, { owner: ani.record.id, data: { cash: 5 }, rev: 1 });
  assert.equal(made.status, 200); rec = made.body;
  assert.equal((await post(ani, { owner: ani.record.id, data: {}, rev: 1 })).status, 400, 'only one per player');
  assert.equal((await s.api(saves, { token: budi.token })).body.totalItems, 0);
  assert.equal((await s.api(`${saves}/${rec.id}`, { token: budi.token })).status, 404);
  assert.equal((await patch(budi, rec.id, { data: {}, rev: 9 })).status, 404);
  assert.equal((await s.api(`${saves}/${rec.id}`, { method: 'DELETE', token: budi.token })).status, 404);
  assert.equal((await s.api(saves)).body.totalItems, 0, 'signed out sees nothing');
});

test('an older copy cannot overwrite a newer one', async () => {
  assert.equal((await patch(ani, rec.id, { data: { cash: 6 }, rev: 2 })).status, 200);
  assert.equal((await patch(ani, rec.id, { data: { cash: 1 }, rev: 2 })).status, 404, 'same rev');
  assert.equal((await patch(ani, rec.id, { data: { cash: 1 } })).status, 404, 'no rev');
  assert.equal((await patch(ani, rec.id, { rev: 3, owner: budi.record.id })).status, 404, 'owner is fixed');
  assert.equal((await s.api(`${saves}/${rec.id}`, { token: ani.token })).body.data.cash, 6);
});

test('a save has a size limit', async () => {
  assert.equal((await patch(ani, rec.id, { data: { junk: 'x'.repeat(30000) }, rev: 3 })).status, 400);
});

test('players see only themselves and cannot edit or delete others', async () => {
  assert.equal((await s.api('/api/collections/users/records', { token: budi.token })).body.totalItems, 1);
  assert.equal((await s.api(`/api/collections/users/records/${ani.record.id}`, { method: 'DELETE', token: budi.token })).status, 404);
  assert.ok((await s.api(`/api/collections/users/records/${ani.record.id}`, { method: 'PATCH', token: ani.token, body: { name: 'z' } })).status >= 400);
});

test('another provider cannot take over an email that has an account', async () => {
  const other = await s.signIn({ ...ANI, sub: 'stranger' }, 'oidc2');
  assert.equal(other.status, 400, JSON.stringify(other.body));
  assert.equal((await s.signIn(ANI)).body.record.id, ani.record.id, 'the owner still gets in');
});

test('the administrator cannot sign in or act through the tunnel', async () => {
  const headers = { 'Cf-Connecting-Ip': '203.0.113.9' }, body = { identity: 'admin@test.local', password: 'test-password-123' };
  for (const name of ['_superusers', '_SuperUsers', 'pbc_3142635823']) {
    const r = await s.api(`/api/collections/${name}/auth-with-password`, { method: 'POST', body, headers });
    assert.equal(r.status, 403, `${name} returned ${r.status}`);
  }
  assert.equal((await s.api('/api/settings', { token: s.admin, headers })).status, 403, 'a token made at home');
  assert.equal((await s.api('/api/settings', { token: s.admin })).status, 200);
  assert.equal((await s.api(saves, { token: ani.token, headers })).status, 200, 'players are not affected');
});

test('a sign-in cannot claim someone else\'s email', async () => {
  const code = Buffer.from(JSON.stringify({ sub: 'evil', name: 'Evil', email: 'evil@test.local' })).toString('base64url');
  const r = await s.api('/api/collections/users/auth-with-oauth2', { method: 'POST', body: { provider: 'oidc', code, codeVerifier: 'x'.repeat(43), redirectURL: s.url + '/api/oauth2-redirect', createData: { email: 'victim@test.local' } } });
  assert.equal(r.status, 200); assert.equal(r.body.record.email, 'evil@test.local');
  assert.equal((await s.signIn({ sub: 'v1', name: 'Victim', email: 'victim@test.local' })).status, 200);
});

test('an unchecked Microsoft address is not stored, so it cannot block anyone', async () => {
  const r = await s.signIn({ id: 'm1', displayName: 'Mallory', mail: 'owner@test.local' }, 'microsoft');
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.record.email, '');
  assert.equal((await s.signIn({ sub: 'o1', name: 'Owner', email: 'owner@test.local' })).status, 200);
  assert.equal((await s.signIn({ id: 'm1', displayName: 'Mallory', mail: 'owner@test.local' }, 'microsoft')).body.record.id, r.body.record.id);
});

test('the administrator password cannot be guessed through the tunnel', async () => {
  const r = await s.api('/api/collections/_superusers/auth-with-password', { method: 'POST', body: { identity: 'admin@test.local', password: 'wrong-password' }, headers: { 'Cf-Connecting-Ip': '203.0.113.9' } });
  assert.equal(r.status, 403, 'right and wrong passwords must look the same');
});

test('deleting the account removes the save', async () => {
  assert.equal((await s.api(`/api/collections/users/records/${ani.record.id}`, { method: 'DELETE', token: ani.token })).status, 204);
  assert.equal((await s.api(saves, { token: s.admin })).body.totalItems, 0);
});

// The real installer, in a throwaway folder: everything the game fetches must be there, and a second run must keep the accounts.
test('setup.sh installs the whole game and can be run again', { skip: !process.env.PB_BIN }, () => {
  const root = new URL('../', import.meta.url).pathname, dir = mkdtempSync(join(tmpdir(), 'nk-setup-')), pub = join(dir, 'pb_public');
  const setup = env => execFileSync('bash', [root + 'server/setup.sh'], { env: { ...process.env, NK_DIR: dir, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    copyFileSync(process.env.PB_BIN, join(dir, 'pocketbase'));      // the right version is there already, so nothing is downloaded
    execFileSync('chmod', ['+x', join(dir, 'pocketbase')]);
    setup({ NK_ADMIN_EMAIL: 'admin@test.local', NK_ADMIN_PASSWORD: 'test-password-123' });
    const src = readdirSync(root + 'src', { recursive: true }).filter(f => f.endsWith('.js')).map(f => readFileSync(root + 'src/' + f, 'utf8')).join('\n');
    const folders = [...new Set([...src.matchAll(/DIR = '([a-z]+)\/'/g)].map(m => m[1]))]; assert.ok(folders.length >= 5, 'the folders the game fetches from: ' + folders);
    for (const f of folders) assert.deepEqual(readdirSync(join(pub, f)).sort(), readdirSync(root + f).sort(), f + '/ is not installed');
    assert.match(readFileSync(join(pub, 'index.html'), 'utf8').slice(0, 2000), /<meta name="nk-accounts">/); assert.ok(existsSync(join(pub, 'privacy.html')));
    const data = readFileSync(join(dir, 'pb_data/data.db'));
    setup({});      // asks for nothing
    assert.equal(readdirSync(join(dir, 'backups')).length, 1); assert.equal(readFileSync(join(dir, 'pb_data/data.db')).length, data.length);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a missing file is "not found", so that no cache keeps the game page in its place', { skip: !process.env.PB_BIN }, async () => {
  const root = new URL('../', import.meta.url).pathname, dir = mkdtempSync(join(tmpdir(), 'nk-serve-')), port = 20000 + Math.floor(Math.random() * 20000);
  copyFileSync(process.env.PB_BIN, join(dir, 'pocketbase')); chmodSync(join(dir, 'pocketbase'), 0o755);
  const said = execFileSync('bash', [root + 'server/setup.sh'], { env: { ...process.env, NK_DIR: dir, NK_PORT: port, NK_ADMIN_EMAIL: 'admin@test.local', NK_ADMIN_PASSWORD: 'test-password-123' }, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  const [cmd, ...args] = said.split('\n').find(l => l.includes('pocketbase serve')).split(' '), run = spawn(cmd, args, { stdio: 'ignore' }), at = `http://127.0.0.1:${port}/`;
  try {
    for (let i = 0; i < 100; i++) { try { await fetch(at + 'api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    const page = await fetch(at); assert.equal(page.status, 200); assert.match(await page.text(), /nk-accounts/);
    const song = await fetch(at + 'suara/mesin.mp3'); assert.deepEqual([song.status, song.headers.get('content-type')], [200, 'audio/mpeg']); await song.arrayBuffer();
    assert.equal((await fetch(at + 'suara/not-there.mp3')).status, 404);
  } finally { run.kill(); rmSync(dir, { recursive: true, force: true }); }
  assert.match(readFileSync(root + 'server/setup.sh', 'utf8'), /ExecStart=.*\$\{SERVE\[\*\]\}/, 'the service starts the same way');
});
