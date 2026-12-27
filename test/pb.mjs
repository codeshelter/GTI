// A throwaway PocketBase with our migrations and hooks, plus a stand-in sign-in provider.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BIN = process.env.PB_BIN;
const root = new URL('../server/', import.meta.url).pathname;
const listen = s => new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s.address().port)));

async function mockProvider() {
  const mock = { who: null, denied: false };
  const srv = createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    if (u.pathname === '/auth') {
      const back = new URL(u.searchParams.get('redirect_uri'));
      back.searchParams.set('state', u.searchParams.get('state'));
      if (mock.denied) back.searchParams.set('error', 'access_denied');
      else back.searchParams.set('code', Buffer.from(JSON.stringify(mock.who)).toString('base64url'));
      res.writeHead(302, { Location: back.href }); return res.end();
    }
    if (u.pathname === '/token') { let b = ''; req.on('data', d => b += d); return req.on('end', () => json({ access_token: new URLSearchParams(b).get('code'), token_type: 'Bearer' })); }
    if (u.pathname === '/userinfo') { const w = JSON.parse(Buffer.from(req.headers.authorization.split(' ')[1], 'base64url')); return json({ ...w, email_verified: true }); }
    res.statusCode = 404; res.end();
  });
  mock.url = `http://127.0.0.1:${await listen(srv)}`; mock.stop = () => srv.close();
  return mock;
}

// `dirs` lets the install-script test run against what setup.sh put on disk.
export async function startServer({ page, dirs, providers = ['oidc', 'oidc2'] } = {}) {
  if (!BIN && !dirs) throw new Error('Set PB_BIN to a pocketbase 0.40.6 binary.');
  const tmp = mkdtempSync(join(tmpdir(), 'nk-pb-')), pub = join(tmp, 'public');
  mkdirSync(pub); if (page) writeFileSync(join(pub, 'index.html'), readFileSync(page, 'utf8'));
  const d = dirs || { bin: BIN, hooks: root + 'pb_hooks', migrations: root + 'pb_migrations' };
  const flags = [`--dir=${join(tmp, 'data')}`, `--hooksDir=${d.hooks}`, `--migrationsDir=${d.migrations}`, '--automigrate=false'];
  execFileSync(d.bin, ['superuser', 'upsert', 'admin@test.local', 'test-password-123', ...flags], { stdio: 'pipe' });
  const probe = createServer(), port = await listen(probe); probe.close();
  const proc = spawn(d.bin, ['serve', ...flags, `--publicDir=${pub}`, `--http=127.0.0.1:${port}`], { stdio: 'pipe' });
  let log = ''; proc.stdout.on('data', x => log += x); proc.stderr.on('data', x => log += x);
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(url + '/api/health')).ok) break; } catch (e) { /* not up yet */ }
    if (i > 200) throw new Error('PocketBase did not start:\n' + log);
    await new Promise(r => setTimeout(r, 100));
  }
  const api = async (path, { method = 'GET', body, token, headers = {} } = {}) => {
    const r = await fetch(url + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: token }), ...headers }, body: body && JSON.stringify(body) });
    const t = await r.text(); return { status: r.status, body: t ? JSON.parse(t) : null };
  };
  const adminLogin = await api('/api/collections/_superusers/auth-with-password', { method: 'POST', body: { identity: 'admin@test.local', password: 'test-password-123' } });
  const admin = adminLogin.body.token;
  if (!admin) { proc.kill(); throw new Error('admin sign-in failed: ' + adminLogin.status + ' ' + JSON.stringify(adminLogin.body) + log.replace(/.*(SELECT|PRAGMA).*\n/g, '').slice(-600)); }
  const mock = await mockProvider();
  const settings = (await api('/api/settings', { token: admin })).body;
  // the tests sign in many times a second, which the real rate limit is there to stop
  await api('/api/settings', { method: 'PATCH', token: admin, body: { rateLimits: { ...settings.rateLimits, enabled: false } } });
  const patched = await api('/api/collections/users', { method: 'PATCH', token: admin, body: { oauth2: { enabled: true, providers: providers.map((name, i) => ({
    name, clientId: 'id', clientSecret: 'secret', displayName: ['Test', 'Other'][i] || name, pkce: false,
    authURL: mock.url + '/auth', tokenURL: mock.url + '/token', userInfoURL: mock.url + '/userinfo' })) } } });
  if (patched.status !== 200) throw new Error('provider setup failed: ' + JSON.stringify(patched.body));
  // sign in the way the game's popup does, without the popup
  const signIn = async (who, provider = 'oidc') => { mock.who = who; const code = Buffer.from(JSON.stringify(who)).toString('base64url');
    return api('/api/collections/users/auth-with-oauth2', { method: 'POST', body: { provider, code, codeVerifier: 'x'.repeat(43), redirectURL: url + '/api/oauth2-redirect' } }); };
  return { url, api, admin, mock, settings, signIn, stop: () => { proc.kill(); mock.stop(); rmSync(tmp, { recursive: true, force: true }); } };
}
