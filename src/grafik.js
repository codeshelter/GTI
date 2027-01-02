// Graphics options: one switch for every feature, ready-made sets, an Auto that turns things down one by one,
// a test that times each feature on this device, a limit and a counter for the pictures per second.
// The game reads grafik.v (the values now in use) and is told about changes through env.apply(v, before).

/* key, name, what it is, choices from light to full, how heavy it is by nature (0 light, 1 medium, 2 heavy) */
export const GROUPS = [
  ['PICTURE', [
    ['scale', 'Sharpness', 'How many dots are drawn. The strongest help when everything is slow.', null, 2],
    ['edge', 'Smooth edges', 'No stairs along roofs, poles and cables.', ['Off', 'On'], 1],
    ['view', 'View distance', 'How far you see before the haze begins.', ['Near', 'Medium', 'Far'], 1],
    ['fps', 'FPS limit', 'The most pictures per second. 30 keeps a phone or laptop cool.', ['30', '60', 'No limit'], 0]]],
  ['LIGHT AND EFFECTS', [
    ['shadow', 'Shadows', 'Shadows from the sun and the moon. Off leaves a soft spot under people and vehicles.', ['Off', 'Low', 'Medium', 'High'], 2],
    ['mirror', 'Reflections', 'The street mirrored in wet roads and water. Draws the street a second time.', ['Off', 'Low', 'High'], 2],
    ['ao', 'Corner shading', 'Soft dark corners where walls, ground and things meet.', ['Off', 'Low', 'High'], 2],
    ['glow', 'Glow', 'A soft shine around lamps, signs and the sun.', ['Off', 'On'], 1],
    ['film', 'Film look', 'Film colours, fine grain and darker corners of the picture.', ['Off', 'On'], 0],
    ['lamps', 'Lamp light at night', 'How many lamps near you really light up the street.', ['Off', 'Few', 'All'], 1]]],
  ['WORLD', [
    ['street', 'Detailed streets', 'The streets built again in full detail. Off shows the simple city.', ['Off', 'Light', 'Full'], 2],
    ['relief', 'Surface detail', 'Bumps, cracks and wear on walls, roads and roofs.', ['Low', 'High'], 1],
    ['trees', 'Trees', 'How far off trees keep their full shape.', ['Near', 'Medium', 'Far'], 1],
    ['grass', 'Grass and ferns', 'The plants that grow around your feet.', ['Off', 'Some', 'Full'], 0],
    ['things', 'Street objects', 'Stalls, poles, cables, signs, parked motorbikes.', ['Few', 'Some', 'All'], 1],
    ['weather', 'Rain and mist', 'Falling rain, ash and morning mist. The weather itself stays.', ['Off', 'Less', 'Full'], 0],
    ['puffs', 'Smoke and dust', 'Exhaust, dust, sparks and splashes.', ['Off', 'Less', 'Full'], 0]]],
  ['LIFE', [
    ['detail', 'People and vehicles', 'How near they show their finest shape. People always keep their real bodies.', ['Low', 'Medium', 'High'], 1],
    ['crowd', 'People on the street', 'How many people walk around.', ['Few', 'Some', 'Many'], 1],
    ['traffic', 'Traffic', 'How many vehicles drive around.', ['Few', 'Some', 'Many'], 1],
    ['animals', 'Animals', 'Birds, cats, goats and wild animals. A mission always brings its own.', ['Off', 'Some', 'All'], 0],
    ['wild', 'Street events', 'Snatchers, sound trucks, pythons and everything else that breaks out around you.', ['Off', 'Some', 'Many'], 0]]],
  ['SCREEN', [
    ['bright', 'Brightness', '', ['Darker', 'Normal', 'Brighter', 'Very bright'], 0],
    ['wide', 'Width of view', 'Wider shows more at once.', ['Normal', 'Wide', 'Very wide'], 0],
    ['shake', 'Camera shake', 'After a crash, an explosion or an earthquake.', ['Off', 'On'], 0],
    ['show', 'Show FPS', 'Pictures per second, at the top of the screen.', ['Off', 'On'], 0]]]];
const OPT = {}; for (const [, list] of GROUPS) for (const [key, name, hint, words, heavy] of list) OPT[key] = { key, name, hint, words, heavy };
const SCREEN = { fps: 2, bright: 1, wide: 0, shake: 1, show: 0 }, FPS = [30, 60, 0];      // what a ready-made set leaves alone
const NAME = { min: 'lowest', fast: 'fast', mid: 'balanced', high: 'high', own: 'custom' };
const SETS = {
  min: { scale: 0.65, edge: 0, view: 0, shadow: 0, mirror: 0, ao: 0, glow: 0, film: 0, lamps: 0, street: 0, relief: 0, trees: 0, grass: 0, things: 0, weather: 1, puffs: 1, detail: 0, crowd: 0, traffic: 0, animals: 1, wild: 1 },
  fast: { scale: 1, edge: 1, view: 1, shadow: 1, mirror: 0, ao: 0, glow: 0, film: 0, lamps: 1, street: 0, relief: 0, trees: 1, grass: 1, things: 1, weather: 1, puffs: 1, detail: 0, crowd: 1, traffic: 1, animals: 1, wild: 1 },
  mid: { scale: 1.25, edge: 1, view: 2, shadow: 2, mirror: 0, ao: 0, glow: 0, film: 0, lamps: 2, street: 1, relief: 1, trees: 2, grass: 2, things: 2, weather: 2, puffs: 2, detail: 1, crowd: 2, traffic: 2, animals: 2, wild: 2 },
  high: { scale: 1.5, edge: 1, view: 2, shadow: 3, mirror: 2, ao: 2, glow: 1, film: 1, lamps: 2, street: 2, relief: 1, trees: 2, grass: 2, things: 2, weather: 2, puffs: 2, detail: 2, crowd: 2, traffic: 2, animals: 2, wild: 2 } };
/* Auto starts fast: a smooth game comes before a rich picture, and who wants more chooses it. This goes next when the device still cannot keep up; each step only lowers */
const FIRST = 'fast', STEPS = [{ scale: 0.85, grass: 0 }, { trees: 0, things: 0, view: 0 }, { shadow: 0, scale: 0.75, crowd: 0, traffic: 0 }, 'min'];
/* how much the picture would miss it: the test gives up cheap looks for expensive ones last */
const WORTH = { scale: 5, shadow: 5, mirror: 2, ao: 2, glow: 1.5, film: 1, lamps: 2, street: 7, relief: 4, trees: 3, grass: 1.5, things: 4, view: 3, detail: 4, crowd: 4, traffic: 4 };

/** The glow smears bright dots over the picture. A dot that is not a number would be smeared too and leave the whole screen black, so the glow never takes one.
    The bits are looked at, because a graphics driver may leave out a test like x != x. */
export function safeGlow(pass) {
  const m = pass.materialHighPassFilter, line = 'vec4 texel = texture2D( tDiffuse, vUv );'; if (!m.fragmentShader.includes(line)) throw new Error('the glow step has changed');
  m.fragmentShader = m.fragmentShader.replace(line, line + ' if ( any( equal( floatBitsToUint( texel.rgb ) & uvec3( 0x7f800000u ), uvec3( 0x7f800000u ) ) ) ) texel = vec4( 0.0 );'); return pass;
}

export function createGrafik({ phone = false, store, ratio = () => window.devicePixelRatio || 1 }) {
  if (phone) { SETS.mid = { ...SETS.mid, scale: 1.75, street: 2, trees: 1 }; SETS.fast = { ...SETS.fast, trees: 0 }; }
  const first = FIRST, steps = STEPS, before = {};
  const self = { v: { ...SETS[first], ...SCREEN }, pick: 'auto', step: 0, busy: false, cost: null, SETS, OPT, steps };
  let env = null, own = null, ui = null, over = '';      // over: a set used for this visit only
  const num = (k, x) => k === 'scale' ? typeof x === 'number' && x >= 0.4 && x <= 3 : Number.isInteger(x) && x >= 0 && x < OPT[k].words.length;
  const clean = o => { const r = {}; if (o && typeof o === 'object') for (const k in OPT) if (num(k, o[k])) r[k] = o[k]; return r; };
  const save = () => { store.set('nk_gfx', self.pick); const s = {}; for (const k in SCREEN) s[k] = self.v[k]; store.set('nk_gfx2', JSON.stringify({ v: 2, own, screen: s, step: self.pick === 'auto' ? self.step : 0 })); };
  const lowered = n => { let v = { ...SETS[first] }; for (let i = 0; i < n; i++) { const s = steps[i], to = typeof s === 'string' ? SETS[s] : s; for (const k in to) v[k] = Math.min(v[k], to[k]); } return v; };
  const setOf = p => p === 'auto' ? lowered(self.step) : p === 'own' && own ? { ...SETS[first], ...own } : SETS[p] || SETS[first];
  { let old = {}; try { old = JSON.parse(store.get('nk_gfx2')) || {}; } catch (e) { /* the usual set then */ } const was = store.get('nk_gfx'), o = clean(old.own); if (Object.keys(o).length) own = o;
    self.pick = was === 'own' ? own ? 'own' : 'auto' : SETS[was] ? was : 'auto'; self.step = self.pick === 'auto' && old.v === 2 && Number.isInteger(old.step) ? Math.max(0, Math.min(steps.length, old.step)) : 0;
    const s = clean(old.screen); for (const k in SCREEN) if (k in s) self.v[k] = s[k]; Object.assign(self.v, setOf(self.pick)); }
  self.smooth = self.v.edge > 0;      // the screen itself smooths edges only if it was made so at the start
  /** dots per screen dot */
  self.ratio = () => Math.min(ratio(), self.v.scale);
  self.limit = () => FPS[self.v.fps];
  self.name = () => NAME[over || (self.pick === 'auto' ? self.step >= steps.length ? 'min' : first : self.pick)];
  self.words = () => { if (over || self.pick !== 'auto' || !self.step || self.step >= steps.length) return self.name(); const full = lowered(0), now = lowered(self.step), l = Object.keys(OPT).filter(k => now[k] < full[k] && !(k === 'scale' && full[k] > ratio() && now[k] >= ratio())).map(k => OPT[k].name.toLowerCase()); return `${self.name()}, with less ${l.join(', ')}`; };
  function put(to, quiet) { Object.assign(before, self.v); Object.assign(self.v, to); env?.apply(self.v, before); if (!quiet) show(); }
  /** a ready-made set, Auto, or the player's own */
  self.choose = (p, keep = true) => { over = ''; self.pick = p === 'own' && !own ? 'auto' : p; if (keep) { self.step = 0; slow.reset(); } put(setOf(self.pick)); if (keep) save(); };
  /** one switch */
  self.set = (k, x, keep = true) => { if (!OPT[k] || !num(k, x)) return; if (k in SCREEN) put({ [k]: x }); else { over = ''; const to = { ...self.v, [k]: x }; self.pick = 'own'; own = {}; for (const q in SETS.high) own[q] = to[q]; put({ [k]: x }); } if (keep) save(); };
  /** for this visit only */
  self.use = p => { over = SETS[p] ? p : first; put(SETS[over]); };
  /** after a start that went wrong: gently, this time */
  self.calm = () => { if (self.pick !== 'auto') self.use('fast'); };

  /* ---------- Auto: three seconds at a time; two slow looks in a row count as slow */
  const slow = { t: 0, n: 0, bad: 0, even: 0, wait: 0, ms: [], capped: false, reset() { this.t = this.n = this.bad = this.even = this.wait = 0; this.ms.length = 0; this.capped = false; } };
  self.watch = ms => {
    if (over || self.pick !== 'auto' || self.step >= steps.length || slow.capped || ms > 250) return; if (slow.wait > 0) { slow.wait -= ms; return; } slow.t += ms; slow.n++; slow.ms.push(ms); if (slow.t < 3000) return;
    const a = slow.t / slow.n, cap = self.limit(), line = Math.max(phone ? 28 : 21.5, cap ? 1250 / cap : 0), q = slow.ms.sort((x, y) => x - y), flat = a > 32 && a < 35 && q[q.length * 0.9 | 0] - q[q.length * 0.1 | 0] < 3; slow.t = slow.n = 0; slow.ms.length = 0;
    slow.bad = a > line ? slow.bad + 1 : 0; if (slow.bad < 2) return; slow.bad = 0;
    slow.even = flat ? slow.even + 1 : 0; if (slow.even > 3) { slow.capped = true; self.step = Math.max(0, self.step - 3); put(lowered(self.step)); save(); return; }      // exactly 30 again and again whatever goes: the browser saves power, the picture is not to blame
    let n = self.step + (a > 42 ? 2 : 1); if (a > 90) n = steps.length; self.step = Math.min(steps.length, n); slow.wait = 1000; put(lowered(self.step)); save(); env?.say?.('Auto: graphics ' + (self.step >= steps.length ? 'set to ' + self.name() : 'made a little lighter'));
  };

  /* ---------- the test: times the picture with each feature taken away, here and now, on this device */
  const mid = l => l.sort((a, b) => a - b)[l.length >> 1], ORDER = ['scale', 'shadow', 'mirror', 'ao', 'glow', 'film', 'street', 'relief', 'lamps', 'view', 'trees', 'grass', 'things', 'detail', 'crowd', 'traffic'];
  async function time() { env.settle(); for (let i = 0; i < 2; i++) { env.draw(); env.finish(); await env.pause(); } const l = []; for (let i = 0; i < 5; i++) { const a = env.now(); env.draw(); env.finish(); l.push(env.now() - a); await env.pause(); } return mid(l); }
  self.test = async () => {
    if (self.busy || !env) return null; self.busy = true; const was = { ...self.v }, todo = ORDER.filter(k => k === 'scale' ? was.scale > 0.55 : was[k] > 0), cost = {}, base = []; let n = 0;
    try {
      base.push(await time());
      for (const k of todo) { n++; ui?.note(`Testing ${OPT[k].name.toLowerCase()}… ${n} of ${todo.length}`); put({ [k]: k === 'scale' ? Math.max(0.5, self.ratio() * 0.7) : 0 }, true); const t = await time(); put(was, true); base.push(await time()); cost[k] = Math.max(0, (base.at(-1) + base.at(-2)) / 2 - t); }
    } finally { put(was, true); env.settle(); self.busy = false; slow.reset(); }
    const ms = mid([...base]); for (const k in cost) cost[k] = Math.min(1, cost[k] / ms); self.cost = { ms, part: cost }; show(); return self.cost;
  };
  /** what to turn down to reach the wanted time, from the last test: the worst value for its looks goes first */
  self.advise = (want = phone ? 24 : 13.5) => {
    if (!self.cost) return null; const { ms, part } = self.cost, to = {}, list = Object.keys(part).filter(k => part[k] > 0.015).sort((a, b) => part[b] / WORTH[b] - part[a] / WORTH[a]); let t = ms;
    for (const round of [1, 0]) for (const k of list) {      // first everything one step down, then off; two savings together save less than their sum
      if (t <= want) break; const now = to[k] ?? self.v[k], half = 1 - part[k] * 0.5; if (k === 'scale') { to.scale = Math.max(0.5, +(self.ratio() * (round ? 0.85 : 0.7)).toFixed(2)); t *= half; } else if (round && now > 1) { to[k] = 1; t *= half; } else if (!round && now > 0) { to[k] = 0; t *= self.v[k] > 1 ? half : 1 - part[k]; } }
    return { to, ms: t };
  };
  self.take = a => { if (!a) return; const to = { ...self.v, ...a.to }; self.pick = 'own'; own = {}; for (const q in SETS.high) own[q] = to[q]; put(a.to); self.cost = null; save(); show(); };

  /* ---------- pictures per second */
  const beat = { t: 0, n: 0, fps: 0 }, gaps = []; let due = 0, was = 0;
  self.late = now => {      // true: too early for the next picture. A screen that is not faster than the limit is left alone
    gaps.push(now - was); was = now; if (gaps.length > 40) gaps.shift(); const c = self.limit(), T = 1000 / c; if (!c || Math.min(...gaps.filter(g => g > 2)) > T * 0.95) return false;
    if (now < due - 1.5) return true; due = Math.max(due + T, now - T); return false; };
  self.beat = ms => { beat.t += ms; beat.n++; if (beat.t < 500) return; beat.fps = Math.round(1000 * beat.n / beat.t); const m = beat.t / beat.n; beat.t = beat.n = 0; self.fps = beat.fps; ui?.beat(beat.fps, m); };

  /* ---------- the page */
  const scales = () => { const d = Math.min(3, ratio()), l = (d < 1.4 ? [0.5, 0.65, 0.8, 1] : d < 2.1 ? [0.65, 0.8, 1, 1.25, 1.5] : [0.65, 1, 1.4, 1.75, 2.25]).filter(x => x < d - 0.04); l.push(d); return l; };
  function show() { ui?.show(); }
  self.mount = (e, $) => {
    env = e; const list = $('gList'), rows = {}, el = (t, c, s) => { const n = document.createElement(t); if (c) n.className = c; if (s !== undefined) n.textContent = s; return n; };
    for (const [title, opts] of GROUPS) { list.append(el('h3', '', title)); for (const [key, name, hint, words] of opts) {
      const row = el('div', 'gRow'), said = el('div', 'gName'), chip = el('i', 'gChip'), head = el('b', '', name), seg = el('div', 'gSeg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', name); head.append(chip); said.append(head); if (hint) said.append(el('small', '', hint)); row.append(said, seg); row.dataset.opt = key; list.append(row);
      const btn = (x, t) => { const b = el('button', '', t); b.type = 'button'; b.dataset.set = key; b.dataset.to = x; b.addEventListener('click', () => { if (!self.busy) self.set(key, x); }); seg.append(b); return b; };
      rows[key] = { chip, seg, btns: key === 'scale' ? null : words.map((w, i) => btn(i, w)), fill() { seg.textContent = ''; this.btns = scales().map(x => btn(x, Math.round(x / Math.min(3, ratio()) * 100) + '%')); } }; } }
    const sets = [...document.querySelectorAll('[data-gfx]')]; for (const b of sets) b.addEventListener('click', () => { if (!self.busy) self.choose(b.dataset.gfx); });
    const res = $('gRes'), go = $('gTest'), fix = $('gFix'), live = $('gLive'), corner = $('fps'); let advice = null;
    ui = { note: t => { res.textContent = t; }, beat: (f, ms) => { live.textContent = `${f} fps`; live.className = f >= 50 ? 'good' : f >= 28 ? 'fair' : 'bad'; corner.textContent = `${f} fps · ${ms.toFixed(0)} ms`; corner.className = live.className; },
      show() { for (const b of sets) { b.setAttribute('aria-pressed', b.dataset.gfx === self.pick); if (b.dataset.gfx === 'own') b.hidden = !own; } $('gNow').textContent = 'Now: ' + self.words(); corner.hidden = !self.v.show;
        rows.scale.fill(); for (const k in rows) { const r = rows[k], v = self.v[k]; let on = -1; if (k === 'scale') { const l = scales(), x = self.ratio(); on = l.reduce((a, s, i) => Math.abs(s - x) < Math.abs(l[a] - x) ? i : a, 0); } else on = v; r.btns.forEach((b, i) => b.setAttribute('aria-pressed', i === on));
          const c = self.cost?.part[k], h = OPT[k].heavy; r.chip.textContent = c !== undefined ? c < 0.015 ? 'almost free here' : Math.round(c * 100) + '% of the work' : self.cost ? '' : h === 2 ? 'heavy' : h === 1 ? 'medium' : ''; r.chip.className = 'gChip h' + (c !== undefined ? c > 0.12 ? 2 : c > 0.04 ? 1 : 0 : h); } fix.hidden = !advice; } };
    go.addEventListener('click', async () => { if (self.busy) return; advice = null; fix.hidden = true; go.disabled = true; ui.note('Testing your device…'); let c = null; try { c = await self.test(); } catch (err) { console.error(err); } go.disabled = false; if (!c) { ui.note('The test did not work here.'); return; }
      const top = Object.entries(c.part).sort((a, b) => b[1] - a[1]).filter(q => q[1] > 0.04).slice(0, 3).map(([k, p]) => `${OPT[k].name.toLowerCase()} (${Math.round(p * 100)}%)`), f = Math.min(999, Math.round(1000 / (c.ms + 2)));
      const a = self.advise(); ui.note(`Your device can reach about ${f} fps here.` + (top.length ? ` Most work: ${top.join(', ')}.` : '') + (a && Object.keys(a.to).length ? '' : ' That is fast enough; nothing needs to go.')); if (a && Object.keys(a.to).length) { advice = a; } ui.show(); });
    fix.addEventListener('click', async () => { if (self.busy || !advice) return; const a = advice, l = Object.keys(a.to).map(k => OPT[k].name.toLowerCase()), was = self.cost.ms; advice = null; self.take(a); ui.note('Trying it…'); self.busy = true; let t = 0; try { t = await time(); } catch (err) { console.error(err); } self.busy = false;
      ui.note(`Turned down: ${l.join(', ')}.` + (t ? ` About ${Math.min(999, Math.round(1000 / (t + 2)))} fps here now, before ${Math.min(999, Math.round(1000 / (was + 2)))}.` : '') + ' You can change any of them below.'); });
    for (const b of document.querySelectorAll('[data-tab]')) b.addEventListener('click', () => self.tab(b.dataset.tab));
    self.tab = t => { for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === t); $('tabGfx').hidden = t !== 'gfx'; $('tabSnd').hidden = t !== 'snd'; $('tabCtl').hidden = t !== 'ctl'; };
    self.tab('gfx'); env.apply(self.v, null); show();
  };
  self.show = show;
  return self;
}
