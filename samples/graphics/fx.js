// Graphics upgrade: surface detail (PBR maps), emissive bloom, volumetric light and colour grading. Each part can be switched on its own.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/* ------------------------------------------------------------ surface maps, all drawn in code */
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;      // own random numbers, so the city is laid out as before
const tex = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.repeat.copy(rep); return t; };
function noiseField(n, octaves) {      // tileable value noise, 0..1
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (const f of octaves) {
    const g = Float32Array.from({ length: f * f }, rnd), s = f / n;
    for (let y = 0; y < n; y++) { const fy = y * s, y0 = fy | 0, ty = fy - y0, wy = ty * ty * (3 - 2 * ty), a = y0 % f * f, b = (y0 + 1) % f * f;
      for (let x = 0; x < n; x++) { const fx = x * s, x0 = fx | 0, tx = fx - x0, wx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % f;
        out[y * n + x] += amp * ((g[a + x0] * (1 - wx) + g[a + x1] * wx) * (1 - wy) + (g[b + x0] * (1 - wx) + g[b + x1] * wx) * wy); } }
    sum += amp; amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
}
function normalFrom(height, n, strength, tilt) {
  const c = cv(n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data, at = (u, v) => height[((v + n) % n) * n + (u + n) % n];
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
    let dx = (at(u - 1, v) - at(u + 1, v)) * strength, dy = (at(u, v + 1) - at(u, v - 1)) * strength;
    if (tilt) { const t = tilt(u, v); if (t) { dx += t[0]; dy += t[1]; } }
    const l = 1 / Math.hypot(dx, dy, 1), i = (v * n + u) * 4; d[i] = (dx * l * 0.5 + 0.5) * 255; d[i + 1] = (dy * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
const paint = (n, fn) => { const c = cv(n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data; for (let i = 0; i < n * n; i++) { const p = fn(i, i % n, (i / n) | 0); d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return c; };
const alphaOf = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, o = new Float32Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] / 255; return o; };

function facadeMaps(kind, wins) {      // wins: the window rectangles the game already drew, on a 512 grid
  const n = 1024, k = n / 512, c = cv(n), x = c.getContext('2d'); x.scale(k, k);
  x.fillStyle = '#a0a0a0'; x.fillRect(0, 0, 512, 512);
  if (kind === 'gudang') for (let q = 0; q < 512; q += 8) { const g = x.createLinearGradient(q, 0, q + 8, 0); g.addColorStop(0, '#606060'); g.addColorStop(0.5, '#c8c8c8'); g.addColorStop(1, '#606060'); x.fillStyle = g; x.fillRect(q, 0, 8, 512); }
  if (kind === 'ruko') for (let y = 0; y < 512; y += 64) { x.fillStyle = '#d8d8d8'; x.fillRect(0, y + 58, 512, 5); x.fillStyle = '#707070'; x.fillRect(0, y + 63, 512, 1); }
  for (const r of wins) {
    if (kind === 'ruko') { x.fillStyle = '#d0d0d0'; x.fillRect(r[0] - 4, r[1] - 4, r[2] + 8, r[3] + 8); x.fillStyle = '#f4f4f4'; x.fillRect(r[0] - 6, r[1] + r[3] + 2, r[2] + 12, 5); }
    x.fillStyle = kind === 'glass' ? '#787878' : '#303030'; x.fillRect(...r);
    if (kind === 'ruko') { x.fillStyle = '#909090'; x.fillRect(r[0] + r[2] / 2 - 1, r[1], 3, r[3]); x.fillRect(r[0], r[1] + 12, r[2], 2); }
  }
  const h = alphaOf(c), pl = noiseField(n, [8, 32, 128, 256]), pane = new Int16Array(n * n).fill(-1);
  wins.forEach((r, i) => { for (let v = r[1] * k | 0; v < (r[1] + r[3]) * k; v++) for (let u = r[0] * k | 0; u < (r[0] + r[2]) * k; u++) pane[v * n + u] = i; });
  const lean = wins.map(() => [(rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.05]);      // no two panes sit quite flat, which breaks up the reflections
  for (let i = 0; i < h.length; i++) if (pane[i] < 0) h[i] += pl[i] * (kind === 'glass' ? 0.02 : 0.16);
  const nm = normalFrom(h, n, kind === 'glass' ? 1.6 : 2.4, (u, v) => { const p = pane[v * n + u]; return p < 0 ? null : lean[p]; });
  const streak = noiseField(512, [64, 128]);
  const orm = paint(512, (i, u, v) => { const p = pane[(v * 2) * n + u * 2] >= 0, w = pl[(v * 2) * n + u * 2], s = streak[(v >> 4) * 512 + u];
    return p ? [0, 18 + s * 38, kind === 'glass' ? 225 : 120] : kind === 'glass' ? [0, 90 + w * 60, 200] : kind === 'gudang' ? [0, 120 + w * 90, 90] : [0, 190 + w * 65, 0]; });
  return { normalMap: tex(nm), orm: tex(orm) };
}
function windowLights(kind, wins) {      // rooms, not flat yellow squares: lamps near the ceiling, curtains, a few cool or dim ones
  const c = cv(1024), x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
  let run = 0, on = false, tone = 0;
  for (const [X, Y, W, H] of wins) {
    if (run-- <= 0) { on = rnd() < (kind === 'glass' ? 0.5 : 0.55); run = kind === 'glass' ? 1 + (rnd() * 3 | 0) : 0; tone = rnd(); }
    if (!on) continue;
    const [hue, sat] = kind === 'gudang' ? [48, 45] : tone < 0.62 ? [32 + rnd() * 9, 66] : tone < 0.9 ? [44, 34] : [205, 42], lum = 20 + rnd() ** 1.6 * 46;
    const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, `hsl(${hue},${sat}%,${lum * 0.75}%)`); g.addColorStop(0.22, `hsl(${hue},${sat}%,${lum}%)`); g.addColorStop(1, `hsl(${hue - 6},${sat}%,${lum * 0.32}%)`);
    x.fillStyle = g; x.fillRect(X, Y, W, H);
    x.fillStyle = 'rgba(0,0,0,.45)'; const q = rnd();
    if (q < 0.35) { x.fillRect(X, Y, W * 0.22, H); x.fillRect(X + W * 0.78, Y, W * 0.22, H); } else if (q < 0.5) x.fillRect(X, Y, W, H * (0.25 + rnd() * 0.4));
    if (rnd() < 0.5) { const f = X + rnd() * W * 0.6; x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(f, Y + H * 0.62, W * 0.3, H * 0.38); }
    if (kind === 'ruko') { x.fillStyle = '#000'; x.fillRect(X + W / 2 - 1, Y, 3, H); x.fillRect(X, Y + 12, W, 2); }
  }
  return tex(c, true);
}
function asphaltMaps(rep) {
  const n = 1024, big = noiseField(n, [4, 8, 16]), fine = noiseField(n, [128, 256, 512]), c = cv(n), x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, n, n);
  for (let k = 0; k < 4; k++) { const w = 90 + rnd() * 240, h = 70 + rnd() * 160, X = rnd() * (n - w), Y = rnd() * (n - h); x.fillStyle = k % 2 ? '#989898' : '#8c8c8c'; x.fillRect(X, Y, w, h); x.strokeStyle = '#3c3c3c'; x.lineWidth = 3; x.strokeRect(X, Y, w, h); }
  x.lineCap = 'round';
  for (let k = 0; k < 11; k++) { x.strokeStyle = '#202020'; x.lineWidth = 1 + rnd() * 2; let px = rnd() * n, py = rnd() * n, a = rnd() * 6.3; x.beginPath(); x.moveTo(px, py); for (let q = 0; q < 26; q++) { a += (rnd() - 0.5) * 1.1; px += Math.cos(a) * 13; py += Math.sin(a) * 13; x.lineTo(px, py); } x.stroke(); }
  const h = alphaOf(c), grit = new Float32Array(n * n); for (let i = 0; i < grit.length; i++) grit[i] = h[i] + fine[i] * 0.55 + rnd() * 0.1;
  const map = paint(n, i => { const g = 34 + big[i] * 34 + fine[i] * 34 + (rnd() - 0.5) * 34 + (h[i] - 0.5) * 60; return [g * 0.98, g, g * 1.04]; });
  const orm = paint(n, i => [0, 165 + fine[i] * 70 - big[i] * 40, 0]);
  return { map: tex(map, true, rep), normalMap: tex(normalFrom(grit, n, 2.2), false, rep), orm: tex(orm, false, rep) };
}
function paveMaps() {
  const n = 512, fine = noiseField(n, [32, 128, 256]), tone = Array.from({ length: 16 }, () => rnd()), h = new Float32Array(n * n), T = n / 4;
  const edge = (u, v) => { const a = u % T, b = v % T, m = Math.min(a, b, T - a, T - b); return m < 3 ? 0 : m < 7 ? (m - 3) / 4 : 1; };
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) h[v * n + u] = edge(u, v) * 0.7 + fine[v * n + u] * 0.22 + tone[(v / T | 0) * 4 + (u / T | 0)] * 0.08;
  const map = paint(n, (i, u, v) => { const e = edge(u, v), g = (188 + tone[(v / T | 0) * 4 + (u / T | 0)] * 38 + fine[i] * 30 - 8) * (0.5 + 0.5 * e); return [g, g * 0.985, g * 0.95]; });
  return { map: tex(map, true), normalMap: tex(normalFrom(h, n, 1.5)), orm: tex(paint(n, (i, u, v) => [0, 150 + fine[i] * 80 + (1 - edge(u, v)) * 40, 0])) };
}

/* world-space detail shared by the plain painted boxes, the walls and the road */
const uPbr = { value: 1 }, uTime = { value: 0 };
const NOISE = `
  float fxH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float fxN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fxH(i), fxH(i + vec2(1, 0)), f.x), mix(fxH(i + vec2(0, 1)), fxH(i + vec2(1, 1)), f.x), f.y); }
  float fxF(vec2 p){ return fxN(p) * 0.55 + fxN(p * 2.1 + 9.0) * 0.3 + fxN(p * 4.3 + 3.0) * 0.15; }
  float leafH(vec3 w){ vec3 q = w * 3.4; return smoothstep(0.32, 0.66, (fxF(q.xy + q.z * 0.7) + fxF(q.zy * 1.1 + q.x * 0.6 + 7.0)) * 0.5); }`;
function detail(mat, kind) {
  mat.onBeforeCompile = s => {
    s.uniforms.uPbr = uPbr;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 fxW; varying vec3 fxWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfxW = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; fxWN = mat3(modelMatrix) * mat3(instanceMatrix) * normal;\n#else\nfxW = (modelMatrix * vec4(position, 1.0)).xyz; fxWN = mat3(modelMatrix) * normal;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPbr; varying vec3 fxW; varying vec3 fxWN;' + NOISE);
    if (kind === 'road') s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float wet = smoothstep(0.66, 0.70, fxF(fxW.xz * 0.21)) * uPbr, damp = smoothstep(0.52, 0.67, fxF(fxW.xz * 0.21)) * uPbr;
        diffuseColor.rgb *= mix(1.0, 0.86 + 0.3 * fxF(fxW.xz * 0.035), uPbr) * mix(1.0, 0.55, damp);
        roughnessFactor = mix(mix(roughnessFactor, 0.45, damp), 0.03, wet);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, wet));');
    else if (kind === 'leaf') s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float clump = leafH(fxW);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.012, 0.045, 0.010), vec3(0.13, 0.27, 0.045), clump), uPbr); roughnessFactor = mix(roughnessFactor, 0.72, uPbr);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float far = length(vViewPosition), k = 0.9 * uPbr * (1.0 - smoothstep(30.0, 110.0, far)), e = 0.05 + far * 0.004;
          if (k > 0.0) { vec3 g = vec3(leafH(fxW + vec3(e, 0, 0)), leafH(fxW + vec3(0, e, 0)), leafH(fxW + vec3(0, 0, e))) - clump; normal = normalize(normal - mat3(viewMatrix) * g / e * 0.16 * k); } }`);
    else s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec3 fxA = abs(normalize(fxWN)); vec2 fxP = fxA.y > 0.6 ? fxW.xz : fxA.x > fxA.z ? fxW.zy : fxW.xy;
        float grime = fxF(fxP * vec2(0.9, 0.22)), foot = (1.0 - smoothstep(0.0, 1.6, fxW.y)) * (1.0 - step(0.6, fxA.y));
        diffuseColor.rgb *= mix(1.0, (0.80 + 0.32 * grime) * (1.0 - 0.32 * foot), uPbr);
        roughnessFactor = clamp(roughnessFactor + (grime - 0.5) * 0.35 * uPbr, 0.05, 1.0);`)
      .replace('#include <normal_fragment_maps>', kind === 'wall' ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
        { float fade = (1.0 - smoothstep(18.0, 60.0, length(vViewPosition))) * uPbr;
          if (fade > 0.0) { float e = 0.03, a = fxF(fxP * 7.0), bx = fxF((fxP + vec2(e, 0)) * 7.0) - a, by = fxF((fxP + vec2(0, e)) * 7.0) - a;
            vec3 T = fxA.y > 0.6 ? vec3(1, 0, 0) : fxA.x > fxA.z ? vec3(0, 0, 1) : vec3(1, 0, 0), B = fxA.y > 0.6 ? vec3(0, 0, 1) : vec3(0, 1, 0);
            normal = normalize(normal - mat3(viewMatrix) * (T * bx + B * by) * 0.9 * fade); } }`);
  };
  mat.customProgramCacheKey = () => 'fx-' + kind; mat.needsUpdate = true;
}

/* ------------------------------------------------------------ passes */
const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const LAMPS = 14;
class ScenePass extends Pass {      // draws the scene, then the lit air in front of it
  constructor(fx) {
    super(); this.fx = fx; this.needsSwap = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.air = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.march = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: QUAD,
      uniforms: { tDepth: { value: this.rt.depthTexture }, tShadow: { value: null }, iPV: { value: new THREE.Matrix4() }, sM: { value: new THREE.Matrix4() }, cam: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, amb: { value: new THREE.Color() },
        dens: { value: 0.01 }, night: { value: 0 }, lamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3(0, -999, 0)) }, lampCol: { value: new THREE.Color() }, frame: { value: 0 } },
      fragmentShader: `#include <packing>
        varying vec2 vUv; uniform highp sampler2D tDepth; uniform sampler2D tShadow; uniform mat4 iPV, sM; uniform vec3 cam, sunDir, sunCol, amb, lampCol; uniform float dens, night; uniform vec3 lamps[${LAMPS}];
        ${NOISE}
        float lit(vec3 p){ vec3 s = (sM * vec4(p, 1.0)).xyz; vec2 q = abs(s.xy - 0.5); float o = max(q.x, q.y); if (o > 0.495 || s.z > 1.0) return 1.0;
          float v = step(s.z - 0.0015, unpackRGBAToDepth(texture2D(tShadow, s.xy))); return mix(v, 1.0, smoothstep(0.42, 0.495, o)); }
        float hg(float c, float g){ float g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
        void main(){
          float z = texture2D(tDepth, vUv).x; vec4 w = iPV * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 d = w.xyz / w.w - cam; float L = length(d); d /= L;
          float end = min(L, 210.0), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), ph = hg(dot(d, sunDir), 0.72) + 0.035, T = 1.0; vec3 S = vec3(0.0);
          float prev = 0.0;
          for (int i = 0; i < STEPS; i++) { float a = (float(i) + 1.0) / float(STEPS), t1 = end * a * sqrt(a), st = t1 - prev, t = prev + st * j; prev = t1; vec3 p = cam + d * t;
            float k = dens * exp(-max(p.y, 0.0) * 0.026) * (0.75 + 0.5 * fxN(p.xz * 0.045 + p.y * 0.03)), e = exp(-k * st); S += T * (1.0 - e) * (sunCol * ph * lit(p) + amb); T *= e; }
          if (night > 0.01) for (int i = 0; i < ${LAMPS}; i++) { vec3 o = lamps[i] - cam; float b = dot(o, d), h = max(length(o - d * b), 0.25), tc = clamp(b, 0.0, L);
            vec3 near = cam + d * tc - lamps[i]; float down = smoothstep(0.35, -0.75, near.y / max(length(near), 0.3));
            S += lampCol * (atan((L - b) / h) + atan(b / h)) / h * (0.12 + down) * smoothstep(75.0, 35.0, b) * exp(-h * 0.16); }
          gl_FragColor = vec4(S, T); }`, defines: { STEPS: 28 } });
    this.mix = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: QUAD, uniforms: { tCol: { value: this.rt.texture }, tAir: { value: this.air.texture }, tDepth: { value: this.rt.depthTexture }, px: { value: new THREE.Vector2() }, on: { value: 1 }, nf: { value: new THREE.Vector2(0.3, 6000) } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tCol, tAir; uniform highp sampler2D tDepth; uniform vec2 px, nf; uniform float on;
        float lin(vec2 u){ float z = texture2D(tDepth, u).x * 2.0 - 1.0; return 2.0 * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }
        void main(){ vec4 c = texture2D(tCol, vUv);
          if (on > 0.5) { float z0 = lin(vUv), W = 0.0; vec4 A = vec4(0.0);      // blur the half-size air, without crossing edges
            for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 u = vUv + vec2(x, y) * px * 1.5; float w = exp(-abs(lin(u) - z0) / (0.6 + z0 * 0.06)) + 1e-4; A += texture2D(tAir, u) * w; W += w; }
            A /= W; c.rgb = c.rgb * A.a + A.rgb; }
          gl_FragColor = vec4(min(c.rgb, vec3(60.0)), 1.0); }` });
    this.quad = new FullScreenQuad(this.march);
  }
  setSize(w, h) { this.rt.setSize(w, h); this.air.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.mix.uniforms.px.value.set(2 / w, 2 / h); }
  render(r, wb, rb) {
    const { scene, camera, sun, set } = this.fx, u = this.march.uniforms;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera);
    const on = set.air && sun.shadow.map; this.mix.uniforms.on.value = on ? 1 : 0;
    if (on) {
      u.iPV.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.cam.value.setFromMatrixPosition(camera.matrixWorld); u.sM.value.copy(sun.shadow.matrix); u.tShadow.value = sun.shadow.map.texture;
      this.quad.material = this.march; r.setRenderTarget(this.air); this.quad.render(r);
    }
    this.quad.material = this.mix; r.setRenderTarget(rb); this.quad.render(r);
  }
}
class GradePass extends Pass {      // tone mapping, then the colour grade
  constructor(renderer) {
    super(); this.uniforms = { tDiffuse: { value: null }, toneMappingExposure: { value: 0.92 }, on: { value: 1 }, dusk: { value: 0 }, night: { value: 0 }, time: uTime, asp: { value: 1.6 } };
    this.quad = new FullScreenQuad(new THREE.RawShaderMaterial({ uniforms: this.uniforms, depthTest: false, depthWrite: false,
      vertexShader: 'precision highp float; attribute vec3 position; attribute vec2 uv; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `precision highp float; uniform sampler2D tDiffuse; uniform float on, dusk, night, time, asp; varying vec2 vUv;
        #include <tonemapping_pars_fragment>
        #include <colorspace_pars_fragment>
        void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
          vec3 a = sRGBTransferOETF(vec4(ACESFilmicToneMapping(c), 1.0)).rgb;
          if (on > 0.5) {
            c *= mix(vec3(1.0), vec3(1.06, 0.99, 0.93), dusk) * mix(1.12, 1.7, night);      // white balance and exposure
            a = sRGBTransferOETF(vec4(ACESFilmicToneMapping(c), 1.0)).rgb;
            float l = dot(a, vec3(0.2126, 0.7152, 0.0722));
            vec3 sh = mix(mix(vec3(0.94, 1.0, 1.04), vec3(0.97, 0.97, 1.04), dusk), vec3(0.97, 1.0, 1.05), night), hi = mix(mix(vec3(1.03, 1.005, 0.96), vec3(1.07, 1.0, 0.90), dusk), vec3(1.05, 1.0, 0.93), night);
            a *= mix(sh, hi, smoothstep(0.12, 0.72, l));                                      // cool shadows, warm highlights
            a = mix(a, a * a * (3.0 - 2.0 * a), 0.28);                                        // gentle S-curve
            l = dot(a, vec3(0.2126, 0.7152, 0.0722)); float s = max(a.r, max(a.g, a.b)) - min(a.r, min(a.g, a.b)); a = l + (a - l) * (1.0 + 0.24 * (1.0 - s));      // vibrance: muted colours gain most
            vec2 q = (vUv - 0.5) * vec2(min(asp, 1.8) / 1.6, 1.0); a *= 1.0 - mix(0.26, 0.42, max(dusk, night)) * smoothstep(0.25, 0.95, length(q) * 1.15);
          }
          a += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 190.0;
          gl_FragColor = vec4(a, 1.0); }` })); this.needsSwap = true;
  }
  setSize(w, h) { this.uniforms.asp.value = w / h; }
  render(r, wb, rb) { this.uniforms.tDiffuse.value = rb.texture; this.uniforms.toneMappingExposure.value = r.toneMappingExposure; r.setRenderTarget(this.renderToScreen ? null : wb); this.quad.render(r); }
}

export function createFx({ renderer, scene, camera, sun, lampSpots, mats }) {
  const fx = { scene, camera, sun, set: { pbr: true, bloom: true, air: true, grade: true } };
  const white = tex(paint(2, () => [255, 255, 255])), swaps = [], glows = [];
  const reg = (mat, maps, scale) => {      // `off` is the look the game has today
    const off = { map: mat.map, rough: mat.roughnessMap || white, metal: mat.metalnessMap || white, r: mat.roughness, m: mat.metalness }, metal = !!mat.metalnessMap;
    mat.normalMap = maps.normalMap; mat.roughnessMap = off.rough; mat.needsUpdate = true;
    swaps.push(on => { mat.map = on && maps.map || off.map; mat.roughnessMap = on ? maps.orm : off.rough; if (metal) mat.metalnessMap = on ? maps.orm : off.metal; mat.roughness = on ? 1 : off.r; mat.normalScale.setScalar(on ? scale : 0); });
  };
  for (const k of ['glass', 'ruko', 'gudang']) { reg(mats[k], facadeMaps(k, mats[k].userData.wins), k === 'glass' ? 0.8 : 1.1); detail(mats[k], 'wall'); const was = mats[k].emissiveMap, now = windowLights(k, mats[k].userData.wins); glows.push(on => { mats[k].emissiveMap = on ? now : was; }); }
  reg(mats.road, asphaltMaps(mats.road.map.repeat), 0.5); detail(mats.road, 'road');
  reg(mats.pave, paveMaps(), 1); detail(mats.pave, 'wall'); detail(mats.plain, 'plain'); detail(mats.leaf, 'leaf');

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })), sp = new ScenePass(fx), gp = new GradePass(renderer);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.75, 1); composer.addPass(sp); composer.addPass(bloom); composer.addPass(gp);
  fx.setSize = (w, h, pr) => { composer.setPixelRatio(pr); composer.setSize(w, h); };
  fx.apply = () => { const s = fx.set; uPbr.value = s.pbr ? 1 : 0; for (const f of swaps) f(s.pbr); for (const f of glows) f(s.bloom); bloom.strength = s.bloom ? 0.34 : 0.42; bloom.radius = s.bloom ? 0.62 : 0.75; bloom.threshold = 1; fx.any = s.pbr || s.bloom || s.air || s.grade; gp.uniforms.on.value = s.grade ? 1 : 0; };
  const tmp = new THREE.Vector3(), dir = new THREE.Vector3();
  fx.update = ({ sunDir, trueSun, nightF, lit, hazeCol }) => {
    const u = sp.march.uniforms, s = trueSun.y, dusk = Math.max(0, 1 - Math.abs(s) * 2.4) * (1 - Math.max(0, nightF - 0.6) / 0.4); uTime.value = (uTime.value + 1) % 97;
    u.sunDir.value.copy(sunDir); u.sunCol.value.copy(sun.color).multiplyScalar(sun.intensity * (3.2 + dusk * 2.2 - nightF * 2.4)); u.amb.value.copy(hazeCol).multiplyScalar(0.16 + 0.14 * dusk - 0.1 * nightF); u.dens.value = 0.0011 + dusk * 0.0050 + nightF * 0.0030;
    u.night.value = lit; u.lampCol.value.setRGB(1, 0.66, 0.32).multiplyScalar(lit * 0.075); gp.uniforms.dusk.value = dusk; gp.uniforms.night.value = nightF;
    if (lit > 0.01) { camera.getWorldDirection(dir); tmp.copy(camera.position).addScaledVector(dir, 26); const near = lampSpots.map(l => [(l[0] - tmp.x) ** 2 + (l[1] - tmp.z) ** 2, l]).sort((a, b) => a[0] - b[0]); u.lamps.value.forEach((v, i) => v.set(near[i][1][0], 6.7, near[i][1][1])); }
    return fx.set.bloom;      // brighter light sources feed the bloom
  };
  fx.render = () => composer.render();
  fx.steps = n => { sp.march.defines.STEPS = n; sp.march.needsUpdate = true; };
  fx.apply(); return fx;
}
