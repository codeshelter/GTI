// Real surfaces for everything that used to be one flat colour: photo textures by kind of material (plaster, planks, asphalt, tiles, bark ...)
// and building fronts with set-back windows, frames, curtains, shops and rooms behind the glass.
// The shapes keep their painted colour; the photo adds what paint cannot. Without the pictures everything still shows in its plain colour.
import * as THREE from 'three';
const DIR = 'nyata/'; export const LAYER = ['plaster', 'lapuk', 'beton', 'paving', 'aspal', 'genteng', 'seng', 'karat', 'rumbia', 'papan', 'lambung', 'kayu', 'anyaman', 'kulit', 'palem', 'rumput', 'hutan', 'serasah', 'tanah', 'laterit', 'pasir', 'retak', 'kerikil', 'batu', 'tebing', 'hangus', 'cat', 'baja', 'goni', 'bata', 'ubin', 'puing'];
/* kind of surface: [photo, metres one photo covers, how much of the painted colour stays, metal, roughness, relief, turned a quarter, dirt near the ground] */
const KINDS = {
  polos: ['plaster', 1.6, 1, 0, 0.85, 0.35], tembok: ['plaster', 2.6, 1, 0, 1, 1, 0, 1], lapuk: ['lapuk', 3.4, 0.75, 0, 1, 1, 0, 1], beton: ['beton', 3.4, 0.85, 0, 1, 1, 0, 0.7], paving: ['paving', 1.7, 0.75, 0, 1, 1],
  aspal: ['aspal', 4.2, 1, 0, 0.98, 1], genteng: ['genteng', 2.6, 0.62, 0, 1, 1.2], seng: ['seng', 1.7, 1, 0.45, 1, 1], karat: ['karat', 2.1, 0.45, 0.35, 1, 1], rumbia: ['rumbia', 1.8, 0.85, 0, 1, 1.4],
  papan: ['papan', 1.7, 0.75, 0, 1, 1, 0, 0.6], lambung: ['lambung', 2, 0.62, 0, 1, 1, 0, 0.6], kayu: ['kayu', 1.3, 0.8, 0, 1, 0.8], anyaman: ['anyaman', 1.9, 0.6, 0, 1, 1, 0, 0.5], kulit: ['kulit', 1.7, 0.45, 0, 1, 1.2], gelondong: ['kulit', 1.7, 0.45, 0, 1, 1.2, 1],
  palem: ['palem', 1.6, 0.6, 0, 1, 1], rumput: ['rumput', 3.2, 0.7, 0, 1, 1], hutan: ['hutan', 3.6, 0.4, 0, 1, 1], serasah: ['serasah', 3.2, 0.45, 0, 1, 1], tanah: ['tanah', 3.2, 0.7, 0, 1, 1], laterit: ['laterit', 3.4, 0.7, 0, 1, 1],
  pasir: ['pasir', 3.4, 0.7, 0, 1, 0.8], retak: ['retak', 2.6, 0.6, 0, 1, 1.3], kerikil: ['kerikil', 1.8, 0.9, 0, 1, 1], batu: ['batu', 2.4, 0.8, 0, 1, 1.4], tebing: ['tebing', 5, 0.7, 0, 1, 1.5], hangus: ['hangus', 2.8, 0.45, 0, 1, 1],
  cat: ['cat', 1.7, 1, 0.15, 0.75, 1], baja: ['baja', 1.4, 0.9, 0.65, 0.9, 1], kain: ['goni', 0.5, 1, 0, 1, 0.7], terpal: ['goni', 0.16, 1, 0, 0.62, 0.35], bata: ['bata', 1.7, 0.55, 0, 1, 1, 0, 0.6], ubin: ['ubin', 1.6, 0.85, 0, 0.8, 1], puing: ['puing', 2.4, 0.6, 0, 1, 1],
  kaca: ['plaster', 1, 1, 1, 0.1, 0], daun: ['rumput', 0.7, 0.9, 0, 1, 2], karet: ['aspal', 0.6, 1, 0, 1, 0.8], cincin: ['kayu', 1, 1, 0, 1, 0.3], gula: ['ubin', 0.5, 1, 0, 0.7, 0.4],
};
export const K = Object.fromEntries(Object.keys(KINDS).map((k, i) => [k, i])), NK = Object.keys(KINDS).length;

/* What a painted colour is made of, when nobody says so: first the colours with one clear use, then by hue. */
const SAME = {};
for (const [k, list] of Object.entries({
  kayu: '5a4630 5a4632 5b4632 6a523a 6e5237 5e4a36 8a6a45 7a5a38 6b4226 4a3426 4a3526 3a2a1c 3a2a20 2b2018 7d5832 a07a4a b98f55 d9b27a a5764a 8a6238 a08158 8f6a3f 6d5b38 b7935c 5a3d2a', papan: '7a5433 a8794d 8c6a45 8a3b22 5a2a1c a98a5e c9a878 6a3d1c', lambung: '7fa6a0 c9b27c a9bcc9 b98d74 8fae7c', gelondong: '8b5e3c 6f4c30 8a5a35 74492b',
  kulit: '6b4f36 6b4a2f 5e4a36', cincin: 'd8b27a b48f5c c49f66', anyaman: '8a6a48', rumbia: '4f3d2e 5a4a3c 6d5a3c 8c7a52 7a6a46 a08a5c 2e2a28 6b3a2a', genteng: 'b5482f c45a36 9c3b28 a8502e b5532f a84a2c 9c4a35 a5532f 94482a c0623a 8f4a35 9c5a40',
  seng: '8a9aa8 6f7b85 8d949a 6f7a80 8a8f94 9aa0a6 7d8388', cat: 'f2b705 f2b81e e8a020 e07a1a d9a020 f2c230 1e6fd9 2f7fd6 d7263d 1b998b f4b942 2f6b3a 2f6fd0 2d4a7a c8371f 3a6ea5 d8d4c8 c8ccd0 2f6f8f b01818 e07a2a f27a1a', baja: '3a3a3a 2a2a2a 55585e 33363b 26282c 4b4e54 3a3d42 55595f 2c2f34 4b5158 3c4046 5c5f66 55575e 777777 888888 d9d9d9 dddddd 8a8f96',
  karet: '17181a 222222 1b1715 101820', kaca: '7fb4c9 31424c', terpal: '2f6fd6 22303a e8552d e8553d', aspal: '3b3d42 3d3f45 46484d 4a4c50 3a3b40 3a3c42', paving: 'cbc6ba b8ad98 cfc8b8 d8cfb8 cfc8b4 c9c2ad cfcabb e8e2d2', beton: '8f8b82 9a9388 8d8a84 a3a39b 8d9094 b3ae9c e4ddcc',
  rumput: '4f9a3f 5f9a48 79ad55 5f7f4a 7fae3c 9cbf4a c9b84a 5f7a45', daun: '3f9a3a 2f6f33 3f8a3c 6fc24a 5aa02c 28622d 3a7f38 4f8a4a 5fae3c 6b8450', tanah: '80694a 9a8a62 a39676 8c7850 8f7450 9b7b4f 7a5f3e 7a5f3d a5814f 8c6f48 6d5a3f 7a6a4a 453523 5a5142 6b6152', hangus: '2b2521 211c19 3a3430 3a3028 2b2a2c 1d1c1f 3a3633 4b4540',
  laterit: 'a4482a 8c3b22 b8603a 93442a 8a4a30', pasir: 'd8c9a4 cbb88c bfa878 d9cdb0 e6d7a8 d9c999 b8934f a17c3e 8d6a38 a98748 cfc2a4 b9a67c', retak: 'c9b98a b5a58c cdaa72', batu: '6b5a4c 7f8a80 6f6a62', tebing: '5b4b3c 5f6f52 8a5a45', tembok: 'ffffff f5f2ea f7f4ec ece6d2 efe8da f4f1e8 e2ddcc f4ead0 e8e0c8 ece7da e3ddcd f4f4ee d9d6cc', bata: 'c4693f' }))
  for (const h of list.split(' ')) if (!(h in SAME)) SAME[h] = K[k];
const hsl = {}, tmp = new THREE.Color();
/** the kind of surface a colour stands for; size is the longest side, so a small coloured thing is painted metal or plastic and a big pale one a wall */
export function kindOf(hex, size = 9) {
  if (typeof hex !== 'string') return K.polos; let h = hex.slice(1).toLowerCase(); if (h.length === 3) h = [...h].map(c => c + c).join(''); if (h in SAME) return SAME[h];
  tmp.set('#' + h).getHSL(hsl, THREE.SRGBColorSpace); const d = hsl.h * 360, s = hsl.s, l = hsl.l; if (size < 0.5) return K.polos;
  if (s < 0.12) return l < 0.35 ? K.baja : l < 0.72 ? K.beton : K.tembok; if (l > 0.7) return K.tembok; if (d > 15 && d < 48 && s < 0.62) return l < 0.5 ? K.kayu : K.tanah; if (d > 70 && d < 150) return s > 0.25 ? K.daun : K.cat; return K.cat;
}
export function setKind(g, k) { g.setAttribute('nk', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; }

/* ------------------------------------------------------------------ shaders */
const blank = (srgb, v) => { const t = new THREE.DataArrayTexture(new Uint8Array([...v, 255]), 1, 1, 1); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
export const U = { nyC: { value: blank(true, [188, 188, 188]) }, nyR: { value: blank(false, [128, 128, 230]) }, nyA: { value: [] }, nyB: { value: [] }, nyMean: { value: LAYER.map(() => new THREE.Vector3(0.5, 0.5, 0.5)) }, nyOn: { value: 0 }, nyWet: { value: 0 }, nyRain: { value: 0 }, nyLit: { value: 0 }, nySun: { value: new THREE.Vector3(0, 1, 0) }, nySky: { value: new THREE.Color(0.5, 0.6, 0.7) }, nyDay: { value: 1 }, nyT: { value: 0 } };
for (const v of Object.values(KINDS)) { U.nyA.value.push(new THREE.Vector4(LAYER.indexOf(v[0]), 1 / v[1], v[2], v[3])); U.nyB.value.push(new THREE.Vector4(v[4], v[5], v[6] || 0, v[7] || 0)); }
const HEAD = `uniform highp sampler2DArray nyC, nyR; uniform vec4 nyA[${NK}], nyB[${NK}]; uniform vec3 nyMean[${LAYER.length}], nySun; uniform vec3 nySky; uniform float nyOn, nyWet, nyRain, nyLit, nyDay, nyT;
  float nyH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float nyN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(nyH(i), nyH(i + vec2(1, 0)), f.x), mix(nyH(i + vec2(0, 1)), nyH(i + vec2(1, 1)), f.x), f.y); }`;
const mats = new Set();
function hook(mat, tag, fn) { const before = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat); mat.onBeforeCompile = (s, r) => { before?.call(mat, s, r); Object.assign(s.uniforms, U); fn(s); }; const k0 = key(); mat.customProgramCacheKey = () => k0 + '|' + tag; mats.add(mat); mat.defines = { ...mat.defines, NY_FULL: 1 }; mat.needsUpdate = true; return mat; }

/* rain water: where it stands on flat ground, and the rings that drops make in it */
const RAIN = ` varying vec2 vWp; flat varying float vUp; float pud = 0.;
  vec2 nyRipple(vec2 p){ vec2 s = vec2(0.); for (int k = 0; k < 2; k++) { vec2 i = floor(p), f = fract(p) - .5; float t = fract(nyT * 1.1 + nyH(i)); vec2 q = f - (vec2(nyH(i + 3.), nyH(i + 7.)) - .5) * .5; float r = length(q), w = r - t * .42; s += q / max(r, .02) * sin(w * 60.) * exp(-abs(w) * 26.) * (1. - t); p = p * 1.31 + 5.7; } return s; }`;
const PUDDLE = `
      #ifdef NY_FULL
        if (nyWet > .04 && vUp > .9 && (${['aspal', 'beton', 'paving', 'tanah', 'laterit', 'retak', 'kerikil'].map(k => 'nk == ' + K[k]).join(' || ')})) { float a = nyN(vWp * .21) * .62 + nyN(vWp * .83) * .28 + nyN(vWp * 3.7) * .1; pud = smoothstep(.72 - nyWet * .26, .78 - nyWet * .24, a); diffuseColor.rgb *= 1. - pud * .55; }
      #endif
`;

/** Gives a material real surfaces. kind: one kind for the whole thing, or nothing to read it from the shape. */
export function real(mat, { kind, moving = false } = {}) {
  const one = kind === undefined ? '' : `${K[kind]}.`;
  return hook(mat, 'ny' + one + moving, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${one ? '' : 'attribute float nk;'} flat varying float vK; flat varying vec3 vT, vB, vTv, vBv; varying vec3 vP;${moving ? '' : ' varying vec2 vWp; flat varying float vUp;'} uniform vec4 nyB[${NK}];`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vK = ${one || 'nk'}; vec3 g = normal; vec3 t = abs(g.y) > .92 ? vec3(1., 0., 0.) : normalize(vec3(g.z, 0., -g.x)), b = normalize(cross(g, t)); if (nyB[int(vK + .5)].z > .5) { vec3 q = t; t = b; b = -q; } vT = t; vB = b; vP = position; ${moving ? '' : 'vWp = (modelMatrix * vec4(position, 1.)).xz; vUp = normalize(mat3(modelMatrix) * normal).y;'} mat3 m = mat3(modelViewMatrix);
      #ifdef USE_INSTANCING
        ${moving ? '' : 'vUp = 0.;'} vP *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); m = m * mat3(instanceMatrix);
      #endif
        vTv = normalize(m * t); vBv = normalize(m * b); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}\nflat varying float vK; flat varying vec3 vT, vB, vTv, vBv; varying vec3 vP;${moving ? '' : RAIN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int nk = int(vK + .5); vec4 ka = nyA[nk], kb = nyB[nk]; vec2 nuv = vec2(dot(vP, vT), dot(vP, vB)) * ka.y; vec3 nr = vec3(.5, .5, .9);
      { vec3 mean = nyMean[int(ka.x)], c = texture(nyC, vec3(nuv, ka.x)).rgb;
      #ifdef NY_FULL
        nr = texture(nyR, vec3(nuv, ka.x)).xyz; vec2 w = mat2(.8, .6, -.6, .8) * nuv * .137 + .31; float big = dot(texture(nyC, vec3(w, ka.x)).rgb, vec3(.3333)) / dot(mean, vec3(.3333)); c *= mix(1., clamp(big, .55, 1.6), .55);
      #endif
        vec3 v = diffuseColor.rgb; diffuseColor.rgb = mix(v, mix(c, c / max(mean, vec3(.004)) * v, ka.z), nyOn);
      #ifdef USE_COLOR
        if (nk == ${K.cincin}) { vec2 q = vColor.rg - .5; float r = length(q) * 2., n = nyN(q * 9.); float ring = .5 + .5 * sin((r + n * .06) * 62.); diffuseColor.rgb = mix(vec3(.50, .31, .15), vec3(.30, .165, .07), ring * .75) * (1. - .55 * smoothstep(.86, .97, r)) * (.8 + .4 * nyN(q * 40.)); }
      #endif
        ${moving ? '' : `if (kb.w > 0.) { float d = smoothstep(1.3, 0., vP.y + (nyN(vec2(nuv.x * 2.3, vP.y * .7)) - .5) * .9) * (1. - abs(cross(vT, vB).y)); diffuseColor.rgb *= 1. - d * .42 * kb.w * vec3(.75, .95, 1.15); }`}
        diffuseColor.rgb *= 1. - nyWet * .34 * (1. - ka.w) * step(.6, kb.x); ${moving ? '' : PUDDLE} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * mix(.92, nr.z, nyOn) * kb.x, .04, 1.);' + (moving ? '' : '\nroughnessFactor = mix(roughnessFactor, .05, pud);')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = ka.w;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef NY_FULL
        { vec2 q = (nr.xy * 2. - 1.) * kb.y * nyOn * faceDirection; normal = normalize(normal + vTv * q.x + vBv * q.y); }${moving ? '' : `
        if (pud > .01) { vec2 q = nyRain > .05 ? nyRipple(vWp * 2.6) * nyRain * .5 : vec2(0.); normal = normalize(mix(normal, nonPerturbedNormal, pud) + (viewMatrix * vec4(q.x, 0., q.y, 0.)).xyz * pud); }`}
      #endif`);
  });
}

/* ---- building fronts. Every wall is one flat piece that knows how far along (x) and up (y) it is, and how long and tall the wall is. ---- */
export const FRONT = { ruko: 0, glass: 1, gudang: 2, rumah: 3, kantor: 4, polos: 5, ibadah: 6 };
const FACADE = `
  flat varying vec4 vF; varying vec2 vW; flat varying vec3 vT, vB, vG; varying vec3 vP;
  float nyRough, nyMetal; vec2 nyTilt; vec3 nyGlow;
  float aa(float d, float w){ return clamp(d / w + .5, 0., 1.); }
  float boxIn(vec2 p, vec2 a, vec2 b, vec2 w){ return aa(p.x - a.x, w.x) * aa(b.x - p.x, w.x) * aa(p.y - a.y, w.y) * aa(b.y - p.y, w.y); }
  vec3 hue(float h){ return clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
  // a look into the room behind the glass: q is the place on the glass, v the way we look (z is inwards)
  vec3 room(vec2 q, vec3 v, vec2 lo, vec2 hi, float deep, float id, bool shop, float on){
    vec3 a = vec3(lo, 0.), b = vec3(hi, deep), o = vec3(clamp(q, lo + .01, hi - .01), .01), iv = 1. / (v + vec3(1e-4)); vec3 t = max((a - o) * iv, (b - o) * iv); float k = min(t.x, min(t.y, t.z)); vec3 h = o + v * k; vec3 c; float shade;
    vec3 wall = mix(vec3(.62, .58, .50), mix(vec3(.45, .55, .58), vec3(.66, .5, .42), nyH(vec2(id, 7.))), .5);
    if (k == t.y) { c = v.y > 0. ? vec3(.7) : mix(vec3(.34, .27, .2), vec3(.5, .48, .45), step(.5, nyH(vec2(id, 3.)))); if (v.y < 0.) c *= .85 + .15 * step(.03, fract(h.x * 2.)) * step(.03, fract(h.z * 2.)); else c += vec3(.9, .9, .8) * on * smoothstep(.5, .3, length((h.xz - vec2((lo.x + hi.x) * .5, deep * .45)) * vec2(1., 2.4))); shade = .7; }
    else if (k == t.x) { c = wall; shade = .72; } else { c = wall; shade = .55; }
    if (k != t.y) { vec2 s = k == t.x ? vec2(h.z, h.y - lo.y) : vec2(h.x - lo.x, h.y - lo.y);
      if (shop) { vec2 g = vec2(s.x / .19, s.y / .36), i = floor(g), f = fract(g); float r = nyH(i + id * 13.); vec3 p = mix(vec3(.75), hue(r * 1.7), .62) * (.35 + .65 * nyH(i + 3.7)); float m = step(.10, f.x) * step(f.x, .9) * step(f.y, .45 + .4 * nyH(i + 9.)); c = mix(vec3(.23, .17, .12), p, m * step(.25, s.y) * step(s.y, 2.1)); c = mix(c, vec3(.55, .5, .45), step(.93, f.y)); }
      else { float r = nyH(vec2(id, 11.)); vec2 e = abs(s - vec2(.7 + r * 1.6, 1.55)) - vec2(.32 + .2 * r, .24); if (max(e.x, e.y) < 0.) c = mix(vec3(.2, .16, .12), hue(r) * .5 + .2, step(max(e.x, e.y), -.03)); float w = step(s.y, .85 + .9 * step(.55, nyH(vec2(id, 21.)))) * step(.4 + r, s.x) * step(s.x, 1.5 + r * 1.3); c = mix(c, vec3(.24, .15, .09) * (1. + r), w * .9); } }
    float day = mix(.30, .05, smoothstep(0., deep, h.z)); return c * shade * (nySky * day + on * vec3(1.55, 1.18, .74) * (.55 + .45 * smoothstep(deep, 0., abs(h.z - deep * .45)))); }
  // a hole of the given size and depth in the wall: 0 wall, 1 its side, 2 the back; q becomes the place on the back
  int hole(vec2 p, vec3 v, vec2 a, vec2 b, float d, out vec2 q, out float sun, out float ao, vec3 L){
    q = p; sun = 1.; ao = 1.; if (p.x < a.x || p.x > b.x || p.y < a.y || p.y > b.y) return 0; vec2 e = p + v.xy / max(v.z, .05) * d; q = e; bool side = e.x < a.x || e.x > b.x || e.y < a.y || e.y > b.y;
    if (side) { vec2 t = vec2(v.x > 0. ? (b.x - p.x) / v.x : (a.x - p.x) / v.x, v.y > 0. ? (b.y - p.y) / v.y : (a.y - p.y) / v.y); q = vec2(min(t.x, t.y) * v.z / d, t.x < t.y ? 0. : v.y > 0. ? 1. : -1.); ao = .85 - .35 * q.x; return 1; }
    if (L.z < -.02) { vec2 s = e - L.xy / L.z * d; vec2 m = max(a - s, s - b); sun = 1. - smoothstep(-.03, .03, max(m.x, m.y)); } vec2 n = min(e - a, b - e); ao = mix(.55, 1., smoothstep(0., .35, min(n.x, n.y))); return 2; }
  void fasad(inout vec3 col){
    nyRough = .9; nyMetal = 0.; nyTilt = vec2(0.); nyGlow = vec3(0.); vec2 p = vW, W = vF.xy; int st = int(vF.z + .5); float seed = vF.w; vec2 px = max(fwidth(vP.xz).xx + fwidth(vP.xz).yy, vec2(.001)); px = vec2(max(fwidth(p.x), .002), max(fwidth(p.y), .002));
    vec3 dir = normalize(vP - cameraPosition), v = vec3(dot(dir, vT), dot(dir, vB), -dot(dir, vG)), L = vec3(-dot(nySun, vT), -dot(nySun, vB), dot(nySun, vG)); L.z = -L.z; vec3 paint = col; float far = smoothstep(.25, .9, max(px.x, px.y));
    // the wall itself
    float lay = st == 2 ? 6. : nyH(vec2(seed, 5.)) < .3 && st != 1 ? 1. : 0., tile = st == 2 ? .58 : .36; vec3 mean = nyMean[int(lay)], tx = texture(nyC, vec3(p * tile + seed * 7.1, lay)).rgb;
    #ifdef NY_FULL
    vec3 nr = texture(nyR, vec3(p * tile + seed * 7.1, lay)).xyz; nyTilt = (nr.xy * 2. - 1.) * nyOn; nyRough = mix(.9, nr.z, nyOn);
    #endif
    vec3 wall = mix(paint, mix(tx * 1.6, tx / max(mean, vec3(.004)) * paint, lay == 1. ? .72 : 1.), nyOn); if (st == 2) { nyMetal = .22; }
    // rain streaks from the top and under every floor line, dirt at the foot
    float run = nyN(vec2(p.x * 3.1 + seed * 50., p.y * .16)), top = smoothstep(4.5, 0., W.y - p.y) * smoothstep(.45, .95, run); wall *= 1. - .38 * top; wall *= 1. - vec3(.30, .36, .42) * smoothstep(1.1, 0., p.y + (nyN(vec2(p.x * 1.7, seed)) - .5) * .8);
    col = wall; if (st == 5 || W.x < 1.7 || W.y < 1.9) return;
    float fl = st == 1 ? 3.6 : st == 3 ? 3.4 : 3.2, nf = max(1., floor(W.y / fl + .35)); if (st == 2 || st == 3 || st == 6) nf = 1.; fl = W.y / nf; float f = clamp(floor(p.y / fl), 0., nf - 1.), y = p.y - f * fl;
    float bay = st == 1 ? 1.5 : st == 0 ? 3.9 : st == 2 ? 6. : st == 3 ? 3.1 : st == 6 ? 4.2 : 3.4, nb = max(1., floor(W.x / bay + .5)); bay = W.x / nb; float b = clamp(floor(p.x / bay), 0., nb - 1.), x = p.x - (b + .5) * bay;
    float id = nyH(vec2(b + seed * 91., f * 3.1 + seed * 17.)), id2 = nyH(vec2(b * 1.7 + seed * 31., f + seed * 7. + 5.)); vec2 q; float sun, ao; vec2 lp = vec2(x, y);
    if (st == 1) {      // glass tower: thin bars, dark band at every floor, each pane a hair out of line
      float bar = 1. - boxIn(lp, vec2(-bay * .5 + .035, .0), vec2(bay * .5 - .035, fl - .06), px), band = aa(y - (fl - .85), px.y); vec2 t = vec2(id - .5, id2 - .5) * .022; vec3 r = reflect(dir, normalize(vG + vT * t.x + vB * t.y));
      float az = atan(r.x, r.z) * 9.; float sky = smoothstep(-.02, .03, r.y - .10 - .22 * nyH(vec2(floor(az), 2.)) * step(.3, nyH(vec2(floor(az), 9.)))); vec3 g = mix(vec3(.10, .12, .13), paint * vec3(.26, .29, .32) + .04, sky);
      float on = step(nyH(vec2(floor(b / 3.) + seed * 3., f + seed)), .42) * nyLit, blind = step(fl - .85 - (fl - .9) * step(.5, id2) * id * .8, y); vec3 in_ = room(vec2(p.x, y), v, vec2(floor(b / 3.) * 3. * bay, 0.), vec2((floor(b / 3.) + 1.) * 3. * bay, fl - .85), 5., floor(b / 3.) + f * 7. + seed, false, on);
      in_ = mix(in_, vec3(.62, .60, .55) * (nySky * .28 + on * vec3(1.1, .85, .55)), blind * .85); nyGlow = in_ * vec3(.62, .72, .74) * (1. - band) * (1. - bar); vec3 frame = vec3(.30, .32, .34); col = mix(mix(g, vec3(.05, .06, .07) + paint * .10, band), frame, bar * (1. - far * .6)); nyMetal = mix(1., .8, bar); nyRough = mix(.05, .38, max(bar, band * .35)); nyTilt = t * (1. - bar);
      if (p.y < 4.2 && W.y > 12.) { col = mix(col, vec3(.35, .34, .33), aa(p.y - 3.9, px.y) * .8); } return; }
    if (st == 2) {      // warehouse: sheet metal on a concrete foot, big doors, a strip of dirty glass
      if (p.y < .7) { col = vec3(.42, .41, .38) * (.8 + .4 * nyN(p * 3.)); nyMetal = 0.; nyTilt = vec2(0.); return; } float door = step(.62, id) * step(5., W.x); vec2 a = vec2(-min(2.1, bay * .42), 0.), c = vec2(min(2.1, bay * .42), min(4.2, W.y * .6)); int h = door > .5 ? hole(lp, v, a, c, .3, q, sun, ao, L) : 0;
      if (h == 2) { float s = fract(q.y / .11); nyTilt = vec2(0., (s - .5) * .9); col = mix(vec3(.32, .36, .38), paint * .7, .5) * (.75 + .25 * s) * ao * mix(.5, 1., sun); nyMetal = .35; nyRough = .55; return; } if (h == 1) { col = vec3(.34) * ao; nyMetal = .2; return; }
      float strip = boxIn(vec2(x, p.y), vec2(-bay * .44, W.y - 1.6), vec2(bay * .44, W.y - .8), px); if (strip > .5) { float m = step(.06, fract(x / .8)); col = mix(vec3(.4), vec3(.16, .18, .17) + .1 * nyN(p * 5.), m); nyMetal = m; nyRough = .3; nyGlow = vec3(.9, .75, .5) * nyLit * m * .35 * step(.5, id2); nyTilt = vec2(0.); } return; }
    // plastered buildings: floor lines, pillars, set-back windows
    float gf = step(f, .5), line = boxIn(vec2(0., y), vec2(-1., fl - .20), vec2(1., fl - .04), px) * step(st == 3 ? 9. : .0, 1.); col *= 1. + line * .18; nyTilt.y += (aa(y - (fl - .04), px.y) - 0.) * .0; col *= 1. - .38 * smoothstep(.42, 0., (fl - .20) - y) * step(y, fl - .20) * (st == 3 ? 0. : 1.);
    if (st == 0 && gf > .5) {      // a shop on the street: roller shutter down, half up, or open with shelves of goods
      vec2 a = vec2(-bay * .5 + .22, .06), c = vec2(bay * .5 - .22, min(2.75, fl - .35)); int h = hole(lp, v, a, c, .42, q, sun, ao, L); vec3 pil = mix(paint, vec3(.8, .78, .72), .35) * (tx / max(mean, vec3(.004))); if (h == 0) { col = mix(col, pil, .6); return; } nyTilt = vec2(0.); if (h == 1) { col = pil * ao * .8; return; }
      float up = id < .38 ? 0. : id < .55 ? .55 : 1., edge = c.y - (c.y - a.y) * (1. - up) * 1. ; float shut = step(a.y + (c.y - a.y) * up, q.y); float closed = up < .02 ? 1. : up < .9 ? shut : step(c.y - .32, q.y);
      if (closed > .5) { float s = fract(q.y / .085); vec3 sc = mix(vec3(.46, .48, .50), mix(hue(id2) * .5 + .12, paint, .4), .45); nyTilt = vec2(0., (s - .5) * 1.1 * (1. - far)); col = sc * (.78 + .22 * s) * (.8 + .3 * nyN(q * vec2(2., 9.))) * ao * mix(.55, 1., sun); nyMetal = .3; nyRough = .5; return; }
      bool door = id > .78; vec2 o = vec2((b + .5) * bay, 0.); float on = max(step(.35, id2) * nyLit, .35 * step(.5, id2)); vec3 in_ = room(q + o, v, a + o - vec2(.1, 0.), c + o + vec2(.1, .15), 3.6, id * 40. + seed, true, on); float fr = 1.; if (door) { vec2 g = abs(vec2(fract((q.x - a.x) / ((c.x - a.x) / 3.)) - .5, 0.)); fr = 1. - aa(g.x - .47, .02) - aa(.09 - (q.y - a.y), px.y) - boxIn(vec2(0., q.y), vec2(-1., 2.12), vec2(1., 2.2), px); fr = clamp(fr, 0., 1.); }
      nyGlow = in_ * fr * ao * (door ? .85 : 1.); col = door ? mix(vec3(.38, .39, .40), vec3(.07), fr) : vec3(.0); nyMetal = door ? 1. : 0.; nyRough = door ? mix(.4, .05, fr) : 1.; return; }
    bool ent = (st == 3 || st == 4 || st == 6) && gf > .5 && abs(b - floor(nb * .5)) < .5 && fract(seed * 13.7) < (st == 3 ? .62 : .8);
    float ww = st == 4 ? bay * .5 - .3 : st == 6 ? .62 : min(st == 3 ? .78 : .92, bay * .5 - .35), y0 = st == 6 ? 1.2 : .95, y1 = st == 6 ? W.y * .72 : min(fl - .55, st == 3 ? 2.25 : 2.5); if (ent) { ww = st == 3 ? .46 : min(1.1, bay * .4); y0 = .05; y1 = 2.2; } if (nb < 1.5 && W.x < 2.4) return; if (st == 3 && !ent && id > .86) return;
    vec2 a = vec2(-ww, y0), c = vec2(ww, y1); if (st == 6 && !ent) { float r = length(vec2(x, max(0., y - (y1 - ww)))); if (y > y1 - ww && r > ww) return; }      // pointed light for houses of prayer
    float rim = boxIn(lp, a - vec2(.10, .10), c + vec2(.10, .10), px); col = mix(col, mix(paint * 1.12, vec3(.86, .84, .78), .55), rim * (st == 4 ? .35 : .75)); float sill = boxIn(lp, vec2(-ww - .16, y0 - .14), vec2(ww + .16, y0 - .04), px) * (ent ? 0. : 1.); col = mix(col, vec3(.80, .78, .73), sill); col *= 1. - .45 * smoothstep(.30, 0., y0 - .14 - y) * step(y, y0 - .14) * step(abs(x), ww + .12) * (ent ? 0. : 1.);
    int h = hole(lp, v, a, c, st == 4 ? .16 : .22, q, sun, ao, L); if (h == 0) return; nyTilt = vec2(0.); if (h == 1) { col = mix(paint, vec3(.8), .4) * ao * .8; return; }
    vec3 wood = st == 4 ? vec3(.36, .37, .38) : st == 0 && id2 < .5 ? vec3(.72, .70, .66) : mix(vec3(.25, .14, .07), hue(fract(seed * 5.3)) * .32 + .08, step(.6, fract(seed * 9.1))); float sh = mix(.5, 1., sun) * ao;
    if (ent && st != 4) { vec2 g = vec2(abs(q.x) / ww, (q.y - y0) / (y1 - y0)); float pn = boxIn(vec2(fract(g.x * 1.), fract(g.y * 3.)), vec2(.18, .12), vec2(.86, .88), px / ww); col = wood * (.72 + .3 * pn) * (.8 + .35 * nyN(q * vec2(24., 2.))) * sh; nyRough = .55; col = mix(col, vec3(.6, .5, .25), boxIn(q, vec2(ww * .62, 1.0), vec2(ww * .62 + .05, 1.16), px)); return; }
    float n2 = st == 4 ? max(1., floor(ww * 2. / 1.05 + .5)) : 2., wx = fract((q.x + ww) / (2. * ww / n2)), pane = 2. * ww / n2, fx = min(wx, 1. - wx) * pane, fw = st == 4 ? .035 : .055; float glass = aa(fx - fw, px.x) * aa(q.y - y0 - fw, px.y) * aa(y1 - q.y - fw, px.y); if (st != 4) glass *= 1. - boxIn(vec2(0., q.y), vec2(-1., y1 - .52), vec2(1., y1 - .47), px);
    bool lou = st == 3 && id2 > .62 || st == 0 && id2 > .86; if (lou) { float s = fract(q.y / .09); col = mix(wood, wood * (.6 + .6 * s), glass) * sh; nyTilt = vec2(0., (.5 - s) * .8 * glass * (1. - far)); nyRough = .6; return; }      // wooden slats
    float on = step(nyH(vec2(id, seed + 2.)), .46) * nyLit; vec2 o = vec2((b + .5) * bay, 0.); vec3 in_ = room(q + o, v, vec2(-bay * .5, .0) + o, vec2(bay * .5, fl - .15) + o, 4., id * 57. + seed, false, on);
    float open = .25 + .75 * nyH(vec2(id2, 4.)), cx = abs(q.x) / ww, fold = .72 + .28 * sin(q.x * 58. + sin(q.y * 1.7) * .8); if (cx > open && id2 < .8) { vec3 cl = mix(vec3(.75, .72, .66), hue(id) * .55 + .28, .45); in_ = cl * fold * (nySky * .30 + on * vec3(1.25, .92, .55)); }
    vec3 r = reflect(dir, vG); nyGlow = in_ * glass * ao; col = mix(wood * sh, vec3(.10, .115, .12) * mix(.45, 1., smoothstep(-.05, .2, r.y)), glass); nyMetal = glass; nyRough = mix(.5, .06, glass); nyTilt = vec2(id - .5, id2 - .5) * .02 * glass;
  }`;
/** A wall material that draws windows, doors and shops by itself. Shapes need 'fw' (x along, y up, in metres) and 'ff' (length, height, FRONT kind, seed). */
export function facade() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  return hook(mat, 'nyf', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fw; attribute vec4 ff; flat varying vec4 vF; varying vec2 vW; flat varying vec3 vT, vB, vG; varying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = ff; vW = fw; vG = normal; vT = normalize(vec3(normal.z, 0., -normal.x)); vB = vec3(0., 1., 0.); vP = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}\n${FACADE}`).replace('#include <color_fragment>', '#include <color_fragment>\nfasad(diffuseColor.rgb); diffuseColor.rgb *= 1. - nyWet * .25 * (1. - nyMetal);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * nyRough, .04, 1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = nyMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + mat3(viewMatrix) * (vT * nyTilt.x + vB * nyTilt.y));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += nyGlow;');
  });
}
/** one wall from a to b (seen from outside, left to right), standing on y0: positions, normals, colours and front data are added to the lists of o */
export function wallInto(o, ax, az, bx, bz, y0, h, c, front, seed) {
  const l = Math.hypot(bx - ax, bz - az) || 1e-6, nx = -(bz - az) / l, nz = (bx - ax) / l, P = [[ax, az, 0, 0], [bx, bz, l, 0], [bx, bz, l, h], [ax, az, 0, h]];
  for (const i of [0, 1, 2, 0, 2, 3]) { const p = P[i]; o.p.push(p[0], y0 + p[3], p[1]); o.n.push(nx, 0, nz); o.c.push(c.r, c.g, c.b); o.w.push(p[2], p[3]); o.f.push(l, h, front, seed); }
}
export const lists = () => ({ p: [], n: [], c: [], w: [], f: [] });
export function wallGeo(o) { const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); A('position', o.p, 3); A('normal', o.n, 3); A('color', o.c, 3); A('fw', o.w, 2); A('ff', o.f, 4); return g; }

/** a tiled hip roof (or a gable, with ridge = 1) over a rectangle, with eaves, a dark underside and a ridge cap */
export function roofGeo(w, d, h, over = 0.55, ridge = 0, flat = 0) {
  const turn = d > w; if (turn) [w, d] = [d, w]; const W = w / 2 + over, D = d / 2 + over, R = Math.max(0.01, ridge ? W : W - D * (1 - flat)), e = -over * h / D * 0.55, P = [], t = 0.14, q = (...v) => { const [a, b, c, f] = v; P.push(...a, ...b, ...c); if (f) P.push(...a, ...c, ...f); };
  const y1 = h; q([-W, e, D], [W, e, D], [R, y1, 0], [-R, y1, 0]); q([W, e, -D], [-W, e, -D], [-R, y1, 0], [R, y1, 0]); if (!ridge) { q([W, e, D], [W, e, -D], [R, y1, 0]); q([-W, e, -D], [-W, e, D], [-R, y1, 0]); }
  const top = P.length; q([-W, e - t, D], [W, e - t, D], [W, e, D], [-W, e, D]); q([W, e - t, -D], [-W, e - t, -D], [-W, e, -D], [W, e, -D]); q([W, e - t, D], [W, e - t, -D], [W, e, -D], [W, e, D]); q([-W, e - t, -D], [-W, e - t, D], [-W, e, D], [-W, e, -D]);
  if (ridge) for (const s of [-1, 1]) q(...(s > 0 ? [[W, e, D], [W, e, -D], [W, y1, 0]] : [[-W, e, -D], [-W, e, D], [-W, y1, 0]])); const mid = P.length; q([-W, e - t, -D], [W, e - t, -D], [W, e - t, D], [-W, e - t, D]);
  if (turn) for (let i = 0; i < P.length; i += 3) { const x = P[i]; P[i] = P[i + 2]; P[i + 2] = -x; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.userData.parts = [top / 3, mid / 3]; return g;
}

/** a round log lying along x, or a stump standing up: rough bark outside, year rings on the cut ends (their colours say where on the ring a point is) */
export function logGeo(r, len, seed = 1, stump = false) {
  const S = 16, N = stump ? 4 : 5, P = [], C = [], T = [], I = [], w = a => 1 + 0.05 * Math.sin(a * 3 + seed) + 0.035 * Math.sin(a * 5 + seed * 2.3) + 0.02 * Math.sin(a * 11 + seed), bark = K[stump ? 'kulit' : 'gelondong'];
  const at = (i, a) => { const f = i / N, k = w(a) * (stump ? 1 + 0.55 * (1 - f) ** 3 * (0.6 + 0.4 * Math.sin(a * 4 + seed)) : 1 + 0.02 * Math.sin(f * 9 + seed)) * r, h = stump ? f * len + (i === N ? 0.04 * Math.sin(a + seed) * len : 0) : (f - 0.5) * len; return stump ? [Math.cos(a) * k, h, Math.sin(a) * k] : [h, Math.cos(a) * k, Math.sin(a) * k]; };
  for (let i = 0; i <= N; i++) for (let s = 0; s <= S; s++) { P.push(...at(i, s / S * Math.PI * 2)); C.push(0.17, 0.11, 0.065); T.push(bark); } const flip = stump ? 1 : 0;
  for (let i = 0; i < N; i++) for (let s = 0; s < S; s++) { const a = i * (S + 1) + s, b = a + S + 1; if (flip) I.push(a, b, b + 1, a, b + 1, a + 1); else I.push(a, b + 1, b, a, a + 1, b + 1); }
  for (const i of stump ? [N] : [0, N]) { const o = P.length / 3, m = at(i, 0); P.push(stump ? 0 : m[0], stump ? m[1] : 0, 0); C.push(0.5, 0.5, 0.5); T.push(K.cincin); for (let s = 0; s <= S; s++) { const a = s / S * Math.PI * 2; P.push(...at(i, a)); C.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a), 0.5); T.push(K.cincin); } for (let s = 0; s < S; s++) if (stump || i === 0) I.push(o, o + s + 2, o + s + 1); else I.push(o, o + s + 1, o + s + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('nk', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* ------------------------------------------------------------------ loading */
export function createNyata({ small, renderer }) {
  const self = { state: 'idle', error: null, U, mats, full: true, level(q) { const full = q !== false; if (full === self.full) return; self.full = full; for (const m of mats) { if (full) m.defines.NY_FULL = 1; else delete m.defines.NY_FULL; m.needsUpdate = true; } } };
  const picture = async f => { const im = new Image(); im.src = DIR + f; await im.decode(); return im; };
  async function load() {
    self.state = 'loading'; try {
      if (location.protocol === 'file:') throw Error('opened as a file'); const T0 = performance.now(), [J, a, b, la, lb] = await Promise.all([fetch(DIR + 'bahan.json').then(r => { if (!r.ok) throw Error('bahan.json: ' + r.status); return r.json(); }), picture('warna.webp'), picture('relief.webp'), picture('daun.webp'), picture('daun_a.webp')]);
      const flat = (im, srgb) => { const t = new THREE.Texture(im); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = small ? 2 : 4; t.needsUpdate = true; renderer.initTexture(t); return t; }; self.leaf = [flat(la, true), flat(lb, false)];
      const n = small ? 256 : J.n, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), count = J.layers.length;
      const make = async (im, srgb) => { const d = new Uint8Array(n * n * 4 * count); for (let i = 0; i < count; i++) { x.drawImage(im, i % J.cols * J.n, Math.floor(i / J.cols) * J.n, J.n, J.n, 0, 0, n, n); d.set(x.getImageData(0, 0, n, n).data, i * n * n * 4); if (i % 6 === 5) await new Promise(r => setTimeout(r)); }
        const t = new THREE.DataArrayTexture(d, n, n, count); t.format = THREE.RGBAFormat; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 2 : 6; t.needsUpdate = true; renderer.initTexture(t); t.source.data = { width: n, height: n, depth: count, data: null }; return t; };
      const A = await make(a, true), B = await make(b, false); J.layers.forEach(([, r, g, bl], i) => U.nyMean.value[i].set(r, g, bl)); U.nyC.value = A; U.nyR.value = B; U.nyOn.value = 1; self.ms = Math.round(performance.now() - T0); self.state = 'ready';
    } catch (e) { self.state = 'failed'; self.error = String(e?.message || e); console.info('The photo surfaces are not available here, so plain colours stay:', self.error); }
  }
  self.load = load; return self;
}
