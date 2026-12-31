// The living islands: towns, roads and people of the archipelago, weather, floods, fires, eruptions, mines, logging, earthquakes, what they do to the player, and relief work.
// Needs Playwright's Chromium and a fresh build. Run one part with: node test/alam.mjs world | danger | water | help
import { createRequire } from 'node:module'; import http from 'node:http'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), R = fileURLToPath(new URL('../', import.meta.url)), part = process.argv[2] || 'all', on = p => part === 'all' || part === p;
const srv = http.createServer((q, r) => { const f = R + (q.url === '/' ? 'index.html' : q.url.slice(1)); if (!existsSync(f) || /\/(jalan|people|vehicles)\//.test(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(readFileSync(f)); }).listen(0); await new Promise(r => srv.once('listening', r));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), step = m => console.log('  ok', m), errors = [];
const open = async () => {
  const p = await browser.newPage({ viewport: { width: 160, height: 100 } }); p.setDefaultTimeout(90000); p.on('pageerror', e => errors.push(e.stack.slice(0, 400))); await p.addInitScript(() => { window.requestAnimationFrame = () => 1; }); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__game);
  await p.evaluate(() => {
    const g = __game, P = g.player, A = g.alam; g.renderer.render = g.composer.render = () => {}; g.begin(); A.W.lock = true; A.set('cerah', true); window.site = k => A.sites.find(s => s.key === k);
    window.go = (n, f, dt = 1 / 30) => { for (let i = 0; i < n; i++) { g.state.wanted = g.state.evadeT = g.state.bustT = 0; g.update(dt); if (f && f(i)) return i; } return n; };      // frames of the game with no police
    window.at = (x, z) => { if (P.car) g.exitCar(true); P.x = x; P.z = z; P.y = g.groundY(x, z); P.vy = P.mx = P.mz = P.kx = P.kz = 0; P.air = false; P.hp = 100; };
    window.pin = (x, z) => { P.x = x; P.z = z; P.kx = P.kz = 0; };
    window.away = () => { for (const c of g.cars) if (c !== P.car && c.mode !== 'idle') { c.x = P.x + 500; c.role = 'parked'; c.mode = 'idle'; c.speed = c.vx = c.vz = 0; } };
    window.visit = (k, q = 6) => { const s = site(k); if (!s.built) A.build(s); s.rest = 0; at(s.x + Math.sin(s.gate) * (s.r + q), s.z + Math.cos(s.gate) * (s.r + q)); go(3); return s; };
  }); return p;
};
try {
  if (on('world')) {
    const p = await open(), w = await p.evaluate(() => {
      const g = __game, w = g.nuWorld, D = Math.hypot, o = { sites: w.sites.length, types: new Set(w.sites.map(s => s.type)).size, towns: w.towns.length, roads: w.roads.length, trees: g.nuSites.trees, sea: [], islands: new Set(w.sites.map(s => s.island)).size };
      for (const s of w.sites) if (!g.nuProv(s.x, s.z)) o.sea.push(s.key); for (const t of w.towns) if (!g.nuProv(t.x, t.z)) o.sea.push(t.name); for (const r of w.roads) for (const q of r.p) if (!g.nuProv(q[0], q[1])) { o.sea.push(r.from + '>' + r.to); break; }
      o.close = []; w.sites.forEach((a, i) => w.sites.slice(i + 1).forEach(b => { if (D(a.x - b.x, a.z - b.z) < a.r + b.r) o.close.push(a.key + '/' + b.key); })); o.reach = []; o.people = [];
      for (const s of w.sites) { visit(s.key); go(40); g.lifeKeeping(); go(20); for (const q of s.points) if (g.groundY(q.x, q.z) > 1.2 || !g.nuProv(q.x, q.z)) o.reach.push(s.key); o.people.push([s.key, g.peds.filter(p => p.zone === g.nuZone && p.m.g.visible).length, g.peds.filter(p => p.post).length, g.cars.filter(c => c.zone === g.nuZone).length]); }
      return o;
    });
    assert.deepEqual([w.sites, w.types, w.islands, w.sea, w.close, w.reach], [27, 10, 7, [], [], []], JSON.stringify(w)); assert.ok(w.towns > 60 && w.roads > 45 && w.trees > 2000, JSON.stringify(w)); step(`${w.towns} towns, ${w.roads} roads and ${w.sites} trouble spots stand on land and do not overlap`);
    assert.ok(w.people.every(v => v[1] >= 5 && v[2] >= 2 && v[3] >= 5), JSON.stringify(w.people)); step('people and traffic live on every island, and residents are at work at every trouble spot');
    const t = await p.evaluate(() => { const g = __game, A = g.alam, o = {}; visit('riau'); go(30); g.lifeKeeping(); go(20); const q = g.peds.find(p => p.zone && p.m.g.visible); o.say = new Set(Array.from({ length: 30 }, () => A.talk(q))).size; o.odd = Array.from({ length: 30 }, () => A.talk(q)).filter(s => !s || /undefined|null/.test(s)).length; o.news = Array.from({ length: 40 }, () => A.news()).filter(s => !s || /undefined|null/.test(s)).length; o.goal = A.goal(); o.goal = Number.isFinite(o.goal.x + o.goal.z) && !!g.nuProv(o.goal.x, o.goal.z);
      visit('sumba'); g.state.time = 23; go(30); g.lifeKeeping(); go(30); const n = g.peds.filter(p => p.zone && p.home).length; g.state.time = 10; go(10); o.night = n; o.day = g.peds.filter(p => p.zone && p.home).length; return o; });
    assert.ok(t.say > 4 && !t.odd && !t.news && t.goal && t.night > 5 && t.day === 0, JSON.stringify(t)); step('residents speak about their own island, news leads to a real place, and most people sleep at night'); await p.close();
  }
  if (on('danger')) {
    const p = await open(), d = await p.evaluate(() => {
      const g = __game, P = g.player, A = g.alam, o = {}; let s = visit('riau'); const f = s.fires[0]; go(20, () => { pin(f.x, f.z); }); o.fire = P.hp; visit('riau', 14); A.W.haze = 1; go(1); const h0 = P.hp; go(150, () => { A.W.haze = 1; }); o.haze = h0 - P.hp; P.hp = 100; A.stall(); go(150, () => { A.W.haze = 1; }); o.mask = P.hp; A.me.mask = 0; A.W.haze = 0;
      s = visit('buru'); go(30, () => { pin(s.pond.x, s.pond.z); }); o.mercury = P.hp; s = visit('soeharto'); s.next = 0.2; s.warn = true; s.bx = s.x; s.bz = s.z; at(s.x + 1.5, s.z); go(12); o.blast = P.hp; visit('soeharto', 9); let c = s.cart; go(500, () => { pin(c.position.x, c.position.z); return P.hp < 99; }); o.cart = P.hp;
      s = visit('mentawai'); s.next = 99; away(); let T = null, q = 0; for (const t of s.trees) for (let k = 2.5; k < 6 && !T; k += 0.5) { t.dir = Math.atan2(s.x - t.x, s.z - t.z); const x = t.x + Math.sin(t.dir) * k, z = t.z + Math.cos(t.dir) * k; at(x, z); go(1); if (Math.hypot(P.x - x, P.z - z) < 0.05) { T = t; q = k; } } T.st = 'warn'; T.t = 0; go(200, () => { if (P.hp > 99) pin(T.x + Math.sin(T.dir) * q, T.z + Math.cos(T.dir) * q); return P.hp < 99; }); o.tree = P.hp; for (const q of s.trees) q.st = q.st === 'up' ? 'up' : 'log'; const T2 = s.trees.find(t => t !== T && t.st === 'up'); T2.st = 'warn'; T2.t = 0; T2.dir = Math.atan2(s.x - T2.x, s.z - T2.z); at(T2.x + Math.cos(T2.dir) * 4, T2.z - Math.sin(T2.dir) * 4); s.next = 99; go(200); o.aside = P.hp;
      s = visit('semeru', 2); s.next = 0; let k = 0; go(700, () => { P.hp = Math.min(P.hp, 100); if (P.hp < 99) return true; pin(s.x + Math.sin(s.gate) * (s.r + 8), s.z + Math.cos(s.gate) * (s.r + 8)); if (A.rocks.some(r => r.on && r.hot)) k++; }); o.bomb = [P.hp, k > 0]; for (const r of A.rocks) { r.on = false; r.m.visible = r.r.visible = false; }
      s = visit('limapuluh'); s.next = 0; let roll = 0; at(s.x + Math.sin(s.gate) * 4, s.z + Math.cos(s.gate) * 4); go(900, () => { if (P.hp < 99) return true; if (A.rocks.some(r => r.on && r.roll)) roll++; pin(s.x + Math.sin(s.gate) * 4, s.z + Math.cos(s.gate) * 4); }); o.rock = [P.hp, roll > 0];
      visit('sumba', 9); A.set('kering', true); A.me.thirst = 90; go(3); o.thirsty = A.foot(); A.stall(); go(1); o.drank = A.foot(); A.me.thirst = 0; A.set('cerah', true); at(P.x, P.z); A.strike(P.x + 1, P.z); go(1); o.bolt = P.hp; return o;
    });
    assert.ok(d.fire < 97 && d.haze > 2 && d.mask === 100 && d.mercury < 97, JSON.stringify(d)); step('fire burns, smoke hurts the lungs unless you wear a mask, mine ponds are poison');
    assert.ok(d.blast < 90 && d.cart < 99 && d.tree < 80 && d.aside === 100, JSON.stringify(d)); step('blasting, mine trucks and falling trees hurt; a step to the side of a tree is safe');
    assert.ok(d.bomb[0] < 99 && d.bomb[1] && d.rock[0] < 99 && d.rock[1] && d.thirsty < 0.8 && d.drank === 1 && d.bolt < 90, JSON.stringify(d)); step('eruptions, landslides, thirst and lightning reach the player'); await p.close();
  }
  if (on('water')) {
    const p = await open(), w = await p.evaluate(() => {
      const g = __game, P = g.player, A = g.alam, o = {}; let s = visit('tamiang'); s.water.lv = 0.8; const x = s.x, z = s.z; at(x, z); go(1); o.depth = A.depth(x, z); o.walk = A.foot(); o.house = A.depth(x, z, 3); o.outside = A.depth(s.x + Math.sin(s.gate) * (s.r + 8), s.z + Math.cos(s.gate) * (s.r + 8));
      const c = g.cars.find(c => c.spec.key === 'sedan' && c.role === 'parked'); away(); g.placeCar(c, x, z, 0, 'parked'); at(x + 2, z); g.enterCar(c); g.keys.KeyW = true; const hp = c.hp; o.stall = go(400, () => { s.water.lv = 0.8; c.x = x; c.z = z; return c.stall > 0; }); o.hurt = hp - c.hp; g.keys.KeyW = false; g.exitCar(true); at(x, z);
      const m = g.KOTA.find(k => k.key === 'semarang'); at(m.x, m.z); A.set('hujan', true); go(2); const T = A.towns.semarang; o.first = T.lv; T.lv = 0; go(900); o.rain = T.lv; o.seen = T.m.visible; A.set('cerah', true); const top = T.lv; T.to = 0; go(1200); o.dry = T.lv < top; o.other = A.towns.medan.m.visible;
      const a = g.KOTA.find(k => k.key === 'ambon'); at(a.x, a.z); go(3); A.shake(A.towns.ambon, 'Ambon'); go(9 * 30); o.siren = A.quake.told; at(a.x, a.z); P.hp = 100; go(26 * 30, () => P.hp < 90); o.low = P.hp; A.quake.on = false; A.towns.ambon.surge = 0; g.state.dead = null; if (P.down) go(200);
      at(a.x, a.z); go(3); const rep = g.state.rep; A.shake(A.towns.ambon, 'Ambon'); go(63 * 30, () => { P.x = a.x; P.z = a.z; P.y = 8; P.vy = 0; P.hp = Math.max(P.hp, 60); return !A.quake.on; }); o.high = [g.state.rep > rep, A.quake.on]; return o;
    });
    assert.ok(w.depth > 0.7 && w.walk < 0.7 && w.house === 0 && w.outside === 0, JSON.stringify(w)); step('flood water slows you down, and a roof keeps you dry'); assert.ok(w.stall > 5 && w.stall < 399 && w.hurt > 0, JSON.stringify(w)); step('a car stalls and is damaged in deep water');
    assert.ok(w.rain > 0.1 && w.seen && w.dry && !w.other, JSON.stringify(w)); step('rain floods a low city and it drains afterwards'); assert.ok(w.siren && w.low < 90 && w.high[0] && !w.high[1], JSON.stringify(w)); step('after an earthquake the sea comes in: low is dangerous, high is safe and rewarded'); await p.close();
  }
  if (on('help')) {
    const p = await open(), h = await p.evaluate(() => {
      const g = __game, P = g.player, A = g.alam, o = { all: [] }; for (const s of A.sites) { visit(s.key); s.next = 1e9; for (const r of A.rocks) { r.on = false; r.m.visible = r.r.visible = false; } g.state.taxT = 1e9; const cash = g.state.cash, c0 = A.cond[s.island]; for (let i = 0; i < 3; i++) { const q = s.points[i]; at(q.x, q.z); s.next = 1e9; away(); go(1); const u = g.useTarget(); if (!u || u.kind !== 'alam') { o.all.push(s.key + ' ring ' + i + ' ' + (u && u.kind)); s.points[i].u.act(); } else g.interact(); let was = 0; go(130, () => { was = [P.x - q.x, P.z - q.z].map(v => v.toFixed(2)); P.hp = 100; if (P.down) { P.down = 0; P.mesh.fall = null; } pin(q.x, q.z); if (A.work) { A.work.x = P.x; A.work.z = P.z; } if (s.next < 1e8) s.next = 1e9; if (!A.work && !q.done) o.all.push('left ' + [s.key, i, was, P.down, !!P.car, g.state.dead]); return !A.work; }); } if (!(s.rest > 0) || A.cond[s.island] <= c0 || g.state.cash - cash !== 500000) o.all.push(s.key + ' not finished ' + s.points.map(q => q.done) + ' ' + (g.state.cash - cash)); }
      const s = site('riau'); visit('riau'); s.rest = 100; go(2); const f = s.fires[0]; at(f.x, f.z); go(40, () => { pin(f.x, f.z); }); o.calm = P.hp; const v = g.collect(); o.keys = Object.keys(v.alam).length; o.save = v.alam; for (const k in A.cond) A.cond[k] = 1; g.applySave(v); o.back = A.cond.sumatra === v.alam.i_sumatra; s.rest = 0.01; go(2); o.again = s.points.every(q => !q.done) && s.fires.every(f => f.on); return o;
    });
    assert.deepEqual(h.all, []); step('all three jobs can be done at each of the 27 places, are paid, and heal the island'); assert.ok(h.calm === 100 && h.keys >= 30 && h.back && h.again, JSON.stringify({ ...h, save: 0 })); step('a helped place is calm, progress is saved and loaded, and trouble returns later');
    const { sanitize } = await import('../src/users.js'); if (sanitize) { const v = sanitize({ alam: h.save }); assert.equal(Object.keys(v.alam).length, h.keys); step('the save check keeps island progress'); } await p.close();
  }
  assert.deepEqual(errors, []); step('no errors'); console.log('PASS');
} catch (e) { console.log('FAIL', e.message.slice(0, 3000), errors); process.exitCode = 1; } finally { await browser.close(); srv.close(); }
