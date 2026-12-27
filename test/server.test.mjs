import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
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
