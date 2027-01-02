// All sound of Nusa Kirana in one place: what the game calls when something happens (sfx), and update(dt, info) every frame.
// The recordings are in suara/ (see README for where each comes from); src/suara/ holds the desk (inti), engines (mesin),
// places (tempat), radio (radio) and the sounds the computer makes itself, which stand in when a file is missing (sintetis).
import { createInti, DIR } from './suara/inti.js';
import { createMesin } from './suara/mesin.js';
import { createTempat } from './suara/tempat.js';
import { createRadio } from './suara/radio.js';
import { createSintetis } from './suara/sintetis.js';
import { ISI } from './suara/inti.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), one = L => L[Math.floor(Math.random() * L.length)];
/* how fast a shot of sound reaches you from far: a little slower than real, so you notice */
const late = p => p ? Math.min(1.2, (p.d || 0) / 300) : 0;

export function createAudio({ small = false } = {}) {
  const I = createInti({ small }), syn = createSintetis(), mesin = createMesin(I, syn), tempat = createTempat(I, syn), radio = createRadio(I, syn), O = syn.sfx; let info = { place: {}, near: [], cops: [] }, polT = 4, ready = false, truck = null, beatAt = -9, clock = 0, foot = 1; const told = { kind: '', flood: false, event: '' };
  const S = (pack, key, o) => I.play(pack, key, o), ui = (key, v = 0.8, o) => S('tanda', key, { v, bus: 'ui', ...o });
  const near = p => p && p.x !== undefined ? p : null;
  /* a voice that fits who speaks: her true for a woman, false for a man */
  const say = (key, her, o = {}) => { const W = ISI.wanita[key]; let n; if (W && her !== undefined) { const L = W.map((w, k) => !!w === her ? k : -1).filter(k => k >= 0); if (L.length) n = one(L); } return S('orang', key, { v: 0.8, bus: 'orang', n, r: rnd(0.96, 1.04), ...o }); };

  const sfx = {
    pick: () => ui('ambil') || O.pick(), token: () => ui('token') || O.token(), star: () => ui('bintang') || O.star(), clear: () => ui('aman') || O.clear(), notif: () => ui('kabar', 0.7) || O.notif(), ui: () => ui('klik', 0.6) || O.ui(),
    cash: () => S('jalan', 'uang', { v: 0.7, bus: 'ui' }) || O.cash(), pass: () => { if (!ui('sukses', 0.95)) return O.pass(); S('jalan', 'uang', { v: 0.5, bus: 'ui', t: 0.9 }); say('tepuk', undefined, { v: 0.35, t: 0.5 }); }, fail: () => ui('gagal') || O.fail(),
    /* two things meet: the harder, the more layers of bent metal and glass */
    crash: (v, p) => {
      const k = clamp(v / 26, 0.12, 1.15), q = { p: near(p), ref: 12, far: 130, r: rnd(0.92, 1.08) }; if (!S('tabrak', v > 17 ? 'berat' : v > 8 ? 'sedang' : 'ringan', { v: 0.35 + 0.65 * Math.min(1, k * 1.25), ...q })) return O.crash(v);
      if (v > 12) { S('tabrak', 'kaca', { v: 0.5 * k, t: 0.05, ...q }); S('tabrak', 'seng', { v: 0.35 * k, t: rnd(0.18, 0.4), ...q }); } if (v > 20) { S('tabrak', 'plastik', { v: 0.5, t: 0.12, ...q }); S('tabrak', 'logam', { v: 0.4, t: rnd(0.4, 0.8), ...q }); } if (v > 5) O.land(v * 0.5);
    },
    boom: p => { const q = { p: near(p), ref: 26, far: 220 }; if (!S('tabrak', 'ledak', { v: 1.1, t: late(q.p && I.hear(q.p)), ...q })) return O.boom(); O.rumble(q.p ? I.hear(q.p, 26, 220).g : 0.9); for (let k = 0; k < 5; k++) S('tabrak', one(['seng', 'logam', 'kaca', 'batu']), { v: rnd(0.15, 0.4), t: 0.4 + Math.random() * 1.3, r: rnd(0.8, 1.2), ...q }); },
    /* how: 'buka' | 'tutup' of a car, 'motor' the stand of a motorbike, otherwise the door of a house */
    door: how => (how === 'motor' ? S('tabrak', 'logam', { v: 0.16, r: 1.3 }) : how === 'buka' ? S('jalan', 'bukamobil', { v: 0.55 }) : how === 'tutup' ? S('jalan', 'pintumobil', { v: 0.7 }) : how === 'gerbang' ? S('jalan', 'pintubesi', { v: 0.7 }) : S('jalan', 'pintu', { v: 0.6 })) || O.door(),
    step: (run, on = 'beton', v = 1) => { foot = -foot; const k = (run ? 0.55 : 0.32) * v; return S('langkah', on, { v: k * rnd(0.85, 1.1), r: rnd(0.94, 1.07) * (run ? 1.04 : 1), pan: foot * 0.09, echo: 0.8 }) || O.step(run); },
    land: (v = 6, on = 'beton') => { const k = Math.min(1.4, 0.35 + v / 11); if (on === 'air') return sfx.splash(Math.min(1, v / 8)); if (!S('langkah', on, { v: 0.75 * k, r: 0.88 })) return O.land(v); S('langkah', on, { v: 0.5 * k, t: 0.03, r: 0.95 }); if (v > 7) S('tabrak', 'jatuh', { v: 0.45 * k }); },
    thud: (v, p) => S('tabrak', v > 6 ? 'badan' : 'jatuh', { v: clamp(0.18 + v / 13, 0, 1), p: near(p), ref: 9, r: rnd(0.9, 1.1) }) || O.thud(v),
    knock: (what, v, p) => { const k = clamp(v / 11, 0, 1); if (k < 0.04) return; const key = { metal: 'logam', wood: 'kayu', hollow: 'seng', hard: 'batu', soft: 'jatuh' }[what] || 'plastik'; return S('tabrak', key, { v: 0.15 + 0.75 * k, p: near(p), ref: 9, r: rnd(0.88, 1.16) * (what === 'soft' ? 0.9 : 1) }) || O.knock(what, v); },
    yell: (p, her) => { const q = { v: 0.9, p: near(p), ref: 9 }, r = Math.random(); return (r < 0.2 ? say('kaget', undefined, { ...q, v: 0.6, r: her === false ? 0.82 : 1.05 }) : say('awas', her, q)) || O.yell(); },
    honk: (dist, bike, c) => { const k = c && c.spec ? c.spec : {}, e = { truk: 'kltruk', bus: 'kltruk', damkar: 'kltruk', horeg: 'kltruk', bemo: 'klbemo' }[k.key] || (bike ? 'klmotor' : 'klakson'), q = { v: 0.75, p: near(c), ref: 11, far: 80, r: rnd(0.94, 1.06), n: c ? (c.id ?? Math.floor(Math.abs(c.x * 7 + c.z * 3))) % (bike ? 3 : e === 'klakson' ? 5 : 2) : undefined }; if (k.bell) return sfx.bell(c); if (!S('jalan', e, q)) return O.honk(dist, bike); if (Math.random() < 0.6) S('jalan', e, { ...q, t: rnd(0.3, 0.55) }); },
    bell: p => S('jalan', 'bel', { v: 0.6, p: near(p) }) || O.bell(), shutter: () => S('jalan', 'jepret', { v: 0.7, bus: 'dekat' }) || O.shutter(),
    satwa: (k, v, p) => { const q = { v: clamp(0.16 * v, 0, 1) }, M = { jago: 'jago', ayam: 'ayam', kucing: 'kucing', anjing: 'anjing', kambing: 'kambing', sapi: 'sapi', gajah: 'gajah', monyet: 'monyet', orangutan: 'orangutan', harimau: 'harimau', komodo: 'desis', cendrawasih: 'burung' }[k]; if (p) Object.assign(q, { p, v: 0.8, ref: 12, far: 90 }); return M && S('hewan', M, { ...q, r: rnd(0.93, 1.07) * (k === 'cendrawasih' ? 0.8 : 1) }) || O.satwa(k, v); },
    saw: (v, p) => S('jalan', 'gergaji', { v: p ? 0.9 : 0.75 * v, p: near(p), ref: 24, far: 190, r: rnd(0.95, 1.05), for: 1.5, in: 0.12, out: 0.3, from: rnd(0, 1.2) }) || O.saw(v), spray: () => S('jalan', 'angin', { v: 0.7 }) || O.spray(),
    clop: (v, p) => { const k = clamp(v, 0.05, 1); if (!S('hewan', 'kuku', { v: 0.75 * k, p: near(p), ref: 8, r: rnd(0.94, 1.06) })) return O.clop(v); S('hewan', 'kuku', { v: 0.55 * k, p: near(p), ref: 8, t: 0.13, r: rnd(0.9, 1) }); },
    water: v => O.water(v), kick: (v, own) => { if (!own) beatAt = clock; O.kick(v); }, hum: (f, v) => O.hum(f, v),
    telolet: () => { const t = S('jalan', 'telolet', { v: 1, echo: 1.5 }); if (!t) return O.telolet(); if (Math.random() < 0.7) S('orang', 'sorak', { v: 0.6, bus: 'orang', p: { x: I.ear.x + rnd(-9, 9), z: I.ear.z + rnd(-9, 9) }, t: t.dur + 0.1 }); },
    totot: (v, p) => toa(() => O.totot(near(p) ? 1 : v), p, v), nino: (v, p) => toa(() => O.nino(near(p) ? 1 : v), p, v), prit: p => S('jalan', 'prit', { v: 0.6, p: near(p) }) || O.prit(),
    pop: (v, p) => S('jalan', Math.random() < 0.5 ? 'petasan' : 'kembangapi', { v: 0.8 * v, p: near(p), for: 1.6, out: 0.3, r: rnd(0.9, 1.15) }) || O.pop(v), gong: (v, n) => O.gong(v, n),
    thunder: d => { const t = Math.min(3, d / 90), v = Math.max(0.16, 1 - d / 190); if (!S('jalan', d < 45 ? 'petirdekat' : d < 130 ? 'petir' : 'petirjauh', { v: 1.15 * v, t, bus: 'alam', echo: 0 })) return O.thunder(d); if (d < 60) O.rumble(0.9 * v); },
    rumble: k => { O.rumble(k); for (let n = 0; n < 3; n++) S('tabrak', one(['seng', 'logam', 'kaca', 'kayu']), { v: 0.16 * k, t: Math.random() * 1.2, r: rnd(0.7, 1.1) }); }, alarm: () => O.alarm(),
    crack: (v, p) => S('tabrak', 'pohon', { v: clamp(v * 1.2, 0, 1), p: near(p), ref: 22, far: 130 }) || O.crack(v), cough: () => S('orang', 'batuk', { v: 0.6, bus: 'orang' }) || O.cough(), splash: (v, p) => S('jalan', v > 0.3 ? 'cebur' : 'renang', { v: clamp(0.25 + v, 0, 1), p: near(p), r: rnd(0.9, 1.1) }) || O.splash(v),
    stall: () => S('jalan', 'mogok', { v: 0.75 }) || O.stall(), radio: () => O.radio(), flap: p => S('hewan', 'sayap', { v: 0.4, p: near(p), far: 40 }), swing: () => S('jalan', 'ayun', { v: 0.35 }), axe: p => S('jalan', 'kapak', { v: 0.8, p: near(p), ref: 14 }), hole: v => S('tabrak', 'lubang', { v: clamp(v / 12, 0.25, 0.9), bus: 'dekat' }),
    /* people: key of a group in the pack 'orang' */
    say: (key, p, her, o) => say(key, her, { p: near(p), ref: 7, ...o }),
    /** The song of a sound truck at p, called every frame while it plays; false when the song is not there, so that somebody else makes the beat */
    horeg: (p, v) => horeg(p, v),
  };
  /* a tone from a loudspeaker on a roof, heard from where the car is */
  function toa(f, p, v) { void v; if (!near(p) || !I.AC) return f(); const h = I.hear(p, 16, 170), g = I.bus.efek, n = I.gain(h.g, null); if (I.AC.createStereoPanner) { const q = I.AC.createStereoPanner(); q.pan.value = h.pan; n.connect(q); q.connect(g); } else n.connect(g); syn.to(n); f(); syn.to(null); setTimeout(() => n.disconnect(), 3000); }
  function horeg(p, v) {
    if (!I.AC || I.gone || truck && truck.bad) return false; if (clock - beatAt < 2.5) { if (truck) truck.v = 0; return true; }      // somebody keeps another beat: the song waits
    if (!truck) { const el = new Audio(`${DIR}radio/kacagetar.mp3`); el.loop = true; truck = { el, t: 0, v: 0 }; el.addEventListener('error', () => { if (truck.blob) { truck.bad = true; return; } truck.blob = true; fetch(`${DIR}radio/kacagetar.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => { el.src = URL.createObjectURL(b); }).catch(() => { truck.bad = true; }); }); el.addEventListener('loadedmetadata', () => { el.currentTime = 45; }, { once: true }); const low = I.filt('lowshelf', 110, 0.7), sh = I.AC.createWaveShaper(), cv = new Float32Array(257); low.gain.value = 9; for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 1.7) * 0.72; sh.curve = cv; truck.lp = I.filt('lowpass', 9000, 0.5); truck.g = I.gain(0, I.bus.efek); truck.pan = I.AC.createStereoPanner ? I.AC.createStereoPanner() : I.gain(1); try { I.AC.createMediaElementSource(el).connect(low); } catch (e) { truck.bad = true; } low.connect(sh); sh.connect(truck.lp); truck.lp.connect(truck.pan); truck.pan.connect(truck.g); }
    if (truck.el.paused) { const q = truck.el.play(); if (q && q.catch) q.catch(() => {}); } truck.t = clock; const h = I.hear(p, 22, 190); truck.v = h.g * v; I.set(truck.g.gain, 0.5 * truck.v, 0.1); I.set(truck.lp.frequency, Math.min(9000, 14000 / (1 + h.d / 14)), 0.1); if (truck.pan.pan) I.set(truck.pan.pan, h.pan, 0.1); return true;
  }

  function init() {
    if (ready) return; if (!I.init()) return; ready = true;
    syn.init({ AC: I.AC, efek: I.bus.efek, musik: null, noise: I.noise }); mesin.init(); tempat.init(); radio.init(); syn.music(radio.input); radio.start();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { radio.sleep(); if (truck) truck.el.pause(); I.AC.suspend(); } else { I.AC.resume(); radio.wake(); } });
  }
  function update(dt, i) {
    if (!ready) return; info = i; clock += dt; I.ear = { x: i.x, z: i.z, yaw: i.yaw }; I.desk(i);
    const quiet = i.paused ? 0 : dt; i.duck = truck && truck.v > 0.15 && clock - truck.t < 0.5 ? 0.25 : 1; mesin.update(quiet || 1e-4, i.paused ? { ...i, near: [], cops: [], horn: false } : i); tempat.update(quiet, i); radio.update(dt, i);
    if (truck && clock - truck.t > 0.5 && !truck.el.paused) { I.set(truck.g.gain, 0, 0.15); if (clock - truck.t > 1.5) { truck.el.pause(); truck.v = 0; } } else if (truck && i.paused) I.set(truck.g.gain, 0, 0.1);
    /* what the newsreaders hear about */
    if (i.kind !== told.kind) { if (told.kind) radio.tell({ hujan: 'hujan', badai: 'badai', asap: 'asap', kering: 'panas' }[i.kind] || ''); told.kind = i.kind; } if (i.flood && !told.flood) radio.tell('banjir', true); told.flood = i.flood; if (i.event !== told.event) { told.event = i.event; radio.tell({ ular: 'ular', horeg: 'horeg', damkar: 'damkar', lubang: 'lubang' }[i.event] || ''); }
    /* the police: a loudspeaker on the car behind you, or their radio when you sit in one of theirs */
    if (!i.paused) { polT -= dt; const c = i.cops[0]; if (polT <= 0) { polT = rnd(8, 15); if (c && i.car && i.car.spec.key === 'polisi') S('orang', 'pol', { v: 0.55, n: one([2, 3]), bus: 'dekat' }); else if (c && I.hear(c, 9, 75).d < 60) S('orang', 'pol', { v: 1, n: one([0, 1]), p: c, ref: 13, far: 75, bus: 'orang', echo: 2 }); } }
  }
  return {
    init, resume() { I.resume(); radio.wake(); }, update, sfx, loadLive: radio.loadLive, set onChange(f) { radio.onChange = f; }, get live() { return radio.live; }, gameNames: radio.names, current: radio.current, select: radio.select, toggleBank: radio.bank, addCustom: radio.add, nextStation: radio.next, stationName: radio.name,
    /** lets you hear a group while the game is paused */
    sample(pack, key, group) { if (ready) S(pack, key, { v: 0.7 * (group === 'semua' ? 1 : I.level(group)), bus: 'ui', n: 0, echo: 0 }); },
    toggleMute() { I.muted = !I.muted; return I.muted; }, get ready() { return ready; }, tell: radio.tell, get volume() { return I.vol; }, setVolume: I.setVol, desk: I, mesin, tempat, radio, get info() { return info; },
  };
}
