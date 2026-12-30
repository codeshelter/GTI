// Bounced light, worked out ahead of time into a grid of light probes and read back by every material. What is stored is split
// into sky, lamps and seven heights of the sun, so it can be mixed again for any time of day.
import * as THREE from 'three';
export const SUNS = [12, 36, 62.2, 90, 117, 144, 168];
export const sunAt = deg => { const a = deg / 180 * Math.PI, s = Math.sin(a), l = Math.hypot(Math.cos(a) * 0.75, s, 0.45); return [Math.cos(a) * 0.75 / l, s / l, 0.45 / l]; };      // the same arc the game's sun follows
// a box of probes from A to B (metres from the middle of its own map) and from D0 to D1 metres to the side of that line; nx across, nz along, heights closer together near the ground
const box = (nx, ny, nz, A, B, D0, D1, TOP, fade) => { const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / LEN, tz = (B[1] - A[1]) / LEN, W = D1 - D0; return { nx, ny, nz, fade,      // fade: from which part of its height the stored light gives way to the open sky
  at(i, j, k) { const d = D0 + W * i / (nx - 1), s = LEN * k / (nz - 1), h = j / (ny - 1); return [A[0] + tx * s - tz * d, 0.06 + TOP * h * h, A[1] + tz * s + tx * d]; },
  toBox: (ox, oz) => new THREE.Matrix4().set(-tz / W, 0, tx / W, (tz * (ox + A[0]) - tx * (oz + A[1]) - D0) / W, 0, 1 / TOP, 0, -0.06 / TOP, tx / LEN, 0, tz / LEN, -(tx * (ox + A[0]) + tz * (oz + A[1])) / LEN, 0, 0, 0, 1) }; };
export const BOXES = { veteran: box(44, 10, 200, [184, -416], [246, -664], -15, 36, 12.6, 0.9), square: box(96, 10, 96, [0, 59], [0, -59], -59, 59, 32, 0.35) };

export const U = { giR: { value: null }, giG: { value: null }, giB: { value: null }, giM: { value: new THREE.Matrix4() }, giDim: { value: new THREE.Vector3(1, 1, 1) }, giFade: { value: 0.9 }, giOn: { value: 0 }, skyC: { value: new THREE.Color() }, tRefl: { value: null }, reflM: { value: new THREE.Matrix4() }, reflOn: { value: 0 }, wetness: { value: 0 }, giT: { value: 0 } };
const NOISE = 'float wH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float wN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(wH(i), wH(i+vec2(1,0)), f.x), mix(wH(i+vec2(0,1)), wH(i+vec2(1,1)), f.x), f.y); } float wF(vec2 p){ return wN(p)*.5 + wN(p*2.03+9.)*.27 + wN(p*4.1+3.)*.15 + wN(p*8.3+5.)*.08; }';
const done = new WeakSet();
export function useGI(mat, kind = '') {
  if (done.has(mat)) return; done.add(mat); const leaf = kind === 'leaf', road = kind === 'road', water = kind === 'water', wet = road || water, before = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => { before?.call(mat, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvWP = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform highp sampler3D giR, giG, giB; uniform mat4 giM; uniform vec3 skyC, giDim; uniform float giOn, giFade, reflOn, wetness, giT; uniform sampler2D tRefl; uniform mat4 reflM; float gWet = 0.0;
      vec3 shE(vec4 r, vec4 g, vec4 b, vec3 n){ vec4 k = vec4(0.886227, 1.023328 * n); return max(vec3(dot(r, k), dot(g, k), dot(b, k)), vec3(0.0)); } ${NOISE}`);
    if (road) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float h = wF(vWP.xz * vec2(0.42, 0.42) + 3.1), edge = smoothstep(2.4, 4.3, abs(vMapUv.y * 3.4)) * 0.10; float damp = smoothstep(0.40, 0.56, h + edge) * wetness; gWet = smoothstep(0.545, 0.585, h + edge + (texture2D(map, vMapUv).g - 0.12) * -0.25) * wetness; diffuseColor.rgb *= mix(1.0, 0.42, max(damp * 0.85, gWet)); roughnessFactor = mix(mix(roughnessFactor, 0.42, damp), 0.03, gWet); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, gWet * 0.985));');
    if (water) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `vec3 mapN = texture2D(normalMap, vNormalMapUv + vec2(giT * 0.021, giT * 0.006)).xyz + texture2D(normalMap, vNormalMapUv * 1.7 + vec2(giT * 0.013, -giT * 0.011)).xyz - 1.0; mapN.xy *= normalScale; normal = normalize(tbn * mapN);`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( RE_IndirectDiffuse )
      if (giOn > 0.0) { vec3 wn = inverseTransformDirection(normal, viewMatrix), gn = inverseTransformDirection(nonPerturbedNormal, viewMatrix), uvw = (giM * vec4(vWP + gn * 0.45, 1.0)).xyz; vec3 ed = abs(uvw - 0.5) * 2.0; float inside = (1.0 - smoothstep(0.90, 1.0, max(ed.x, ed.z))) * (1.0 - smoothstep(giFade, 1.0, uvw.y)) * giOn; uvw.y = sqrt(max(uvw.y, 0.0)); uvw = (clamp(uvw, 0.0, 1.0) * (giDim - 1.0) + 0.5) / giDim;
        vec4 a = textureLod(giR, uvw, 0.0), b = textureLod(giG, uvw, 0.0), c = textureLod(giB, uvw, 0.0); vec3 E = shE(a, b, c, wn); ${leaf ? 'E = mix(E, shE(a, b, c, -wn), 0.35);' : ''} iblIrradiance = mix(iblIrradiance, E, inside); irradiance = mix(irradiance, vec3(dot(irradiance, vec3(0.333))) * vec3(0.98, 1.0, 1.04), 0.75) * (1.0 - inside);
        #if defined( RE_IndirectSpecular )
        vec3 rd = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); vec3 er = shE(a, b, c, rd), es = skyC * PI * (0.58 + 0.42 * rd.y); float occ = clamp(dot(er, vec3(0.333)) / max(dot(es, vec3(0.333)), 1e-3), 0.0, 1.0); radiance = mix(radiance, mix(radiance * occ, er / PI, smoothstep(0.35, 0.9, roughnessFactor) * 0.8), inside);
        #endif
      }
      #endif
      ${wet ? `#if defined( RE_IndirectSpecular )
      if (reflOn > 0.0) { vec4 q = reflM * vec4(vWP, 1.0); vec2 ru = q.xy / q.w + (normal.xy - nonPerturbedNormal.xy) * ${water ? '0.35' : '0.05'}; float rg = roughnessFactor; vec3 rr = textureLod(tRefl, ru, ${water ? '0.6' : 'rg * 9.0'}).rgb; radiance = mix(radiance, rr, clamp(1.0 - rg * 1.25, 0.0, 1.0) * reflOn); }
      #endif` : ''}`);
    if (leaf) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { vec3 L = directionalLights[0].direction; float thr = pow(max(dot(-L, normalize(vViewPosition)), 0.0), 4.0) * 0.8 + max(dot(-normal, L), 0.0) * 0.55; float sh = 1.0;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        sh = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
        #endif
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.15, 0.45) * directionalLights[0].color * thr * sh * RECIPROCAL_PI; }
      #endif`);
  }; const key = mat.customProgramCacheKey.bind(mat), k0 = key(); mat.customProgramCacheKey = () => k0 + '|gi-' + kind; mat.needsUpdate = true;
}

/** The stored light: {max:[...], data: bytes}. Every probe has 12 numbers per kind of light: for red, green and blue the average and the three slopes. */
export class Light {
  constructor(grid, max, bytes) {
    const { nx, ny, nz } = this.grid = grid, n = this.n = nx * ny * nz, h = this.h = (nx / 2) * ny * (nz / 2); this.max = max;
    this.sky = bytes.subarray(0, n * 12); this.lamp = bytes.subarray(n * 12, n * 24); this.suns = SUNS.map((_, i) => bytes.subarray(n * 24 + i * h * 12, n * 24 + (i + 1) * h * 12));
    this.sq = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2); this.sl = Float32Array.from({ length: 256 }, (_, i) => (i - 128) / 127 * 1.75);
    this.out = [0, 1, 2].map(() => new Uint16Array(n * 4).fill(0)); this.tex = this.out.map(d => { const t = new THREE.Data3DTexture(d, nx, ny, nz); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
    this.k = 0; this.job = null; }
  use(ox, oz) { [U.giR.value, U.giG.value, U.giB.value] = this.tex; U.giM.value.copy(this.grid.toBox(ox, oz)); U.giDim.value.set(this.grid.nx, this.grid.ny, this.grid.nz); U.giFade.value = this.grid.fade; }
  /** sky and sun are colours, lamp a strength, deg the sun's place on its arc */
  set(sky, sun, deg, lamp) { let i = 0; while (i < SUNS.length - 2 && deg > SUNS[i + 1]) i++; const t = Math.max(0, Math.min(1, (deg - SUNS[i]) / (SUNS[i + 1] - SUNS[i]))); this.job = { sky, sun, i, t, lamp }; }
  /** mixes a few slices of the grid; true once a whole pass is done */
  step(slices = 8) {
    if (this.k === 0) { if (!this.job) return false; this.now = this.job; this.job = null; }
    const { nx, ny, nz } = this.grid, { sky, sun, i, t, lamp } = this.now, { sq, sl, max } = this, S0 = this.suns[i], S1 = this.suns[i + 1], hx = nx / 2, hz = nz / 2, half = THREE.DataUtils.toHalfFloat, to = Math.min(nz, this.k + slices);
    for (let k = this.k; k < to; k++) { const kz = Math.min(hz - 1.001, k * (hz - 1) / (nz - 1)), k0 = kz | 0, fz = kz - k0;
      for (let j = 0; j < ny; j++) for (let x = 0; x < nx; x++) { const q = x + (j + k * ny) * nx, kx = Math.min(hx - 1.001, x * (hx - 1) / (nx - 1)), x0 = kx | 0, fx = kx - x0, h0 = (x0 + (j + k0 * ny) * hx) * 12, h1 = h0 + 12, h2 = h0 + ny * hx * 12, h3 = h2 + 12, w0 = (1 - fx) * (1 - fz), w1 = fx * (1 - fz), w2 = (1 - fx) * fz, w3 = fx * fz;
        for (let c = 0; c < 3; c++) { const p = q * 12 + c * 4, o = c * 4, A = sq[this.sky[p]] * max[0] * sky[c], B = sq[this.lamp[p]] * max[1] * lamp; let v0 = A + B, v1 = A * sl[this.sky[p + 1]] + B * sl[this.lamp[p + 1]], v2 = A * sl[this.sky[p + 2]] + B * sl[this.lamp[p + 2]], v3 = A * sl[this.sky[p + 3]] + B * sl[this.lamp[p + 3]];
          for (let e = 0; e < 2; e++) { const S = e ? S1 : S0, g = (e ? t : 1 - t) * sun[c] * max[2 + i + e]; if (g <= 0) continue; for (let r = 0; r < 4; r++) { const h = (r === 0 ? h0 : r === 1 ? h1 : r === 2 ? h2 : h3) + o, L = sq[S[h]] * g * (r === 0 ? w0 : r === 1 ? w1 : r === 2 ? w2 : w3); v0 += L; v1 += L * sl[S[h + 1]]; v2 += L * sl[S[h + 2]]; v3 += L * sl[S[h + 3]]; } }
          const d = this.out[c], y = q * 4; d[y] = half(v0); d[y + 1] = half(v1); d[y + 2] = half(v2); d[y + 3] = half(v3); } } }
    this.k = to; if (to < nz) return false; this.k = 0; for (const x of this.tex) x.needsUpdate = true; return true;
  }
}
