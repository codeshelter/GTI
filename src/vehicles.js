// The detailed vehicles: scooter, motorbike, family car, taxi, pickup, police car, ambulance, fire engine, angkot, bemo, becak, coach, timber truck, sound truck, sports car, bentor, delman, ox cart, bicycle, fishing boat, helicopter and plane. Loads their files, builds each one from a few pieces and picks the level of detail.
// Until the files are in (or when the game is opened by double-click) the simple built-in shapes stay.
import * as THREE from 'three';
const DIR = 'vehicles/', KEYS = { motor: 'motor', sedan: 'car', angkot: 'angkot', taksi: 'taxi', polisi: 'police', ambulans: 'ambulance', bemo: 'bemo', becak: 'becak', truk: 'truck', sport: 'sport', bentor: 'bentor', delman: 'delman', pedati: 'pedati', onthel: 'onthel', perahu: 'perahu', heli: 'heli', pesawat: 'pesawat', matic: 'matic', pikap: 'pikap', bus: 'bus', damkar: 'damkar', horeg: 'horeg' };
const HINGE = { car: -0.80, bemo: -0.57, angkot: -0.74, taxi: -0.80, police: -0.80, ambulance: -0.83, truck: -0.90, sport: -0.86, heli: -0.70, pesawat: 0.735, pikap: -0.74, damkar: -0.90, horeg: -0.90, bus: 1.25 };
// where the becak turns and is pedalled (forward, up), before centring; the bicycle's numbers come with its file
const PIVOT = -0.13, BECAK = { at: [-0.52, 0.315], hip: [-0.705, 1.105], x: 0.085, r: 0.330, ratio: 2.32 }, ARM = 0.165, THIGH = 0.43, SHIN = 0.44;
const { sin, cos, hypot, acos, atan2, min, max, abs, PI } = Math, ease = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const U = { night: { value: 0 }, road: { value: new THREE.Color(0.05, 0.05, 0.05) } };

/* one material for everything solid: colour, shine and lamps come with the points, only the paint colour differs */
const VERT = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint, finish; varying vec4 vTint, vFin; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = vec4(tint.rgb * tint.rgb, tint.a); vFin = finish; vAt = position;'); };
const HEAD = `#include <common>
  varying vec4 vTint, vFin; varying vec3 vAt; uniform float vNight; uniform vec3 vRoad;
  vec3 lampC(){ float l = vFin.w * 2.0 - 1.00392; return max(l, 0.0) * vec3(1.0, 0.92, 0.76) * (0.25 + vNight * 7.0) + max(-l, 0.0) * vec3(1.0, 0.025, 0.015) * (0.10 + vNight * 3.0); }
  float vH(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(vH(i), vH(i + vec3(1,0,0)), f.x), mix(vH(i + vec3(0,1,0)), vH(i + vec3(1,1,0)), f.x), f.y), mix(mix(vH(i + vec3(0,0,1)), vH(i + vec3(1,0,1)), f.x), mix(vH(i + vec3(0,1,1)), vH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// the sky picture has no ground in it: whatever looks down sees the road, and along the horizon stand houses and trees; metal takes less of the sky's blue
const MIRROR = k => `#include <lights_fragment_maps>
  #if defined( RE_IndirectSpecular )
  { vec3 rd = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float an = atan(rd.x, rd.z + 0.00001), rim = 0.20 + 0.10 * vN(vec3(an * 5.0, 1.5, 0.5)) + 0.10 * vN(vec3(an * 13.0, 4.5, 0.5)), soft = 0.05 + roughnessFactor * 0.5;
    float up = smoothstep(rim - soft, rim + soft, rd.y), dn = smoothstep(soft, -soft, rd.y + 0.02), g = dot(radiance, vec3(0.2126, 0.7152, 0.0722)); vec3 near = mix(vRoad * 1.5 + g * vec3(0.10, 0.095, 0.08), vRoad, dn);
    radiance = mix(near, mix(vec3(g), radiance, 0.45), up) * ${k};
    #ifdef USE_CLEARCOAT
    clearcoatRadiance = mix(near, clearcoatRadiance * 0.6, up);
    #endif
  }
  #endif`;
// one broken pixel would spread over the whole picture through the glow, so none may leave here
const SAFE = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!(dot(normal, normal) > 0.25)) normal = normalize(vViewPosition);\nnonPerturbedNormal = normal;').replace('#include <tonemapping_fragment>', 'if (!(gl_FragColor.r + gl_FragColor.g + gl_FragColor.b < 1.0e4)) gl_FragColor = vec4(0.0, 0.0, 0.0, gl_FragColor.a < 1.0 ? 0.0 : 1.0);\n#include <tonemapping_fragment>'); };
const uni = s => { s.uniforms.vNight = U.night; s.uniforms.vRoad = U.road; };
function solidMat(hex) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'paint', color: hex, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { uni(s); VERT(s); SAFE(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD)
    .replace('#include <color_fragment>', `float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); vec3 deep = diffuseColor.rgb * mix(0.92, 0.68, (hi - lo) / max(hi, 0.01));      // strong colours stay strong in full sun
      diffuseColor.rgb = mix(vTint.rgb, deep, vTint.a);
      float dirt = smoothstep(0.35, 0.8, vN(vAt * 5.0) * 0.6 + vN(vAt * 17.0) * 0.4) * mix(1.0, 0.12, smoothstep(0.12, 0.85, vAt.y)) * 0.22 * step(0.0, vAt.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.125, 0.09), dirt);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vFin.x, 0.85, dirt);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFin.y * (1.0 - dirt);')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lampC();').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= vFin.z * (1.0 - dirt);').replace('#include <lights_fragment_maps>', MIRROR('mix(0.22, 0.62, metalnessFactor)')); };
  m.customProgramCacheKey = () => 'vehicle-solid'; return m;
}
function glassMat() {
  const m = new THREE.MeshStandardMaterial({ name: 'glass', roughness: 0.04, metalness: 0, transparent: true, depthWrite: false });
  m.onBeforeCompile = s => { uni(s); VERT(s); SAFE(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD).replace('#include <color_fragment>', 'diffuseColor = vec4(vTint.rgb, vTint.a);').replace('#include <lights_fragment_maps>', MIRROR('1.0'))
    // glass: what it reflects is as strong as it is, however clear the pane
    .replace('#include <opaque_fragment>', 'vec3 seen = totalSpecular + lampC(); float a0 = diffuseColor.a, a1 = clamp(a0 + max(seen.r, max(seen.g, seen.b)) * 0.8, 0.0, 1.0); gl_FragColor = vec4((totalDiffuse * a0 + seen) / max(a1, 0.001), a1);'); };
  m.customProgramCacheKey = () => 'vehicle-glass'; return m;
}

export function createVehicles({ scene, camera, renderer, cars, specs, shirt, sirens, reach }) {
  const self = { lib: {}, state: 'idle', error: null, U }, paints = new Map(), glass = glassMat(); let art = null, pickT = 0;
  const paint = self.paint = hex => { let m = paints.get(hex); if (!m) paints.set(hex, m = solidMat(hex)); return m; };
  const chan = new MessageChannel(), waiting = []; chan.port1.onmessage = () => waiting.shift()?.(); const pause = () => new Promise(r => { waiting.push(r); chan.port2.postMessage(0); });

  function shapes(J, bin) {
    const undo = (o, n, step, T) => { const W = T.BYTES_PER_ELEMENT, a = new T(n), b = new Uint8Array(a.buffer); for (let k = 0; k < W; k++) { const p = o + k * n; for (let i = 0; i < n; i++) b[i * W + k] = bin[p + i]; } for (let i = step; i < n; i++) a[i] += a[i - step]; return a; };
    const tint = J.mats.map(m => [...m.c.map(v => Math.round(Math.sqrt(v) * 255)), m.g !== undefined ? Math.round(m.g * 255) : m.p ? 255 : 0]), fin = J.mats.map(m => [m.r * 255, m.m * 255, m.k * 255, 128 + (m.l || 0) * 127].map(Math.round));
    // panes that became part of the far shape are dark and smooth, not see-through
    const farT = J.mats.map((m, i) => m.g !== undefined ? [...tint[i].slice(0, 3), 0] : tint[i]);
    return J.lod.map((L, l) => { const out = {}; for (const [name, p] of Object.entries(L)) { const g = new THREE.BufferGeometry(), q = undo(p.P, p.nv * 3, 3, Uint16Array), P = new Float32Array(p.nv * 3), M = undo(p.M, p.nv, 1, Uint8Array), T = new Uint8Array(p.nv * 4), F = new Uint8Array(p.nv * 4), src = l === 2 ? farT : tint, k = p.s / 65535;
      for (let i = 0; i < P.length; i++) P[i] = p.lo[i % 3] + q[i] * k; for (let i = 0; i < p.nv; i++) { T.set(src[M[i]], i * 4); F.set(fin[M[i]], i * 4); }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(undo(p.N, p.nv * 3, 3, Uint8Array).buffer), 3, true)); g.setAttribute('tint', new THREE.BufferAttribute(T, 4, true)); g.setAttribute('finish', new THREE.BufferAttribute(F, 4, true));
      if (p.U !== undefined) { const u = undo(p.U, p.nv * 2, 2, Uint16Array); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); } g.setIndex(new THREE.BufferAttribute(undo(p.I, p.ni, 1, p.big ? Uint32Array : Uint16Array), 1)); g.computeBoundingSphere(); out[name] = g; } return out; });
  }
  async function load(key) {
    const n = KEYS[key], r = await fetch(DIR + n + '.json'); if (!r.ok) throw Error(`${n}: ${r.status}`); const J = await r.json(); await pause();
    const s = atob(J.data), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); J.data = null; const bin = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    if (n === 'becak' && !art) { const im = new Image(); im.src = DIR + 'becak.webp'; await im.decode(); const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; art = new THREE.MeshStandardMaterial({ name: 'art', map: t, roughness: 0.4, side: THREE.DoubleSide }); }
    await pause(); const lod = shapes(J, bin); if (J.beast) for (const l of [0, 1]) nod(lod[l].beast, J.beast.nod); return { n, J, lod };
  }
  // the animal's head goes up and down: a second set of places for its points, bent at the root of the neck
  function nod(g, [z0, y0, a, b]) { const P = g.attributes.position.array, D = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const t = 0.10 * ease(a, b, P[i + 2]), y = P[i + 1] - y0, z = P[i + 2] - z0; D[i + 1] = y * cos(t) - z * sin(t) - y; D[i + 2] = z * cos(t) + y * sin(t) - z; } g.morphAttributes.position = [new THREE.BufferAttribute(D, 3)]; g.morphTargetsRelative = true; }
  self.start = async () => {
    if (self.state !== 'idle') return; if (location.protocol === 'file:' || typeof DecompressionStream === 'undefined') { self.state = 'failed'; self.error = 'opened as a file'; return; }
    self.state = 'loading'; let ok = 0;
    for (const key in KEYS) {
      try {
        const lib = await load(key), sp = specs[key];
        if (!ok) { const g = new THREE.Group(), L = lib.lod[1]; g.add(new THREE.Mesh(L.body, paint(0xffffff)), new THREE.Mesh(L['body~'] || L.body, glass)); if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(g, camera, scene).catch(() => {}); }
        self.lib[key] = lib; ok++; if (!sp.air) sp.l = lib.J.l;      // an aircraft bumps into things with its cabin, not with its wings
        if (!sp.bike && !sp.air) { sp.w = Math.min(sp.w, lib.J.wide - (key === 'becak' ? 0 : 0.16)); reach(sp); }
        let t = performance.now(); for (const c of cars) if (c.spec.key === key && !c.lib) { apply(c); if (performance.now() - t > 6) { await pause(); t = performance.now(); } }
      } catch (e) { self.error = String(e?.message || e); console.info('This vehicle keeps its simple shape:', self.error); }
    }
    self.state = ok ? 'ready' : 'failed';
  };

  /* puts the detailed vehicle in place of the simple one */
  const apply = self.apply = c => {
    const lib = self.lib[c.spec.key]; if (!lib) return; const { J, n } = lib, fire = c.fire, wreck = c.mode === 'wreck', wreckMat = wreck && c.body?.material, driven = c.rider ? c.rider.visible : false, ch = new THREE.Group(), L = lib.lod[0], all = [];
    for (const m of [...c.g.children]) c.g.remove(m); ch.name = 'chassis'; c.g.add(ch); ch.add(fire); c.chassis = ch;
    const mesh = (part, to, mat) => { const m = new THREE.Mesh(L[part], mat); m.userData.part = part; m.userData.mat = mat; m.castShadow = !part.endsWith('~'); m.receiveShadow = true; m.renderOrder = part.endsWith('~') ? 2 : 0; to.add(m); all.push(m); return m; };
    const set = (part, to, mat = paint(c.color)) => { const a = [mesh(part, to, mat)]; if (L[part + '~']) a.push(mesh(part + '~', to, glass)); if (L[part + '#']) a.push(mesh(part + '#', to, art)); return a; };
    const k = c.coach = { lib, all, at: -1, stiff: J.beast || n === 'becak' ? 0.15 : 1, gait: Math.random(), was: c.spin || 0 }; c.wheels = []; c.legs = null; c.door = null; c.paint = [];
    c.body = set('body', ch)[0]; c.body.name = 'body'; c.paint.push(c.body); let holder = c.g;
    if (L.front) { const z = PIVOT - J.shift, f = k.front = new THREE.Group(), i = new THREE.Group(); f.position.z = z; i.position.z = -z; f.add(i); ch.add(f); c.paint.push(set('front', i)[0]); holder = i; }
    if (L.door) { const d = c.door = new THREE.Group(), i = new THREE.Group(), h = abs(HINGE[n]), left = HINGE[n] > 0, o = new THREE.Group(); d.name = left ? 'door_l' : 'door_r'; d.position.set(-h, 0, J.hinge[1]); i.position.set(left ? -h : h, 0, -J.hinge[1]); if (left) { const f = new THREE.Group(); f.scale.x = o.scale.x = -1; f.add(i); d.add(f); } else d.add(i); o.add(d); ch.add(o); c.paint.push(set('door', i)[0]); }
    for (const [i, x, z, r, st] of J.wheels) { const [w] = set('wheel' + i, L.front ? (z > 0 ? holder : ch) : J.moves && !J.moves.monitor ? ch : c.g, paint(0xffffff)); w.rotation.order = 'YXZ'; w.position.set(x, r, z); if (x < 0) w.scale.x = -1; w.userData.r = r; w.userData.steer = st; w.name = `wheel_${z > 0 ? 'f' : 'r'}${x > 0 ? 'l' : x < 0 ? 'r' : ''}`; c.wheels.push(w); }
    const rd = c.rider = new THREE.Group(), cloth = paint(c.shirt || (c.shirt = shirt(c.spec.key))); rd.name = 'rider'; ch.add(rd); set('rider', rd, cloth); for (const [x, y, z, s, hex] of c.pax || []) { const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s); rd.add(p); set('rider', p, paint(hex)); }      // whoever rides along
    if (c.cargo) ch.add(c.cargo); if (c.extra) c.g.add(c.extra);
    if (L.sirr) { const [a, b] = sirens(c.spec.key); mesh('sirr', ch, a); mesh('sirb', ch, b); }      // the flashing lights belong to the game: they blink during a chase
    if (L.crank) { k.crank = set('crank', ch, paint(0xffffff))[0]; const p = J.pedal || BECAK; k.crank.position.set(0, p.at[1], p.at[0] - J.shift); k.pedals = [1, -1].map(s => { const [p] = set('pedal', ch, paint(0xffffff)); p.scale.x = s; return p; }); k.legs = [1, -1].map(s => [set('thigh', rd, cloth)[0], set('shin', rd, cloth)[0], s]); pedal(c, 0); }
    if (J.moves) fit(c, ch, set);
    if (L.beast) k.beasts = J.beast.at.map(([x, z]) => { const g = new THREE.Group(), hide = paint(0xffffff); g.position.set(x, 0, z); g.name = 'beast'; c.g.add(g); const [body] = set('beast', g, hide), [tail] = set('tail', g, hide); tail.position.set(J.beast.tail[0], J.beast.tail[2], J.beast.tail[1]);
      const legs = J.beast.legs.flatMap(q => [1, -1].map(s => { const [up] = set(q[0] + 'a', g, hide), [lo] = set(q[0] + 'b', g, hide); up.scale.x = lo.scale.x = s; up.position.set(s * q[1], q[3], q[2]); return { q, s, up, lo }; })); return { g, body, tail, legs }; });
    if (k.beasts) walk(c, 0);
    for (const m of all) if (wreck) m.material = wreckMat; rd.visible = driven; detail(c, 2);
  };
  /* boat and aircraft: every moving piece hangs on its own joint. Fast blades leave a faint disc in the air */
  const haze = {}; function disc(R, r) { const m = new THREE.Group(), add = (a, b, col, o) => { const q = haze[col] ||= new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, side: THREE.DoubleSide }), g = new THREE.Mesh(new THREE.RingGeometry(a, b, 48), q.clone()); g.material.userData.full = o; g.userData.mat = g.material; g.renderOrder = 3; m.add(g); }; add(r, R * 0.93, 0x15171a, 0.16); add(R * 0.93, R, 0xe8b820, 0.22); m.visible = false; return m; }
  function fit(c, ch, set) {
    const k = c.coach, J = k.lib.J; k.joint = {};
    for (const [name, [x, y, z, lean]] of Object.entries(J.moves)) { const hub = new THREE.Group(), g = new THREE.Group(); hub.name = name; hub.position.set(x, y, z); hub.rotation.x = lean; hub.add(g); (name === 'prop' && k.joint.motor || ch).add(hub); const [m] = set(name, g, paint(c.color)); c.paint.push(m); k.joint[name] = g; }
    const j = k.joint; if (j.rotor) { c.rotor = j.rotor; k.haze = disc(5, 0.5); k.haze.rotation.x = PI / 2; k.haze.position.y = 0.29; } else if (j.aill) { c.rotor = j.prop; k.haze = disc(1.22, 0.2); } if (k.haze) j.rotor ? j.rotor.add(k.haze) : j.prop.add(k.haze);
  }
  const PIVOT_UP = 1.5, tilt = new THREE.Vector3();
  function trim(c, dt) {      // rudder, flaps, small rotor, boat engine
    const k = c.coach, j = k.joint; if (j.monitor) { j.monitor.rotation.order = 'YXZ'; j.monitor.rotation.set(-(c.aimUp || 0), c.aim || 0, 0); return; }      // the water cannon points where the crew points it
    const st = k.st = (k.st || 0) + (c.steer - (k.st || 0)) * min(1, dt * 8), sp = c.spool || 0;
    if (j.motor) { j.motor.rotation.y = -st * 0.42; const v = c.mode === 'player' ? 4 + abs(c.vF || 0) * 3 : 0; j.prop.rotation.z += v * dt * 3; return; }
    const ch = c.chassis; ch.position.set(0, 0, 0); tilt.set(0, PIVOT_UP, 0).applyEuler(ch.rotation); ch.position.set(-tilt.x, PIVOT_UP - tilt.y, -tilt.z);      // banks round its own middle, not round its wheels
    if (j.trotor) j.trotor.rotation.x += dt * 47 * sp;
    if (j.aill) { const up = max(-1, min(1, (c.vy || 0) / 9)); j.aill.rotation.x = -st * 0.3; j.ailr.rotation.x = st * 0.3; j.elev.rotation.x = up * 0.32; j.rud.rotation.y = -st * 0.4; for (const w of c.wheels) if (w.userData.steer) w.rotation.y = st * 0.5 * (c.speed < 23 ? 1 : 0); }
    const h = k.haze, a = ease(0.35, 0.95, sp); h.visible = a > 0 && k.at < 2 && c.mode !== 'wreck'; if (h.visible) for (const m of h.children) m.material.opacity = m.material.userData.full * a;
  }
  function detail(c, l) { const k = c.coach; if (k.at === l) return; k.at = l; const L = k.lib.lod[l]; for (const m of k.all) { const g = L[m.userData.part]; if (g) m.geometry = g; m.visible = !!g; } }

  /* crank, pedals and the driver's legs */
  function pedal(c, spin) {
    const k = c.coach, z0 = k.lib.J.shift, W = k.lib.J.pedal || BECAK, CRANK = W.at, HIP = W.hip, a = spin / W.r / W.ratio; k.crank.rotation.x = a;
    k.pedals.forEach((p, i) => { const s = i ? -1 : 1, t = (i ? -35 : 145) * Math.PI / 180 - a, y = CRANK[1] + ARM * Math.sin(t), z = CRANK[0] + ARM * Math.cos(t); p.position.set(s * W.x, y, z - z0);
      const [th, sh] = k.legs[i], ty = y + 0.094, tz = z - 0.07, dy = ty - HIP[1], dz = tz - HIP[0], D = Math.min(Math.hypot(dy, dz), THIGH + SHIN - 0.002), base = Math.atan2(dz, -dy), A = Math.acos((THIGH * THIGH + D * D - SHIN * SHIN) / (2 * THIGH * D)), up = base + A, ky = HIP[1] - THIGH * Math.cos(up), kz = HIP[0] + THIGH * Math.sin(up);
      th.position.set(s * 0.115, HIP[1], HIP[0] - z0); th.rotation.x = -up; sh.position.set(s * 0.125, ky, kz - z0); sh.rotation.x = -Math.atan2(tz - kz, ky - ty); });
  }
  /* the animals: every hoof stays where it touches the road while the body passes over it, then swings forward. Slow is a walk (one leg after the other), faster a trot (two and two) */
  const BEAT = { walk: [0.25, 0.75, 0, 0.5], trot: [0, 0.5, 0.5, 0] };      // front left, front right, back left, back right
  function walk(c, dt) {
    const k = c.coach, B = k.lib.J.beast, v = abs(c.vF || 0), go = ease(0.02, 0.5, v), t = ease(1.6, 2.6, v), S = v < 2 ? B.stride * (0.75 + 0.15 * v) : B.stride * (1.05 + 0.24 * (v - 2)), duty = min(0.62 - 0.12 * t, 0.70 / S), ds = (c.spin || 0) - k.was; k.was = c.spin || 0; k.gait += ds / S; k.time = (k.time || 0) + dt;
    k.beasts.forEach((b, n) => {
      const g = k.gait + n * 0.37, A = S * duty / 2 * go, beat = 4 * PI * g, w = k.time * 1.3 + n * 2;
      b.g.position.y = go * (0.006 + 0.014 * t) * sin(beat); b.body.rotation.x = go * (0.010 - 0.004 * t) * sin(beat / 2 + 1); if (b.body.morphTargetInfluences) b.body.morphTargetInfluences[0] = go * (0.45 - 0.2 * t) * sin(beat + 0.8) + (1 - go) * (0.35 * sin(w * 0.35) + 0.25); b.tail.rotation.set(0.10 * go + 0.25 * t, 0, 0.13 * sin(w) + 0.07 * sin(w * 2.7));
      b.legs.forEach(({ q, up, lo }, i) => {
        const [, , s, z, a, l, st, off, d] = q; let p = g + BEAT.walk[i] + (BEAT.trot[i] - BEAT.walk[i]) * t; p -= Math.floor(p); let f, h = 0; if (p < duty) f = A - 2 * A * p / duty; else { const u = (p - duty) / (1 - duty); f = -A + 2 * A * ease(0, 1, u); h = B.lift * (1 + 0.5 * t) * sin(PI * u) * go; } h += 0.05 * abs(f) - b.g.position.y;
        const dz = st + f + off - s, dy = h - z, H = hypot(dz, dy), L = hypot(l, off), D = min(H, (a + L) * 0.999), u = atan2(dz, -dy) + d * acos(min(1, max(-1, (a * a + D * D - L * L) / (2 * a * D)))), ky = z - a * cos(u), kz = s + a * sin(u);
        up.rotation.x = -u; lo.position.set(up.position.x, ky, kz); lo.rotation.x = -(atan2(s + dz / H * D - kz, ky - z - dy / H * D) - atan2(off, l));
      });
    });
  }
  self.animate = (c, dt = 0) => { const k = c.coach; if (k.joint) return trim(c, dt); if (k.front) k.front.rotation.y = c.steer * 0.42; if (k.crank && k.at < 2) pedal(c, c.spin || 0); if (k.beasts && k.at < 2) walk(c, dt); };

  self.update = (dt, hq, night, road) => {
    U.night.value = night; U.road.value.copy(road); if ((pickT -= dt) > 0) return; pickT = 0.1; const p = camera.position, near = [0, 9, 15][hq], mid = [24, 36, 48][hq];
    for (const c of cars) if (c.coach && c.g.visible && c.g.parent) { const d = Math.hypot(c.g.position.x - p.x, c.g.position.y - p.y, c.g.position.z - p.z), at = c.coach.at, far = specs[c.spec.key].air ? 1.7 : c.spec.boat ? 1.2 : 1, n = far * near * (at === 0 ? 1.1 : 0.95), m = far * mid * (at < 2 ? 1.1 : 0.95); detail(c, d < n ? 0 : d < m ? 1 : 2); }
  };
  self.detail = detail; return self;
}
