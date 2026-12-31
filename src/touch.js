/* On-screen buttons for phones and tablets. A button presses the same key as the keyboard, so every action has one path;
   only the joystick (smooth steering) and dragging to look around go straight to the game. */
const KEY = 'nk_touch', $ = id => document.getElementById(id);
const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const media = q => !!window.matchMedia && window.matchMedia(q).matches;

export function createTouch({ stick, look, zoom, map, pause, settings, places, travel }) {
  const phone = media('(pointer: coarse)'), able = phone || media('(any-pointer: coarse)');      // a phone or tablet; anything with a touch screen
  const layer = $('touch'), base = $('tStick'), knob = base.firstElementChild, mapUI = $('tMap'), held = new Map(), body = document.body.classList;
  const T = { phone, on: false }, saved = read();
  let kind = '', mode = {}, thumb = null, eye = null, two = null;      // two: a second finger, to pinch

  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
  const release = id => { const h = held.get(id); if (h) { held.delete(id); h.b.classList.remove('down'); send('keyup', h.code); } };
  const centre = () => { thumb = null; stick.x = stick.y = 0; knob.style.transform = ''; base.style.left = base.style.top = ''; base.classList.remove('live'); };
  const letGo = () => { for (const id of [...held.keys()]) release(id); centre(); eye = two = null; };

  /* buttons that stand for a key */
  for (const b of layer.querySelectorAll('.tb')) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } b.classList.add('down'); held.set(e.pointerId, { b, code: b.dataset.key }); send('keydown', b.dataset.key); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => release(e.pointerId));
  }
  const tap = (b, f) => { b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', f); };
  for (const b of layer.querySelectorAll('.tkey')) tap(b, () => { send('keydown', b.dataset.key); send('keyup', b.dataset.key); });      // these open a panel: wait for the finger to lift, or it would also press what appears under it
  tap($('tPause'), pause); tap($('tSet'), settings); tap($('tOnOff'), () => set(!T.on));
  /* everything that is not needed while driving sits behind one small button */
  const panel = $('tPanel'), more = $('tMore'), fold = open => { panel.hidden = !open; more.setAttribute('aria-expanded', open); };
  tap(more, () => fold(panel.hidden)); panel.addEventListener('pointerdown', e => e.stopPropagation()); panel.addEventListener('click', e => { if (e.target !== panel) fold(false); });
  $('map').addEventListener('click', () => { if (T.on) { send('keydown', 'KeyP'); send('keyup', 'KeyP'); } });
  const root = document.documentElement; $('tFull').hidden = !able || !document.fullscreenEnabled;      // only where the page it is shown in allows it
  $('tFull').addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await root.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } } catch (e) { /* the browser may refuse; the game goes on */ } });
  document.addEventListener('fullscreenchange', () => { $('tFull').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });

  /* left thumb: a joystick that appears where the thumb lands. Anywhere else: drag to look around, two fingers to zoom. */
  const R = 46;
  layer.addEventListener('pointerdown', e => {
    if (!panel.hidden) fold(false); if (!T.on) return; e.preventDefault(); try { layer.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ }
    if (!thumb && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.35) { thumb = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = e.clientX - 60 + 'px'; base.style.top = e.clientY - 60 + 'px'; base.classList.add('live'); }
    else if (!eye) eye = { id: e.pointerId, x: e.clientX, y: e.clientY }; else if (!two) two = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  layer.addEventListener('pointermove', e => {
    if (thumb && e.pointerId === thumb.id) {
      let x = (e.clientX - thumb.x) / R, y = (thumb.y - e.clientY) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      knob.style.transform = `translate(${x * R}px,${-y * R}px)`; const still = l < 0.18; stick.x = still ? 0 : x; stick.y = still ? 0 : y;
    } else if (eye && two && (e.pointerId === eye.id || e.pointerId === two.id)) { const gap = () => Math.hypot(eye.x - two.x, eye.y - two.y), d = gap(), f = e.pointerId === eye.id ? eye : two; f.x = e.clientX; f.y = e.clientY; if (d > 20 && gap() > 20) zoom(gap() / d);
    } else if (eye && e.pointerId === eye.id) { look(e.clientX - eye.x, e.clientY - eye.y); eye.x = e.clientX; eye.y = e.clientY; }
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) layer.addEventListener(t, e => { if (thumb && e.pointerId === thumb.id) centre(); if (two && e.pointerId === two.id) two = null; if (eye && e.pointerId === eye.id) { eye = two; two = null; } });
  for (const o of [layer, mapUI]) o.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', letGo);

  /* the world map: one finger moves it, two fingers zoom */
  const fingers = new Map(), spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  mapUI.addEventListener('pointerdown', e => { if (e.target === mapUI) { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { mapUI.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } } });
  mapUI.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    if (fingers.size === 2) { const d = spread(); f.x = e.clientX; f.y = e.clientY; if (d > 10) map.zoom(spread() / d); } else { map.pan(e.clientX - f.x, e.clientY - f.y); f.x = e.clientX; f.y = e.clientY; }
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) mapUI.addEventListener(t, e => fingers.delete(e.pointerId));
  $('tMapClose').addEventListener('click', () => map.close()); $('tMapMe').addEventListener('click', () => map.me());
  $('tMapIn').addEventListener('click', () => map.zoom(1.4)); $('tMapOut').addEventListener('click', () => map.zoom(1 / 1.4));
  places.forEach((name, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => travel(i)); $('tTravel').appendChild(b); });
  $('job').addEventListener('click', () => { if (T.on || phone) $('job').classList.toggle('open'); });      // tap the mission text to read all of it

  /* the switch: in the menu, under How to play, and on the screen while playing */
  function set(on, keep = true) {
    T.on = on; letGo(); body.toggle('touch', on); body.toggle('phone', on || phone);
    for (const b of document.querySelectorAll('.tSwitch')) { b.textContent = 'Phone buttons: ' + (on ? 'ON' : 'OFF'); b.setAttribute('aria-pressed', on); }
    $('tOnOff').textContent = on ? 'Hide buttons' : 'Show buttons';
    if (keep) try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* storage is optional */ }
    if (on && document.pointerLockElement) document.exitPointerLock();
  }
  T.set = set;
  for (const b of document.querySelectorAll('.tSwitch')) b.addEventListener('click', () => set(!T.on));
  $('tHome').hidden = !able;

  /* which buttons make sense right now, and what they are called */
  const NAME = { foot: { KeyF: 'GET IN', KeyE: 'USE' }, car: { KeyF: 'GET OUT', KeyE: 'USE', Space: 'DRIFT', KeyW: 'GAS', KeyS: 'BRAKE', KeyH: 'HORN' }, air: { KeyF: 'GET OUT', KeyE: 'USE', Space: 'UP', KeyC: 'DOWN', KeyW: 'FORWARD', KeyS: 'BACK' } };
  const name = code => ({ KeyU: 'SKILLS', KeyP: 'MAP', KeyR: 'RADIO' })[code] || (mode.names || {})[code] || (NAME[mode.kind] || {})[code] || code;
  T.update = m => {      // m = { kind: foot | car | air, show: {code: bool}, names: {code: text}, run, menu, map }
    mode = m; if (m.kind !== kind) { letGo(); kind = m.kind; layer.dataset.kind = kind; }
    if (m.menu || m.map) { if (held.size || thumb || eye) letGo(); if (!panel.hidden) fold(false); }
    mapUI.style.display = T.on && m.map ? 'block' : 'none';
    if (!T.on) return;
    for (const b of layer.querySelectorAll('.tb')) { const k = b.dataset.key, off = m.show[k] === false; if (b.hidden !== off) b.hidden = off; const t = k === 'KeyX' ? 'RUN' : name(k); if (b.textContent !== t) b.textContent = t; if (k === 'KeyX') b.classList.toggle('lit', m.run); }
  };
  /* "Press F" means nothing on a phone: name the button instead */
  T.words = html => !T.on ? html : html.includes('<b>W') ? '' : html.replace(/Press <b>/g, 'Tap <b>').replace(/<b>(F|E|C|U|P|R|Space)<\/b>/g, (m, k) => `<b>${name(k === 'Space' ? k : 'Key' + k)}</b>`);
  set(saved === null ? phone : saved === '1', false);
  return T;
}
