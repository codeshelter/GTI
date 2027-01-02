// The sound of a place: a few long recordings that fade into each other as you walk, drive, as night falls and the rain begins,
// and on top of them single things that happen nearby: a rooster, a gecko, a hawker with a cart, a horn in the jam.
import { ISI } from './inti.js';
const rnd = (a, b) => a + Math.random() * (b - a), one = L => L[Math.floor(Math.random() * L.length)];
const LEVEL = { kota: 0.5, kotamalam: 0.55, pasar: 0.55, kampung: 0.55, kampungmalam: 0.5, pantai: 0.75, pelabuhan: 0.6, hutan: 0.7, hutanmalam: 0.6, sawah: 0.65, sungai: 0.7, hujan: 0.6, badai: 0.62, atap: 0.48, angin: 0.6, api: 0.9, dalam: 0.5, massa: 0.8, udara: 0.7, bawahair: 0.9 };
/* what a cart calls out: a voice and the thing it knocks or blows */
const CART = { sate: ['sate', 0], bakso: ['bakso', 'mangkok'], mieayam: [0, 'mangkok'], nasgor: ['nasgor', 'tektek'], tenda: ['nasgor', 'tektek'], sayur: ['sayur', 0], buah: ['buah', 0], ikan: ['ikan', 0], roti: ['roti', 'belandong'], tahu: ['tahu', 0], gorengan: ['tahu', 0], esteh: ['esdoger', 'dungdung'], es: ['esdoger', 'dungdung'], dawet: ['esdoger', 'dungdung'], cendol: ['esdoger', 'dungdung'], martabak: ['murah', 'tektek'], kelapa: ['esdoger', 0], kopi: [0, 'mangkok'] };

export function createTempat(I, syn) {
  const { gain, filt, set } = I, self = { on: {} }, L = {}; let ocean, rain, rainF, hum, wait = {}, cartT = 3, clock = 0;
  function init() { const B = I.bus.alam; ocean = gain(0, B); I.hiss(filt('lowpass', 650, 0.4, ocean)); rain = gain(0, B); rainF = filt('lowpass', 3000, 0.3, rain); I.hiss(rainF); hum = gain(0, B); I.hiss(filt('lowpass', 130, 0.6, hum)); }
  function get(k) { const q = L[k]; if (q) return q; const o = L[k] = { k, t: clock, v: 0 }; I.fetch('alam/' + k, true).then(f => Object.assign(o, f), () => { o.bad = true; }); return o; }
  function start(o) { o.g = gain(0, I.bus.alam); o.s = I.loop(o, 0.14, ISI.alam[o.k], o.g); }
  const at = (a = 14, b = 45, y = 0) => { const h = Math.random() * 6.283, d = rnd(a, b); return { x: I.ear.x + Math.sin(h) * d, z: I.ear.z + Math.cos(h) * d, y }; };
  /* k: a name for the clock; a..b: seconds between two of them */
  const now = (k, dt, yes, a, b, f) => { if (!yes) return; wait[k] = (wait[k] ?? rnd(a * 0.3, b)) - dt; if (wait[k] <= 0) { wait[k] = rnd(a, b); f(); } };
  const P = (pack, key, v, p, o) => I.play(pack, key, { v, p, bus: 'alam', ref: 11, far: 90, ...o });

  self.update = (dt, i) => {
    clock += dt; const W = i.place, n = i.night, d = 1 - n, T = {}, out = i.indoor ? 0.35 : 1, wet = i.rain || 0, calm = 1 - 0.7 * wet;
    T.kota = W.kota * d; T.kotamalam = W.kota * n; T.kampung = W.kampung * d * calm; T.kampungmalam = W.kampung * n * calm; T.hutan = W.hutan * d * calm; T.hutanmalam = W.hutan * n * calm; T.sawah = W.sawah * (0.5 + 0.5 * d) * calm; T.pasar = W.pasar * (0.25 + 0.75 * d); T.pantai = W.pantai; T.pelabuhan = W.pelabuhan; T.sungai = W.sungai;
    T.hujan = wet * (i.roof ? 0.35 : 1); T.atap = wet * (i.roof ? 1 : W.seng || 0); T.badai = (i.storm || 0) * (i.roof ? 0.5 : 1); T.angin = Math.min(1, Math.max(i.wind || 0, W.tinggi)); T.api = W.api; T.massa = W.massa; T.dalam = i.indoor ? 1 : 0; T.udara = Math.min(1, (i.rush || 0)); T.bawahair = i.under ? 1 : 0;
    if (i.car && i.car.spec.air) { T.angin *= 0.35; T.udara *= 0.5; } if (i.car && !i.car.spec.noEngine) for (const k of ['kota', 'kotamalam', 'kampung', 'kampungmalam', 'sawah', 'hutan', 'hutanmalam', 'sungai']) T[k] *= 0.6;
    const most = I.small ? 3 : i.rich ? 5 : 4, keep = Object.keys(T).filter(k => T[k] > 0.04).sort((a, b) => T[b] * LEVEL[b] - T[a] * LEVEL[a]).slice(0, most);
    if (!I.gone) for (const k of keep) { const o = get(k); o.t = clock; if (o.b && !o.s) start(o); }
    self.on = {}; for (const k in L) { const o = L[k]; if (!o.s) { if (!o.b && !o.bad) continue; if (o.b && clock - o.t > 50) delete L[k]; continue; } const v = keep.includes(k) ? T[k] * LEVEL[k] * (k === 'dalam' || k === 'atap' ? 1 : out) : 0; set(o.g.gain, v, 0.7); if (v) self.on[k] = +v.toFixed(2); else if (clock - o.t > 5) { o.s.stop(); o.g.disconnect(); o.s = null; } if (k === 'udara' && o.s) set(o.s.playbackRate, 0.8 + 0.5 * T.udara, 0.3); }
    /* without the recordings: the wind, water and rain the computer makes */
    const no = k => I.gone || (L[k] && L[k].bad); set(ocean.gain, no('pantai') ? W.pantai * (0.1 + 0.07 * Math.sin(clock * 0.7) + 0.04 * Math.sin(clock * 0.23)) : 0, 0.3); set(rain.gain, no('hujan') ? wet * (i.roof ? 0.1 : 0.2) : 0, 0.6); set(rainF.frequency, i.roof ? 900 : 3600, 0.4); set(hum.gain, I.gone ? 0.16 * (1 - n * 0.5) : 0, 0.5);
    if (i.paused) return; if (I.gone) return old(dt, i); if (i.indoor || i.high) return;

    /* little things, each somewhere around you */
    const h = i.time, dry = wet < 0.3, live = W.kampung + W.hutan * 0.8 + W.sawah + W.taman;
    now('burung', dt, d > 0.5 && dry && live + W.kota * 0.25 > 0.2, 3, 11, () => P('hewan', 'burung', 0.32, at(10, 40, 6), { r: rnd(0.9, 1.15) }));
    now('jago', dt, W.kampung > 0.3 && (h > 4 && h < 8 || Math.random() < 0.15), 7, 24, () => P('hewan', 'jago', 0.5, at(25, 70), { r: rnd(0.93, 1.08) }));
    now('ayam', dt, W.kampung > 0.4 && d > 0.5, 14, 40, () => P('hewan', 'ayam', 0.3, at(10, 28)));
    now('anjing', dt, W.kampung > 0.3 || W.kota > 0.4 && n > 0.6, 25, 80, () => { const p = at(35, 75); P('hewan', 'anjing', 0.5, p); P('hewan', 'anjing', 0.5, p, { t: rnd(0.6, 1.1) }); });
    now('kucing', dt, n > 0.6 && dry && (W.kampung > 0.3 || W.kota > 0.4), 50, 140, () => P('hewan', 'kucing', 0.3, at(12, 30)));
    now('kodok', dt, (n > 0.5 || wet > 0.2) && W.kampung + W.sawah + W.sungai + W.hutan > 0.3, 4, 13, () => P('hewan', 'kodok', 0.34, at(8, 26), { r: rnd(0.85, 1.15) }));
    now('tokek', dt, n > 0.6 && dry && W.kampung + W.hutan > 0.3, 30, 90, () => P('hewan', 'tokek', 0.4, at(10, 24, 3)));
    now('hantu', dt, n > 0.7 && dry && W.hutan + W.kampung * 0.4 > 0.3, 25, 80, () => P('hewan', 'hantu', 0.34, at(30, 70, 8)));
    now('monyet', dt, W.hutan > 0.5 && d > 0.4, 30, 90, () => P('hewan', 'monyet', 0.4, at(40, 80, 10)));
    now('klakson', dt, W.kota > 0.4, 7 + 22 * n, 18 + 40 * n, () => { const p = at(30, 75), m = Math.random() < 0.6, q = P('jalan', m ? 'klmotor' : 'klakson', 0.42, p); if (q && Math.random() < 0.5) P('jalan', m ? 'klmotor' : 'klakson', 0.38, p, { t: rnd(0.35, 0.6) }); });
    now('kerja', dt, W.kota > 0.3 && h > 8 && h < 16.5 && dry, 30, 80, () => { const p = at(35, 70); for (let k = 0; k < 5; k++) P('jalan', 'palu', 0.4, p, { t: k * 0.48 + rnd(0, 0.06) }); });
    now('kereta', dt, W.kota + W.kampung > 0.4, 110, 300, () => P('jalan', 'kereta', 0.5, at(60, 80)));
    now('petasan', dt, n > 0.5 && W.kampung > 0.3 && dry, 90, 260, () => P('jalan', 'petasan', 0.4, at(45, 80)));
    now('putu', dt, n > 0.5 && W.kampung + W.kota * 0.5 > 0.4 && h > 18, 40, 100, () => P('jalan', 'putu', 0.3, at(20, 45)));
    now('tektek', dt, n > 0.5 && W.kampung + W.kota * 0.5 > 0.4, 35, 90, () => P('jalan', 'tektek', 0.42, at(22, 50)));
    now('keliling', dt, d > 0.5 && dry && W.kampung > 0.3, 30, 90, () => { const [v, b] = one([['roti', 'belandong'], ['sayur', 0], ['rongsok', 0], ['esdoger', 'esdung'], ['bakso', 'mangkok']]), p = at(22, 48); if (b) P('jalan', b, 0.4, p); I.play('orang', v, { v: 0.55, p, t: b ? 1.5 : 0, bus: 'orang', ref: 10 }); });
    now('kentongan', dt, h < 4 && W.kampung > 0.3, 60, 170, () => P('jalan', 'kentongan', 0.5, at(40, 75)));
    now('bedug', dt, i.mosque && i.mosque.d < 110 && Math.abs(h - 18) < 0.12, 40, 60, () => P('jalan', 'bedug', 0.8, i.mosque, { ref: 22, far: 130 }));
    now('guntur', dt, (i.storm || 0) > 0.4, 14, 34, () => P('jalan', 'petirjauh', 0.6, at(50, 75)));
    now('ranting', dt, W.hutan > 0.6 && i.walk, 9, 24, () => P('jalan', 'semak', 0.3, at(6, 15)));
    now('layang', dt, W.pantai > 0.5 && d > 0.6 && (i.wind || 0) > 0.2, 30, 80, () => P('jalan', 'layangan', 0.25, at(14, 30, 14)));
    now('feri', dt, W.pelabuhan > 0.5, 90, 200, () => I.play('orang', 'kapal', { v: 0.5, p: at(30, 50), bus: 'orang', ref: 14, far: 100 }));
    now('teriak', dt, W.massa > 0.3, 2.5, 7, () => I.play('orang', one(['sorak', 'sorak', 'tepuk']), { v: 0.7, p: i.crowd || at(8, 25), bus: 'orang', ref: 12 }));
    now('pasar', dt, W.pasar > 0.35 && d > 0.4, 4, 11, () => I.play('orang', one(['murah', 'ikan', 'buah', 'sayur', 'tahu', 'tawa']), { v: 0.6, p: at(6, 22), bus: 'orang' }));
    now('orang', dt, !!i.ped, 9, 30, () => { const p = i.ped; I.play('orang', one(['tawa', 'batuk', 'tawa']), { v: 0.35, p, bus: 'orang', ref: 4, far: 20, r: p.her ? 1.06 : 0.94 }); });
    /* the nearest cart */
    cartT -= dt; if (i.cart && cartT <= 0) { const q = CART[i.cart.what]; cartT = rnd(8, 20); if (q) { const c = q[1] && Math.random() < 0.6 && P('jalan', q[1], 0.5, i.cart, { ref: 7, far: 45 }); if (q[0] && (!c || Math.random() < 0.6)) I.play('orang', q[0], { v: 0.62, p: i.cart, t: c ? c.dur + 0.15 : 0, bus: 'orang', ref: 7, far: 45 }); } }
  };
  let cricket = 0, bird = 0;
  function old(dt, i) {
    const t = I.AC.currentTime + 0.005; cricket -= dt; bird -= dt;
    if (i.night > 0.6 && cricket <= 0) { cricket = rnd(0.5, 2.1); const b = rnd(4200, 4800); for (let k = 0; k < 4; k++) syn.voice(t + k * 0.06, b, 0.04, 0.012, 'sine', { bus: I.bus.alam }); }
    if (i.night < 0.3 && !(i.rain > 0.3) && bird <= 0) { bird = rnd(1.5, 6.5); const b = rnd(2200, 3700); for (let k = 0; k < 2 + Math.random() * 3; k++) syn.voice(t + k * 0.13, b, 0.09, 0.02, 'sine', { bus: I.bus.alam, to: b * rnd(0.8, 1.3) }); }
  }
  return Object.assign(self, { init, files: L });
}
