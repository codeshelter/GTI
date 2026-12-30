// The sample page: real places in the game, with a switch for each graphics part.
export function start({ composer, THREE, fx, state, player, camera, renderer, sky, stars, roadC, perf }) {
  const $ = id => document.getElementById(id), set = fx.set, names = ['pbr', 'bloom', 'air', 'grade'];
  const c = roadC;
  // each place: where the camera drifts from and to, and what it looks at
  const PLACES = {
    street: { from: [c(6) - 14, 2.0, c(4) - 3.5], to: [c(5) + 22, 2.6, c(4) - 3.5], look: [c(3), 13, c(4) + 34] },
    shops: { from: [c(6) + 5, 2.0, c(2) - 30], to: [c(6) + 5, 2.4, c(2) - 6], look: [c(6) - 7, 5.5, c(2) + 34] },
    park: { from: [c(5) - 13, 2.4, c(4) + 16], to: [c(5) - 20, 3.6, c(4) + 12], look: [c(4) - 6, 13, c(4) + 52] },
    sky: { from: [c(2) - 30, 58, c(2) - 60], to: [c(2) + 10, 66, c(2) - 80], look: [c(5), 18, c(5)] },
  };
  const TIMES = { morning: 7.1, noon: 11.5, dusk: 17.1, night: 20.5 };
  let place = 'park', time = 'dusk', t = 0, yaw = 0, pitch = 0, holding = false, frozen = false;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), look = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  state.paused = false; state.started = false; perf.done = true; player.mesh.g.visible = false; state.tax = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function go() { const p = PLACES[place]; player.x = p.from[0] * 0.5 + p.look[0] * 0.5; player.z = p.from[2] * 0.6 + p.look[2] * 0.4; player.y = 0.2; t = 0; yaw = pitch = 0; }
  window.__demo = dt => {
    if (!still && !frozen) t += dt; const p = PLACES[place], k = 0.5 - 0.5 * Math.cos(t * 0.11);
    player.hp = 100; player.vy = 0; state.wanted = 0; state.time = TIMES[time]; state.taxT = state.newsT = 999;
    camera.position.lerpVectors(a.set(...p.from), b.set(...p.to), k); camera.lookAt(look.set(...p.look));
    e.setFromQuaternion(camera.quaternion); e.y += yaw; e.x = Math.max(-1.2, Math.min(1.2, e.x + pitch)); camera.quaternion.setFromEuler(e);
    if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(); sky.position.copy(camera.position); stars.position.copy(camera.position);
  };
  // resolution: phones get fewer pixels and air samples
  const touch = matchMedia('(pointer: coarse)').matches, top = Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.5); let pr = top, slow = 0;
  const size = () => { renderer.setPixelRatio(pr); renderer.setSize(window.innerWidth, window.innerHeight); fx.setSize(window.innerWidth, window.innerHeight, pr); composer.setPixelRatio(pr); composer.setSize(window.innerWidth, window.innerHeight); }; size(); addEventListener('resize', size); if (touch) fx.steps(16);
  const saved = {};
  function draw() {
    for (const n of names) { const el = $('t_' + n); el.setAttribute('aria-pressed', set[n]); }
    for (const x of document.querySelectorAll('[data-place]')) x.setAttribute('aria-pressed', x.dataset.place === place);
    for (const x of document.querySelectorAll('[data-time]')) x.setAttribute('aria-pressed', x.dataset.time === time);
    $('which').textContent = names.every(n => set[n]) ? 'New look' : names.some(n => set[n]) ? 'Partly new' : 'Today’s look';
  }
  const change = () => { fx.apply(); draw(); };
  for (const n of names) $('t_' + n).addEventListener('click', () => { set[n] = !set[n]; change(); });
  const hold = on => { if (on === holding) return; holding = on; for (const n of names) { if (on) { saved[n] = set[n]; set[n] = false; } else set[n] = saved[n]; } $('cmp').classList.toggle('on', on); change(); };
  $('cmp').addEventListener('pointerdown', ev => { ev.preventDefault(); $('cmp').setPointerCapture(ev.pointerId); hold(true); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) $('cmp').addEventListener(ev, () => hold(false));
  $('cmp').addEventListener('contextmenu', ev => ev.preventDefault());
  $('cmp').addEventListener('keydown', ev => { if (ev.code === 'Space' || ev.code === 'Enter') { ev.preventDefault(); hold(true); } }); $('cmp').addEventListener('keyup', () => hold(false));
  for (const x of document.querySelectorAll('[data-place]')) x.addEventListener('click', () => { place = x.dataset.place; go(); draw(); });
  for (const x of document.querySelectorAll('[data-time]')) x.addEventListener('click', () => { time = x.dataset.time; draw(); });
  const cvs = renderer.domElement; let drag = null; cvs.style.touchAction = 'none';
  cvs.addEventListener('pointerdown', ev => { drag = [ev.clientX, ev.clientY]; cvs.setPointerCapture(ev.pointerId); });
  cvs.addEventListener('pointermove', ev => { if (!drag) return; yaw += (ev.clientX - drag[0]) * 0.004; pitch += (ev.clientY - drag[1]) * 0.003; drag = [ev.clientX, ev.clientY]; });
  for (const ev of ['pointerup', 'pointercancel']) cvs.addEventListener(ev, () => { drag = null; });
  let n = 0, t0 = performance.now(); (function count() { requestAnimationFrame(count); n++; const now = performance.now(); if (now - t0 > 1000) { const f = Math.round(n * 1000 / (now - t0)); $('fps').textContent = f + (f === 1 ? ' frame/s' : ' frames/s') + (pr < top ? ' · reduced sharpness' : ''); slow = f < 24 && !frozen && !document.hidden && !holding ? slow + 1 : 0; if (slow > 3 && pr > 0.6) { slow = 0; pr *= 0.8; size(); } n = 0; t0 = now; } })();
  go(); draw(); $('load').remove();
  window.__demoCtl = { set: (o = {}) => { if (o.place) { place = o.place; go(); } if (o.time) time = o.time; if (o.fx !== undefined) for (const k of names) set[k] = o.fx === true || (Array.isArray(o.fx) && o.fx.includes(k)); if (o.t !== undefined) { t = o.t; frozen = true; } change(); }, PLACES };
}
