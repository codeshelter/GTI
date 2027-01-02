// The sound desk: one AudioContext, a channel for each kind of sound with its own volume, the packs of recordings, and the ear
// that hears everything from where the player stands: left or right, near or far, duller with distance, with the echo of the place.
// What the packs hold is written in suara/isi.json by tools/suara/kemas.py.
import ISI from '../../suara/isi.json';

export const DIR = 'suara/';
export { ISI };
const TRACKS = { semua: 1, efek: 1, alam: 1, orang: 1, radio: 1 };
const PACKS = ['langkah', 'jalan', 'mesin', 'tabrak', 'tanda', 'orang', 'hewan'];

export function createInti({ small = false } = {}) {
  /* gone: no recordings here at all, so the computer-made sounds take over. max: how many recordings may sound at once */
  const I = { AC: null, ear: { x: 0, z: 0, yaw: 0 }, vol: { ...TRACKS }, bus: {}, pack: {}, gone: location.protocol === 'file:', live: 0, max: small ? 14 : 26, small, muted: false, noise: null, echo: 0.1, count: {} };
  try { const v = JSON.parse(localStorage.getItem('nk_suara') || '{}'); for (const k in TRACKS) if (v[k] >= 0 && v[k] <= 1) I.vol[k] = v[k]; } catch (e) { /* storage is optional */ }
  const gain = (v, to) => { const g = I.AC.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = I.AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q ?? 0.7; if (to) b.connect(to); return b; };
  const set = (p, v, tc = 0.06) => p.setTargetAtTime(v, I.AC.currentTime, tc);
  Object.assign(I, { gain, filt, set });
  let master, outside, hall, run = 1; const last = {};

  I.init = () => {
    if (I.AC) return true;
    try { I.AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { I.AC = null; return false; }
    const AC = I.AC, lim = AC.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.18; const clip = AC.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } clip.curve = cv;      // the very loudest moments are rounded, never cut
    lim.connect(gain(0.36, clip)); clip.connect(AC.destination); I.out = clip;
    master = gain(0.9, lim); outside = filt('lowpass', 20000, 0.5, master);      // outside: dull when you are indoors or under water
    I.bus.efek = gain(I.vol.efek, outside); I.bus.alam = gain(I.vol.alam, outside); I.bus.orang = gain(I.vol.orang, outside); I.bus.dekat = gain(I.vol.efek, master); I.bus.radio = gain(0.6 * ear(I.vol.radio), master); I.bus.ui = gain(1, master);
    const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; I.noise = b;
    if (!small) {      // the echo between houses: a few early reflections and a short tail, made here
      const L = Math.floor(AC.sampleRate * 0.9), ir = AC.createBuffer(2, L, AC.sampleRate);
      for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { const t = i / AC.sampleRate; y += ((Math.random() * 2 - 1) - y) * Math.exp(-t * 3) * 0.5; q[i] = y * Math.exp(-t / 0.16) * (t < 0.018 ? 0 : 1) * 0.5; } for (const [t, g] of [[0.021, 0.5], [0.034, -0.4], [0.052, 0.34], [0.083, 0.24]]) q[Math.floor((t + c * 0.004) * AC.sampleRate)] += g; }
      hall = AC.createConvolver(); hall.normalize = false; hall.buffer = ir; hall.connect(gain(0.55, outside));
    }
    if (!I.gone) load();
    return true;
  };
  I.resume = () => { if (I.AC && I.AC.state === 'suspended') I.AC.resume(); };

  /* ---------------------------------------------------------------- the files */
  const rate = small ? 22050 : 32000;      // what the decoded packs are kept at: half the memory, nothing lost that the files hold
  I.decode = async (buf, stereo) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = buf.slice(0); try { return await new O(stereo ? 2 : 1, 1, rate).decodeAudioData(buf); } catch (e) { return I.AC.decodeAudioData(c); } };
  I.fetch = async (f, stereo) => {
    const r = await fetch(DIR + f + '.mp3'); if (!r.ok) throw Error(`${f}: ${r.status}`); const b = await I.decode(await r.arrayBuffer(), stereo), d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * 0.078)); let k = 0;
    for (let i = 1; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i;      // the click at 0.03 s tells where this browser begins
    return { b, off: Math.abs(d[k]) > 0.15 ? Math.max(-0.03, k / b.sampleRate - 0.0301) : 0 };
  };
  async function load() {
    let bad = 0;
    for (const p of PACKS) { try { const q = await I.fetch(p); q.list = p === 'mesin' ? ISI.mesin : ISI.paket[p]; I.pack[p] = q; } catch (e) { bad++; if (bad === 2 && !Object.keys(I.pack).length) break; } await new Promise(r => setTimeout(r, 60)); }
    if (!Object.keys(I.pack).length) I.gone = true;
    I.loaded = true;
  }

  /* ---------------------------------------------------------------- playing */
  /** How a sound at p arrives: how loud, from which side, how dull. */
  I.hear = (p, ref = 7, far = 70) => {
    const E = I.ear, dx = p.x - E.x, dz = p.z - E.z, d = Math.hypot(dx, dz, (p.y || 0) * 0.7); if (d >= far) return { g: 0, pan: 0, f: 900, d };
    const q = 1 - (d / far) ** 2, side = (dx * -Math.cos(E.yaw) + dz * Math.sin(E.yaw)) / Math.max(d, 1); return { g: ref / (ref + Math.max(0, d - 1.5)) * q * q, pan: Math.max(-0.85, Math.min(0.85, side * Math.min(1, d / 5) * 0.85)), f: 17000 / (1 + d / 28), d };
  };
  /** Play one recording of a pack. o: v volume, p where ({x, z}; none: at the player), r speed, n which one, far, ref, t later by, bus, echo, from/for a part of it. Returns what is sounding, or null */
  I.play = (pack, key, o = {}) => {
    const P = I.pack[pack], L = P && P.list[key]; if (!L || !I.AC || I.AC.state !== 'running' || run === 0 && o.bus !== 'ui') return null;
    let v = o.v ?? 1, pan = o.pan || 0, f = 20000; if (o.p) { const h = I.hear(o.p, o.ref, o.far); v *= h.g; pan = h.pan; f = h.f; } if (v < 0.012) return I.quiet;
    if (I.live >= I.max && !(v > 0.55 && I.live < I.max + 6)) return I.quiet;
    let n = o.n; if (n === undefined) { const k = pack + key; n = Math.floor(Math.random() * L.length); if (L.length > 1 && n === last[k]) n = (n + 1) % L.length; last[k] = n; }
    const [a, len] = L[n % L.length], AC = I.AC, t = AC.currentTime + (o.t || 0) + 0.003, s = AC.createBufferSource(), g = AC.createGain(), r = o.r || 1; s.buffer = P.b; s.playbackRate.value = r;
    const from = o.from || 0, dur = Math.min(o.for || 99, len - from); let out = g; s.connect(g); g.gain.value = v; if (o.for || from) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.in || 0.03)); g.gain.setValueAtTime(v, t + Math.max(o.in || 0.03, dur / r - (o.out || 0.1))); g.gain.linearRampToValueAtTime(0, t + dur / r); }
    if (f < 11000) { const q = filt('lowpass', f, 0.5); out.connect(q); out = q; }
    if (pan && AC.createStereoPanner) { const q = AC.createStereoPanner(); q.pan.value = pan; out.connect(q); out = q; }
    out.connect(o.to || I.bus[o.bus || 'efek']); const e = (o.echo ?? 1) * I.echo; if (hall && e > 0.02 && o.bus !== 'ui' && o.bus !== 'dekat') { const q = gain(e, hall); out.connect(q); }
    s.start(t, a + P.off + from, dur + 0.02); I.live++; I.count[pack + '/' + key] = (I.count[pack + '/' + key] || 0) + 1; s.onended = () => { I.live--; out.disconnect(); }; return { s, g, dur: dur / r, v };
  };
  I.quiet = { s: null, g: null, dur: 0, v: 0 };      // too far or too much at once: nothing to hear, and nothing else has to stand in
  /** A loop that runs until it is stopped. q: a loaded file, a and len where it turns */
  I.loop = (q, a, len, to, r = 1) => { const s = I.AC.createBufferSource(); s.buffer = q.b; s.loop = true; s.loopStart = a + q.off; s.loopEnd = a + q.off + len; s.playbackRate.value = r; s.connect(to); s.start(I.AC.currentTime, s.loopStart + Math.random() * len * 0.9); return s; };
  I.hiss = to => { const s = I.AC.createBufferSource(); s.buffer = I.noise; s.loop = true; s.connect(to); s.start(0, Math.random() * 1.5); return s; };

  /* ---------------------------------------------------------------- the desk */
  I.setVol = (k, v) => { if (!(k in TRACKS)) return; I.vol[k] = Math.max(0, Math.min(1, v)); try { localStorage.setItem('nk_suara', JSON.stringify(I.vol)); } catch (e) { /* storage is optional */ } };
  const ear = v => v * v * (3 - 2 * v) * 0.5 + v * 0.5;      // a slider that feels even
  I.desk = i => {
    run = i.paused ? 0 : 1; const V = I.vol; set(master.gain, I.muted ? 0 : 0.9 * ear(V.semua)); set(outside.frequency, i.under ? 420 : i.indoor ? 1300 : 20000, 0.12);
    set(I.bus.efek.gain, run * ear(V.efek)); set(I.bus.dekat.gain, run * ear(V.efek)); set(I.bus.alam.gain, run * ear(V.alam), 0.15); set(I.bus.orang.gain, run * ear(V.orang)); set(I.bus.ui.gain, 0.5 + 0.5 * ear(V.efek)); set(I.bus.radio.gain, 0.6 * ear(V.radio), 0.1); I.echo = i.echo ?? 0.1;
  };
  I.level = k => ear(I.vol[k]);
  I.loud = k => I.muted ? 0 : ear(I.vol.semua) * ear(I.vol[k]);      // for a stream that does not pass through the desk
  return I;
}
