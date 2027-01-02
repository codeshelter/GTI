// Engines, tyres, wind, horns and sirens. Every kind of engine is a row of recordings at different speeds of the crankshaft
// (suara/mesin.mp3); the two nearest to what the engine does now are blended and bent to the exact speed, with a gearbox in front of them.
import { ISI } from './inti.js';

const C = Math, clamp = (v, a, b) => C.max(a, C.min(b, v));
/* idle and top speed of the crankshaft; gears: where each gear ends, as a part of the top speed of the vehicle (none: a belt, a boat); lag: how slowly it gathers speed; v: how loud */
const KIND = {
  matic: { idle: 1700, top: 7600, lag: 5, v: 0.42 }, bebek: { idle: 1400, top: 8400, gears: [0.2, 0.42, 0.68, 1.02], lag: 7, v: 0.46 }, duatak: { idle: 1100, top: 5600, gears: [0.28, 0.6, 1.02], lag: 6, v: 0.5 },
  bensin: { idle: 820, top: 5200, gears: [0.17, 0.34, 0.54, 0.77, 1.02], lag: 5, v: 0.42 }, sport: { idle: 950, top: 7300, gears: [0.15, 0.3, 0.47, 0.66, 0.84, 1.02], lag: 8, v: 0.52 }, angkot: { idle: 850, top: 4600, gears: [0.22, 0.44, 0.7, 1.02], lag: 5, v: 0.48 },
  diesel: { idle: 620, top: 2450, gears: [0.14, 0.28, 0.44, 0.62, 0.8, 1.02], lag: 3, v: 0.56 }, klotok: { idle: 520, top: 2150, lag: 2.5, v: 0.56 }, heli: { air: 1, v: 0.8 }, baling: { air: 1, v: 0.7 } };
const OF = { sedan: 'bensin', taksi: 'bensin', ambulans: 'angkot', polisi: 'bensin', sport: 'sport', angkot: 'angkot', pikap: 'angkot', bemo: 'duatak', bentor: 'bebek', perahu: 'klotok', heli: 'heli', pesawat: 'baling', truk: 'diesel', bus: 'diesel', damkar: 'diesel', horeg: 'diesel', motor: 'bebek', matic: 'matic' };
export const engineOf = spec => spec.noEngine ? null : OF[spec.key] || (spec.bike ? 'bebek' : spec.boat ? 'klotok' : 'bensin');
const HORN = { bensin: ['klakson2', 1], sport: ['klakson2', 1.12], angkot: ['klakson2', 0.93], diesel: ['kltruk', 1], bebek: ['klmotor', 1], matic: ['klmotor', 1.08], duatak: ['klbemo', 1], klotok: ['klbemo', 0.7] };

/** rpm for a speed r (0..1 of the top speed) with the foot down or not. m remembers the gear */
function crank(K, m, r, thr, dt) {
  let want; const span = K.top - K.idle; m.cut = C.max(0, (m.cut || 0) - dt);
  if (!K.gears) want = r < 0.02 && !thr ? K.idle : K.idle + span * (thr ? 0.5 + 0.5 * r : 0.1 + 0.55 * r);
  else {
    const G = K.gears; let g = C.min(m.gear || 0, G.length - 1); if (r > G[g] * (thr ? 1 : 0.86) && g < G.length - 1) { g++; m.cut = 0.16; m.shift = 1; } else if (g > 0 && r < G[g - 1] * 0.74) { g--; m.cut = thr ? 0.1 : 0; }
    m.gear = g; const a = g ? G[g - 1] * 0.7 : 0, q = clamp((r - a) / (G[g] - a), 0, 1); want = K.idle + span * ((g ? 0.3 : thr ? 0.22 : 0) + (g ? 0.7 : thr ? 0.78 : 1) * q); if (m.cut > 0) want *= 0.8;
  }
  m.rpm = (m.rpm || K.idle) + (want - (m.rpm || K.idle)) * C.min(1, dt * K.lag * (m.cut > 0 ? 2 : 1)); return m.rpm;
}

export function createMesin(I, syn) {
  let me = null, oldEng = null, sirens = [], roll, rollF, horn = null, hornOld, skidT = 0, seenR = 0, kindWas = null, syO, syG; const others = new Map(), self = {};
  const { gain, filt, set } = I;
  function init() {
    const B = I.bus.efek; roll = gain(0, B); rollF = filt('lowpass', 400, 0.4, roll); I.hiss(rollF);
    for (let k = 0; k < 2; k++) {      // a siren is an electronic thing: a tone that climbs and falls through a horn loudspeaker
      const g = gain(0), pan = I.AC.createStereoPanner ? I.AC.createStereoPanner() : gain(1); g.connect(pan); pan.connect(B); const low = filt('lowpass', 3200, 0.7, g), horn = filt('peaking', 1500, 1.1, low); horn.gain.value = 9; const hi = filt('highpass', 520, 0.9, horn), sh = I.AC.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = C.tanh((i / 128 - 1) * 2.6) * 0.5; sh.curve = cv; sh.connect(hi);
      const o = I.AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 700; o.connect(sh); o.start(); sirens.push({ g, pan, o, low, t: k * 1.7 });
    }
    // when there are no recordings: the old engine
    oldEng = gain(0, B); syO = filt('lowpass', 400, 2, oldEng); const a = I.AC.createOscillator(); a.type = 'sawtooth'; a.connect(syO); a.start(); const b = I.AC.createOscillator(); b.type = 'square'; b.connect(gain(0.5, syO)); b.start(); syG = [a, b];
    hornOld = gain(0, B); const hl = filt('lowpass', 2600, 1, hornOld); for (const f of [392, 494]) { const o = I.AC.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(hl); o.start(); }
  }
  /* a running engine: one looping recording for each point of its row */
  function build(kind, points, to) {
    const P = I.pack.mesin, L = P.list[kind], out = gain(0), lp = filt('lowpass', 3000, 0.4, out), pan = I.AC.createStereoPanner ? I.AC.createStereoPanner() : gain(1); out.connect(pan); pan.connect(to || I.bus.efek);
    return { kind, K: KIND[kind], out, lp, pan, m: {}, at: points.map(n => { const [rpm, a, len] = L[n], g = gain(0, lp); return { rpm, g, s: I.loop(P, a, len, g) }; }) };
  }
  function drop(E, tc = 0.12) { set(E.out.gain, 0, tc); setTimeout(() => { for (const q of E.at) { try { q.s.stop(); } catch (e) { /* already stopped */ } } E.pan.disconnect(); }, tc * 6000); }
  function blend(E, rpm, bend = 1) {      // equal power between the two nearest recordings
    const A = E.at; for (let k = 0; k < A.length; k++) { let w = 1; if (k && rpm < A[k].rpm) w = clamp((rpm - A[k - 1].rpm) / (A[k].rpm - A[k - 1].rpm), 0, 1); if (k < A.length - 1 && rpm > A[k].rpm) w = C.min(w, clamp((A[k + 1].rpm - rpm) / (A[k + 1].rpm - A[k].rpm), 0, 1)); set(A[k].g.gain, C.sqrt(w), 0.03); set(A[k].s.playbackRate, clamp(rpm / A[k].rpm, 0.3, 2.6) * bend, 0.03); }
  }

  self.update = (dt, i) => {
    const P = I.pack.mesin, c = i.car, kind = c && !c.dead ? engineOf(c.spec) : null, r = c ? clamp(c.speed / (c.spec.max || 30), 0, 1) : 0;
    /* your own */
    if (kind !== kindWas) { if (me) { drop(me, kind ? 0.05 : 0.14); me = null; } if (kind && !kindWas && KIND[kind] && !KIND[kind].air) I.play('jalan', 'starter', { v: 0.6, bus: 'dekat', n: { diesel: 3, bebek: 1, matic: 1 }[kind] ?? 0 }); kindWas = kind; seenR = 0; }
    if (kind && P && !me) me = build(kind, ISI.mesin[kind].map((_, k) => k), I.bus.dekat);
    if (me) {
      const K = me.K, m = me.m; m.thr = (m.thr || 0) + (i.thr - (m.thr || 0)) * C.min(1, dt * 9); seenR = C.min(1, seenR + dt * 1.6);
      if (K.air) { const s = c.spool ?? 0.6; blend(me, 1, 0.8 + 0.18 * s + 0.05 * m.thr); set(me.lp.frequency, 4000 + 12000 * s, 0.1); set(me.out.gain, K.v * (0.25 + 0.75 * s) * seenR, 0.08); }
      else {
        const rpm = crank(K, m, r, i.thr, dt), q = (rpm - K.idle) / (K.top - K.idle); blend(me, rpm); if (m.shift) { m.shift = 0; if (!c.spec.bike && r > 0.05) I.play('jalan', 'gigi', { v: 0.16, bus: 'dekat' }); }
        set(me.lp.frequency, m.cut > 0 ? 1400 : 1700 + 2600 * q + 8500 * m.thr, 0.05); set(me.out.gain, K.v * (0.42 + 0.22 * q + 0.36 * m.thr) * (m.cut > 0 ? 0.6 : 1) * seenR * (i.stall ? 0 : 1), 0.05);
      }
    }
    const old = kind && !P; if (old) { const gr = C.min(4, C.floor(r * 4.995)), fr = r * 4.995 - gr, rp = (gr === 0 ? 0.08 : 0.3) + (gr === 0 ? 0.92 : 0.7) * fr, f = (c.spec.bike || c.spec.pitchHi ? 82 : 52) * (1 + rp * 1.7); set(syG[0].frequency, f, 0.05); set(syG[1].frequency, f * 0.5, 0.05); set(syO.frequency, 260 + rp * 900 + i.thr * 600, 0.08); set(oldEng.gain, 0.045 + i.thr * 0.05 + rp * 0.02, 0.08); } else if (oldEng.gain.value > 1e-4) set(oldEng.gain, 0, 0.08);

    /* rubber on the road: a low rush that grows with speed, a hiss when it is wet, and a scream when it slides */
    const road = c && !c.spec.boat && !c.spec.air && !c.up, v = c ? c.speed : 0; set(roll.gain, road ? C.min(0.3, v * v / 4200 + v * 0.0022) * (1 + (i.wet || 0) * 0.8) : c && c.spec.boat ? C.min(0.24, v * 0.014) : 0, 0.15); set(rollF.frequency, c && c.spec.boat ? 1500 : 240 + v * 15 + (i.wet || 0) * 2600, 0.15);
    skidT -= dt; if (road && i.slip > 3.5 && skidT <= 0) { const k = clamp((i.slip - 3.5) / 7, 0.12, 1); skidT = 0.26; const L = I.pack.tabrak && I.pack.tabrak.list.rem; if (L) { const n = C.random() < 0.6 ? 0 : 2 + (C.random() * 2 | 0), len = L[n % L.length][1]; I.play('tabrak', 'rem', { n, v: (i.soft ? 0.12 : 0.5) * k, r: 0.92 + C.random() * 0.18, from: C.random() * C.max(0.05, len - 0.75), for: 0.6, in: 0.08, out: 0.3, bus: 'dekat' }); } else syn.noise(0.3, 0.1 * k, 'bandpass', 1900, 4); }
    /* the horn while it is held */
    const hk = i.horn && c && HORN[kind]; if (hk && P) { if (!horn) { const [n, rate] = hk, [, a, len] = ISI.mesin[n][0]; horn = { g: gain(0, I.bus.dekat) }; horn.s = I.loop(P, a, len, horn.g, rate); set(horn.g.gain, 0.85, 0.008); } } else if (horn) { const h = horn; horn = null; set(h.g.gain, 0, 0.02); setTimeout(() => { h.s.stop(); h.g.disconnect(); }, 250); } set(hornOld.gain, i.horn && !P ? 0.13 : 0, 0.015);

    /* the traffic around you: the nearest few, each with its own engine passing by */
    const near = P ? i.near : []; for (const [id, E] of others) if (!near.some(n => n.c === id)) { drop(E); others.delete(id); }
    for (const n of near) {
      const q = n.c, k = engineOf(q.spec); if (!k) continue; let E = others.get(q); if (!E) { E = build(k, KIND[k].air ? [0] : [0, k === 'sport' ? 1 : 2]); E.pitch = 0.94 + C.random() * 0.12; others.set(q, E); }
      const h = I.hear(q, 6, 62), x = q.x - I.ear.x, z = q.z - I.ear.z, L = C.max(1, C.hypot(x, z)), away = ((q.vx || 0) - (i.vx || 0)) * x / L + ((q.vz || 0) - (i.vz || 0)) * z / L, bend = clamp(1 / (1 + away / 190), 0.82, 1.24) * E.pitch, run = q.speed > (E.sp || 0) - 0.02; E.sp = q.speed;
      if (E.K.air) blend(E, 1, bend); else blend(E, crank(E.K, E.m, clamp(q.speed / (q.spec.max || 30) * 1.5, 0, 1), run && q.speed > 0.6 ? 1 : 0, dt), bend);
      set(E.out.gain, E.K.v * h.g * (q.speed > 1 ? 1 : 0.5), 0.08); set(E.lp.frequency, C.min(h.f, run ? 9000 : 3800), 0.1); if (E.pan.pan) set(E.pan.pan, h.pan, 0.06);
    }
    /* sirens of the two nearest police cars */
    sirens.forEach((s, k) => { const q = i.cops[k]; s.t += dt; if (!q) { set(s.g.gain, 0, 0.3); return; } const h = I.hear(q, 14, 190), x = q.x - I.ear.x, z = q.z - I.ear.z, L = C.max(1, C.hypot(x, z)), away = ((q.vx || 0) - (i.vx || 0)) * x / L + ((q.vz || 0) - (i.vz || 0)) * z / L, u = h.d < 32 ? 0.5 - 0.5 * C.cos(s.t * 20) : 0.5 - 0.5 * C.cos(s.t * 1.45 + (k ? 1 : 0)); set(s.o.frequency, (620 + 820 * u) * clamp(1 / (1 + away / 200), 0.84, 1.2), 0.012); set(s.g.gain, 0.12 * h.g, 0.12); set(s.low.frequency, C.min(3400, h.f), 0.2); if (s.pan.pan) set(s.pan.pan, h.pan, 0.1); });
    self.voices = (me ? me.at.length : 0) + [...others.values()].reduce((n, E) => n + E.at.length, 0); self.rpm = me ? me.m.rpm || 0 : 0; self.gear = me ? me.m.gear || 0 : 0;
  };
  return Object.assign(self, { init });
}
