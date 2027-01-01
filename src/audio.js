// All sound for Nusa Kirana is synthesised at runtime with WebAudio: no samples, no recordings.
// The radio stations are original algorithmic compositions.
export function createAudio() {
  let AC = null, master, sfxBus, ambBus, musicIn, musicBus, musicLP, delay, noiseBuf, muted = false;
  let eng1, eng2, engLP, engGain, scrGain, windGain, hornGain, sirOsc, sirGain, oceanGain, humGain, rainGain, rainLP, passOsc, passGain, cricketT = 0, birdT = 0;
  let station = 0, step = 0, nextT = 0, clock = 0;
  const mf = n => 440 * Math.pow(2, (n - 69) / 12);
  function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const gain = (v, to) => { const g = AC.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; if (to) b.connect(to); return b; };
  const osc = (type, f, to) => { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  const loopNoise = to => { const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(to); s.start(0, Math.random() * 1.5); return s; };
  const set = (p, v, tc = 0.06) => p.setTargetAtTime(v, AC.currentTime, tc);

  function init() {
    if (AC) return;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; return; }
    const comp = AC.createDynamicsCompressor(); comp.connect(AC.destination);
    master = gain(0.85, comp); sfxBus = gain(1, master); ambBus = gain(0.7, master);
    musicBus = gain(0, master); musicLP = filt('lowpass', 16000, 0.5, musicBus); musicIn = gain(1, musicLP);
    delay = AC.createDelay(1); delay.delayTime.value = 0.36; const fb = gain(0.32, delay); delay.connect(fb); delay.connect(musicIn);
    const n = AC.sampleRate * 2; noiseBuf = AC.createBuffer(1, n, AC.sampleRate); const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    engGain = gain(0, sfxBus); engLP = filt('lowpass', 400, 2, engGain); eng1 = osc('sawtooth', 60, engLP); eng2 = osc('square', 30, gain(0.5, engLP));
    scrGain = gain(0, sfxBus); loopNoise(filt('bandpass', 1900, 4, scrGain));
    windGain = gain(0, sfxBus); loopNoise(filt('lowpass', 520, 0.5, windGain));
    hornGain = gain(0, sfxBus); const hl = filt('lowpass', 2600, 1, hornGain); osc('square', 392, hl); osc('square', 494, hl);
    sirGain = gain(0, sfxBus); sirOsc = osc('sawtooth', 700, filt('bandpass', 1100, 0.8, sirGain));
    oceanGain = gain(0, ambBus); loopNoise(filt('lowpass', 650, 0.4, oceanGain));
    rainGain = gain(0, ambBus); rainLP = filt('lowpass', 3000, 0.3, rainGain); loopNoise(rainLP);
    humGain = gain(0, ambBus); loopNoise(filt('lowpass', 130, 0.6, humGain));
    passGain = gain(0, sfxBus); passOsc = osc('sawtooth', 70, filt('lowpass', 320, 1, passGain));
    setInterval(schedule, 40);
  }
  function resume() { if (AC && AC.state === 'suspended') AC.resume(); }

  /* ---------------------------------------------------------- one-shot voices */
  function voice(t, f, dur, vol, type = 'sawtooth', o = {}) {
    if (!AC) return;
    const os = AC.createOscillator(), g = AC.createGain(), a = o.a || 0.005; os.type = type;
    os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    if (o.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5.5; lg.gain.value = f * o.vib; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + 0.1); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + Math.max(a, dur * (o.hold === undefined ? 0.5 : o.hold))); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (o.lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(o.lp, t); if (o.lpTo) fl.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur); fl.Q.value = o.q || 1; g.connect(fl); out = fl; }
    os.connect(g); out.connect(o.bus || musicIn);
    if (o.send) { const s = AC.createGain(); s.gain.value = o.send; out.connect(s); s.connect(delay); }
    os.start(t); os.stop(t + dur + 0.05);
  }
  function nz(t, dur, vol, type, freq, q = 1, bus) {
    if (!AC) return;
    const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || musicIn); s.start(t, Math.random() * 1.5, dur + 0.05);
  }
  const now = () => AC ? AC.currentTime + 0.005 : 0;
  const S = (f, to, dur, vol, type, delayT = 0, o = {}) => voice(now() + delayT, f, dur, vol, type, Object.assign({ bus: sfxBus, to }, o));
  const N = (dur, vol, type, freq, q, delayT = 0) => nz(now() + delayT, dur, vol, type, freq, q, sfxBus);
  const sfx = {
    pick: () => { S(880, 1320, 0.12, 0.16, 'triangle'); S(1320, 1760, 0.2, 0.13, 'triangle', 0.09); },
    cash: () => { S(1568, 1568, 0.25, 0.12, 'sine', 0); S(2093, 2093, 0.4, 0.12, 'sine', 0.08); N(0.05, 0.1, 'highpass', 6000, 1, 0); },
    token: () => [1047, 1319, 1568, 2093, 2637].forEach((f, k) => S(f, f, 0.22, 0.09, 'sine', k * 0.06)),
    pass: () => { [523, 659, 784, 1047, 1319].forEach((f, k) => S(f, f, 0.3, 0.14, 'triangle', k * 0.11)); S(262, 262, 0.9, 0.12, 'sawtooth', 0, { lp: 900 }); sfx.cash(); },
    fail: () => { S(330, 110, 0.8, 0.16, 'sawtooth', 0, { lp: 1200 }); S(247, 82, 0.9, 0.12, 'sawtooth', 0.12, { lp: 900 }); },
    crash: v => { const k = Math.min(1, v / 28); N(0.3, 0.25 + k * 0.5, 'lowpass', 1400, 0.7); N(0.12, 0.2 + k * 0.3, 'bandpass', 3200, 2); S(170, 55, 0.25, 0.3 + k * 0.3, 'sine'); if (k > 0.4) N(0.5, 0.15, 'highpass', 5000, 1, 0.05); },
    boom: () => { N(1.6, 1.1, 'lowpass', 320, 0.5); N(0.5, 0.6, 'lowpass', 2400, 0.5); S(95, 28, 1.2, 0.9, 'sine'); for (let k = 0; k < 6; k++) N(0.08, 0.2, 'highpass', 3000, 1, 0.3 + Math.random() * 1.1); },
    door: () => { S(150, 70, 0.1, 0.35, 'sine'); N(0.04, 0.2, 'bandpass', 1800, 2); N(0.06, 0.18, 'lowpass', 600, 1, 0.16); },
    step: run => N(0.05, run ? 0.11 : 0.07, 'bandpass', 500 + Math.random() * 500, 1.2),
    land: (v = 6) => { const k = Math.min(1.5, 0.35 + v / 11); S(110, 50, 0.12, 0.3 * k, 'sine'); N(0.08, 0.12 * k, 'lowpass', 500, 1); },
    thud: v => { const k = Math.min(1, 0.15 + v / 14); S(95, 38, 0.16, 0.4 * k, 'sine'); N(0.12, 0.3 * k, 'lowpass', 380, 0.8); N(0.05, 0.08 * k, 'bandpass', 1500, 1.5, 0.01); },
    knock: (say, v) => { const k = Math.min(1, v / 12); if (k < 0.04) return; const f = 0.9 + Math.random() * 0.25; if (say === 'metal') { for (const h of [410, 1090, 1730]) S(h * f, h * f * 0.98, 0.5, 0.10 * k, 'triangle'); N(0.1, 0.3 * k, 'bandpass', 2600, 2); } else if (say === 'wood') { S(330 * f, 210, 0.08, 0.28 * k, 'triangle'); N(0.06, 0.25 * k, 'bandpass', 1100, 3); N(0.05, 0.14 * k, 'bandpass', 1500, 3, 0.05); } else if (say === 'hollow') { S(150 * f, 88, 0.26, 0.36 * k, 'sine'); S(420 * f, 300, 0.1, 0.10 * k, 'triangle'); N(0.06, 0.16 * k, 'bandpass', 900, 2); } else if (say === 'hard') { S(760 * f, 520, 0.07, 0.14 * k, 'triangle'); N(0.08, 0.28 * k, 'bandpass', 2300, 2); } else if (say === 'soft') N(0.12, 0.26 * k, 'lowpass', 700, 0.8); else { S(230 * f, 130, 0.08, 0.2 * k, 'triangle'); N(0.06, 0.2 * k, 'bandpass', 1300, 1.6); } },
    star: () => { S(990, 990, 0.1, 0.12, 'square', 0, { lp: 3000 }); S(1320, 1320, 0.16, 0.12, 'square', 0.11, { lp: 3000 }); },
    clear: () => [1319, 1047, 784, 1047].forEach((f, k) => S(f, f, 0.28, 0.1, 'sine', k * 0.12)),
    yell: () => { const f = 420 + Math.random() * 260; S(f, f * 0.62, 0.38, 0.16, 'sawtooth', 0, { lp: 1700, q: 5, vib: 0.03 }); },
    honk: (dist, bike) => { const v = 0.22 * Math.max(0, 1 - dist / 45); if (v <= 0) return; const b = bike ? 620 : 410; for (const f of [b, b * 1.26]) { S(f, f, 0.2, v, 'square', 0, { lp: 2600, hold: 0.9 }); S(f, f, 0.34, v, 'square', 0.27, { lp: 2600, hold: 0.9 }); } },
    hum: (f, v = 1) => { S(f, f * 1.004, 0.5, 0.11 * v, 'sine'); S(f * 2.01, f * 2, 0.32, 0.045 * v, 'triangle'); }, shutter: () => { N(0.03, 0.3, 'highpass', 3000, 0.8); N(0.05, 0.22, 'bandpass', 1500, 1, 0.07); },
    satwa: (k, v) => { const o = 0.05 * v;      // animal voices, all made here
      if (k === 'jago') { S(420, 640, 0.16, o * 1.5, 'sawtooth'); S(640, 820, 0.14, o * 1.5, 'sawtooth', 0.2); S(700, 940, 0.24, o * 1.7, 'sawtooth', 0.38); S(900, 430, 0.75, o * 1.8, 'sawtooth', 0.66); }
      else if (k === 'ayam') for (let i = 0; i < 4; i++) S(430 + Math.random() * 90, 330, 0.07, o, 'square', i * 0.17); else if (k === 'kucing') { S(620, 880, 0.18, o * 1.2, 'triangle'); S(880, 520, 0.42, o * 1.2, 'triangle', 0.17); }
      else if (k === 'anjing') for (const t of [0, 0.26]) { S(360, 150, 0.13, o * 2, 'sawtooth', t); N(0.08, o * 1.2, 'bandpass', 900, 1.2, t); } else if (k === 'kambing') for (let i = 0; i < 7; i++) S(430 + (i % 2) * 60, 400, 0.08, o * 1.1, 'sawtooth', i * 0.075);
      else if (k === 'sapi') { S(150, 190, 0.5, o * 2.2, 'sawtooth'); S(190, 118, 0.9, o * 2.2, 'sawtooth', 0.45); } else if (k === 'gajah') { S(330, 760, 0.35, o * 1.7, 'sawtooth'); S(760, 420, 0.7, o * 1.7, 'sawtooth', 0.32); N(0.9, o, 'bandpass', 1400, 2); }
      else if (k === 'monyet') for (let i = 0; i < 5; i++) S(700 + Math.random() * 500, 480, 0.08, o * 1.2, 'square', i * 0.12); else if (k === 'orangutan') { S(120, 260, 0.8, o * 2, 'triangle'); S(260, 110, 1.2, o * 2, 'triangle', 0.8); }
      else if (k === 'harimau') { S(110, 60, 1.1, o * 2.4, 'sawtooth'); N(1.0, o * 1.6, 'lowpass', 500, 1); } else if (k === 'komodo') N(0.9, o * 1.6, 'highpass', 2600, 0.8); else if (k === 'camar') for (let i = 0; i < 3; i++) S(1500, 950, 0.2, o, 'triangle', i * 0.27);
      else if (k === 'rangkong') for (let i = 0; i < 4; i++) S(260, 420, 0.16, o * 1.6, 'sawtooth', i * 0.24); else if (k === 'elang') S(2400, 1500, 0.8, o * 0.9, 'triangle'); else if (k === 'cendrawasih') for (let i = 0; i < 5; i++) S(900 + i * 60, 1300, 0.14, o, 'triangle', i * 0.2); },
    saw: v => { S(88, 150, 0.55, 0.09 * v, 'sawtooth'); S(176, 290, 0.55, 0.04 * v, 'square'); N(0.55, 0.07 * v, 'bandpass', 1100, 1.5); },
    spray: () => { N(1.3, 0.35, 'highpass', 4200, 0.7); N(0.9, 0.2, 'bandpass', 2600, 1, 0.5); },
    clop: v => { const k = Math.max(0.05, v); S(760, 420, 0.05, 0.13 * k, 'triangle'); N(0.03, 0.1 * k, 'bandpass', 1500, 3); S(700, 400, 0.05, 0.1 * k, 'triangle', 0.13); },
    bell: () => { for (const k of [0, 0.17]) { S(2100, 2100, 0.45, 0.1, 'sine', k, { hold: 0.02 }); S(3160, 3160, 0.25, 0.05, 'sine', k, { hold: 0.02 }); } },
    water: v => { N(0.34, 0.2 * v, 'bandpass', 1900 + Math.random() * 500, 0.7); N(0.3, 0.12 * v, 'highpass', 5200, 0.6, 0.02); },
    kick: v => { S(118, 38, 0.3, 0.85 * v, 'sine'); S(58, 44, 0.36, 0.4 * v, 'sine', 0.02); N(0.03, 0.12 * v, 'highpass', 3800, 0.8); },      // the bass of a sound truck
    telolet: () => { [[659, 0.13], [784, 0.13], [1047, 0.2], [784, 0.13], [880, 0.13], [1047, 0.34]].reduce((t, [f, d]) => { for (const k of [1, 1.5]) S(f * k, f * k, d + 0.05, k > 1 ? 0.06 : 0.13, 'square', t, { lp: 3000, hold: 0.85 }); return t + d; }, 0); },      // our own little tune on an air horn
    totot: v => { for (const t of [0, 0.19]) S(520, 520, 0.14, 0.2 * v, 'square', t, { lp: 2200, hold: 0.9 }); for (const t of [0.5, 0.82]) S(430, 1250, 0.28, 0.13 * v, 'sawtooth', t, { lp: 2600, hold: 0.8 }); },
    nino: v => { S(960, 960, 0.48, 0.13 * v, 'triangle', 0, { hold: 0.9 }); S(720, 720, 0.5, 0.13 * v, 'triangle', 0.52, { hold: 0.9 }); },
    prit: () => { for (const t of [0, 0.22]) { S(2350, 2420, 0.17, 0.09, 'square', t, { lp: 5200, hold: 0.8 }); N(0.16, 0.08, 'bandpass', 2700, 4, t); } },
    notif: () => { S(1175, 1175, 0.12, 0.13, 'sine'); S(1568, 1568, 0.22, 0.13, 'sine', 0.11); },
    pop: v => { N(0.05, 0.55 * v, 'highpass', 1500, 0.7); S(300, 80, 0.06, 0.3 * v, 'square'); },
    gong: (v, note = 0) => { const f = 294 * 2 ** (note / 12); S(f, f * 0.995, 0.5, 0.2 * v, 'triangle'); S(f * 2.76, f * 2.7, 0.22, 0.07 * v, 'sine'); },
    ui: () => S(660, 880, 0.06, 0.1, 'square', 0, { lp: 2500 }),
    thunder: d => { const w = Math.min(3, d / 90), v = Math.max(0.12, 1 - d / 190); if (d < 40) { N(0.25, 0.7 * v, 'highpass', 1800, 0.6); N(0.5, 0.6 * v, 'bandpass', 700, 0.6); } N(3.2, 0.9 * v, 'lowpass', 190, 0.5, w); N(1.8, 0.5 * v, 'lowpass', 420, 0.5, w + 0.25); S(60, 30, 2.4, 0.35 * v, 'sine', w); },
    rumble: k => { const v = Math.max(0, Math.min(1.4, k)); N(1.5, 0.5 * v, 'lowpass', 140, 0.6); S(44, 30, 1.3, 0.3 * v, 'sine'); },
    alarm: () => { S(420, 860, 1.1, 0.1, 'sawtooth', 0, { lp: 2200, hold: 0.8 }); S(860, 420, 1.2, 0.1, 'sawtooth', 1.1, { lp: 2200, hold: 0.8 }); },
    crack: v => { const k = Math.max(0, v); for (let n = 0; n < 4; n++) N(0.05, 0.35 * k, 'bandpass', 1400 + Math.random() * 1400, 2, n * 0.09 + Math.random() * 0.05); N(0.5, 0.18 * k, 'lowpass', 900, 1, 0.3); },
    cough: () => { for (const t of [0, 0.24]) { N(0.13, 0.22, 'bandpass', 780, 1.6, t); S(190, 110, 0.12, 0.12, 'sawtooth', t, { lp: 800 }); } },
    splash: v => { N(0.22, 0.14 * v, 'bandpass', 900, 0.8); N(0.3, 0.08 * v, 'highpass', 3200, 0.7, 0.04); },
    stall: () => { for (const t of [0, 0.35, 0.7]) { S(74, 48, 0.22, 0.22, 'sawtooth', t, { lp: 500 }); N(0.12, 0.12, 'lowpass', 600, 1, t); } },
    radio: () => { N(0.18, 0.12, 'bandpass', 2400, 3); S(1200, 500, 0.1, 0.05, 'sine'); },
  };

  /* ------------------------------------------------------------ instruments */
  const kick = (t, v = 0.85) => voice(t, 150, 0.24, v, 'sine', { to: 40, hold: 0.1 });
  const snare = (t, v = 0.4) => { nz(t, 0.17, v, 'highpass', 1700); voice(t, 200, 0.1, v * 0.6, 'triangle', { to: 120 }); };
  const hat = (t, v = 0.14, open) => nz(t, open ? 0.2 : 0.04, v, 'highpass', 7500);
  const bell = (t, n, dur, v, send = 0.15) => { const f = mf(n); voice(t, f, dur, v, 'sine', { hold: 0.02, send }); voice(t, f * 2.76, dur * 0.5, v * 0.35, 'sine', { hold: 0.02 }); voice(t, f * 5.4, dur * 0.2, v * 0.18, 'sine', { hold: 0.02 }); };

  function melody(seed, scale, len, restP, startIdx) {      // seeded random-walk phrase, AABA form
    const r = seeded(seed), ph = () => { const a = []; let i = startIdx; for (let k = 0; k < len; k++) { i = Math.max(0, Math.min(scale.length - 1, i + Math.floor(r() * 5) - 2)); a.push(r() < restP ? -1 : scale[i]); } return a; };
    const A = ph(), B = ph(); return [...A, ...A, ...B, ...A];
  }
  const stations = [
    (() => {   // SENJA FM - night-drive synth pop
      const ch = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], mel = melody(11, [69, 72, 74, 76, 79, 81, 84], 16, 0.3, 3);
      return { name: 'Senja FM 98.7', bpm: 104, play(s, t, d) {
        const bar = Math.floor(s / 16), c = ch[bar % 4], q = s % 16, sec = Math.floor(bar / 4) % 4;
        if (q % 4 === 0) kick(t); if (q % 8 === 4) snare(t); hat(t, q % 2 ? 0.06 : 0.13, q % 8 === 6);
        if (q % 2 === 0) voice(t, mf(c[0] - 24 + (q % 8 === 6 ? 12 : 0)), d * 1.8, 0.3, 'sawtooth', { lp: 700, lpTo: 180, q: 4 });
        if (q === 0) for (const n of c) { voice(t, mf(n), d * 16, 0.05, 'sawtooth', { a: 0.4, lp: 1100, hold: 0.8 }); voice(t, mf(n) * 1.005, d * 16, 0.04, 'sawtooth', { a: 0.4, lp: 1100, hold: 0.8 }); }
        if (sec >= 1) voice(t, mf(c[[0, 1, 2, 1][q % 4]] + 12), d * 0.9, 0.05, 'square', { lp: 2400, send: 0.45 });
        if (sec >= 2 && q % 2 === 0) { const n = mel[(Math.floor(s / 2)) % mel.length]; if (n > 0) voice(t, mf(n), d * 2.6, 0.085, 'sawtooth', { lp: 3200, vib: 0.006, send: 0.4, a: 0.02 }); }
      } };
    })(),
    (() => {   // RADIO KIRANA - upbeat koplo-flavoured groove with a suling-style lead
      const ch = [[57, 60, 64], [57, 60, 64], [62, 65, 69], [62, 65, 69], [52, 56, 59], [52, 56, 59], [57, 60, 64], [52, 56, 59]], mel = melody(29, [69, 71, 72, 74, 76, 77, 80, 81, 83, 84], 16, 0.22, 4);
      const tak = [0, 2, 6, 8, 10, 14], dut = [4, 7, 12, 15];
      return { name: 'Radio Kirana 101.4', bpm: 140, play(s, t, d) {
        const bar = Math.floor(s / 16), c = ch[bar % 8], q = s % 16;
        if (tak.includes(q)) voice(t, 340, 0.07, 0.3, 'triangle', { to: 260, hold: 0.05 });
        if (dut.includes(q)) voice(t, 78, 0.22, 0.6, 'sine', { to: q === 7 || q === 15 ? 150 : 60, hold: 0.2 });
        if (q % 8 === 0) kick(t, 0.5); if (q % 4 === 2) { hat(t, 0.16); nz(t, 0.06, 0.08, 'bandpass', 5200, 6); }
        if (q % 8 === 0) voice(t, mf(c[0] - 24), d * 3.4, 0.34, 'triangle', { lp: 600 });
        if (q % 8 === 4) voice(t, mf(c[2] - 24), d * 1.8, 0.3, 'triangle', { lp: 600 });
        if (q % 8 === 6) voice(t, mf(c[0] - 12), d * 1.6, 0.26, 'triangle', { lp: 600 });
        if (q % 4 === 2) for (const n of c) voice(t, mf(n), d * 1.1, 0.045, 'square', { lp: 1800, hold: 0.7 });
        if (bar % 16 >= 4 && q % 2 === 0) { const n = mel[Math.floor(s / 2) % mel.length]; if (n > 0) { voice(t, mf(n + 1), 0.05, 0.07, 'sine', { to: mf(n) }); voice(t + 0.04, mf(n), d * 2.2, 0.13, 'sine', { vib: 0.012, send: 0.3, a: 0.03, hold: 0.7 }); voice(t + 0.04, mf(n) * 2, d * 2, 0.02, 'sine', { a: 0.03 }); } }
      } };
    })(),
    (() => {   // GAMELAN MALAM - slow interlocking bronze-bell patterns
      const sc = [62, 63, 67, 69, 70], r = seeded(7), core = Array.from({ length: 16 }, () => Math.floor(r() * 5));
      return { name: 'Gamelan Malam 88.0', bpm: 62, play(s, t, d) {
        const q = s % 64, b = Math.floor(q / 4), n = core[b % 16];
        if (q === 0) { voice(t, 55, 7, 0.5, 'sine', { hold: 0.02 }); voice(t, 56.3, 7, 0.4, 'sine', { hold: 0.02 }); voice(t, 110, 3, 0.1, 'sine', { hold: 0.02 }); }
        if (q === 32) voice(t, 98, 3.5, 0.3, 'sine', { hold: 0.02 });
        if (q % 16 === 8) voice(t, 147, 2, 0.14, 'sine', { hold: 0.02 });
        if (s % 4 === 0) bell(t, sc[n], d * 7, 0.16);
        if (s % 8 === 0) bell(t, sc[n] - 12, d * 10, 0.12, 0);
        if (s % 2 === 0) bell(t, sc[(n + (s % 4 === 0 ? 2 : 1)) % 5] + 12, d * 2.5, 0.07, 0.25);
        else if (Math.floor(s / 64) % 2) bell(t, sc[(n + 3) % 5] + 24, d * 1.6, 0.035, 0.3);
      } };
    })(),
    (() => {   // LOFI WARUNG - sleepy beats
      const ch = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], mel = melody(53, [72, 74, 76, 79, 81, 84], 8, 0.45, 2);
      return { name: 'Lofi Warung 93.3', bpm: 76, play(s, t, d) {
        const bar = Math.floor(s / 16), c = ch[bar % 4], q = s % 16, sw = q % 2 ? d * 0.28 : 0;
        if (q === 0 || q === 10) kick(t + sw, 0.7); if (q === 4 || q === 12) { nz(t, 0.14, 0.22, 'bandpass', 1500, 0.8); voice(t, 180, 0.08, 0.14, 'triangle', { to: 110 }); }
        if (q % 2 === 0) hat(t + (q % 4 === 2 ? d * 0.3 : 0), 0.06);
        if (q === 0 || q === 7) for (const n of c) voice(t + sw, mf(n), d * (q ? 5 : 7), 0.07, 'triangle', { lp: 1300, a: 0.02, hold: 0.3 });
        if (q === 0 || q === 10) voice(t + sw, mf(c[0] - 24), d * 5, 0.34, 'sine', { hold: 0.6 });
        if (q % 4 === 0 && bar % 8 >= 2) { const n = mel[Math.floor(s / 4) % mel.length]; if (n > 0) voice(t, mf(n), d * 5, 0.07, 'triangle', { lp: 2200, send: 0.45, a: 0.02, hold: 0.3 }); }
        if (Math.random() < 0.3) nz(t + Math.random() * d, 0.012, 0.05, 'highpass', 3000);
      } };
    })(),
    (() => {   // TEMPO DOELOE - keroncong-flavoured oldies: plucked cak and cuk, walking bass, flute, vinyl crackle
      const ch = [[60, 64, 67], [60, 64, 67], [65, 69, 72], [65, 69, 72], [67, 71, 74, 77], [67, 71, 74, 77], [60, 64, 67], [67, 71, 74]], mel = melody(1945, [72, 74, 76, 77, 79, 81, 83, 84, 86], 16, 0.3, 3);
      return { name: 'Tempo Doeloe 78.5', bpm: 92, play(s, t, d) {
        const bar = Math.floor(s / 16), c = ch[bar % 8], q = s % 16;
        if (q % 4 === 0) voice(t, mf(c[(q / 4) % c.length] - 24), d * 2.6, 0.3, 'sine', { hold: 0.15, lp: 500 });
        if (q % 4 === 2) for (const n of c) voice(t + 0.012 * (n % 3), mf(n), d * 0.8, 0.05, 'triangle', { hold: 0.1, lp: 2600 });
        if (q % 2 === 1) voice(t, mf(c[(q >> 1) % c.length] + 12), d * 0.7, 0.045, 'triangle', { hold: 0.08 });
        if (q % 8 === 6) voice(t, mf(c[1] + 12), d * 0.6, 0.04, 'triangle', { hold: 0.08 });
        if (q === 0 && bar % 2 === 0) voice(t, mf(c[0] - 12), d * 14, 0.05, 'sawtooth', { a: 0.3, lp: 700, vib: 0.004, hold: 0.8 });
        if (bar % 8 >= 2 && q % 2 === 0) { const n = mel[Math.floor(s / 2) % mel.length]; if (n > 0) { voice(t, mf(n), d * 2.8, 0.11, 'sine', { vib: 0.01, a: 0.05, hold: 0.7, send: 0.25 }); voice(t, mf(n) * 2, d * 2.4, 0.015, 'sine', { a: 0.05 }); } }
        if (Math.random() < 0.5) nz(t + Math.random() * d, 0.008, 0.06, 'highpass', 2500);
      } };
    })(),
    (() => {   // ARCADE 8-BIT - chiptune: square-wave arpeggios, triangle bass, noise drums
      const ch = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], mel = melody(1986, [69, 72, 74, 76, 79, 81, 84, 86, 88], 16, 0.25, 4);
      return { name: 'Arcade 8-bit 90.9', bpm: 148, play(s, t, d) {
        const bar = Math.floor(s / 16), c = ch[bar % 8], q = s % 16, sec = Math.floor(bar / 8) % 3;
        voice(t, mf(c[q % 3] + (q % 6 > 2 ? 12 : 0)), d * 0.9, 0.035, 'square', { hold: 0.9 });
        if (q % 2 === 0) voice(t, mf(c[0] - 24 + (q % 8 === 6 ? 7 : 0)), d * 1.7, 0.22, 'triangle', { hold: 0.9 });
        if (q % 4 === 0) voice(t, 160, 0.09, 0.3, 'triangle', { to: 45, hold: 0.05 });
        if (q % 8 === 4) nz(t, 0.11, 0.16, 'highpass', 1800); if (q % 2 === 1) nz(t, 0.025, 0.06, 'highpass', 7000);
        if (sec >= 1) { const n = mel[s % mel.length]; if (n > 0 && q % 2 === 0) voice(t, mf(n), d * 1.8, 0.07, 'square', { vib: 0.012, hold: 0.85 }); }
        if (sec === 2 && q % 4 === 3) voice(t, mf(c[2] + 24), d * 0.5, 0.03, 'square', { to: mf(c[2] + 36), hold: 0.9 });
      } };
    })(),
  ];
  function schedule() {
    if (!AC || station < 0 || AC.state !== 'running') return;
    const st = stations[station], d = 60 / st.bpm / 4;
    if (nextT < AC.currentTime) nextT = AC.currentTime + 0.06;
    while (nextT < AC.currentTime + 0.25) { st.play(step, nextT, d); nextT += d; step++; }
  }

  /* ----------------------------------------------------- continuous update */
  function update(dt, i) {
    if (!AC) return;
    clock += dt;
    set(master.gain, muted ? 0 : 0.85);
    if (live.el) live.el.volume = muted ? 0 : (i.inCar ? 0.75 : 0.35);
    const run = i.paused ? 0 : 1;
    set(sfxBus.gain, run); set(ambBus.gain, run * 0.7);
    set(musicBus.gain, station < 0 ? 0 : (i.inCar ? 0.5 : 0.2) * (i.paused ? 0.6 : 1), 0.3); set(musicLP.frequency, i.inCar ? 15000 : 4500, 0.3);
    // engine with simple gear shifts
    const r = Math.min(0.999, i.speed / (i.max || 30)), gr = Math.min(4, Math.floor(r * 5)), fr = r * 5 - gr, rpm = (gr === 0 ? 0.08 : 0.3) + (gr === 0 ? 0.92 : 0.7) * fr;
    const f = (i.bike ? 82 : 52) * (1 + rpm * 1.7);
    set(eng1.frequency, f, 0.05); set(eng2.frequency, f * 0.5, 0.05); set(engLP.frequency, 260 + rpm * 900 + i.thr * 600, 0.08);
    set(engGain.gain, i.inCar && !i.silent ? 0.045 + i.thr * 0.05 + rpm * 0.02 : 0, 0.08);
    set(scrGain.gain, i.inCar ? Math.min(0.16, Math.max(0, (i.slip - 3.5) * 0.03)) : 0, 0.05);
    set(windGain.gain, i.inCar ? Math.min(0.14, i.speed * i.speed / 9000) : 0, 0.2);
    set(hornGain.gain, i.horn ? 0.13 : 0, 0.015);
    set(sirOsc.frequency, 760 + 330 * Math.sin(clock * 4.2), 0.03); set(sirGain.gain, i.sirenDist < 170 ? 0.012 + 0.07 * (1 - i.sirenDist / 170) : 0, 0.15);
    set(oceanGain.gain, Math.max(0, 1 - i.shore / 90) * (0.1 + 0.07 * Math.sin(clock * 0.7) + 0.04 * Math.sin(clock * 0.23)), 0.3);
    set(rainGain.gain, (i.rain || 0) * (i.inCar ? 0.1 : 0.2), 0.6); set(rainLP.frequency, i.inCar ? 900 : 3600, 0.4);
    set(humGain.gain, 0.16 * (1 - i.night * 0.5), 0.5);
    set(passOsc.frequency, 55 + i.nearSpeed * 5, 0.1); set(passGain.gain, i.nearDist < 22 ? 0.05 * (1 - i.nearDist / 22) : 0, 0.12);
    if (!i.paused) {      // little ambient creatures
      cricketT -= dt; birdT -= dt;
      if (i.night > 0.6 && cricketT <= 0) { cricketT = 0.5 + Math.random() * 1.6; const b = 4200 + Math.random() * 600; for (let k = 0; k < 4; k++) voice(now() + k * 0.06, b, 0.04, 0.012, 'sine', { bus: ambBus }); }
      if (i.night < 0.3 && !(i.rain > 0.3) && birdT <= 0) { birdT = 1.5 + Math.random() * 5; const b = 2200 + Math.random() * 1500; for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) voice(now() + k * 0.13, b, 0.09, 0.02, 'sine', { bus: ambBus, to: b * (0.8 + Math.random() * 0.5) }); }
    }
  }
  /* ------------------------------------------------- live internet radio */
  // Real stations are streamed straight from the broadcaster with a plain <audio> element.
  const live = { list: [], idx: 0, el: null, on: false, loaded: false, msg: '' };
  let onChange = () => {};
  const custom = () => { try { return JSON.parse(localStorage.getItem('nk_radio') || '[]'); } catch (e) { return []; } };
  // Built-in presets taken from the community-run Radio Browser directory (radio-browser.info), so the list is never empty.
  const PRESETS = [['Retro · Radio Manggarai 88 (ID oldies)', 'https://radiomanggarai88.online/listen/rm88/radio.mp3'], ['Retro · Suara Soneta (ID dangdut)', 'https://a2.siar.us//listen//suarasoneta//radio.mp3'],
    ['Retro · Mettaswara Java (ID)', 'https://mettaswara.com:8700//java'], ['Retro · Heart 80s', 'https://media-ssl.musicradio.com/Heart80sMP3'], ['Retro · Gold (oldies)', 'https://media-ssl.musicradio.com/GoldMP3'],
    ['Retro · Classic Vinyl HD', 'https://icecast.walmradio.com:8443/classic'], ['Retro · Retro Radio (HU)', 'https://icast.connectmedia.hu/5001/live.mp3'], ['Retro · Lofi Chiptune Radio', 'https://a5.asurahosting.com:8150/radio.mp3'],
    ['Retro · 24/7 Chiptune Radio', 'https://radio.zelerk.com/listen/chiptune/stream.mp3'], ['Retro · Gamesboro Game Music', 'https://radio.gamesboro.org/listen/gamesboro_radio/radio.mp3']];
  function loadLive() {
    if (live.loaded) return; live.loaded = true; live.list = custom();
    for (const [name, url] of PRESETS) if (!live.list.some(q => q.url === url)) live.list.push({ name, url });
    onChange();
    fetch('https://de1.api.radio-browser.info/json/stations/search?countrycode=ID&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30')
      .then(r => r.json()).then(a => {
        const seen = new Set(live.list.map(s => s.url));
        for (const s of a) {
          const url = s.url_resolved || s.url;
          if (!url || !/^https:/.test(url) || seen.has(url) || /\.(m3u8?|pls)($|\?)/i.test(url)) continue;
          seen.add(url); live.list.push({ name: String(s.name || 'Radio').trim().slice(0, 40), url });
        }
        onChange();
      }).catch(() => { live.msg = 'Live station list could not be loaded here. Add a stream URL below, or open the game file directly.'; onChange(); });
  }
  function playLive(i) {
    const n = live.list.length;
    if (!n) { live.on = false; live.msg = live.msg || 'No live stations yet. Add a stream URL in the pause menu.'; onChange(); return; }
    live.idx = ((i % n) + n) % n; live.on = true; station = -1; live.msg = 'Tuning...';
    if (!live.el) {
      live.el = new Audio(); live.el.preload = 'none';
      live.el.addEventListener('error', () => { if (live.on) { live.msg = 'Stream unavailable'; onChange(); } });
      live.el.addEventListener('playing', () => { live.msg = ''; onChange(); });
    }
    live.el.src = live.list[live.idx].url; const p = live.el.play(); if (p && p.catch) p.catch(() => {});
    sfx.radio(); onChange();
  }
  function stopLive() { live.on = false; live.msg = ''; if (live.el) { live.el.pause(); live.el.removeAttribute('src'); live.el.load(); } }
  function gameStation(k) { stopLive(); station = k; step = 0; nextT = 0; sfx.radio(); onChange(); }
  return {
    init, resume, update, sfx, loadLive,
    set onChange(f) { onChange = f; },
    get live() { return live; },
    gameNames: () => stations.map(s => s.name),
    current: () => live.on ? 'l' + live.idx : station < 0 ? 'off' : 'g' + station,
    select(v) { if (v === 'off') gameStation(-1); else if (v[0] === 'g') gameStation(+v.slice(1)); else playLive(+v.slice(1)); },
    toggleBank() { if (live.on) gameStation(0); else playLive(live.idx); },
    addCustom(name, url) {
      url = String(url || '').trim(); if (!/^https?:\/\/\S+$/.test(url)) return false;
      const st = { name: String(name || '').trim().slice(0, 40) || 'My stream', url }, c = custom().filter(s => s.url !== url); c.unshift(st);
      try { localStorage.setItem('nk_radio', JSON.stringify(c.slice(0, 20))); } catch (e) { /* storage is optional */ }
      live.list = [st, ...live.list.filter(s => s.url !== url)]; playLive(0); return true;
    },
    toggleMute() { muted = !muted; return muted; },
    nextStation() { if (live.on) playLive(live.idx + 1); else gameStation(station + 1 >= stations.length ? -1 : station + 1); },
    stationName: () => live.on ? 'LIVE · ' + live.list[live.idx].name + (live.msg ? ' (' + live.msg + ')' : '') : station < 0 ? 'Radio off' : stations[station].name,
    get ready() { return !!AC; },
  };
}
