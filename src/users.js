/* Player profiles and saved progress, kept in this browser (localStorage).
 * The game hands over `collect()` (a plain object describing progress, or null when now is a bad moment) and `apply(save)`.
 * A save code is the same data as text, so it can be moved to another device. The PIN only keeps friends out of a
 * shared computer: anyone with access to the browser's storage can still read the data. */

const KEY = 'nk_users', MAX = 8, CODE = 'NK1.';

const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const cleanName = s => String(s == null ? '' : s).replace(/[\u0000-\u001f<>&"'`\\]/g, '').trim().slice(0, 20);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const toCode = o => CODE + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))));
const fromCode = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.trim().slice(CODE.length)), c => c.charCodeAt(0))));

// Saves can arrive as pasted text, so keep only known fields with sane values.
export function sanitize(v) {
  const out = {}; if (!v || typeof v !== 'object') return out;
  const num = (k, min, max, int) => { const n = v[k]; if (typeof n === 'number' && Number.isFinite(n)) out[k] = Math.min(max, Math.max(min, int ? Math.round(n) : n)); };
  num('cash', 0, 1e12, true); num('jobs', 0, 1e6, true); num('rep', 0, 1e6, true); num('amb', 0, 1e6, true); num('anger', 0, 100); num('tax', 0.01, 1);
  num('taxPaid', 0, 1e12, true); num('unrest', 0, 1e6, true); num('time', 0, 24); num('hp', 1, 1000); num('wanted', 0, 5, true); num('rimba', 0, 1e5, true); num('played', 0, 1e9);
  for (const k of ['autoRun', 'hq']) if (typeof v[k] === 'boolean') out[k] = v[k];
  if (Array.isArray(v.tokens)) out.tokens = [...new Set(v.tokens.filter(i => Number.isInteger(i) && i >= 0 && i < 100))];
  for (const k of ['skill', 'camps', 'alam']) if (v[k] && typeof v[k] === 'object') { out[k] = {}; for (const [n, x] of Object.entries(v[k]).slice(0, 60)) if (/^[a-z_]{1,20}$/i.test(n) && n !== '__proto__' && Number.isFinite(x)) out[k][n] = Math.min(1e5, Math.max(0, Math.round(x))); }
  if (Array.isArray(v.pos) && v.pos.length === 3 && v.pos.every(Number.isFinite) && Math.hypot(v.pos[0], v.pos[1] - 600) < 3200) out.pos = v.pos.slice();
  if (typeof v.who === 'string' && /^[a-z]{1,12}$/.test(v.who)) out.who = v.who; num('top', 0, 0xffffff, true); num('low', 0, 0xffffff, true);
  if (typeof v.veh === 'string' && /^[a-z]{0,16}$/.test(v.veh)) out.veh = v.veh;
  return out;
}

export function createUsers({ collect, apply, describe, changed }) {
  let memory = { v: 1, last: null, list: [] }, persistent = true, active = null, selected = null, clock = 0, savedAt = 0, pending = null;
  const unlocked = new Set();
  let owner = null, mine = 0;      // signed-in account id; write count of the running player as this tab last saw it
  try { const id = sessionStorage.getItem('nk_unlock'); if (id) unlocked.add(id); sessionStorage.removeItem('nk_unlock'); } catch (e) { /* ask for the PIN again */ }

  function read() {
    if (!persistent) return memory;
    try {
      const raw = localStorage.getItem(KEY); if (!raw) return memory;
      try { const d = JSON.parse(raw); if (d && Array.isArray(d.list)) return memory = d; } catch (e) { /* damaged: set it aside below */ }
      localStorage.setItem(KEY + '_damaged', raw); localStorage.removeItem(KEY); return memory = { v: 1, last: null, list: [] };
    } catch (e) { persistent = false; return memory; }
  }
  function write(d) {
    memory = d; if (!persistent) return false;
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { persistent = false; return false; }
  }
  const find = id => read().list.find(p => p.id === id);
  const freeName = (d, name) => { let base = cleanName(name) || 'Pemain', n = base, k = 2; while (d.list.some(p => p.name === n)) n = base.slice(0, 17) + ' ' + k++; return n; };
  const locked = p => !!(p && p.pin && !unlocked.has(p.id));
  const away = p => !!(p && p.acct && p.acct !== owner);      // an account's player is only for whoever is signed in to it
  const signInFirst = p => `Sign in to play ${p.name}.`;

  function create(name, pin, save) {
    const d = read(); if (d.list.filter(q => !q.acct).length >= MAX) return null;
    const p = { id: newId(), name: freeName(d, name), pin: '', save: save || {}, at: 0 };
    if (pin) { p.pin = hash(pin + p.id); unlocked.add(p.id); }
    if (!d.list.length && !save) {      // skills bought before profiles existed belong to the first player
      try { const s = JSON.parse(localStorage.getItem('nk_skills') || 'null'); if (s) p.save = sanitize({ skill: s }); } catch (e) { /* nothing to carry over */ }
    }
    d.list.push(p); d.last = p.id; write(d); return p;
  }

  // called once, when play is first pressed: returns the player's name, or null if a PIN is still needed
  function enter() {
    if (active) return find(active)?.name || '';
    const p = current() || create('Pemain', '');
    if (!p) return '';
    if (locked(p)) { selected = p.id; draw(`Type the PIN for ${p.name}, then press play.`); ui.pinIn.focus(); return null; }
    const d = read();      // read after create(), or writing it back would drop the new player
    active = selected = p.id; mine = p.n || 0; d.last = p.id; write(d);
    apply(sanitize(pending && (pending.id === p.id || !persistent) ? pending.save : p.save)); pending = null;      // a copy carried over a reload is only for its own player
    save(); draw();
    return p.name;
  }

  function save() {
    if (!active) return false;
    const data = collect(); if (!data) return false;
    const d = read(), p = d.list.find(q => q.id === active);
    if (!p || (p.n || 0) > mine) return behind();      // another tab, or the server, has moved this player on
    if (p.acct && JSON.stringify(data) !== JSON.stringify(p.save)) p.dirty = true;      // not yet on the server
    p.save = data; p.at = Date.now(); p.n = ++mine; savedAt = p.at; return write(d);
  }
  // never save an old game over newer progress: load the newer one, once this tab is being looked at
  function behind() { if (document.visibilityState === 'visible') { active = null; location.reload(); } return false; }
  function tick(dt) { clock += dt; if (clock > 4) { clock = 0; save(); } }

  function switchTo(p) {
    if (away(p)) return draw(signInFirst(p));
    if (!active) { selected = p.id; const d = read(); d.last = p.id; write(d); draw(); return; }
    if (p.id === active) return draw();
    save();
    if (!persistent) return draw('Saves are off in this browser: copy your save code, then reload the page to change player.');
    const d = read(); d.last = p.id; write(d); active = null;      // stop saving into the old profile
    try { if (unlocked.has(p.id)) sessionStorage.setItem('nk_unlock', p.id); } catch (e) { /* ask for the PIN again */ }
    draw(`Loading ${p.name}…`); setTimeout(() => draw(`Reload this page to continue as ${p.name}.`), 2500); location.reload();
  }

  /* ---- signed-in accounts: each keeps a copy of its server save here, as one more profile ---- */
  const byAccount = (d, uid) => d.list.find(q => q.acct === uid);
  function account(uid) {
    const p = byAccount(read(), uid);
    return p ? { name: p.name, save: p.save, tag: p.tag, rev: p.rev || 0, at: p.at, dirty: !!p.dirty, chosen: (active || current()?.id) === p.id } : null;
  }
  const guest = () => { const p = current(); return p && !p.acct && !locked(p) ? p.save : null; };      // progress a new account may take along
  // `save` replaces the local copy (null keeps it); `activate` also makes it the current player
  function link(uid, name, save, rev, activate) {
    const d = read(); let p = byAccount(d, uid);
    if (!p) { p = { id: newId(), name: freeName(d, name), pin: '', save: {}, at: 0, acct: uid, tag: newId() }; d.list.push(p); }      // one tag per browser, made before two tabs can each invent one
    const stale = !!save && active === p.id;
    if (stale) active = null;      // the running game holds the old copy: stop it saving before the reload
    if (save) { p.save = sanitize(save); p.dirty = false; p.at = Date.now(); p.n = (p.n || 0) + 1; }
    p.rev = rev;
    if (stale) d.last = p.id;
    write(d);
    if (stale) { if (persistent) location.reload(); else draw('Reload this page to load your newer progress.'); }
    else if (activate) switchTo(p); else draw();
  }
  const signedIn = uid => { owner = uid || null; draw(); };
  // uploads carry this browser's tag, so it knows its own copy again even when the server's reply was lost
  const tag = uid => { const d = read(), p = byAccount(d, uid); if (p && !p.tag) { p.tag = newId(); write(d); } return p?.tag; };
  // leave an account's player that must stay in this browser: the next person starts somewhere else
  const leave = uid => { if (active && find(active)?.acct === uid) { save(); active = null; location.reload(); } };
  function synced(uid, rev, at) { const d = read(), p = byAccount(d, uid); if (!p) return; p.rev = rev; if (p.at === at) p.dirty = false; write(d); }
  // `keep` turns the profile into an ordinary one on this device; otherwise the local copy goes away
  function detach(uid, keep) {
    const d = read(), p = byAccount(d, uid); if (!p) return;
    if (keep) { delete p.acct; delete p.rev; delete p.dirty; write(d); return draw(); }
    const running = active === p.id; if (running) active = null;
    d.list = d.list.filter(q => q !== p); if (d.last === p.id) d.last = d.list[0]?.id || null;
    if (selected === p.id) selected = null;
    write(d); if (running) location.reload(); else draw();
  }

  /* ---- panel on the title / pause screen ---- */
  const ui = {};
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const button = (text, onclick) => el('button', { type: 'button', textContent: text, onclick });
  const current = () => { const p = find(selected || active || read().last) || read().list[0]; return away(p) && p.id !== active ? read().list.find(q => !q.acct) : p; };
  let armed = null;
  function guard(p) {      // true when the PIN box must still be filled in
    if (!p) { draw('Make a player first.'); return true; }
    if (locked(p)) { draw(`Type the PIN for ${p.name} first.`); ui.pinIn.focus(); return true; }
    return false;
  }
  const readPin = () => { const v = ui.newPin.value.trim(); if (v && !/^\d{4}$/.test(v)) { draw('A PIN is 4 digits.'); return null; } return v; };

  function mount(host, before) {
    ui.sel = el('select', { id: 'uSel', onchange: () => { armed = null; const p = find(ui.sel.value); if (away(p) && p.id !== active) return draw(signInFirst(p)); selected = p.id; if (locked(p)) { draw(`Type the PIN for ${p.name}.`); ui.pinIn.focus(); } else switchTo(p); } });
    ui.pinIn = el('input', { id: 'uPin', type: 'password', inputMode: 'numeric', maxLength: 4, placeholder: 'PIN', autocomplete: 'off', oninput: () => { const p = current(); if (ui.pinIn.value.length === 4 && p) { if (hash(ui.pinIn.value + p.id) === p.pin) { unlocked.add(p.id); ui.pinIn.value = ''; switchTo(p); } else { ui.pinIn.value = ''; draw('Wrong PIN.'); ui.pinIn.focus(); } } } });
    ui.name = el('input', { id: 'uName', maxLength: 20, placeholder: 'Player name', autocomplete: 'off' });
    ui.newPin = el('input', { id: 'uNewPin', type: 'password', inputMode: 'numeric', maxLength: 4, placeholder: 'PIN (optional)', autocomplete: 'off' });
    ui.code = el('textarea', { id: 'uCode', rows: 3, hidden: true, spellcheck: false });
    ui.load = button('Load this code', () => {
      let o; try { if (!ui.code.value.trim().startsWith(CODE)) throw 0; o = fromCode(ui.code.value); } catch (e) { return draw('That is not a complete Nusa Kirana save code.'); }
      if (active && !persistent) return draw('Reload the page, then load the code before pressing play.');
      const p = create(o && o.n, '', sanitize(o && o.s)); if (!p) return draw(`Only ${MAX} players fit. Delete one first.`);
      ui.code.hidden = ui.load.hidden = true; ui.code.value = ''; switchTo(p);
    });
    ui.load.hidden = true; ui.load.id = 'uLoad';
    ui.msg = el('small', { id: 'uMsg' }); ui.info = el('small', { id: 'uInfo' });
    ui.panel = el('div', { id: 'userPanel' },
      el('div', {}, el('label', { textContent: 'PLAYER ' }), ui.sel, ui.pinIn), ui.info,
      el('div', {}, ui.name, ui.newPin,
        button('New player', () => { const pin = readPin(); if (pin === null) return; const p = create(ui.name.value, pin); if (!p) return draw(`Only ${MAX} players fit. Delete one first.`); ui.name.value = ui.newPin.value = ''; switchTo(p); }),
        button('Rename', () => { const p = current(), n = cleanName(ui.name.value); if (guard(p)) return; if (!n) return draw('Type the new name in the box first.'); const d = read(); if (d.list.some(q => q.id !== p.id && q.name === n)) return draw('Another player already has that name.'); d.list.find(q => q.id === p.id).name = n; write(d); ui.name.value = ''; draw(); })),
      el('div', {},
        button('Copy save code', () => { const p = current(); if (guard(p)) return; if (p.id === active) save(); const q = find(p.id); ui.code.value = toCode({ n: q.name, s: q.save }); ui.code.hidden = false; ui.load.hidden = true; ui.code.select();
          const manual = () => draw('Select the code above and copy it.'); try { navigator.clipboard.writeText(ui.code.value).then(() => draw('Copied. Paste it into "Load a code" on another device.'), manual); } catch (e) { manual(); } }),
        button('Load a code', () => { ui.code.value = ''; ui.code.placeholder = 'Paste a save code here'; ui.code.hidden = ui.load.hidden = false; ui.code.focus(); draw(); }),
        button('Delete', () => { const p = current(); if (guard(p)) return; if (p.id === active) return draw('Switch to another player before deleting this one.'); if (armed !== p.id) { armed = p.id; return draw(`Press Delete again to erase ${p.name} and their progress.`); }
          const d = read(); d.list = d.list.filter(q => q.id !== p.id); if (d.last === p.id) d.last = active || d.list[0]?.id || null; write(d); armed = null; selected = active; draw(`${p.name} deleted.`); })),
      ui.code, ui.load, ui.msg);
    host.insertBefore(ui.panel, before); draw();
  }

  function draw(message = '') {
    if (!ui.panel) return;
    const d = read(), p = current();
    changed?.(p ? { name: p.name, info: locked(p) ? 'Locked with a PIN.' : describe(sanitize(p.save)) } : null);
    ui.sel.replaceChildren(...d.list.map(q => el('option', { value: q.id, textContent: (q.pin || away(q) ? '🔒 ' : '') + q.name, selected: p && q.id === p.id })));
    if (!p) ui.sel.append(el('option', { textContent: 'Pemain (new)', selected: true }));
    ui.pinIn.hidden = !locked(p);
    ui.info.textContent = !p ? 'Press play to start, or make a player with your name.' : locked(p) ? 'Locked with a PIN.' : (describe(sanitize(p.save)) + (p.id === active && savedAt ? ' · saved ' + new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''));
    ui.msg.textContent = message || (persistent ? (p?.acct ? 'Progress saves by itself, here and in your account.' : 'Progress saves by itself, in this browser only.') : 'This browser will not keep saves: copy your save code before closing.');
  }

  const flush = () => save();
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  // the pause screen always opens on the player who is playing
  const show = () => { if (active) selected = active; armed = null; if (ui.code) { ui.code.hidden = ui.load.hidden = true; ui.pinIn.value = ''; } draw(); };

  const returned = () => { const p = active && find(active); if (active && !document.hidden && (!p || (p.n || 0) > mine)) behind(); };
  document.addEventListener('visibilitychange', returned);

  return { mount, enter, save, tick, show, signedIn, tag, leave, account, guest, link, synced, detach, restore: c => { pending = c; }, get name() { return active ? find(active)?.name : null; }, get active() { return active; } };
}
