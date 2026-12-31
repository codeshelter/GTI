/* Sign-in with Google, GitHub or Microsoft, and saves kept on the game's own server (PocketBase).
 * Only the copy served by that server does any of this: setup.sh marks its page with <meta name="nk-accounts">.
 * The browser profile in users.js stays the thing being played; this keeps it in step with the server.
 * Each upload names the revision after the one it last saw, so a device holding an older copy is refused and takes
 * the server's copy instead. */
import PocketBase from 'pocketbase';
import { sanitize } from './users.js';

const NOTE = 'nk_note', TRIP = 'nk_signin', OFFLINE = 'Cannot reach the server. Your progress is kept on this device and uploads later.';

export function createAccount({ users, host, before, changed }) {
  if (!document.querySelector('meta[name="nk-accounts"]')) return null;
  const pb = new PocketBase(location.origin);
  pb.autoCancellation(false);
  const saves = () => pb.collection('saves');
  const me = () => (pb.authStore.isValid ? pb.authStore.record?.id : null);
  let providers = [], recId = null, message = '', armed = false, pulled = 0, queue = Promise.resolve();
  try { message = sessionStorage.getItem(NOTE) || ''; sessionStorage.removeItem(NOTE); } catch (e) { /* no note to show */ }
  const note = text => { try { sessionStorage.setItem(NOTE, text); } catch (e) { /* lost on reload */ } };
  const displayName = () => pb.authStore.record?.name || 'Pemain';

  function expired() { pb.authStore.clear(); recId = null; draw('Your sign-in has ended. Sign in again to keep uploading.'); }
  // one server conversation at a time, and no failure may stop the game
  const serial = job => (queue = queue.then(job).then(() => true, e => {
    if (e?.status === 401 || e?.status === 403) expired();
    else draw(e?.status ? 'The server did not accept that. Trying again later.' : OFFLINE);
    return false;
  }));

  async function pull(activate) {
    const uid = me(); if (!uid) return;
    try { await pb.collection('users').authRefresh(); } catch (e) { if (e.status === 401 || e.status === 404) return expired(); throw e; }
    let rec = null;
    try { rec = await saves().getFirstListItem(`owner="${uid}"`); } catch (e) { if (e.status !== 404) throw e; }
    users.save();
    let local = users.account(uid);
    if (local?.tag && rec.data?.up === local.tag && rec.rev > local.rev) {      // our own upload, whose reply was lost
      users.synced(uid, rec.rev, null); local = users.account(uid);
    }
    if (!rec) {      // first time: bring the progress along
      const data = local?.save ?? users.guest() ?? {};
      rec = await saves().create({ owner: uid, data: { ...data, v: 1 }, rev: 1 });
      recId = rec.id;
      return users.link(uid, displayName(), local ? null : data, rec.rev, activate);
    }
    recId = rec.id;
    pulled = Date.now();
    if (!local || local.rev !== rec.rev) {
      if (local) { message = 'Loaded newer progress from your account.'; note(message); }
      users.link(uid, displayName(), sanitize(rec.data), rec.rev, activate);
    } else {
      if (activate) users.link(uid, displayName(), null, rec.rev, true);
      await push();
    }
  }

  async function push(keepalive) {
    const uid = me(); if (!uid) return;
    if (!recId) return pull(false);      // the first conversation failed: start over
    const local = users.account(uid); if (!local || !local.dirty) return;
    const up = users.tag(uid);
    try {
      const rec = await saves().update(recId, { data: { ...local.save, v: 1, up }, rev: local.rev + 1 }, keepalive ? { keepalive: true } : {});
      users.synced(uid, rec.rev, local.at);
    } catch (e) {
      if (e.status !== 404) throw e;      // 404: someone else uploaded first
      await pull(false);
    }
  }

  const failed = e => (e?.response?.message?.includes('already has an account') ? e.response.message : 'Sign-in did not finish. Please try again.');
  const redirect = location.origin + '/api/oauth2-redirect';

  // Phones pause a page that is behind another one, and that breaks a sign-in window. There the page itself goes to the
  // provider and back; main.pb.js sends an answer whose state starts with "page." here instead of to a waiting window.
  async function goSignIn(provider) {
    users.save(); draw('Opening the sign-in page...');
    try {
      const p = (await pb.collection('users').listAuthMethods()).oauth2.providers.find(p => p.name === provider), url = new URL(p.authURL + encodeURIComponent(redirect));
      const state = 'page.' + [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem(TRIP, JSON.stringify({ provider, state, verifier: p.codeVerifier }));
      url.searchParams.set('state', state); location.assign(url.href);
    } catch (e) { draw(failed(e)); }
  }
  function returned() {      // are we just back from the provider?
    const q = new URLSearchParams(location.search), state = q.get('state'); if (!state?.startsWith('page.')) return null;
    history.replaceState(null, '', location.pathname); let trip = null;
    try { trip = JSON.parse(sessionStorage.getItem(TRIP)); sessionStorage.removeItem(TRIP); } catch (e) { /* nothing was started here */ }
    return trip && trip.state === state && q.get('code') ? { ...trip, code: q.get('code') } : {};      // an answer nobody here asked for is not used
  }
  async function finish({ provider, code, verifier }) {
    if (!code) return draw(failed());
    draw('Signing in...');
    try { await pb.collection('users').authWithOAuth2Code(provider, code, verifier, redirect); } catch (e) { return draw(failed(e)); }
    draw('Signed in.'); return pull(true);
  }

  function signIn(provider) {
    if (matchMedia('(pointer: coarse)').matches) return goSignIn(provider);
    const win = window.open('', 'nk_signin', 'width=520,height=680');      // opened inside the click so it is not blocked
    if (!win) return draw('Your browser blocked the sign-in window. Allow pop-ups for this site and press the button again.');
    draw('Finish signing in in the window that opened. If you closed it, press the button again.');
    pb.collection('users').authWithOAuth2({ provider, urlCallback: url => { win.location.href = url; } })
      .then(() => { win.close(); draw('Signed in.'); return serial(() => pull(true)); })
      .catch(e => { win.close(); draw(failed(e)); });
  }

  const flush = keepalive => serial(() => push(keepalive));

  async function signOut() {
    const uid = me(); if (!uid) return;
    users.save();
    const uploaded = await flush() && !users.account(uid)?.dirty;
    pb.authStore.clear(); recId = null;
    const text = uploaded ? 'Signed out.' : 'Signed out. Some progress has not reached the server, so it stays in this browser until you sign in again.';
    note(text); if (uploaded) users.detach(uid, false); else users.leave(uid);
    draw(text);
  }

  function remove() {
    if (!armed) { armed = true; return draw('Press Delete account again to erase your account and online save. This cannot be undone.'); }
    armed = false;
    serial(async () => {
      const uid = me(); if (!uid) return;
      await pb.collection('users').delete(uid);
      pb.authStore.clear(); recId = null; users.detach(uid, true);
      draw('Account deleted. Your progress stays on this device.');
    });
  }

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const button = (textContent, onclick, id) => el('button', { type: 'button', textContent, onclick, ...(id && { id }) });
  const panel = el('div', { id: 'accountPanel' });
  host.insertBefore(panel, before);

  function draw(text = message) {
    message = text; changed?.(message, me() && displayName());
    const uid = me(), mine = uid && users.account(uid);
    const row = el('div', {}, el('label', { textContent: 'ACCOUNT' }));
    if (uid) {
      row.append(el('span', { textContent: `Signed in as ${displayName()} ` }));
      if (mine && !mine.chosen) row.append(button(`Play as ${mine.name}`, () => serial(() => pull(true)), 'aPlay'));
      row.append(button('Sign out', signOut, 'aOut'), button('Delete account', remove, 'aDelete'));
    } else if (providers.length) row.append(...providers.map(p => button(`Continue with ${p.displayName}`, () => signIn(p.name), 'a_' + p.name)));
    else row.append(el('span', { textContent: 'Sign-in is not available right now.' }));
    if (!uid && providers.length) row.append(el('small', { textContent: ' New here? The same button makes your account.' }));
    row.append(' ', el('a', { href: 'privacy.html', target: '_blank', textContent: 'Privacy' }));
    panel.replaceChildren(row, el('small', { id: 'aMsg', textContent: message }));
  }

  users.signedIn(me());
  pb.authStore.onChange(() => users.signedIn(me()));
  draw();
  // asked again while there are none: the server may have been out of reach when the page loaded
  const findProviders = () => { if (!providers.length) pb.collection('users').listAuthMethods().then(m => { providers = m.oauth2.providers; draw(); }, () => draw(OFFLINE)); };
  findProviders();
  addEventListener('online', findProviders);
  const back = returned();
  if (back) serial(() => finish(back)); else serial(() => pull(false)).then(() => draw());
  setInterval(() => { findProviders(); flush(); }, 20000);
  addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush(true);
    else if (Date.now() - pulled > 10000) serial(() => pull(false));      // coming back: another device may have played
  });

  return { flush, pull: () => serial(() => pull(false)), show: () => { armed = false; draw(''); findProviders(); } };
}
