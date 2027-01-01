// Loads a detailed place when the player comes near, swaps it in for the plain one, and looks after its light and lens.
// There are two: the square where the game starts, and Jalan Veteran in Jakarta. They share their pictures and models, and never show together.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { safeGlow } from '../grafik.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';
import { buildStreet, REPLACED } from './world.js';
import { buildSquare, away as fromSquare } from './square.js';
import { paint } from './paint.js';
import { U, Light, useGI, BOXES } from './gi.js';
import { away as fromStreet, lift } from './line.js';
const LOAD = 420, SHOW = 330, HIDE = 380, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DIR = 'jalan/';
const inflate = async b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); };

const Grade = { uniforms: { tDiffuse: { value: null }, on: { value: 1 }, time: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float on, time; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
  void main(){ vec2 c = u - 0.5; float r2 = dot(c, c); vec2 s = c * r2 * 0.005 * on; vec3 a = vec3(texture2D(tDiffuse, u + s).r, texture2D(tDiffuse, u).g, texture2D(tDiffuse, u - s).b), o = a; float l = dot(a, vec3(0.2126, 0.7152, 0.0722)); a = mix(vec3(l), a, 0.94); a = clamp(a * vec3(1.02, 1.0, 0.975), 0.0, 1.0); a = mix(a, a * a * (3.0 - 2.0 * a), 0.22); a *= 1.0 - smoothstep(0.14, 0.62, r2 * 1.1) * 0.42; a += (h(u * 913.0) - 0.5) * 0.02 * (1.0 - l * 0.6); gl_FragColor = vec4(mix(o, a, on), 1.0); }` };

/** plain: { veteran(ids, yes), square(yes) } hides or shows the simple shapes underneath. city: the lots and trees around the square. */
export function createJalan({ small, scene, camera, renderer, sun, sky, JK, ox, oz, plain, city, addSolid, dropSolids, lampSpots, extras, note }) {
  const areas = {
    square: { title: 'Alun-Alun Kirana', x: 0, z: 0, away: fromSquare, light: 'light-square.json', build: o => buildSquare({ ...o, city, small }), plain: plain.square, lift: () => 0, open: 3.4 },      // open: the eye gets used to the shade between the towers
    veteran: { title: 'Jalan Veteran', x: ox, z: oz, away: fromStreet, light: 'light.json', build: o => buildStreet({ ...o, JK }), plain: yes => plain.veteran(REPLACED, yes), lift, open: 1 } };
  for (const [k, a] of Object.entries(areas)) Object.assign(a, { key: k, state: 'idle', error: null, world: null, lit: null, noMirror: [] });
  let cur = areas.square, busy = false, stuff = null, near = Infinity;
  const self = { areas, on: false, mix: 0, got: 0, total: 0, want: { street: 2, mirror: 2, ao: 2, glow: 1, film: 1, edge: 1 }, get state() { return busy ? 'loading' : near < LOAD ? cur.state : 'idle'; }, get error() { return cur.error; }, get world() { return cur.world; }, get light() { return cur.lit; }, get place() { return cur.key; }, lift: (x, z) => self.on ? cur.lift(x - cur.x, z - cur.z) : 0 }; let comp, ao, plainPass, bloom, grade, smaa, warm = null, lastKey = '';
  const url = f => DIR + f;
  const picture = async (f, srgb) => { const im = new Image(); im.src = url(f); await im.decode(); const cap = srgb ? 512 : 256; let pic = im; if (small && im.width > cap) { pic = document.createElement('canvas'); pic.width = cap; pic.height = Math.round(im.height * cap / im.width); pic.getContext('2d').drawImage(im, 0, 0, pic.width, pic.height); }      // a phone has less memory
    const t = new THREE.Texture(pic); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; self.got++; return t; };
  const chan = new MessageChannel(), waiting = []; chan.port1.onmessage = () => waiting.shift()?.(); const pause = () => new Promise(r => { waiting.push(r); chan.port2.postMessage(0); });      // lets a frame through; plain timers are held back to one a second in quiet tabs
  async function json(f) { const r = await fetch(url(f)); if (!r.ok) throw Error(`${f}: ${r.status}`); return r.json(); }

  // pictures, shapes and painted things that every place is made of
  async function fetchStuff(mark) {
      const J = await json('street.json');
      const files = new Map(); for (const f of Object.entries(J.walls)) files.set(f[1], f[0].endsWith('_diff')); for (const l of Object.values(J.models)) for (const p of l) for (const [k, s] of [['map', true], ['nor', false], ['arm', false]]) if (p[k]) files.set(p[k], s);
      self.total = files.size; const pics = new Map(), all = [...files], raw = inflate(J.data); let at = 0;
      await Promise.all(Array.from({ length: 8 }, async () => { while (at < all.length) { const [f, s] = all[at++]; pics.set(f, await picture(f, s)); } }));
      mark('files'); const tex = paint(small), glb = {}, bin = await raw; tex.signs.wrapS = tex.signs.wrapT = THREE.ClampToEdgeWrapping; for (const [k, f] of Object.entries(J.walls)) tex[k] = pics.get(f); await pause();
      const undo = (o, n, step, T) => { const W = T.BYTES_PER_ELEMENT, a = new T(n), b = new Uint8Array(a.buffer); for (let k = 0; k < W; k++) { const p = o + k * n; for (let i = 0; i < n; i++) b[i * W + k] = bin[p + i]; } for (let i = step; i < n; i++) a[i] += a[i - step]; return a; };
      let t0 = performance.now(); for (const [name, list] of Object.entries(J.models)) { glb[name] = list.map(p => { const g = new THREE.BufferGeometry(), at = (a, n, norm) => new THREE.BufferAttribute(a, n, norm);
        g.setAttribute('position', at(undo(p.P, p.nv * 3, 3, Uint16Array), 3, true)); g.setAttribute('normal', at(new Int8Array(undo(p.N, p.nv * 3, 3, Uint8Array).buffer), 3, true)); const q = undo(p.U, p.nv * 2, 2, Uint16Array); g.setAttribute('uv', p.uv[0] >= 0 && p.uv[0] + p.uv[1] <= 1.0001 && p.uv[1] > 0.999 ? at(q, 2, true) : at(Float32Array.from(q, v => p.uv[0] + v / 65535 * p.uv[1]), 2)); if (p.C !== undefined) g.setAttribute('color', at(undo(p.C, p.nv * 3, 3, Uint8Array), 3, true));
        g.setIndex(at(undo(p.I, p.ni, 1, p.big ? Uint32Array : Uint16Array), 1)); const m = new THREE.MeshStandardMaterial({ name: p.m, color: new THREE.Color(...p.col), roughness: name === 'table' ? 1.5 : p.rough, metalness: p.metal, map: p.map && pics.get(p.map), normalMap: p.nor && pics.get(p.nor), roughnessMap: p.arm && pics.get(p.arm), metalnessMap: p.arm && pics.get(p.arm), aoMap: p.ao && p.arm ? pics.get(p.arm) : null, vertexColors: p.C !== undefined, side: p.two && (p.cut || p.leaf) ? THREE.DoubleSide : THREE.FrontSide });
        if (p.cut) { m.alphaTest = 0.42; m.side = THREE.DoubleSide; } if (p.blend) { m.transparent = true; m.opacity = 0.35; } g.computeBoundingSphere(); return { geometry: g, material: m, matrix: new THREE.Matrix4().makeTranslation(...p.at).scale(new THREE.Vector3(p.s, p.s, p.s)), lods: p.lods, leaf: p.leaf, noShadow: ['weed', 'manhole', 'hang'].includes(name) }; }); if (performance.now() - t0 > 12) { await pause(); t0 = performance.now(); } }
      mark('shapes'); return { tex, glb, pics };
  }
  async function load(a = cur) {
    a.state = 'loading'; busy = true; const T0 = performance.now(), mark = n => { (a.times ||= {})[n] = Math.round(performance.now() - T0); };
    try {
      const L = json(a.light).catch(e => { if (self.baking) return null; throw e; }); L.catch(() => {}); stuff ||= fetchStuff(mark); const { tex, glb, pics } = await stuff.catch(e => { stuff = null; throw e; }), F = await L, lit = F && await inflate(F.data);
      const world = a.build({ tex, glb }); world.group.position.set(a.x, 0, a.z); world.group.name = 'jalan'; await pause();
      mark('street'); const light = lit && new Light(BOXES[a.key], F.max, lit); a.lit = light; if (!self.on) light?.use(a.x, a.z); let t0 = performance.now();
      world.group.traverse(o => { if (o.isMesh) { useGI(o.material, o.material === world.M.road ? 'road' : o.material === world.M.water ? 'water' : o.userData.leaf ? 'leaf' : ''); o.layers.enable(1); } }); for (const h of world.herds) for (const q of h.parts) for (const s of q.sets.slice(0, -1)) s.layers.disable(1);
      a.noMirror = world.group.children.filter(o => o.material === world.M.road || o.material === world.M.water || ['weed', 'tuft', 'manhole'].includes(o.name)); a.fade = world.group.children.filter(o => o.userData.reach).map(o => ({ o, x: o.boundingSphere.center.x, z: o.boundingSphere.center.z, r: o.boundingSphere.radius + o.userData.reach }));
      if (!small && !comp && (self.want.ao || self.want.glow || self.want.film)) makeLens(); relight(true, light); while (light && !light.step(24)) await pause();
      mark('light'); for (const t of new Set([...pics.values(), ...Object.values(tex).filter(t => t.isTexture)])) { renderer.initTexture(t); if (performance.now() - t0 > 10) { await pause(); t0 = performance.now(); } }
      mark('pictures'); world.group.updateMatrixWorld(true); if (!self.baking && renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(world.group, camera, scene).catch(() => {});
      mark('ready'); a.world = world; a.state = 'ready';
    } catch (e) { a.state = 'failed'; a.error = String(e?.message || e); console.info(a.title + ' is not available in detail here, so the plain one stays:', a.error); }
    busy = false;
  }

  /* ---------- lens: contact shading, glow, film colour, mirror for water and wet road ---------- */
  const refl = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 }), vcam = new THREE.PerspectiveCamera(), clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  vcam.layers.set(1); vcam.userData.rough = 1; vcam.userData.mirror = true; U.tRefl.value = refl.texture;
  function makeLens() {
    comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType })); ao = new N8AOPass(scene, camera, 8, 8); plainPass = new RenderPass(scene, camera); bloom = safeGlow(new UnrealBloomPass(new THREE.Vector2(8, 8), 0.42, 0.75, 1.0)); grade = new ShaderPass(Grade); smaa = new SMAAPass(8, 8);
    ao.autoDetectTransparency = false; Object.assign(ao.configuration, { aoRadius: 0.9, distanceFalloff: 1, intensity: 2.1, gammaCorrection: false, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 10, halfRes: false, transparencyAware: false });
    for (const p of [ao, plainPass, bloom, new OutputPass(), grade, smaa]) comp.addPass(p); choose(); self.size();
  }
  function choose() { const w = self.want; ao.enabled = w.ao > 0; plainPass.enabled = !w.ao; ao.configuration.halfRes = w.ao < 2; bloom.enabled = w.glow > 0; grade.enabled = w.film > 0; smaa.enabled = w.edge > 0; }
  /** the graphics options that concern a detailed street */
  self.set = v => { for (const k in self.want) self.want[k] = v[k]; if (comp) choose(); self.size(); seen.set(1e9, 0, 0); };
  self.again = () => { if (self.on) tidy(true); };
  self.size = () => { const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio(), k = self.want.mirror > 1 ? 0.5 : 0.3; if (comp) { comp.setPixelRatio(pr); comp.setSize(w, h); } if (self.want.mirror) refl.setSize(Math.max(2, w * pr * k | 0), Math.max(2, h * pr * k | 0)); };
  function mirror() {
    const p = v1.setFromMatrixPosition(camera.matrixWorld), d = v2.set(0, 0, -1).applyQuaternion(camera.quaternion).add(p), up = v3.set(0, 1, 0).applyQuaternion(camera.quaternion);
    vcam.position.set(p.x, -p.y, p.z); vcam.up.set(-up.x, up.y, -up.z); vcam.lookAt(d.x, -d.y, d.z); vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); vcam.updateMatrixWorld();
    U.reflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    const tm = renderer.toneMapping, au = renderer.shadowMap.autoUpdate, hide = cur.noMirror.filter(o => o.visible); for (const o of hide) o.visible = false; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false; renderer.clippingPlanes = [clip]; const sp = sky.position.y; sky.position.y = vcam.position.y; sky.updateMatrixWorld();
    renderer.setRenderTarget(refl); renderer.clear(); renderer.render(scene, vcam); renderer.setRenderTarget(null); renderer.clippingPlanes = []; renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = au; sky.position.y = sp; sky.updateMatrixWorld(); for (const o of hide) o.visible = true;
  }

  /* ---------- light for the time of day ---------- */
  function relight(force, light = cur.lit) {
    const g = extras(), key = [g.time.toFixed(1), g.lit.toFixed(2)].join(); if (!force && (key === lastKey || light?.k || light?.job)) return; lastKey = key;
    const c = [0, 1, 2].map(i => g.hemi[i] / Math.PI + g.top[i] * 0.62 + g.bot[i] * 0.38); const m = (c[0] + c[1] + c[2]) / 3; for (let i = 0; i < 3; i++) c[i] = (c[i] + (m - c[i]) * 0.4) * (1 + (cur.open - 1) * (1 - g.night)); U.skyC.value.setRGB(...c); light?.set(c, g.sun, g.deg, 0.22 + g.lit * 1.4);
  }
  function show(yes) {
    if (self.on === yes) return; self.on = yes; const { world, x, z } = cur; if (yes) scene.add(world.group); else scene.remove(world.group); cur.plain(!yes); if (yes) { for (const b of world.solids) addSolid({ ...b, minX: b.minX + x, maxX: b.maxX + x, minZ: b.minZ + z, maxZ: b.maxZ + z, jalan: true }); } else dropSolids();
    for (const l of world.lamps) if (l.spot) { const s = [l.x + x, l.z + z]; if (yes) lampSpots.push(Object.assign(s, { jalan: true })); } if (!yes) for (let i = lampSpots.length - 1; i >= 0; i--) if (lampSpots[i].jalan) lampSpots.splice(i, 1);
    U.giOn.value = yes && cur.lit ? 1 : 0; if (yes) { cur.lit?.use(x, z); lastKey = ''; tidy(true); dress(); }
  }
  // loose objects: what is out of reach or behind the camera is left out, the rest are shared out over three levels of detail
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), seen = new THREE.Vector3(1e9, 0, 0), gaze = new THREE.Vector3(), FULL = small ? [13, 18, 45, 45] : [13, 34, 62, 60], LIGHT = small ? [13, 12, 30, 28] : [7, 18, 40, 34];
  function tidy(now) {
    camera.getWorldPosition(eye); eye.x -= cur.x; eye.z -= cur.z; camera.getWorldDirection(look); if (!now && eye.distanceToSquared(seen) < 1.5 && look.dot(gaze) > 0.985) return; seen.copy(eye); gaze.copy(look);
    for (const f of cur.fade) f.o.visible = Math.hypot(f.x - eye.x, f.z - eye.z) < f.r;
    const [NEAR, MID, AFAR, CAST] = self.want.street > 1 ? FULL : LIGHT, flat = Math.hypot(look.x, look.z), steep = flat < 0.6, lx = look.x / flat, lz = look.z / flat;
    for (const h of cur.world.herds) { const first = small ? 1 : 0, reach = small && h.reach < 40 ? 18 : h.reach, cast = h.big ? CAST : 26, dist = h.xyz.map(p => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)), pick = h.xyz.map((p, i) => { const dx = p.x - eye.x, dz = p.z - eye.z, d = dist[i]; return d > reach || (!steep && d > 11 && dx * lx + dz * lz < d * 0.24) ? (d < cast ? 8 : 9) : d > AFAR ? 3 : d > MID ? 2 : d > NEAR ? 1 : first; });
      // shadows and the mirror use the simplest mesh alone: first the copies it shows, then the nearby ones that other levels show, for the mirror also the rest of those
      for (const { at, sets, dyes } of h.parts) { const e = sets.length - 1, n = sets.map(() => 0), last = sets[e], put = (k, i) => { sets[k].setMatrixAt(n[k], at[i]); if (dyes) sets[k].setColorAt(n[k], dyes[i]); n[k]++; }; pick.forEach((k, i) => { if (k < 8) put(Math.min(k, e), i); }); last.userData.seen = n[e]; if (last.castShadow) pick.forEach((k, i) => { if (k === 8 || (k < e && dist[i] < cast)) put(e, i); }); last.userData.cast = n[e]; pick.forEach((k, i) => { if (k < e && !(last.castShadow && dist[i] < cast)) put(e, i); }); last.userData.glass = n[e]; n[e] = last.userData.seen;
        sets.forEach((s, k) => { s.count = n[k]; s.visible = k === e ? last.userData.glass > 0 : n[k] > 0; s.instanceMatrix.needsUpdate = true; if (dyes) s.instanceColor.needsUpdate = true; }); } }
  }
  // cars and people take the street's light too, and appear in the mirror
  function dress() { const g = extras(); for (const o of g.actors) { const near = cur.away(o.position.x - cur.x, o.position.z - cur.z) < 60; o.traverse(m => { if (m.isLight) return; if (near) m.layers.enable(1); else { m.layers.disable(1); return; } for (const t of [m.material].flat()) if (m.isMesh && t?.isMeshStandardMaterial && !t.transparent) useGI(t); }); } sky.layers.enable(1); for (const o of g.always) o.traverse(m => m.layers.enable(1)); scene.traverse(o => { if (o.isLight && !o.userData.far) o.layers.enable(1); }); }

  let even = false;
  self.update = (dt, hq, x, z) => {
    let best = null, d = Infinity; for (const a of Object.values(areas)) { const q = a.away(x - a.x, z - a.z); if (q < d) { d = q; best = a; } }
    if (best !== cur) { show(false); cur = best; } near = self.dist = d;
    if (cur.state === 'idle' && !busy && hq && d < LOAD && !self.off) { if (location.protocol === 'file:' || typeof DecompressionStream === 'undefined') { cur.state = 'failed'; cur.error = 'opened as a file'; return; } load(cur); note(cur.title); }
    if (cur.state !== 'ready') return; if (hq && d < SHOW) show(true); else if (!hq || d > HIDE) show(false);
    self.mix = self.on ? clamp((80 - d) / 50, 0, 1) : 0; if (!self.on) return;
    U.giT.value = (U.giT.value + dt) % 1000; const g = extras(); relight(); cur.lit?.step(); tidy(); cur.world.tick?.(U.giT.value); for (const m of cur.world.glowers) m.emissiveIntensity = g.lit * m.userData.night; U.wetness.value = clamp(0.3 + g.night * 0.7, 0, 1);
    const k = self.mix, far = sun.userData.reach || 120, e = far - (far - 52) * k, S = sun.shadow; if (S.camera.right !== e) { Object.assign(S.camera, { left: -e, right: e, top: e, bottom: -e }); S.camera.updateProjectionMatrix(); } S.normalBias = 0.35 - 0.29 * k;
    if (k > 0) { v1.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize().multiplyScalar(30 * k); const T = sun.target.position, off = v2.copy(sun.position).sub(T); T.x += v1.x; T.z += v1.z; const u = 2 * e / S.mapSize.x * 4; T.x = Math.round(T.x / u) * u; T.z = Math.round(T.z / u) * u; sun.position.copy(T).add(off); }
    if ((warm = (warm || 0) + dt) > 2) { warm = 0; dress(); }
  };
  self.render = () => {      // false: no detailed street here, the game draws the picture itself
    const k = self.mix, w = self.want, lens = w.ao || w.glow || w.film; if (!(k > 0)) return false; if (lens && !comp) makeLens();
    U.reflOn.value = w.mirror ? 1 : 0; if (w.mirror) mirror(); const e = renderer.toneMappingExposure, S = renderer.shadowMap; renderer.toneMappingExposure = e * (1 + (0.65 + 0.35 * extras().night) * k); if (small) { S.autoUpdate = false; S.needsUpdate = (even = !even); }      // a phone draws the shadows anew every other frame
    if (lens) { grade.uniforms.on.value = k; grade.uniforms.time.value = performance.now() * 0.001 % 10; ao.configuration.intensity = 2.1 * k; comp.render(); } else renderer.render(scene, camera); S.autoUpdate = true; renderer.toneMappingExposure = e; return true; };
  self.plainOf = yes => cur.plain(yes); self.load = key => { cur = areas[key]; near = 0; return load(cur); }; self.show = show; self.relight = relight; self.U = U; self.lens = () => ({ comp, ao, bloom, grade }); return self;
}
