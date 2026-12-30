// Bounced light, worked out ahead of time into a grid of light probes (directional, per colour) and read back by every material.
import * as THREE from 'three';
export const GRID = { nx: 78, ny: 17, nz: 34 };
const c0 = 0.282095, c1 = 0.488603;
export function skySampler(env) { const { data, width: w, height: h } = env.image, f = THREE.DataUtils.fromHalfFloat, half = data instanceof Uint16Array; return (x, y, z, o) => { let u = Math.atan2(z, x) / 6.2831853 + 0.5, v = Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5; const i = (Math.min(h - 1, (env.flipY ? 1 - v : v) * h | 0) * w + Math.min(w - 1, u * w | 0)) * 4; for (let k = 0; k < 3; k++) o[k] = half ? f(data[i + k]) : data[i + k]; }; }
export function skySH(sample) { const s = new Float32Array(12), o = [0, 0, 0], N = 4096; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.3999632, x = Math.cos(a) * r, z = Math.sin(a) * r; sample(x, y, z, o); for (let k = 0; k < 3; k++) { s[k * 4] += o[k] * c0; s[k * 4 + 1] += o[k] * c1 * x; s[k * 4 + 2] += o[k] * c1 * y; s[k * 4 + 3] += o[k] * c1 * z; } } for (let i = 0; i < 12; i++) s[i] *= 12.566371 / N; return s; }

export const U = { giR: { value: null }, giG: { value: null }, giB: { value: null }, giMin: { value: new THREE.Vector3() }, giSize: { value: new THREE.Vector3(1, 1, 1) }, giOn: { value: 1 }, skyS: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, tRefl: { value: null }, reflM: { value: new THREE.Matrix4() }, reflOn: { value: 1 }, wetness: { value: 1 } };
export const probes = data => { const { nx, ny, nz } = GRID, n = nx * ny * nz * 4; return [0, 1, 2].map(c => { const t = new THREE.Data3DTexture(data.subarray(c * n, (c + 1) * n), nx, ny, nz); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; }); };
const NOISE = 'float wH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float wN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(wH(i), wH(i+vec2(1,0)), f.x), mix(wH(i+vec2(0,1)), wH(i+vec2(1,1)), f.x), f.y); } float wF(vec2 p){ return wN(p)*.5 + wN(p*2.03+9.)*.27 + wN(p*4.1+3.)*.15 + wN(p*8.3+5.)*.08; }';
export function useGI(mat, kind = '') {
  if (mat.userData.gi) return; mat.userData.gi = true; const leaf = kind === 'leaf', wet = kind === 'road';
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvWP = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform highp sampler3D giR, giG, giB; uniform vec3 giMin, giSize; uniform float giOn, reflOn, wetness; uniform vec4 skyS[3]; uniform sampler2D tRefl; uniform mat4 reflM; float gWet = 0.0;
      vec3 shE(vec4 r, vec4 g, vec4 b, vec3 n){ vec4 k = vec4(0.886227, 1.023328 * n); return max(vec3(dot(r, k), dot(g, k), dot(b, k)), vec3(0.0)); } ${NOISE}`);
    if (wet) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float h = wF(vWP.xz * vec2(0.34, 0.62) + 3.1), edge = smoothstep(2.4, 3.5, abs(vWP.z - 3.5)) * 0.10; float damp = smoothstep(0.40, 0.56, h + edge) * wetness; gWet = smoothstep(0.545, 0.585, h + edge + (texture2D(map, vMapUv).g - 0.12) * -0.25) * wetness; diffuseColor.rgb *= mix(1.0, 0.42, max(damp * 0.85, gWet)); roughnessFactor = mix(mix(roughnessFactor, 0.42, damp), 0.03, gWet); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, gWet * 0.985));');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( RE_IndirectDiffuse )
      if (giOn > 0.5) { vec3 wn = inverseTransformDirection(normal, viewMatrix), gn = inverseTransformDirection(nonPerturbedNormal, viewMatrix), uvw = (vWP + gn * 0.28 - giMin) / giSize; vec3 ed = abs(uvw - 0.5) * 2.0; float inside = 1.0 - smoothstep(0.93, 1.0, max(ed.x, max(ed.y, ed.z))); vec3 dimv = vec3(${GRID.nx}.0, ${GRID.ny}.0, ${GRID.nz}.0); uvw = (clamp(uvw, 0.0, 1.0) * (dimv - 1.0) + 0.5) / dimv;
        vec4 a = texture(giR, uvw), b = texture(giG, uvw), c = texture(giB, uvw); vec3 E = shE(a, b, c, wn); ${leaf ? 'E = mix(E, shE(a, b, c, -wn), 0.35);' : ''} iblIrradiance = mix(iblIrradiance, E, inside);
        #if defined( RE_IndirectSpecular )
        vec3 rd = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); vec3 er = shE(a, b, c, rd), es = shE(skyS[0], skyS[1], skyS[2], rd); vec3 occ = clamp(er / max(es, vec3(1e-3)), 0.0, 1.6); radiance = mix(radiance, mix(radiance * min(vec3(dot(occ, vec3(0.333))), vec3(1.0)), er / PI, smoothstep(0.35, 0.9, roughnessFactor) * 0.8), inside);
        #endif
      }
      #endif
      ${wet ? `#if defined( RE_IndirectSpecular )
      if (reflOn > 0.5) { vec4 q = reflM * vec4(vWP, 1.0); vec2 ru = q.xy / q.w + (normal.xy - nonPerturbedNormal.xy) * 0.05; float rg = roughnessFactor; vec3 rr = textureLod(tRefl, ru, rg * 9.0).rgb; radiance = mix(radiance, rr, clamp(1.0 - rg * 1.25, 0.0, 1.0)); }
      #endif` : ''}`);
    if (leaf) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { vec3 L = directionalLights[0].direction; float thr = pow(max(dot(-L, normalize(vViewPosition)), 0.0), 4.0) * 0.8 + max(dot(-normal, L), 0.0) * 0.55; float sh = 1.0;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        sh = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
        #endif
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.15, 0.45) * directionalLights[0].color * thr * sh * RECIPROCAL_PI; }
      #endif`);
  }; mat.customProgramCacheKey = () => 'gi-' + kind; mat.needsUpdate = true;
}
