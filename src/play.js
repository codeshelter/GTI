/* How the game is played: a free mouse, drag to look, scroll to zoom right into the character's eyes, a camera that can be locked behind the character, small signs
   that float over whatever can be used, a bar of numbered buttons, and a few first steps for new players. The game itself stays in game.js. */
const $ = id => document.getElementById(id), { min, max, abs, hypot } = Math;
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage is optional */ } } };
const NEAR = 0.3, FAR = 3.2;      // times the normal distance; closer than NEAR is first person

/* env: { canvas, keys, playing(), driving(), look(dx, dy), touch, press(code), menu() } */
export function createPlay(env) {
  const { canvas, touch } = env, P = { zoom: 1, first: false, lock: store.get('nk_lock') === '1' }; let ours = false, drag = null, hadLock = false;
  P.scale = () => env.driving() ? max(0.6, P.zoom || NEAR) : P.first ? 0 : P.zoom;      // in a vehicle the camera stays outside
  P.turns = () => (P.first || P.lock) && !env.driving();      // the character faces where the camera looks
  const holds = () => env.playing() && !touch.on && !touch.phone && P.turns();
  P.pointer = () => {      // the mouse pointer disappears only in first person and with the camera locked
    const want = holds(), has = document.pointerLockElement === canvas;
    if (want && !has) try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* dragging still works */ }
    else if (!want && has) { ours = true; document.exitPointerLock(); }
  };
  P.by = f => {      // f > 1 comes closer
    const z = P.first ? NEAR * 0.9 : P.zoom, n = min(FAR, z / f), was = P.first; P.first = n < NEAR && !env.driving(); P.zoom = P.first ? NEAR * 0.9 : max(NEAR, n); if (was !== P.first) P.pointer();
  };
  P.setLock = on => { P.lock = on; store.set('nk_lock', on ? '1' : '0'); P.pointer(); };
  P.reset = () => { P.zoom = 1; P.first = false; };

  /* the mouse: hold a button and drag to look; the wheel zooms */
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || !env.playing()) return; if (holds()) P.pointer();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* already lifted */ } document.body.classList.add('looking');
  });
  canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || document.pointerLockElement) return; env.look(e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; });
  const drop = () => { drag = null; document.body.classList.remove('looking'); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, drop); window.addEventListener('blur', drop);
  document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas && env.playing()) env.look(e.movementX, e.movementY); });
  document.addEventListener('pointerlockchange', () => {      // the browser takes the pointer back when Esc is pressed: that means the menu
    if (document.pointerLockElement) { hadLock = true; return; } if (hadLock && !ours && env.playing()) env.menu(); hadLock = ours = false;
  });
  P.dragging = () => !!drag || document.pointerLockElement === canvas;
  P.wheel = dy => P.by(dy < 0 ? 1.16 : 1 / 1.16);

  /* signs over the things that can be used */
  const signs = [0, 1].map(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sign hud'; b.hidden = true; b.innerHTML = '<kbd></kbd><span><small></small><b></b></span>'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); }); b.addEventListener('click', () => { if (P.shown[k]) env.press(P.shown[k].code); b.blur(); }); document.body.appendChild(b); return b; });
  P.shown = [];
  P.offer = list => {      // [{ code, key, name, act, x, y, z }], at most two
    P.shown = list; signs.forEach((b, k) => { const s = list[k]; b.hidden = !s; if (!s) return; const [kb, w] = b.children, t = touch.on ? '☝' : s.key; if (kb.textContent !== t) kb.textContent = t; if (w.firstChild.textContent !== s.name) w.firstChild.textContent = s.name; if (w.lastChild.textContent !== s.act) w.lastChild.textContent = s.act; });
  };
  P.place = project => { let last = null; P.shown.forEach((s, k) => {      // keeps each sign over its thing, inside the picture, and off the other sign
    const b = signs[k], v = project(s.x, s.y, s.z), W = innerWidth, H = innerHeight, small = touch.on || touch.phone, w = b.offsetWidth / 2 || 70, h = b.offsetHeight || 44; let x = v.z < 1 ? (v.x * 0.5 + 0.5) * W : W / 2, y = v.z < 1 ? (0.5 - v.y * 0.5) * H : H * 0.7;
    x = min(W - w - (small ? 150 : 20), max(w + (small ? 20 : 20), x)); y = min(H - h - (small ? 60 : 130), max(small ? 100 : 90, y)); if (last && abs(last.x - x) < last.w + w + 8 && abs(last.y - y) < h + 8) y = last.y + h + 8; last = { x, y, w }; b.style.transform = `translate(${Math.round(x - w)}px,${Math.round(y - h / 2)}px)`; }); };

  /* the numbered bar, for the mouse and the number keys; on a phone the same things sit behind the ☰ button */
  const bar = $('bar'), slots = [...bar.querySelectorAll('button')];
  for (const b of slots) b.addEventListener('click', () => { b.blur(); env.press(b.dataset.key); });
  P.slot = n => { const b = slots.find(b => b.dataset.n === String(n)); if (b) env.press(b.dataset.key); return !!b; };
  P.lit = o => { for (const b of slots) if (b.dataset.key in o) b.setAttribute('aria-pressed', !!o[b.dataset.key]); };

  /* first steps: one short line at a time, gone as soon as it is done, and never shown again */
  const hint = $('hint'), STEPS = [
    ['walk', 'W A S D', 'to walk', 'Left thumb', 'drag to walk'], ['look', 'Drag the mouse', 'to look around, scroll to zoom', 'Right thumb', 'drag to look, pinch to zoom'],
    ['jump', 'Space', 'to jump', 'JUMP', 'the big round button'], ['use', 'E', 'next to a vehicle or a person', 'Tap a sign', 'next to a vehicle or a person'], ['go', 'Blue light', 'follow it for your first job', 'Blue light', 'follow it for your first job']];
  let at = -1, t = 0, from = null;
  const say = () => { const s = STEPS[at], k = touch.on ? 3 : 1; hint.hidden = !s; if (s) { hint.firstElementChild.textContent = s[k]; hint.lastElementChild.textContent = s[k + 1]; } else store.set('nk_steps', '1'); };
  P.teach = isNew => { if (isNew && store.get('nk_steps') !== '1') { at = 0; t = 0; from = null; say(); } };
  P.learn = (dt, now) => {      // now: { x, z, yaw, zoom, air, used }
    if (at < 0 || at >= STEPS.length) return; t += dt; from ||= { ...now }; const s = STEPS[at][0];
    const done = s === 'walk' ? hypot(now.x - from.x, now.z - from.z) > 3 : s === 'look' ? abs(now.yaw - from.yaw) > 0.5 || abs(now.zoom - from.zoom) > 0.2 : s === 'jump' ? now.air : s === 'use' ? now.used : t > 8;
    if (t > 0.8 && (done || t > 25)) { at++; t = 0; from = null; say(); }
  };
  P.steps = () => at;
  return P;
}
