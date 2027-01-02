// The radio. Every station runs its programme by the clock, so it goes on while you listen to another one: station calls, songs,
// the announcer, adverts, and news about what happens in the game right now. Songs are streamed, nothing waits for them.
// Real stations are streamed straight from the broadcaster with a plain <audio> element.
import { DIR, ISI } from './inti.js';
const SONG = { veteran: 'Pulang Lewat Veteran', payung: 'Payung Berdua', cicilan: 'Cicilan Motor', berlubang: 'Jalan Berlubang', lintang: 'Lintang Kirana', kembangapi: 'Kembang Api Laut', mirebus: 'Mi Rebus Jam Dua', atapseng: 'Hujan di Atap Seng', pelabuhan: 'Bulan di Pelabuhan', melati: 'Melati di Tepi Kali', kacagetar: 'Kaca Getar', jembatan: 'Jedag Jedug Lewat Jembatan' };
/* the news in a few English words, for the line on the screen */
const NEWS = { kejar1: 'police chase in the city', kejar2: 'the chase goes on', lolos: 'the chased car has vanished', tangkap: 'reckless driver arrested', hujan: 'rain, slippery roads', badai: 'storm warning, stay away from trees', asap: 'thick smoke, wear a mask', panas: 'very hot, drink water', banjir: 'knee-deep water in the kampungs', macet: 'every road to the centre is jammed', juara: 'an unknown driver helps the whole town', korupsi: 'the lost budget papers are found', hutan: 'illegal logging uncovered', damkar: 'firemen cut off another stuck ring', horeg: 'sound carnival shakes the roof tiles', ular: 'python asleep on a fruit stall', harga: 'rice and chilli dearer again', lubang: 'banana trees planted in the potholes', kirim: 'high waves, small boats wait' };
/* name, key of its clips, songs in order, which computer-made station stands in when the files are missing */
const STATIONS = [['Senja FM 98.7', 'senja', ['veteran', 'payung'], 0], ['Radio Kirana 101.4', 'koplo', ['cicilan', 'berlubang'], 1], ['Gamelan Malam 88.0', 'gamelan', ['lintang', 'kembangapi'], 2], ['Lofi Warung 93.3', 'lofi', ['mirebus', 'atapseng'], 3], ['Tempo Doeloe 78.5', 'keroncong', ['pelabuhan', 'melati'], 4], ['Arcade 8-bit 90.9', 'arcade', [], 5], ['Jedag FM 105.5', 'jedag', ['kacagetar', 'jembatan'], 1], ['Kabar Kirana 92.0', 'kabar', [], 3]];
const ADS = ['kopi', 'bengkel', 'jashujan', 'kerupuk', 'judi', 'helm', 'sampah'], has = k => k in ISI.radio, len = k => k === '8bit' ? 75 : ISI.radio[k] || 0;
/* Built-in presets taken from the community-run Radio Browser directory (radio-browser.info), so the list is never empty. */
const PRESETS = [['Retro · Radio Manggarai 88 (ID oldies)', 'https://radiomanggarai88.online/listen/rm88/radio.mp3'], ['Retro · Suara Soneta (ID dangdut)', 'https://a2.siar.us//listen//suarasoneta//radio.mp3'],
  ['Retro · Mettaswara Java (ID)', 'https://mettaswara.com:8700//java'], ['Retro · Heart 80s', 'https://media-ssl.musicradio.com/Heart80sMP3'], ['Retro · Gold (oldies)', 'https://media-ssl.musicradio.com/GoldMP3'],
  ['Retro · Classic Vinyl HD', 'https://icecast.walmradio.com:8443/classic'], ['Retro · Retro Radio (HU)', 'https://icast.connectmedia.hu/5001/live.mp3'], ['Retro · Lofi Chiptune Radio', 'https://a5.asurahosting.com:8150/radio.mp3'],
  ['Retro · 24/7 Chiptune Radio', 'https://radio.zelerk.com/listen/chiptune/stream.mp3'], ['Retro · Gamesboro Game Music', 'https://radio.gamesboro.org/listen/gamesboro_radio/radio.mp3']];

export function createRadio(I, syn) {
  const { gain, filt, set } = I, self = { at: 0, now: '', broken: false, said: [] }, file = location.protocol === 'file:'; let onChange = () => {}, tone, inp, static_, decks = null, deck = 0, prog = [], pos = 0, news = null, newsWait = 0, step = 0, nextT = 0, dt8 = 0, sky = {}, retryT = 0, started = false;
  let bell = [];      // news waiting to be read

  function init() {
    tone = gain(0, I.bus.radio); const lp = filt('lowpass', 16000, 0.5, tone), hp = filt('highpass', 20, 0.6, lp); inp = gain(1, hp); self.lp = lp; self.hp = hp; static_ = gain(0, I.bus.radio); I.hiss(filt('bandpass', 2600, 0.5, static_));
    decks = [0, 1, 2].map(k => { const el = new Audio(); el.preload = 'auto'; el.playsInline = true; const D = { el, k, g: null, v: 1 }; if (!file) { try { D.g = gain(1, inp); I.AC.createMediaElementSource(el).connect(D.g); } catch (e) { D.g = null; } }
      el.addEventListener('error', () => { if (!D.key || !el.src) return; if (!D.blob && !file) { D.blob = D.key; const key = D.key; fetch(`${DIR}radio/${key}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => { if (D.key !== key) return; el.src = URL.createObjectURL(b); if (D.go) play(D); }).catch(() => fail(D)); } else fail(D); });
      return D; });
    setInterval(schedule, 40);
  }
  function fail(D) { D.key = null; if (D.k === 2) { news = null; return; } self.broken = true; self.now = ''; step = 0; nextT = 0; onChange(); }
  function play(D) { const p = D.el.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') retryT = 1.5; }); }
  function cue(D, key, from = 0, go = true) { D.key = key; D.go = go; D.blob = null; D.el.src = `${DIR}radio/${key}.mp3`; if (from > 0.5) { const t = from, f = () => { D.el.removeEventListener('loadedmetadata', f); try { D.el.currentTime = Math.min(t, (D.el.duration || t + 1) - 1); } catch (e) { /* begins at the start then */ } }; D.el.addEventListener('loadedmetadata', f); } if (go) play(D); }
  function hush(D) { if (!D) return; D.go = false; D.key = null; D.el.pause(); }

  /* ------------------------------------------------------------- programmes */
  const day = k => { const h = sky.time ?? 12; return k === 'pagi' ? h >= 5 && h < 10 : h >= 19 || h < 4; };
  /* one round of a station: about five minutes, the same for everybody who listens at the same time */
  function round(st, n) {
    const [, k, songs] = STATIONS[st], c = x => `${k}_${x}`, L = [], put = x => { if (x === '8bit' || has(x)) L.push(x); }, turn = a => a[n % a.length];
    if (k === 'kabar') { put(c('buka')); const w = topics(), ever = ['harga', 'lubang', 'kirim', 'ular', 'horeg', 'damkar'].filter(x => !w.includes(x)); [...w, ...ever.slice(n % 3)].slice(0, 5).forEach((x, i) => { put('kabar_' + x); if (i === 2) { put('iklan_' + turn(ADS)); put(c('id1')); } }); put(c('tutup')); put('iklan_' + ADS[(n + 3) % 7]); put(c('id2')); return L; }
    if (k === 'arcade') return [c('id1'), '8bit', c('id2'), '8bit'];
    songs.forEach((s, i) => { put(c('id' + ((n * 2 + i) % 3 + 1))); const l = c('lagu' + (i + 1)); if (has(l)) put(l); put(s); const t = c('dj' + ((n + i) % 2 + 1)); if (i === 0) { const w = ['pagi', 'malam'].find(x => day(x) && has(c(x))); put(w && n % 2 === 0 ? c(w) : t); if (k !== 'gamelan') put('iklan_' + ADS[(n + st) % 7]); } else { put(t); if (k !== 'gamelan' && k !== 'lofi') put('iklan_' + ADS[(n + st + 3) % 7]); } });
    return L;
  }
  /* what there is to say about the game at this moment */
  function topics() { const s = sky, L = []; if (s.wanted > 1) L.push('kejar1'); if (s.flood) L.push('banjir'); if (s.kind === 'badai') L.push('badai'); else if (s.rain > 0.3) L.push('hujan'); if (s.kind === 'asap') L.push('asap'); if (s.kind === 'kering') L.push('panas'); if (s.time > 16 && s.time < 19) L.push('macet'); if (s.rep > 30) L.push('juara'); return [...new Set([...bell.splice(0), ...L])]; }
  function tune(k) {      // the station has been running all along: find out where it is
    self.at = k; self.now = ''; self.broken = false; step = 0; nextT = 0; if (decks) decks.slice(0, 2).forEach(hush); if (k < 0 || !decks || !started) return;
    const T = Date.now() / 1000 + k * 97, n = Math.floor(T / 420); prog = round(k, n); let t = T % 420; pos = 0; const total = prog.reduce((a, x) => a + len(x), 0); t %= total || 1; while (pos < prog.length - 1 && t > len(prog[pos])) t -= len(prog[pos++]); if (len(prog[pos]) - t < 4) { pos = (pos + 1) % prog.length; t = 0; } if (len(prog[pos]) < 20) t = 0; go(t);
  }
  function go(from = 0) {
    const key = prog[pos]; if (!key) return; self.item = key; self.now = SONG[key] || (key.startsWith('iklan') ? 'advert' : key.startsWith('kabar_') && NEWS[key.slice(6)] ? 'News: ' + NEWS[key.slice(6)] : ''); self.said.push(key); if (self.said.length > 40) self.said.shift(); onChange();
    if (key === '8bit') { dt8 = len('8bit') - from; decks.slice(0, 2).forEach(hush); return; } dt8 = 0; deck ^= 1; cue(decks[deck], key, from); self.since = 0;
  }
  function next() { pos++; if (pos >= prog.length) { prog = round(self.at, Math.floor(Date.now() / 420000) + self.said.length); pos = 0; } go(); }
  /** Something happened that the news will talk about. hot: the music makes room for it at once */
  self.tell = (key, hot) => { if (!has('kabar_' + key) || bell.includes(key)) return; if (hot && newsWait <= 0 && self.at >= 0 && !live.on && !self.broken && started && !['gamelan', 'arcade'].includes(STATIONS[self.at][1])) { newsWait = 75; news = { key, t: 0 }; cue(decks[2], 'kabar_' + key); self.said.push('kabar_' + key); onChange(); return; } bell.push(key); if (bell.length > 6) bell.shift(); };

  /* ----------------------------------------------- the computer-made stations */
  function schedule() {
    const AC = I.AC; if (!AC || AC.state !== 'running' || self.at < 0 || live.on) return; const eight = dt8 > 0 && self.item === '8bit'; if (!self.broken && !eight) return;
    const st = syn.stations[STATIONS[self.at][3]], d = 60 / st.bpm / 4; if (nextT < AC.currentTime) nextT = AC.currentTime + 0.06; while (nextT < AC.currentTime + 0.25) { st.play(step, nextT, d); nextT += d; step++; }
  }

  self.update = (dt, i) => {
    sky = i; newsWait -= dt; const on = self.at >= 0 && !live.on, D = decks[deck], far = i.far || 0, v = !on ? 0 : (i.inCar ? 0.62 : 0.2) * (i.paused ? 0.55 : 1) * (i.duck || 1);
    set(tone.gain, v, 0.25); set(self.lp.frequency, i.inCar ? 16000 : 4200, 0.3); set(self.hp.frequency, i.inCar ? 20 : 380, 0.3); set(static_.gain, on || live.on ? v * (self.tuning > 0 ? 0.5 : far * 0.10 * (0.6 + 0.4 * Math.sin(i.t * 1.3) * Math.sin(i.t * 0.37))) : 0, 0.05); if (self.tuning > 0) self.tuning -= dt;
    const low = news ? 0.16 : 1; for (const d of decks) { const w = (d === decks[2] ? 1.05 : low) * (self.tuning > 0 ? 0.25 : 1); if (d.g) set(d.g.gain, w, 0.25); else d.el.volume = Math.min(1, Math.max(0, w * v * I.loud('radio'))); }
    if (live.el) live.el.volume = Math.min(1, (i.inCar ? 0.75 : 0.35) * (i.paused ? 0.6 : 1) * I.loud('radio'));
    if (retryT > 0 && (retryT -= dt) <= 0) for (const d of decks) if (d.go && d.key && d.el.paused) play(d);
    if (news) { news.t += dt; const e = decks[2].el; if (e.ended || news.t > len('kabar_' + news.key) + 6) { news = null; hush(decks[2]); onChange(); } }
    if (!on || self.broken || !started) return; if (dt8 > 0) { dt8 -= dt; if (dt8 <= 0) next(); return; }
    const e = D.el; self.since = (self.since || 0) + dt; if (D.key && (e.ended || e.duration && e.duration - e.currentTime < 0.3)) next(); else if (self.since > 12 && e.readyState < 2 && !e.paused && e.networkState === 3) fail(D);
  };
  self.start = () => { if (started || !decks) return; started = true; if (self.at >= 0 && !live.on) tune(self.at); };
  /* the tab is hidden or the phone is locked: everything holds still until you are back */
  self.sleep = () => { if (decks) for (const d of decks) d.el.pause(); if (live.el) live.el.pause(); };
  self.wake = () => { if (live.el && live.on && live.el.paused) { const q = live.el.play(); if (q && q.catch) q.catch(() => {}); }  if (decks) for (const d of decks) if (d.go && d.key && d.el.paused) play(d); };

  /* ------------------------------------------------- live internet radio */
  const live = { list: [], idx: 0, el: null, on: false, loaded: false, msg: '' }, custom = () => { try { return JSON.parse(localStorage.getItem('nk_radio') || '[]'); } catch (e) { return []; } };
  function loadLive() {
    if (live.loaded) return; live.loaded = true; live.list = custom();
    for (const [name, url] of PRESETS) if (!live.list.some(q => q.url === url)) live.list.push({ name, url });
    onChange();
    fetch('https://de1.api.radio-browser.info/json/stations/search?countrycode=ID&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=30')
      .then(r => r.json()).then(a => {
        const seen = new Set(live.list.map(s => s.url));
        for (const s of a) { const url = s.url_resolved || s.url; if (!url || !/^https:/.test(url) || seen.has(url) || /\.(m3u8?|pls)($|\?)/i.test(url)) continue; seen.add(url); live.list.push({ name: String(s.name || 'Radio').trim().slice(0, 40), url }); }
        onChange();
      }).catch(() => { live.msg = 'Live station list could not be loaded here. Add a stream URL below, or open the game file directly.'; onChange(); });
  }
  const noise = () => { self.tuning = 0.45; syn.tone(900 + Math.random() * 900, 2400, 0.35, 0.03, 'sine', 0, { bus: I.bus.radio }); };
  function playLive(i) {
    const n = live.list.length; if (!n) { live.on = false; live.msg = live.msg || 'No live stations yet. Add a stream URL in the pause menu.'; onChange(); return; }
    live.idx = ((i % n) + n) % n; live.on = true; tune(-1); live.msg = 'Tuning...';
    if (!live.el) { live.el = new Audio(); live.el.preload = 'none'; live.el.addEventListener('error', () => { if (live.on) { live.msg = 'Stream unavailable'; onChange(); } }); live.el.addEventListener('playing', () => { live.msg = ''; onChange(); }); }
    live.el.src = live.list[live.idx].url; const p = live.el.play(); if (p && p.catch) p.catch(() => {}); if (I.AC) noise(); onChange();
  }
  function stopLive() { live.on = false; live.msg = ''; if (live.el) { live.el.pause(); live.el.removeAttribute('src'); live.el.load(); } }
  function game(k) { stopLive(); if (I.AC) noise(); tune(k); onChange(); }
  return Object.defineProperties(self, Object.getOwnPropertyDescriptors({ init, live, loadLive, names: () => STATIONS.map(s => s[0]), round, set onChange(f) { onChange = f; },
    current: () => live.on ? 'l' + live.idx : self.at < 0 ? 'off' : 'g' + self.at, select(v) { if (v === 'off') game(-1); else if (v[0] === 'g') game(+v.slice(1)); else playLive(+v.slice(1)); }, bank() { if (live.on) game(0); else playLive(live.idx); }, next() { if (live.on) playLive(live.idx + 1); else game(self.at + 1 >= STATIONS.length ? -1 : self.at + 1); },
    add(name, url) { url = String(url || '').trim(); if (!/^https?:\/\/\S+$/.test(url)) return false; const st = { name: String(name || '').trim().slice(0, 40) || 'My stream', url }, c = custom().filter(s => s.url !== url); c.unshift(st); try { localStorage.setItem('nk_radio', JSON.stringify(c.slice(0, 20))); } catch (e) { /* storage is optional */ } live.list = [st, ...live.list.filter(s => s.url !== url)]; playLive(0); return true; },
    name: () => live.on ? 'LIVE · ' + live.list[live.idx].name + (live.msg ? ' (' + live.msg + ')' : '') : self.at < 0 ? 'Radio off' : STATIONS[self.at][0] + (news ? ' · News: ' + NEWS[news.key] : self.now ? ' · ' + self.now : ''), get news() { return news; }, get input() { return inp; }, decks: () => decks }));
}
