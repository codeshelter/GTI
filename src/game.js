// NUSA KIRANA - an original open-world island sandbox inspired by Indonesian cities.
import * as THREE from 'three';
import { createNyata, real, facade, kindOf, setKind, K, FRONT, wallInto, lists, wallGeo, roofGeo, logGeo, U as NY } from './nyata.js';
import { createPohon } from './pohon.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createAudio } from './audio.js';
import { createUsers } from './users.js';
import { createAccount } from './account.js';
import JK from './jakarta.js';
import NUS from './nusantara.js';
import { settle } from './pulau.js';
import { createAlam } from './alam.js';
import KT from './kota.js';
import { createVehicles } from './vehicles.js';
import { createPeople, passer, KINDS } from './people.js';
import { createStudio } from './studio.js';
import { createPlay } from './play.js';
import { createTouch } from './touch.js';
import { Fall, riseFrom, G } from './fall.js';
import { createLoose } from './loose.js';
import * as B from './benda.js';
import * as barang from './barang.js';
import { createRamai } from './ramai.js';
import { createHeboh } from './heboh.js';
import { createMisi } from './misi.js';
import { createCerita } from './cerita.js';
import { BOOK, TALK as SAYS } from './naskah.js';
import { createSatwa, createUdara, peopleTheWild } from './satwa.js';
import { createTulisan, fillStreets, signal, LENS } from './jalanan.js';
import { createJalan } from './jalan/index.js';
import { createGrafik, safeGlow } from './grafik.js';
import { routePoints, road as roadLine } from './jalan/line.js';

// Hospitals and police keep their real names with a playful twist (nama plesetan), on signs and area labels alike.
const PLESETAN = {
  'Polsek Medan Timur': 'Polsek Medan Timun', 'RS Murni Teguh': 'RS Murni Teguk',
  'Satpas 1421 Satlantas Polretabes Samarang': 'Satpas 1421 Satlantai Polretabes Samarang', 'Asrama Polisi Semarang Utara': 'Asrama Polisi Semarang Udara',
  'Polsek Semarang Utara': 'Polsek Semarang Udara', 'Asrama Polisi': 'Asrama Polisi Tidur',
  'Klinik Semoga Sehat': 'Klinik Semoga Sehat Dompet', 'Pos Jaga Polisi Mulawarman': 'Pos Jaga Polisi Mulawarung', 'RS Ibu & Anak Aisyiyah 1': 'RS Ibu & Anak Kos Aisyiyah',
  'RSIA Kartini': 'RSiap Kartini', 'Polsek Ujung Pandang': 'Polsek Ujung Rendang',
};
{ const slip = (row, i) => { if (row && PLESETAN[row[i]]) row[i] = PLESETAN[row[i]]; };
  for (const d of Object.values(KT)) { for (const b of d.bld) slip(b, 2); for (const r of d.roads) slip(r, 1); for (const q of d.pois) slip(q, 0); } }

// Jalan Veteran I is the street built in full detail: its road line is set clear of the shopfronts (see src/jalan/line.js)
{ const v = JK.roads.find(q => q[1] === 'Jalan Veteran I' && q[2].length > 14); v[2] = [...routePoints().flatMap(p => [Math.round(p[0] * 10), Math.round(p[1] * 10)]), ...v[2].slice(10)]; }

/* ------------------------------------------------------------------ helpers */
const N = 9, P = 76, RW = 16, H = N * P / 2, LANE = 3.6, BOUND = H + 8 + 30, JETTY = H + 68;
const roadC = i => -H + i * P;
const softMarkers = [];      // the lights over missions
const MUARA = { x0: BOUND, x1: BOUND + 420, z0: -260, z1: 260 };       // timber town and government quarter joined to the east shore
const RIMBA = { x0: -BOUND - 500, x1: -BOUND, z0: -310, z1: 310 };      // protected forest joined to the west shore
const JKT = { x: 527, z: -1270, hx: JK.hx, hz: JK.hz, x0: 527 - JK.hx, x1: 527 + JK.hx, z0: -1270 - JK.hz, z1: -1270 + JK.hz };      // Jakarta Pusat, built from real map data, across the strait to the north
const BRX = roadC(4);      // the bridge leaves the city on its central avenue and lands on Jalan M.H. Thamrin
const WORLD = 3150, WCX = 0, WCZ = 600, SEA = -0.45;
// Nusantara: the real outline of Indonesia's 38 provinces far to the south, 1 m in the game = 1.5 km on the map
const NU = { x: 0, z: 2500, k: 74 }, nuX = lon => NU.x + (lon - 118) * NU.k, nuZ = lat => NU.z - (lat + 2.5) * NU.k;
NU.x0 = nuX(94.9); NU.x1 = nuX(141.1); NU.z0 = nuZ(6.2); NU.z1 = nuZ(-11.2); NU.W = Math.ceil((NU.x1 - NU.x0) / 2); NU.H = Math.ceil((NU.z1 - NU.z0) / 2);
const nuMap = document.createElement('canvas');
NU.m = (() => {      // 2 m land mask that also says which province each spot is in
  const cv = document.createElement('canvas'); cv.width = nuMap.width = NU.W; cv.height = nuMap.height = NU.H; const c = cv.getContext('2d', { willReadFrequently: true }), c2 = nuMap.getContext('2d');
  NUS.forEach(([, , rings], i) => { for (const pass of [0, 1]) { const q = pass ? c2 : c; q.fillStyle = pass ? `hsl(${95 + (i * 37) % 50},${34 + (i * 13) % 14}%,${36 + (i * 7) % 10}%)` : `rgb(${(i + 1) * 6},0,0)`; q.strokeStyle = '#e8dfb5'; q.lineWidth = 0.7;
    for (const r of rings) { q.beginPath(); for (let k = 0; k < r.length; k += 2) q[k ? 'lineTo' : 'moveTo']((nuX(r[k] / 100) - NU.x0) / 2, (nuZ(r[k + 1] / 100) - NU.z0) / 2); q.closePath(); q.fill(); if (pass) q.stroke(); } } });
  const d = c.getImageData(0, 0, NU.W, NU.H).data, m = new Uint8Array(NU.W * NU.H); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? clampI(Math.round(d[i * 4] / 6), 1, NUS.length) : 0; return m; })();
function clampI(v, a, b) { return v < a ? a : v > b ? b : v; }
const nuProv = (x, z) => z < NU.z0 || z >= NU.z1 || x < NU.x0 || x >= NU.x1 ? 0 : NU.m[Math.floor((x - NU.x0) / 2) + Math.floor((z - NU.z0) / 2) * NU.W];      // open water all around; the world ends in a wide circle
// Seven more districts from real map data, at true scale (about 900 m square each), set as islands around the sea
const KH = 457, KC = 40, KN = Math.ceil(2 * KH / KC);
const KOTA = [['medan', -1700, -300, 'hSum'], ['semarang', -2100, 1040, 'hJaw'], ['kuta', -1050, 1040, 'hBal'], ['samarinda', 0, 1040, 'hKal'], ['makassar', 1050, 1040, 'hSul'], ['ambon', 2100, 1040, 'hMal'], ['jayapura', 1800, 0, 'hPap']]
  .map(([key, x, z, hub], i) => ({ key, x, z, hub, i, d: KT[key], title: KT[key].title, x0: x - KH, x1: x + KH, z0: z - KH, z1: z + KH, label: [], rs: [], pl: [], park: [], routes: [] }));
const inRing = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i].y > z) !== (pts[j].y > z) && x < (pts[j].x - pts[i].x) * (z - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x) c = !c; return c; };
const kotaAt = (x, z, m = 0) => { if (!(z > 560 || x < -1200 || x > 1300)) return null; for (const k of KOTA) if (Math.abs(x - k.x) <= KH + m && Math.abs(z - k.z) <= KH + m) return k; return null; };
const isLand = (x, z, m = 0) => !!kotaAt(x, z, 2 + m) || (Math.abs(x) <= BOUND + 4 + m && Math.abs(z) <= BOUND + 4 + m) || (Math.abs(x) <= 4.4 + m && z > 0 && z <= JETTY + 6 + m)
  || (z < 0 && Math.abs(x - JKT.x) <= JKT.hx + 2 + m && Math.abs(z - JKT.z) <= JKT.hz + 2 + m) || (Math.abs(x - BRX) <= 15 + m && z <= -BOUND && z >= JKT.z1 - m)
  || (z > 1800 && nuProv(x, z) > 0)
  || (x < 0 && x >= RIMBA.x0 - 5 - m && Math.abs(z) <= RIMBA.z1 + 3 + m) || (x > 0 && x <= MUARA.x1 + 5 + m && Math.abs(z) <= MUARA.z1 + 3 + m);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
function mulberry32(a) { const f = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.skip = n => { a = a + Math.imul(n, 0x6D2B79F5) | 0; }; return f; }      // skip: as if n numbers had been drawn
const rng = mulberry32(17081945);           // fixed seed: the city is always the same
const rr = (a, b) => a + (b - a) * rng();
const pick = arr => arr[Math.floor(rng() * arr.length)];
const mr = (a, b) => a + (b - a) * Math.random();
const mpick = arr => arr[Math.floor(Math.random() * arr.length)];
const $ = id => document.getElementById(id);
const rupiah = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const colCache = {};
const C = hex => colCache[hex] || (colCache[hex] = new THREE.Color(hex));

/* ----------------------------------------------------------------- renderer */
const PHONE = !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;      // phones and tablets draw straight to the screen, so edges are smoothed there
const gfx = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage is optional */ } } };
const grafik = createGrafik({ phone: PHONE, store: gfx }), opt = grafik.v;      // Settings > Graphics (src/grafik.js); opt holds the values in use
/* a lamp that is dark or too far away costs nothing: the sums for its shine are skipped */
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/RE_Direct\( directLight, geometryPosition/g, 'if ( directLight.visible ) RE_Direct( directLight, geometryPosition');
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: grafik.smooth, powerPreference: 'high-performance' });
renderer.setPixelRatio(grafik.ratio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; const EXPOSURE = 0.92; renderer.toneMappingExposure = EXPOSURE;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe3f7, 180, 1000);
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.3, 6000);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = safeGlow(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.42, 0.75, 1.0));
composer.addPass(bloom); composer.addPass(new OutputPass());
composer.setSize(window.innerWidth, window.innerHeight);
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight); composer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
});

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8a7a5a, 0.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 500 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.35;
scene.add(sun, sun.target);
const nyata = createNyata({ small: PHONE, renderer }), pohon = createPohon({ scene, renderer, nyata, small: PHONE }); nyata.load();      // photo surfaces, trees and plants

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, time: { value: 0 }, night: { value: 0 }, soft: { value: 0 }, warm: { value: 0 }, cover: { value: 0 }, moon: { value: new THREE.Vector3(0, 1, 0) }, phase: { value: 0.6 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 moon; uniform float time, night, soft, warm, cover, phase; varying vec3 vP;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
    float fbm3(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
    void main(){ vec3 d = normalize(vP); float h = clamp(d.y * 1.5 + 0.02, 0.0, 1.0), up = max(d.y, 0.0);
      float az = clamp(0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(sunDir.xz + 1e-5)), 0.0, 1.0), sd = max(dot(d, sunDir), 0.0);      // az: 1 towards the sun, 0 away from it; a hair below 0 would break pow() and, through the glow, blacken the screen
      vec3 col = mix(bot, top, pow(h, 0.65));
      col = mix(col, vec3(1.0, 0.36, 0.075), warm * pow(az, 2.2) * exp(-up * 6.5) * 0.85);                                  // the sky catches fire where the sun is low
      col = mix(col, vec3(0.95, 0.62, 0.28), warm * pow(az, 5.0) * exp(-up * 3.0) * 0.45);
      col = mix(col, vec3(0.36, 0.23, 0.38), warm * (1.0 - az) * exp(-abs(up - 0.13) * 11.0) * 0.45);                        // and a mauve band faces it
      col += sunCol * (pow(sd, 1400.0) * 9.0 + pow(sd, 240.0) * 0.8 + pow(sd, 14.0) * 0.22);
      if (night > 0.02 && moon.y > -0.1) { vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), moon)), my = cross(moon, mx); vec2 p = vec2(dot(d, mx), dot(d, my)) / 0.021; float r = length(p), f = max(dot(d, moon), 0.0);
        col += vec3(0.30, 0.36, 0.52) * (pow(f, 900.0) * 0.5 + pow(f, 40.0) * 0.10) * night;
        if (f > 0.9 && r < 1.0) { vec3 n = vec3(p, sqrt(1.0 - r * r)); float a = phase * 6.2832, l = smoothstep(-0.05, 0.25, dot(n, vec3(sin(a), 0.1, -cos(a)))); float sea = smoothstep(0.42, 0.62, fbm3(p * 1.9 + 4.0)); col = mix(col, vec3(1.9, 1.85, 1.65) * (1.0 - sea * 0.45) * (0.03 + l), smoothstep(1.0, 0.93, r) * night); } }
      if (d.y > 0.01) {
        vec2 uv = d.xz / (d.y + 0.14) * 1.2 + vec2(time * 0.008, time * 0.003);
        float n = fbm(uv), c = smoothstep(mix(0.5, 0.26, cover), mix(0.82, 0.62, cover), n) * smoothstep(0.01, 0.22, d.y);
        float shade = clamp(0.62 + (n - fbm3(uv + normalize(sunDir.xz + 1e-4) * 0.16)) * 2.6, 0.0, 1.0);                      // the side of a cloud that faces the sun is bright, its belly is not
        vec3 lit = mix(bot * 1.15, vec3(1.0), 0.62 * (1.0 - cover * 0.8)), belly = mix(bot * 0.72, top * 0.7, 0.4) * mix(1.0, 0.75, cover);
        lit = mix(lit, mix(vec3(0.75, 0.40, 0.42), vec3(1.35, 0.52, 0.16), pow(az, 1.5)), warm * 0.85); belly = mix(belly, vec3(0.30, 0.20, 0.30), warm * 0.6);
        vec3 cc = mix(belly, lit, shade) * mix(1.0, 0.12, night) + sunCol * 0.28 * pow(sd, 3.0) * shade + vec3(0.10, 0.12, 0.17) * night * pow(max(dot(d, moon), 0.0), 6.0) * (1.0 - cover);
        col = mix(col, cc, c * 0.88);
      }
      if (soft > 0.0) { float l = dot(col, vec3(0.3, 0.5, 0.2)); col = mix(col, vec3(l) * vec3(1.0, 0.99, 0.95), soft); float lb = dot(bot, vec3(0.3, 0.5, 0.2)); col = mix(col, vec3(0.42, 0.37, 0.30) * lb, smoothstep(0.02, -0.12, d.y)); }      // the light things receive: hazy sky above, earth below
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), skyMat);
scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(sky.geometry, skyMat));
const starGeo = new THREE.BufferGeometry();
{
  const a = [];
  for (let i = 0; i < 700; i++) {
    const th = Math.random() * Math.PI * 2, y = Math.random() * 0.95 + 0.05, r = Math.sqrt(1 - y * y);
    a.push(Math.cos(th) * r * 2800, y * 2800, Math.sin(th) * r * 2800);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
}
const starMat = new THREE.PointsMaterial({ color: new THREE.Color(2.5, 2.5, 3), size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

/* ------------------------------------------------------------ world builder */
const tulisan = createTulisan({ small: PHONE });      // painted words on carts, gates and signs
const batches = {};
const decks = [];      // walkways in the air: { x, z, hx, hz, y, gap(x, z) }
const plainMat = real(new THREE.MeshStandardMaterial({ vertexColors: true })), movingMat = real(new THREE.MeshStandardMaterial({ vertexColors: true }), { moving: true });
let atStart = false; const startPlain = { runs: [], lots: [], trees: [], instances: [], plants: [], set: null };      // the plain shapes that step aside for the detailed streets around the start
function pushGeo(name, g) { if (name !== 'sign') g.deleteAttribute('uv'); if (atStart) g.userData.atStart = true; (batches[name] || (batches[name] = [])).push(g); }
function colorize(g, col, topCol) {
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const c = (topCol && i >= 8 && i < 12) ? topCol : col; arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
function addBox(x, y, z, w, h, d, col, name = 'plain', kind) {      // kind: what it is made of (src/nyata.js); worked out from the colour when not given
  const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z);
  pushGeo(name, setKind(colorize(g, C(col)), kind ? K[kind] : kindOf(col, Math.max(w, h, d))));
}
function addGeo(g, col, name = 'plain', kind) { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.computeBoundingSphere(); pushGeo(name, setKind(colorize(g, C(col)), kind ? K[kind] : kindOf(col, g.boundingSphere.radius * 1.4))); }
/* models of src/benda.js. A thing that stands in the world is only written down here; it is built, together with its neighbours, when somebody comes near, and thrown away again far off */
const kept = new Map(), once = (key, make, see = 280) => ({ key, make, see }), one = (make, see) => once(kept.size + ':' + (one.n = (one.n || 0) + 1), make, see), modelOf = t => { let g = kept.get(t.key); if (!g) kept.set(t.key, g = t.make()); return g; }, spots3 = new Map();      // see: how far off it is still drawn
function addThing(t, x, y, z, ry = 0, s = 1) { const see = PHONE && t.see < 400 ? t.see * 0.55 : t.see, S = see < 300 ? 90 : see < 700 ? 150 : 300, i = Math.floor(x / S), j = Math.floor(z / S), k = `${see},${i},${j}`; let q = spots3.get(k); if (!q) spots3.set(k, q = { see, x: (i + 0.5) * S, z: (j + 0.5) * S, r: S * 0.71, list: [], start: false, mesh: null }); q.list.push([t, x, y, z, ry, s, atStart]); if (atStart) q.start = true; }
function buildThings(q) {      // joins everything of one square into one mesh
  const L = q.list.filter(l => !(l[6] && startPlain.off)); let nv = 0, ni = 0; for (const l of L) { const g = modelOf(l[0]); nv += g.attributes.position.count; ni += g.index.count; } if (!nv) { q.empty = true; return; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), T = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, k = 0;
  for (const [t, x, y, z, ry, s] of L) { const g = modelOf(t), p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array, c = Math.cos(ry), d = Math.sin(ry); for (let i = 0, w = o * 3; i < p.length; i += 3, w += 3) { const a = p[i] * s, e = p[i + 2] * s; P[w] = a * c + e * d + x; P[w + 1] = p[i + 1] * s + y; P[w + 2] = e * c - a * d + z; N[w] = n[i] * c + n[i + 2] * d; N[w + 1] = n[i + 1]; N[w + 2] = n[i + 2] * c - n[i] * d; } Q.set(t.tint ? t.tint(g) : g.attributes.color.array, o * 3); T.set(g.attributes.nk.array, o); for (let i = 0; i < ix.length; i++) I[k++] = ix[i] + o; o += p.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(Q, 3)); g.setAttribute('nk', new THREE.BufferAttribute(T, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  q.mesh = new THREE.Mesh(g, plainMat); q.mesh.name = 'benda'; q.mesh.castShadow = q.mesh.receiveShadow = true; q.mesh.matrixAutoUpdate = false; scene.add(q.mesh);
  const W = []; for (const [t, x, y, z, ry, s] of L) for (const [id, c] of modelOf(t).userData.text || []) { const e = Math.cos(ry), d = Math.sin(ry), o = []; for (let i = 0; i < 12; i += 3) o.push((c[i] * e + c[i + 2] * d) * s + x, c[i + 1] * s + y, (c[i + 2] * e - c[i] * d) * s + z); W.push([id, o]); }
  if (W.length) { q.words = tulisan.mesh(W); q.words.name = 'tulisan'; scene.add(q.words); }
}
const dropThings = q => { if (q.words) { scene.remove(q.words); q.words.geometry.dispose(); q.words = null; } if (q.mesh) { scene.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh = null; } q.empty = false; };
const flagAt = (x, y, z) => addThing(once('flag', () => B.flag(), 500), x, y, z), cartAt = (x, y, z) => { const k = Math.floor(seedAt(x, z) * 6), hex = ['#2f7fd6', '#c23a2c', '#2f8f6f', '#e8a020', '#e8e4d8', '#4f7ea6'][k]; addThing(once('cart' + k, () => B.cart(hex, k + 1)), x, y, z); }, gateAt = (x, y, z) => addThing(once('gate', () => B.gate(), 400), x, y, z);

const JC = 40, JN = Math.ceil(2 * JKT.hx / JC);      // Jakarta has its own, finer collider grid after the city's
const NC = 40, NNX = Math.ceil((NU.x1 - NU.x0) / NC), NNZ = Math.ceil((NU.z1 - NU.z0) / NC), NB = N * N + JN * JN, KB = NB + NNX * NNZ;      // and a third grid for Nusantara
const cl01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function plantMixed(list, pick, o) { const by = {}; list.forEach(t => { const [k, s = 1] = [].concat(pick(t)); (by[k] ||= []).push([t[0], t[1], t[2] * s, t[3], { ...(o ? o(t) : {}), tint: cl01((t[3] || 0) / 6.3) }]); }); for (const k in by) pohon.plant(k, by[k]); }      // a stand of different trees
const cells = Array.from({ length: KB + KOTA.length * KN * KN }, () => []);
const nAdd = b => { const i0 = clamp(Math.floor((b.minX - 4 - NU.x0) / NC), 0, NNX - 1), i1 = clamp(Math.floor((b.maxX + 4 - NU.x0) / NC), 0, NNX - 1), j0 = clamp(Math.floor((b.minZ - 4 - NU.z0) / NC), 0, NNZ - 1), j1 = clamp(Math.floor((b.maxZ + 4 - NU.z0) / NC), 0, NNZ - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[NB + i + j * NNX].push(b); return b; };
const allColliders = [];
function cellIndex(x, z) {
  const kk = kotaAt(x, z, 2); if (kk) return KB + kk.i * KN * KN + clamp(Math.floor((x - kk.x0) / KC), 0, KN - 1) + clamp(Math.floor((z - kk.z0) / KC), 0, KN - 1) * KN;
  if (z > 1800) return NB + clamp(Math.floor((x - NU.x0) / NC), 0, NNX - 1) + clamp(Math.floor((z - NU.z0) / NC), 0, NNZ - 1) * NNX;
  if (z < JKT.z1 + 2 && z > JKT.z0 - 2 && x > JKT.x0 - 2 && x < JKT.x1 + 2) return N * N + clamp(Math.floor((x - JKT.x0) / JC), 0, JN - 1) + clamp(Math.floor((z - JKT.z0) / JC), 0, JN - 1) * JN;
  const i = clamp(Math.floor((x + H) / P), 0, N - 1), j = clamp(Math.floor((z + H) / P), 0, N - 1);
  return i + j * N;
}
function addCollider(x, z, w, d, h = 100) {
  const b = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h };
  cells[cellIndex(x, z)].push(b); allColliders.push(b);
  return b;
}
function inBlock(x, z) {
  const u = x + H, v = z + H;
  if (u < 0 || v < 0 || u >= N * P || v >= N * P) return false;
  const lu = u % P, lv = v % P;
  return lu > RW / 2 && lu < P - RW / 2 && lv > RW / 2 && lv < P - RW / 2;
}
let jalan = null;      // the detailed street, once it is there
const ramps = [];      // plank ramps to jump from: { x, z, fx, fz (the way up), w, l, top }
function rampY(x, z) { for (const q of ramps) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7) continue; const f = (dx * q.fx + dz * q.fz) / q.l + 0.5; if (f >= 0 && f <= 1 && Math.abs(dx * q.fz - dz * q.fx) <= q.w / 2) return q.top * f; } return 0; }
const groundY = (x, z) => { const g = inBlock(x, z) ? 0.15 : isLand(x, z) ? (jalan?.lift(x, z) || 0) : SEA; return ramps.length ? Math.max(g, rampY(x, z) || g) : g; };      // no ramp here: the sea stays below zero

const mkCanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const canvasTex = (c, srgb = true, rep = true) => { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
rng.skip(64000);      // earlier versions painted textures with these dice; skipping them keeps every street where it was
const paveMat = real(new THREE.MeshStandardMaterial({ vertexColors: true })), fasadMat = facade();
const signMat = (() => {
  const names = ['WARUNG MAKAN', 'TOKO EMAS', 'BENGKEL MOTOR', 'LAUNDRY KILAT', 'PULSA & KUOTA', 'APOTEK SEHAT', 'BAKSO PAK DE', 'SATE AYAM', 'NASI PADANG', 'ES TELER', 'FOTOKOPI', 'TOKO KAIN',
    'KOPI SENJA', 'MIE AYAM', 'SALON AYU', 'TOKO BANGUNAN', 'MARTABAK MANIS', 'CUCI MOTOR', 'TOKO ROTI', 'OPTIK TERANG', 'AYAM GEPREK', 'TOKO SEPATU', 'WARKOP 24 JAM', 'JAMU SEGAR',
    'PANGKAS RAMBUT', 'TOKO BUKU', 'SOTO AYAM', 'GADO-GADO', 'RUMAH MAKAN', 'TOKO HP', 'BUAH SEGAR', 'TOKO KELONTONG'];
  const sub = ['BUKA SETIAP HARI', 'MURAH MERIAH', 'SEJAK 1998', 'ENAK & HEMAT', 'TERIMA PESANAN', 'HARGA GROSIR'];
  const c = mkCanvas(1024), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  names.forEach((nm, k) => {
    const X = (k % 4) * 256, Y = Math.floor(k / 4) * 128, hue = Math.floor(rng() * 360), dark = rng() < 0.5;
    x.fillStyle = dark ? `hsl(${hue},70%,28%)` : `hsl(${hue},85%,88%)`; x.fillRect(X, Y, 256, 128);
    x.strokeStyle = dark ? '#ffd23f' : `hsl(${hue},80%,35%)`; x.lineWidth = 6; x.strokeRect(X + 7, Y + 7, 242, 114);
    x.fillStyle = dark ? '#ffffff' : `hsl(${hue},85%,25%)`; let fs = 44; x.font = `900 ${fs}px Arial, sans-serif`;
    while (x.measureText(nm).width > 220) { fs -= 2; x.font = `900 ${fs}px Arial, sans-serif`; }
    x.fillText(nm, X + 128, Y + 54);
    x.fillStyle = dark ? '#ffd23f' : '#d7263d'; x.font = 'bold 17px Arial, sans-serif'; x.fillText(sub[k % sub.length], X + 128, Y + 96);
  });
  const t = canvasTex(c, true, false);
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.55 });
})();
let signN = 0;
function addSigns(x, z, w, d) {
  for (const [nx, nz, len] of [[1, 0, d], [-1, 0, d], [0, 1, w], [0, -1, w]]) {
    const n = Math.max(1, Math.floor(len / 11));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n - 0.5, g = new THREE.PlaneGeometry(5.2, 2.6), cell = signN++ % 32, uv = g.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setXY(i, ((cell % 4) + uv.getX(i)) / 4, 1 - (Math.floor(cell / 4) + 1 - uv.getY(i)) / 8);
      g.rotateY(Math.atan2(nx, nz));
      g.translate(x + nx * (w / 2 + 0.1) + (nx ? 0 : t * len), 5.3, z + nz * (d / 2 + 0.1) + (nz ? 0 : t * len));
      pushGeo('sign', g);
    }
  }
}
function addSlab(x, z, col) {
  const g = new THREE.BoxGeometry(60, 0.15, 60); g.translate(x, 0.075, z); pushGeo('pave', setKind(colorize(g, C(col)), K.paving));
  for (const s of [-1, 1]) { addBox(x + s * 29.85, 0, z, 0.32, 0.17, 60.02, '#9c988c', 'pave', 'beton'); addBox(x, 0, z + s * 29.85, 60.02, 0.17, 0.32, '#9c988c', 'pave', 'beton'); }      // kerb stones
}
const batchMats = { pave: paveMat, sign: signMat, fasad: fasadMat };

const seedAt = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return Math.round((s - Math.floor(s)) * 997) / 997; };      // the same number for the same place, without touching the dice of the world
function addWalls(x, z, w, d, y, h, col, fronts, seed = seedAt(x, z)) {      // four walls that draw their own doors, windows and shops; fronts: one FRONT kind, or [+z, +x, -z, -x]
  const o = lists(), c = C(col), f = Array.isArray(fronts) ? fronts : [fronts, fronts, fronts, fronts], a = w / 2, b = d / 2;
  wallInto(o, x - a, z + b, x + a, z + b, y, h, c, f[0], seed); wallInto(o, x + a, z + b, x + a, z - b, y, h, c, f[1], (seed + 0.27) % 1); wallInto(o, x + a, z - b, x - a, z - b, y, h, c, f[2], (seed + 0.51) % 1); wallInto(o, x - a, z - b, x - a, z + b, y, h, c, f[3], (seed + 0.77) % 1); pushGeo('fasad', wallGeo(o));
}
function addRoof(x, z, w, d, y, h, col, { over = 0.55, ridge = 0, ry = 0, flat = 0, kind = 'genteng', wall = '#e6dcc8' } = {}) {      // a pitched roof with eaves
  const g = roofGeo(w, d, h, over, ridge, flat), n = g.attributes.position.count, [a, b] = g.userData.parts, k = new Float32Array(n), cl = new Float32Array(n * 3), c = C(col), e = C('#5b4632'), u = C(ridge ? wall : '#cbbfa6');
  for (let i = 0; i < n; i++) { const under = i >= b, edge = i >= a && !under, q = under ? u : edge ? (ridge && i >= b - 6 ? u : e) : c; k[i] = under ? K.tembok : edge ? (ridge && i >= b - 6 ? K.tembok : K.kayu) : K[kind]; cl[i * 3] = q.r; cl[i * 3 + 1] = q.g; cl[i * 3 + 2] = q.b; }
  g.setAttribute('nk', new THREE.BufferAttribute(k, 1)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.setIndex([...Array(n).keys()]); if (ry) g.rotateY(ry); g.translate(x, y, z); pushGeo('plain', g);
  const cap = (len, X, Z, rot, tilt = 0) => { const q = new THREE.BoxGeometry(len, 0.13, 0.26); if (tilt) q.rotateZ(tilt); q.rotateY(rot); q.translate(X, 0, Z); return q; }, L = Math.max(w, d) - Math.min(w, d); if (kind === 'genteng' && (ridge || L > 1)) { const q = cap(ridge ? Math.max(w, d) + over * 2 : L * (flat ? 1 + flat : 1), 0, 0, (d > w ? Math.PI / 2 : 0) + ry); q.translate(x, y + h, z); addGeo(q, col, 'plain', 'genteng'); }
}
const FRONTS = { ruko: FRONT.ruko, glass: FRONT.glass, gudang: FRONT.gudang };
function addBuilding(style, x, z, w, d, h, col, roofCol = '#6b6b6b') {
  addWalls(x, z, w, d, 0.15, h, col, FRONTS[style]); const y = h + 0.15;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, y, z); addGeo(g, roofCol, 'plain', style === 'gudang' ? 'seng' : 'beton');
  if (style === 'gudang') addRoof(x, z, w, d, y, Math.min(w, d) * 0.16, roofCol, { over: 0.7, ridge: 1, kind: 'seng', wall: col });
  else for (const s of [-1, 1]) { addBox(x, y, z + s * (d / 2 - 0.1), w, 0.55, 0.2, col, 'plain', 'tembok'); addBox(x + s * (w / 2 - 0.1), y, z, 0.2, 0.55, d - 0.4, col, 'plain', 'tembok'); }      // a low wall around the flat roof
  const b = addCollider(x, z, w, d, h); if (atStart) startPlain.lots.push(b);
}

/* the real footprints of Jakarta and the seven cities: what their walls and tops look like */
const frontOf = (kind, area, h, road, l, s) => kind === 1 ? FRONT.ibadah : kind === 2 ? FRONT.kantor : kind === 4 ? FRONT.gudang : kind === 5 ? FRONT.polos : kind === 3 ? (h > 13 ? FRONT.glass : road ? FRONT.ruko : FRONT.kantor) : area < 170 && h < 7.5 ? (road && s < 0.3 ? FRONT.ruko : FRONT.rumah) : h > 30 && s < 0.6 ? FRONT.glass : road && h < 17 && s < 0.72 ? FRONT.ruko : !road && l < 13 && h < 17 && s > 0.45 ? FRONT.polos : FRONT.kantor;
function boxOf(pts) {      // the tightest rectangle around a footprint: [x, z, w, d, turn] and how much of it is filled
  let best = null; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b.x - a.x, b.y - a.y); if (l < 1) continue; const cx = (b.x - a.x) / l, cz = (b.y - a.y) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of pts) { const u = p.x * cx + p.y * cz, v = -p.x * cz + p.y * cx; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { A, x: u * cx - v * cz, z: u * cz + v * cx, w: u1 - u0, d: v1 - v0, ry: -Math.atan2(cz, cx) }; } } return best; }
const TOPC = [C('#5b4632').clone(), C('#cbbfa6').clone(), new THREE.Color()], topM = new THREE.Matrix4(), topV = new THREE.Vector3();
function topOf(o, pts, h, kind, area, rc, sd) {      // a tiled roof with eaves on houses, or a flat roof with a low wall, tanks and cooling boxes
  const put = (x, y, z, nx, ny, nz, c, k) => { o.p.push(x, y, z); o.n.push(nx, ny, nz); o.c.push(c.r, c.g, c.b); o.k.push(k); }, q = area > 12 && boxOf(pts), fits = q && Math.abs(THREE.ShapeUtils.area(pts)) / q.A > 0.82;
  const addG = (g, x, y, z, ry, kinds, cols) => { topM.makeRotationY(ry).setPosition(x, y, z); g.applyMatrix4(topM); const P = g.attributes.position, N = g.attributes.normal, I = g.index; for (let i = 0, n = I ? I.count : P.count; i < n; i++) { const j = I ? I.getX(i) : i; put(P.getX(j), P.getY(j), P.getZ(j), N.getX(j), N.getY(j), N.getZ(j), cols(i), kinds(i)); } };
  const tin = kind === 4, pitched = fits && (tin || (kind === 0 || kind === 2) && area < 620 && h < 12 && (area < 380 || sd < 0.7)); 
  if (pitched) { const g = roofGeo(q.w, q.d, Math.min(q.w, q.d) * (tin ? 0.14 : 0.24 + sd * 0.08), tin ? 0.5 : 0.6, tin || sd > 0.75 ? 1 : 0), [a, b] = g.userData.parts, gable = g.attributes.position.count && (tin || sd > 0.75); topV.set(0, 0, 0); addG(g, q.x, h, q.z, q.ry, i => i >= b || gable && i >= b - 6 && i < b ? K.tembok : i >= a ? K.kayu : tin ? K.seng : K.genteng, i => i >= b || gable && i >= b - 6 && i < b ? TOPC[1] : i >= a ? TOPC[0] : rc); }
  for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) { let [p, r, s] = [pts[f[0]], pts[f[1]], pts[f[2]]]; if ((r.y - p.y) * (s.x - p.x) - (r.x - p.x) * (s.y - p.y) < 0) [r, s] = [s, r]; for (const e of [p, r, s]) put(e.x, h, e.y, 0, 1, 0, pitched ? TOPC[1] : rc, K.beton); }
  if (pitched || kind === 1) return; const wall = TOPC[2].copy(rc).lerp(TOPC[1], 0.6);
  for (let i = 0; i < pts.length; i++) { const p = pts[i], r = pts[(i + 1) % pts.length], l = Math.hypot(r.x - p.x, r.y - p.y); if (l < 1.2) continue; const g = new THREE.BoxGeometry(l, 0.6, 0.2); addG(g, (p.x + r.x) / 2 - (r.y - p.y) / l * -0.1, h + 0.3, (p.y + r.y) / 2 + (r.x - p.x) / l * -0.1, -Math.atan2(r.y - p.y, r.x - p.x), () => K.tembok, () => wall); }
  if (!fits || area < 60) return; const c = Math.cos(q.ry), s = Math.sin(q.ry), at = (u, v) => [q.x + u * c + v * s, q.z - u * s + v * c], [bx, bz] = at(q.w * 0.22 * (sd < 0.5 ? 1 : -1), q.d * 0.2); addG(new THREE.BoxGeometry(Math.min(4, q.w * 0.3), 2.4, Math.min(3.2, q.d * 0.3)), bx, h + 1.2, bz, q.ry, () => K.tembok, () => wall);
  for (let n = 0, m = Math.min(4, 1 + Math.floor(area / 260)); n < m; n++) { const [x, z] = at(q.w * (0.3 - 0.17 * n) * (sd < 0.5 ? -1 : 1), -q.d * 0.27), t = C(['#d8772a', '#2f6fb0', '#c9cdd0', '#d8772a'][(n + Math.floor(sd * 9)) % 4]).clone(); if ((n + Math.floor(sd * 5)) % 2) { addG(new THREE.CylinderGeometry(0.62, 0.62, 1.3, 14), x, h + 1.45, z, 0, () => K.polos, () => t); addG(new THREE.CylinderGeometry(0.2, 0.62, 0.22, 14), x, h + 2.2, z, 0, () => K.polos, () => t); addG(new THREE.BoxGeometry(1.4, 0.8, 1.4), x, h + 0.4, z, 0, () => K.beton, () => wall); } else addG(new THREE.BoxGeometry(1.9, 1.1, 1), x, h + 0.55, z, q.ry, () => K.seng, () => C('#b9bcc0')); }
}
const topGeo = o => { const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); A('position', o.p, 3); A('normal', o.n, 3); A('color', o.c, 3); A('nk', o.k, 1); return g; };

const blocks = [];
const RUKO_COLS = ['#f4b942', '#e8553d', '#3fa7a3', '#f2e2c4', '#7fb069', '#e79ab5', '#5b8dd6', '#f08a4b', '#fff4d6', '#9ad1d4'];
const GLASS_COLS = ['#9cc4e4', '#cfe3f0', '#7fb5b5', '#b8c4d6', '#e8eef2', '#8fa8c8'];
const HOTEL_COLS = ['#ffffff', '#fbe9d0', '#ffd9c2', '#d8f0ee'];
const GUDANG_COLS = ['#8a9aa8', '#a8785a', '#6f8f9a', '#b0a48c'];
const HOUSE_COLS = ['#fdf6e3', '#f6e7c1', '#d9ead3', '#fde2e4', '#dbe9f6', '#fff1b8'];
const ROOF_COLS = ['#b5482f', '#c45a36', '#9c3b28', '#a8502e'];
const special = { '4,4': 'alun', '2,2': 'polisi', '6,6': 'rs', '2,6': 'masjid', '6,3': 'pasar', '1,5': 'parkir', '6,1': 'parkir', '7,7': 'parkir' };
const rukoFourCenters = [], kampungSpots = [], parkirBlocks = [];

function shopAwning(x, z, w, d, hex) {      // sloping canvas on steel arms along every side, with a hanging edge
  for (const [nx, nz, len] of [[1, 0, d], [-1, 0, d], [0, 1, w], [0, -1, w]]) { const ry = Math.atan2(nx, nz), n = Math.max(1, Math.round(len / 6)), L = len / n; for (let k = 0; k < n; k++) { const t = (k + 0.5 - n / 2) * L, g = once(`aw${L.toFixed(2)}`, () => { const q = B.kit(), W = L - 0.12; q.cloth((u, v) => [(u - 0.5) * W, 3.82 - v * 0.5 - 0.03 * Math.sin(v * 3.1), v * 1.25], 4, 3, '#ffffff', 'terpal').cloth((u, v) => [(u - 0.5) * W, 3.32 - v * (0.2 + 0.04 * Math.sin(u * 40)), 1.25], 10, 1, '#ffffff', 'terpal'); for (const s of [-0.48, 0, 0.48]) q.bar([s * W, 3.3, 0], [s * W, 3.3, 1.2], 0.018, '#8a9096', 'baja', 5).bar([s * W, 2.9, 0], [s * W, 3.3, 0.7], 0.014, '#8a9096', 'baja', 4); return q.geo(); }), q = C(hex); addThing({ ...g, tint: m => { const c = m.attributes.color.array.slice(); for (let i = 0; i < c.length; i += 3) if (c[i] > 0.95) { c[i] = q.r; c[i + 1] = q.g; c[i + 2] = q.b; } return c; } }, x + nx * w / 2 + (nx ? 0 : t), 0.15, z + nz * d / 2 + (nz ? 0 : t), ry); } }
}
function lotBuildings(b, style, cols, hMin, hMax, awning) {
  const layout = pick(['single', 'two', 'two', 'four', 'four']);
  const lots = [];
  if (layout === 'single') lots.push([0, 0, rr(36, 48), rr(36, 48)]);
  else if (layout === 'two') {
    if (rng() < 0.5) { lots.push([-13.5, 0, 24, rr(38, 50)], [13.5, 0, 24, rr(38, 50)]); }
    else { lots.push([0, -13.5, rr(38, 50), 24], [0, 13.5, rr(38, 50), 24]); }
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) lots.push([sx * 13.5, sz * 13.5, rr(19, 24), rr(19, 24)]);
    if (style === 'ruko') rukoFourCenters.push([b.cx, b.cz]);
  }
  for (const [ox, oz, w, d] of lots) {
    if (layout !== 'single' && rng() < 0.08) continue;
    const h = Math.round(rr(hMin, hMax) / 3) * 3, col = pick(cols), x = b.cx + ox, z = b.cz + oz;
    addBuilding(style, x, z, w, d, h, col, style === 'glass' ? '#7d8790' : '#8d8478');
    if (awning) { shopAwning(x, z, w, d, pick(['#b8323c', '#2a8276', '#3a4c62', '#d1683c', '#e6e2d6'])); addSigns(x, z, w, d); }
    addBox(x + rr(-w / 4, w / 4), h + 0.15, z + rr(-d / 4, d / 4), 3.5, 1.8, 3.5, '#5c5f66');
    if (style === 'glass' && h > 80) addBox(x, h + 0.15, z, 0.5, 18, 0.5, '#d0d0d0');
  }
}
function kampung(b) {
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
    const x = b.cx + a * 18, z = b.cz + c * 18, w = rr(11, 13.5), d = rr(11, 13.5), h = rr(3.6, 4.6);
    const wall = pick(HOUSE_COLS), tile = pick(ROOF_COLS), s = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), side = s[1] > 0 ? 0 : s[0] > 0 ? 1 : s[1] < 0 ? 2 : 3;
    addCollider(x, z, w, d, h + 3); addWalls(x, z, w, d, 0.15, h, wall, FRONT.rumah); addBox(x, 0.15, z, w + 0.24, 0.42, d + 0.24, '#7c766c', 'plain', 'batu'); addRoof(x, z, w, d, h + 0.15, Math.min(w, d) * 0.27, tile, { over: 0.8 });
    // a terrace with posts and its own little roof on the side of the door
    const px = x + s[0] * (w / 2 + 1), pz = z + s[1] * (d / 2 + 1), pw = s[0] ? 2 : 5.4, pd = s[0] ? 5.4 : 2; addBox(px, 0.15, pz, pw, 0.16, pd, '#b9a48c', 'plain', 'ubin'); addRoof(px, pz, pw, pd, 2.75, 0.55, tile, { over: 0.3 }); void side;
    for (const k of [-1, 1]) addBox(px + (s[0] ? s[0] * 0.8 : k * 2.4), 0.3, pz + (s[1] ? s[1] * 0.8 : k * 2.4), 0.16, 2.5, 0.16, '#f4f1e8', 'plain', 'polos');
  }
  kampungSpots.push([b.cx + 9, b.cz + 9]);
}
const treeSpots = [], palmSpots = [], flagSpots = [];
function buildBlock(b) {
  const { cx, cz, type } = b;
  addSlab(cx, cz, type === 'kampung' ? '#b8ad98' : '#cbc6ba');
  if (type === 'alun') {
    addBox(cx, 0.15, cz, 54, 0.03, 54, '#4f9a3f');
    addBox(cx, 0.15, cz, 54, 0.05, 5, '#d8cfb8'); addBox(cx, 0.15, cz, 5, 0.05, 54, '#d8cfb8');
    addThing(one(() => B.monument(35), 1000), cx, 0.15, cz); addCollider(cx, cz, 12, 12, 36);
    for (let k = 0; k < 30; k++) {
      const x = cx + rr(-25, 25), z = cz + rr(-25, 25);
      if (Math.abs(x - cx) < 5 || Math.abs(z - cz) < 5) continue;
      treeSpots.push([x, z, rr(0.8, 1.3)]); addCollider(x, z, 0.7, 0.7, 5);
    }
    for (const s of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) flagSpots.push([cx + s[0], cz + s[1]]);
  } else if (type === 'parkir') {
    addBox(cx, 0.15, cz, 54, 0.02, 54, '#3a3b40');
    for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) addBox(cx + k * 5.5 + 2.75, 0.17, cz + s * 17, 0.18, 0.01, 6, '#e8e8e8');
    parkirBlocks.push(b);
  } else if (type === 'polisi') {
    addBuilding('ruko', cx, cz - 6, 42, 28, 12, '#dfe6ee', '#40506b');
    addBox(cx, 12.15, cz - 6, 44, 1.2, 30, '#2d4a7a'); addBox(cx, 5, cz + 8.4, 14, 2.2, 0.4, '#2d4a7a');
    flagSpots.push([cx - 18, cz + 16], [cx + 18, cz + 16]);
  } else if (type === 'rs') {
    addBuilding('ruko', cx, cz - 4, 44, 34, 24, '#ffffff', '#b9c4c4');
    addBox(cx, 15, cz + 13.3, 2.4, 8, 0.4, '#1f9d55'); addBox(cx, 17.8, cz + 13.3, 8, 2.4, 0.4, '#1f9d55');
  } else if (type === 'masjid') {
    addWalls(cx, cz, 34, 34, 0.15, 9, '#f7f4ec', FRONT.ibadah); addCollider(cx, cz, 34, 34, 22); addBox(cx, 0.15, cz, 37, 0.5, 37, '#d8d2c0', 'plain', 'ubin');
    { const g = new THREE.PlaneGeometry(34, 34); g.rotateX(-Math.PI / 2); g.translate(cx, 9.15, cz); addGeo(g, '#e2ddcc', 'plain', 'beton'); } for (const s of [-1, 1]) { addBox(cx, 9.15, cz + s * 17, 35.2, 0.9, 1.2, '#efe9da', 'plain', 'tembok'); addBox(cx + s * 17, 9.15, cz, 1.2, 0.9, 32.8, '#efe9da', 'plain', 'tembok'); for (let k = 0; k < 17; k++) { addBox(cx - 16 + k * 2, 10.05, cz + s * 17, 0.9, 0.6, 0.5, '#2f8f6f', 'plain', 'cat'); addBox(cx + s * 17, 10.05, cz - 16 + k * 2, 0.5, 0.6, 0.9, '#2f8f6f', 'plain', 'cat'); } }
    addThing(one(() => B.dome(), 1000), cx, 9.15, cz);
    for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = cx + s[0] * 22, z = cz + s[1] * 22; addThing(once('minaret', () => B.minaret(27), 1000), x, 0.15, z);
      addCollider(x, z, 2.8, 2.8, 30);
    }
  } else if (type === 'pasar') {
    for (let a = -2; a <= 2; a++) for (let c = -3; c <= 3; c++) {
      const x = cx + a * 10.5, z = cz + c * 7.2;
      const [g, h] = [pick(['#e23d28', '#f4b942', '#5aa02c', '#f08a4b', '#f6e27a']), pick(['#1e6fd9', '#e0652f', '#2a8f84', '#e4e0d4', '#c23a40'])]; void g; addCollider(x, z, 4.6, 2.4, 1.2);
      const k = (a + 2 + (c + 3) * 2) % 5; addThing(once('stall' + h + k, () => B.stall(h, k + 1, 4.6, 2.4, true)), x, 0.15, z, (a + c) % 2 ? Math.PI : 0);
    }
  } else if (type === 'kampung') kampung(b);
  else if (type === 'pusat') lotBuildings(b, 'glass', GLASS_COLS, 48, 125, false);
  else if (type === 'pantai') lotBuildings(b, 'ruko', HOTEL_COLS, 24, 60, true);
  else if (type === 'pelabuhan') lotBuildings(b, 'gudang', GUDANG_COLS, 8, 13, false);
  else lotBuildings(b, 'ruko', RUKO_COLS, 9, 18, true);
}
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  let type = special[i + ',' + j];
  if (!type) {
    if (j === 8) type = 'pelabuhan';
    else if (i === 8) type = 'pantai';
    else if (Math.max(Math.abs(i - 4), Math.abs(j - 4)) <= 1) type = 'pusat';
    else if (i <= 2 && j >= 4) type = 'kampung';
    else type = 'ruko';
  }
  const b = { i, j, type, x0: roadC(i) + RW / 2, x1: roadC(i + 1) - RW / 2, z0: roadC(j) + RW / 2, z1: roadC(j + 1) - RW / 2 };
  b.cx = (b.x0 + b.x1) / 2; b.cz = (b.z0 + b.z1) / 2;
  blocks.push(b);
}
for (const b of blocks) { atStart = Math.abs(b.i - 4) < 2 && Math.abs(b.j - 4) < 2; buildBlock(b); } atStart = false;
const blockAt = (i, j) => blocks[i + j * N];

const seaMat = (() => {      // the sea: a tileable map of wave slopes from many summed swells, laid over itself at three sizes that drift apart
  const n = 256, c = mkCanvas(n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data, H2 = new Float32Array(n * n), R = mulberry32(77); for (let k = 0; k < 36; k++) rr(0, 1);
  for (let k = 0; k < 46; k++) { const f = 2 + 26 * (k / 46) ** 1.6, a = R() * 6.283, p = Math.round(Math.cos(a) * f), q = Math.round(Math.sin(a) * f) || 1, l = Math.hypot(p, q), amp = 1 / l ** 1.25, ph = R() * 6.283, tab = Float32Array.from({ length: n }, (_, i) => { const s = Math.sin(i / n * 6.28318 + ph); return amp * (1 - Math.abs(s) ** 1.4 * 1.6 * Math.sign(-s) * 0.5 - 0.5); }); for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) H2[v * n + u] += tab[((u * p + v * q) % n + n) % n]; }
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const dx = (H2[v * n + (u + 1) % n] - H2[v * n + (u + n - 1) % n]) * 3.4, dy = (H2[(v + 1) % n * n + u] - H2[(v + n - 1) % n * n + u]) * 3.4, l = Math.hypot(dx, dy, 1), i = (v * n + u) * 4; d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (-dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255; }
  x.putImageData(im, 0, 0); const t = canvasTex(c, false); t.repeat.set(140, 140);
  const m = new THREE.MeshStandardMaterial({ color: 0x0b4a58, roughness: 0.14, metalness: 0, normalMap: t, normalScale: new THREE.Vector2(0.3, 0.3) }); m.userData.t = { value: 0 };
  m.onBeforeCompile = s => { s.uniforms.seaT = m.userData.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSea;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSea; uniform float seaT;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float sD = length(vViewPosition); vec2 sq = vSea.xz; float sBig = texture2D(normalMap, sq / 760. + .3).x + texture2D(normalMap, sq.yx / 1900.).y - 1.;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .115, .125), clamp(.5 + sBig * 1.6, 0., 1.) * .8);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.1, .42, smoothstep(20., 900., sD));')
      .replace('#include <normal_fragment_maps>', `
        vec3 w1 = texture2D(normalMap, sq / 31. + vec2(seaT * .016, seaT * .009)).xyz * 2. - 1., w2 = texture2D(normalMap, mat2(.8, -.6, .6, .8) * sq / 83. - vec2(seaT * .006, seaT * .010)).xyz * 2. - 1., w3 = texture2D(normalMap, mat2(.28, .96, -.96, .28) * sq / 9.7 + vec2(-seaT * .031, seaT * .026)).xyz * 2. - 1.;
        vec2 sw = w1.xy * .42 + w2.xy * .5 + w3.xy * .34 / (1. + sD * .02); sw *= .85 / (1. + sD * .0022); normal = normalize((viewMatrix * vec4(sw.x, 1., sw.y, 0.)).xyz);`); };
  return m;
})();
// ground, sand, sea, jetty, boats
{
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(2 * H + RW, 2 * H + RW), real(new THREE.MeshStandardMaterial({ color: 0x5a5b5f, roughness: 1 }), { kind: 'aspal' }));
  rng.skip(65634); asphalt.rotation.x = -Math.PI / 2; asphalt.receiveShadow = true; scene.add(asphalt);
  // the beach goes round the city, not under it: two big sheets two centimetres apart showed through each other from some sides
  const inner = H + RW / 2 - 1, outer = BOUND + 5, rim = (outer - inner) / 2, at = (outer + inner) / 2, frame = [[2 * outer, 2 * rim, 0, -at], [2 * outer, 2 * rim, 0, at], [2 * rim, 2 * inner, -at, 0], [2 * rim, 2 * inner, at, 0]].map(([w, d, x, z]) => new THREE.BoxGeometry(w, 2, d).translate(x, 0, z));
  const sand = new THREE.Mesh(mergeGeometries(frame), real(new THREE.MeshStandardMaterial({ color: 0xdcc9a0, roughness: 1 }), { kind: 'pasir' }));
  rng.skip(65536); sand.position.y = -1.02; sand.receiveShadow = true; scene.add(sand);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.45; scene.add(sea);
  addBox(0, -1.2, (BOUND + JETTY) / 2, 8, 1.2, JETTY - BOUND + 12, '#8a6a45');
  for (let k = 0; k < 9; k++) {
    const x = rr(-300, 300), z = BOUND + rr(25, 90), col = pick(['#1e6fd9', '#d7263d', '#f4b942', '#1b998b', '#ffffff']);
    if (Math.abs(x) < 14) continue;
    addThing(one(() => B.boat(col === '#ffffff' ? '#e8e4d8' : col, '#f2ede0', 11, 3), 600), x, -0.95, z); addCollider(x, z, 3, 11, 3);
  }
}
// distant volcano across the strait
const volcanoMat = new THREE.MeshBasicMaterial({ color: 0x6f86a8, fog: false });
{
  const v = new THREE.Mesh(new THREE.CylinderGeometry(70, 620, 430, 28, 1, true), volcanoMat);
  v.position.set(-2500, 205, -2300); scene.add(v);
  const v2 = new THREE.Mesh(new THREE.CylinderGeometry(40, 380, 210, 20, 1, true), volcanoMat);
  v2.position.set(-1500, 100, -3100); scene.add(v2);
}

// instanced street furniture
const dummy = new THREE.Object3D();
function instanced(geo, mat, list, fn, shadow, hide) {
  const m = new THREE.InstancedMesh(geo, mat, list.length); if (hide) startPlain.instances.push([m, list.map((it, k) => hide(it) ? k : -1).filter(k => k >= 0)]);
  list.forEach((it, k) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); fn(it, dummy); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); });
  m.castShadow = !!shadow; m.frustumCulled = false; scene.add(m); return m;
}
{
  const flat = (w, d) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return g; };
  const paint = c => new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false });
  const dashes = [], zebra = [];
  for (let i = 0; i <= N; i++) for (let k = 0; k < N; k++) for (let t = 13; t <= 47; t += 8.5) {
    dashes.push([roadC(i), roadC(k) + RW / 2 + t, 0], [roadC(k) + RW / 2 + t, roadC(i), 1]);
  }
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (i + dx < 0 || i + dx > N || j + dz < 0 || j + dz > N) continue;
    for (let s = -3; s <= 3; s++) zebra.push([roadC(i) + dx * (RW / 2 + 2.2) + (dx ? 0 : s * 2.1), roadC(j) + dz * (RW / 2 + 2.2) + (dz ? 0 : s * 2.1), dx ? 1 : 0]);
  }
  const near = it => Math.max(Math.abs(it[0]), Math.abs(it[1])) < 106 && [it[0], it[1]].some(v => Math.abs(Math.abs(v) - 38) < 8);
  instanced(flat(0.28, 3.4), paint(0xf2f2f2), dashes, (it, d) => { d.position.set(it[0], 0.02, it[1]); d.rotation.y = it[2] * Math.PI / 2; }, false, near);
  instanced(flat(1.1, 2.8), paint(0xe9e9e9), zebra, (it, d) => { d.position.set(it[0], 0.02, it[1]); d.rotation.y = it[2] * Math.PI / 2; }, false, near);
}
const lampSpots = [], lampParts = [];      // lampParts: pole, bulb and pool of light of every plain street lamp
const lampYaw = l => { const u = (l[0] + H) % P, v = (l[1] + H) % P; return Math.atan2(u > P / 2 ? 1 : -1, v > P / 2 ? 1 : -1); };      // the arm reaches out over the crossing
const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0x777777 });
const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
{
  const lamps = lampSpots, near = it => Math.max(Math.abs(it[0]), Math.abs(it[1])) < 110 && Math.min(Math.abs(it[0]), Math.abs(it[1])) < 60;
  for (const b of blocks) for (const [sx, sz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) lamps.push([sx ? b.x1 - 1 : b.x0 + 1, sz ? b.z1 - 1 : b.z0 + 1]);
  lampParts.push(instanced(B.lamp(), plainMat, lamps, (it, d) => { d.position.set(it[0], 0.15, it[1]); d.rotation.y = lampYaw(it); }, true, near));
  lampParts.push(instanced(B.lampLight(), lampBulbMat, lamps, (it, d) => { d.position.set(it[0], 0.15, it[1]); d.rotation.y = lampYaw(it); }, false, near));
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d');
  const gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  glowMat.map = new THREE.CanvasTexture(cv);
  const disc = new THREE.PlaneGeometry(17, 17); disc.rotateX(-Math.PI / 2);
  lampParts.push(instanced(disc, glowMat, lamps, (it, d) => d.position.set(it[0] + Math.sin(lampYaw(it)) * 1.1, 0.2, it[1] + Math.cos(lampYaw(it)) * 1.1), false, near));

  for (const b of blocks) {
    if (b.type === 'pantai') for (let k = 0; k < 4; k++) palmSpots.push([b.x1 - 1.6, b.z0 + 8 + k * 14.5]);
    else if ((b.type === 'ruko' || b.type === 'kampung') && rng() < 0.6) for (let k = 0; k < 3; k++) palmSpots.push([b.x0 + 10 + k * 20, rng() < 0.5 ? b.z0 + 1.6 : b.z1 - 1.6]);
  }
  for (let k = 0; k < 46; k++) palmSpots.push([H + 8 + rr(5, 26), rr(-H, H)]);
  for (let k = 0; k < 26; k++) palmSpots.push([rr(-H, H), -H - 8 - rr(5, 26)]);
  for (let k = 0; k < 20; k++) palmSpots.push([-H - 8 - rr(5, 26), rr(-H, H)]);
  for (let k = palmSpots.length - 1; k >= 0; k--) if (palmSpots[k][0] < -H - 8 && Math.abs(palmSpots[k][1] - roadC(5)) < 10 || palmSpots[k][0] > H + 8 && Math.abs(palmSpots[k][1] - roadC(4)) < 10) palmSpots.splice(k, 1);
  lamps.forEach((l, k) => { const b = addCollider(l[0], l[1], 0.3, 0.3, 7); b.prop = true; b.lamp = k; });
  for (const q of palmSpots) addCollider(q[0], q[1], 0.5, 0.5, 8).prop = true;
  const palms = palmSpots.map(p => [p[0], p[1], rr(0.8, 1.25), rr(0, 6.28), rr(-0.08, 0.08)]);
  pohon.plant('kelapa', palms.map(p => [p[0], p[1], p[2], p[3], { y: groundY(p[0], p[1]), tilt: p[4], tint: (p[3] * 7) % 1 }]));
  startPlain.plants.push(pohon.plant('trembesi', treeSpots.map((q, k) => [q[0], q[1], q[2] * 0.85, k * 1.9, { y: 0.15 }]))); startPlain.trees = treeSpots;
  for (const [x, z] of flagSpots) {   // merah putih
    flagAt(x, 0.15, z);
  }
}
/* ---------------------------------------- Rimba Kirana: protected rainforest and peat swamp west of the city */
function logG(x, y, z, len, r, ry, col) { const g = logGeo(r, len, x * 3.1 + z * 1.7); g.rotateY(ry); g.translate(x, y, z); pushGeo('plain', g); void col; }      // a felled log with year rings on its ends
function stump(x, z, r, h, k = 1) { const g = logGeo(r, h, k + x, true); g.translate(x, 0, z); pushGeo('plain', g); }
let soilRimba = () => 0, soilMuara = () => 0;      // what the ground is, so grass and ferns know where to grow
const RZ = roadC(5), POST = { x: -425, z: RZ + 9 }, YARD = { x: -447, z: RZ + 12 }, CAMP = { x: -760, z: -200 }, ADAT = { x: -520, z: -98 }, NURS = { x: -508, z: -72 };
const SAWIT = { x0: -835, x1: -665, z0: 122, z1: 288 }, PEAT = { x0: -652, x1: -558, z0: 122, z1: 258 }, CANAL_Z = 109, EXC = { x: -822, z: 272 }, OU = { x: -738, z: 236 };
const rimbaObj = { fires: [], dams: [], saws: [], seals: [], plots: [], tape: null, ou: null };
const boards = [], boardPost = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 });
function board(x, z, ry, lines, bg, fg, w = 5.2, h = 2.5, sub = 30) {
  const c = mkCanvas(512, 256), q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, 512, 256); q.strokeStyle = fg; q.lineWidth = 8; q.strokeRect(10, 10, 492, 236);
  q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle';
  lines.forEach((t, k) => { q.font = `bold ${k ? sub : 46}px sans-serif`; q.fillText(t, 256, 34 + 188 * (k + 0.5) / lines.length, 470); });
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: canvasTex(c, true, false), roughness: 0.8 });
  for (const r of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(0, 1.5 + h / 2, r ? -0.04 : 0.04); m.rotation.y = r; g.add(m); }
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5 + h, 0.14), boardPost); m.position.set(sx * (w / 2 - 0.3), (1.5 + h) / 2, -0.12); m.castShadow = true; g.add(m); }
  g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); boards.push(g); return g;
}
{
  const fr = mulberry32(20261219), f = (a, b) => a + (b - a) * fr(), E = Math.PI / 2;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(RIMBA.x1 - RIMBA.x0 + 8, 2, RIMBA.z1 - RIMBA.z0 + 8), real(new THREE.MeshStandardMaterial({ color: 0x6f7f4c, roughness: 1 }), { kind: 'hutan' }));
  rng.skip(65536); floor.position.set((RIMBA.x0 + RIMBA.x1) / 2 - 2, -1.005, 0); floor.receiveShadow = true; scene.add(floor);
  batchMats.dirt = real(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const patch = (x0, x1, z0, z1, col, y = 0.02) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-E); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); addGeo(g, col, 'dirt'); };
  const roads = [[RIMBA.x0 + 12, -H - 7, RZ - 4.5, RZ + 4.5], [CAMP.x - 4.5, CAMP.x + 4.5, CAMP.z + 22, RZ], [ADAT.x - 4.5, ADAT.x + 4.5, ADAT.z + 26, RZ], [-704.5, -695.5, RZ, SAWIT.z0 + 4]];
  patch(CAMP.x - 42, CAMP.x + 42, CAMP.z - 40, CAMP.z + 40, '#80694a'); patch(ADAT.x - 34, ADAT.x + 34, ADAT.z - 32, ADAT.z + 32, '#9a8a62');
  patch(POST.x - 34, POST.x + 30, RZ + 4, RZ + 44, '#a39676'); patch(SAWIT.x0, SAWIT.x1, SAWIT.z0, SAWIT.z1, '#8c7850'); patch(PEAT.x0, PEAT.x1, PEAT.z0, PEAT.z1, '#2b2521');
  for (const r of roads) patch(r[0], r[1], r[2], r[3], '#8f7450', 0.035);
  patch(RIMBA.x0 + 14, PEAT.x1, CANAL_Z - 2.2, CANAL_Z + 2.2, '#231710', 0.045); patch(-705, -695, CANAL_Z - 3.4, CANAL_Z + 3.4, '#9b7b4f', 0.06);
  for (const sz of [-1, 1]) addBox((RIMBA.x0 + 14 + PEAT.x1) / 2, 0, CANAL_Z + sz * 3.1, PEAT.x1 - RIMBA.x0 - 14, 0.28, 1.1, '#5a4630');
  const blocked = (x, z, m) => roads.some(r => x > r[0] - m && x < r[1] + m && z > Math.min(r[2], r[3]) - m && z < Math.max(r[2], r[3]) + m)
    || dist2(x, z, CAMP.x, CAMP.z) < 44 + m || dist2(x, z, ADAT.x, ADAT.z) < 36 + m || (x > POST.x - 36 - m && x < POST.x + 32 + m && z > RZ && z < RZ + 46 + m)
    || (x > SAWIT.x0 - m && x < PEAT.x1 + m && z > CANAL_Z - 5 - m && z < SAWIT.z1 + m && !(x > SAWIT.x1 && z > PEAT.z1 + m));
  // rainforest canopy
  const trees = [];
  for (let k = 0; k < 2300 && trees.length < 1000; k++) { const x = f(RIMBA.x0 + 5, RIMBA.x1 - 3), z = f(RIMBA.z0 + 5, RIMBA.z1 - 5); if (!blocked(x, z, 4)) trees.push([x, z, f(0.75, 1.45), f(0, 6.28), fr()]); }
  pohon.plant('rimba', trees.filter(t => t[4] < 0.6).map(t => [t[0], t[1], t[2], t[3], { sy: 0.85 + t[4] * 0.5, tint: t[4] / 0.6 }])); pohon.plant('rimba2', trees.filter(t => t[4] >= 0.6).map(t => [t[0], t[1], t[2], t[3], { sy: 0.85 + t[4] * 0.5, tint: (t[4] - 0.6) / 0.4 }]));
  soilRimba = (x, z) => blocked(x, z, 0.4) ? (x > SAWIT.x0 && x < SAWIT.x1 && z > SAWIT.z0 && z < SAWIT.z1 ? 3 : 0) : 2;
  const inst = (geo, mat, list, fn, colFn) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, k) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); fn(it, dummy); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); if (colFn) m.setColorAt(k, colFn(it)); });
    m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
  };
  for (const t of trees) { const b = addCollider(t[0], t[1], 0.9, 0.9, Math.round(11.5 * t[2] * (0.85 + t[4] * 0.5))); b.prop = true; b.tree = true; }
  // illegal logging camp: stumps, felled logs, a tarp shelter
  const stumps = [];
  for (let k = 0; k < 46; k++) { const a = f(0, 6.28), d = f(9, 40), x = CAMP.x + Math.sin(a) * d, z = CAMP.z + Math.cos(a) * d; if (Math.abs(x - CAMP.x) > 7 || z < CAMP.z) stumps.push([x, z, f(0.7, 1.3)]); }
  for (const [dx, dz, al] of [[-22, 6, 0], [20, -8, 1], [-16, -24, 0]]) {
    const x = CAMP.x + dx, z = CAMP.z + dz;
    for (const [o, y] of [[-0.75, 0.38], [0, 0.38], [0.75, 0.38], [-0.38, 1.02], [0.38, 1.02]]) logG(x + (al ? o : 0), y, z + (al ? 0 : o), 6.5, 0.37, al ? E : 0);
    addCollider(x, z, al ? 2.6 : 6.6, al ? 6.6 : 2.6, 1.6);
  }
  { const x = CAMP.x + 14, z = CAMP.z - 20, th = (g, dx, dz, ry = 0, y = 0) => addThing(g, x + dx, y, z + dz, ry); th(one(() => B.awning(6.6, 5, 2.5, '#2f6fd0', -0.12)), 0, 0); th(one(() => B.crate('#a37644', 2.2, 0.72, 1.1)), 0, 0); th(one(() => B.engine()), 1.9, 1.2, 0.6); th(one(() => B.drum('#c8371f')), 2.5, -1.5); th(one(() => B.drum('#8a5a3a', true)), 1.8, -1.9, 1); th(one(() => B.jerry('#e8b923')), -0.5, 0.1, 0.4, 0.72); th(one(() => B.jerry('#c8371f')), 1.1, -1.4, 1.2); th(one(() => B.crate()), -2.2, -1.4, 0.3); th(one(() => B.crate()), -2.1, -1.4, 0.5, 0.45); th(one(() => B.sack(0.7, 0.8, 0.5, 2) && B.kit().put(B.sack(0.7, 0.8, 0.5, 2), '#c9b98a', 'kain').geo()), -2.4, 0.8); }
  for (const [dx, dz] of [[-13, 9], [11, 15], [-5, -16]]) { stumps.push([CAMP.x + dx, CAMP.z + dz, 1.5]); rimbaObj.saws.push({ x: CAMP.x + dx, z: CAMP.z + dz }); }
  // kampung adat: stilt houses and a community tree nursery
  for (const [dx, dz, ry] of [[-18, -12, 0], [14, -18, 1], [-20, 12, 1], [18, 6, 0], [-2, -22, 0]]) {
    const x = ADAT.x + dx, z = ADAT.z + dz, w = ry ? 5.2 : 7.4, d = ry ? 7.4 : 5.2;
    addThing(once('adat' + (dx + 40) % 3, () => B.hut(7.4, 5.2, 2.5, { legs: 1.6, wall: ['#a8794d', '#9a7248', '#b08a5c'][(dx + 40) % 3], wallKind: 'anyaman', roof: '#6b5638', roofKind: 'rumbia', rise: 2.3, over: 0.8, porch: 1.2, trim: '#6d4a2e', leaf: '#5a3f28', seed: dx + 40 }), 900), x, 0, z, ry ? Math.PI / 2 : 0);
    addCollider(x, z, w, d, 7);
  }
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) addThing(once('bed' + (r * 5 + k) % 4, () => B.seedbed(1.1, 1, (r * 5 + k) % 4 + 1)), NURS.x + 5 + k * 1.5, 0, NURS.z - 6 + r * 1.6);
  addThing(one(() => B.awning(9, 6.4, 2.3, '#24402c', 0, 'kain')), NURS.x + 8.7, 0, NURS.z - 3.6);
  // ranger post: office, fire watchtower, flag, rescue crate
  addWalls(POST.x - 8, RZ + 26, 14, 9, 0, 3.4, '#ece6d2', FRONT.rumah); addBox(POST.x - 8, 0, RZ + 26, 14.14, 0.9, 9.14, '#2f6b3a', 'plain', 'tembok'); addRoof(POST.x - 8, RZ + 26, 14, 9, 3.4, 2.3, '#8f4a35', { over: 0.9 }); addThing(one(() => B.tank('#2f6fb0', 1.4)), POST.x + 1, 0, RZ + 30); addThing(once('drumb', () => B.drum()), POST.x - 0.4, 0, RZ + 22.4);
  for (const k of [-1, 1]) addThing(once('pil3', () => B.pillar(3, 0.16), 500), POST.x - 8 + k * 2, 0, RZ + 20); addRoof(POST.x - 8, RZ + 20.7, 5, 2.4, 3, 0.8, '#8f4a35', { over: 0.4 });
  addCollider(POST.x - 8, RZ + 26, 14, 9, 5);
  const TW = { x: POST.x + 17, z: RZ + 28 };
  addThing(one(() => B.lookout(), 900), TW.x, 0, TW.z);
  addCollider(TW.x, TW.z, 3.6, 3.6, 14).prop = true;
  flagAt(POST.x + 6, 0, RZ + 16); addThing(one(() => B.cage()), YARD.x, 0, YARD.z + 9);
  // illegal oil-palm estate cut into the forest, its drainage canal, and the excavator opening more land
  const sawit = [];
  for (let i = 0; SAWIT.x0 + 8 + i * 11.5 < SAWIT.x1 - 4; i++) for (let j = 0; SAWIT.z0 + 12 + j * 10 < SAWIT.z1 - 4; j++) {
    const x = SAWIT.x0 + 8 + i * 11.5 + (j % 2) * 5.7, z = SAWIT.z0 + 12 + j * 10;
    if (x > SAWIT.x1 - 3 || Math.abs(x + 700) < 6 && z < SAWIT.z0 + 16 || dist2(x, z, EXC.x, EXC.z) < 22 || dist2(x, z, OU.x, OU.z) < 7) continue;
    sawit.push([x, z, f(0.75, 1.15), f(0, 6.28)]);
  }
  pohon.plant('sawit', sawit.map(q => [q[0], q[1], q[2] * 1.15, q[3], { tint: (q[3] * 3) % 1 }]));
  for (const q of sawit) addCollider(q[0], q[1], 0.8, 0.8, 3).prop = true;
  for (let k = 0; k < 16; k++) { const x = f(EXC.x - 12, EXC.x + 22), z = f(EXC.z - 18, EXC.z + 12); if (dist2(x, z, EXC.x, EXC.z) > 6) stumps.push([x, z, f(0.8, 1.4)]); }
  logG(EXC.x + 9, 0.4, EXC.z + 9, 9, 0.4, 0.5); logG(EXC.x + 14, 0.4, EXC.z - 9, 8, 0.36, 1.2);
  addThing(one(() => B.excavatorStill('#f2b705'), 600), EXC.x, 0, EXC.z, 0, 1.15); addCollider(EXC.x, EXC.z, 3.4, 4.6, 4);
  // burnt peat: charred trunks
  const burnt = []; for (let k = 0; k < 55; k++) burnt.push([f(PEAT.x0 + 3, PEAT.x1 - 3), f(PEAT.z0 + 3, PEAT.z1 - 3), f(0.5, 1.5), f(-0.2, 0.2)]);
  pohon.plant('arang', burnt.map(q => [q[0], q[1], 0.75 + (q[0] * 7 % 1 + 1) % 1 * 0.5, q[3] * 30, { sy: 0.6 + q[2] * 0.5, tilt: q[3] }]));
  stumps.forEach(([x, z, s], k) => stump(x, z, 0.4 * s, 0.5 * (s > 1.4 ? 1.3 : 1), k));
  // signs
  board(-H - 13, RZ - 9, E, ['HUTAN LINDUNG', 'RIMBA KIRANA', 'Pos Polhut 80 m'], '#1f5a2e', '#ffffff');
  board(RIMBA.x1 - 14, RZ - 9, E, ['KAWASAN HUTAN LINDUNG', 'Dilarang menebang, membakar', 'dan membuka lahan'], '#f4f1e4', '#1f5a2e');
  board(POST.x + 2, RZ + 19, 0, ['POS POLHUT', 'Resort Rimba Kirana', 'Polisi Kehutanan · Manggala Agni'], '#1f5a2e', '#ffffff');
  board(ADAT.x + 9, ADAT.z + 34, 0, ['HUTAN ADAT', 'Bukan hutan negara', 'Dijaga masyarakat adat'], '#6a3d1c', '#ffe9b8');
  board(PEAT.x1 + 5, CANAL_Z - 8, E, ['AWAS KARHUTLA', 'Lahan gambut mudah terbakar', 'Dilarang membakar lahan'], '#f2c230', '#1a1a1a');
}

/* ---------------------------------------- Muara Kayu: sawmill, timber port and the government quarter, east of the city */
const EZ = roadC(4), KOM = { x: 455, z: 2 }, KYARD = { x: 484, z: 4 }, GAK = { x: 600, z: -8 }, COURT = { x: 470, z: 94 }, BUP = { x: 470, z: -184 }, DIN = { x: 430, z: -116 }, BANK = { x: 610, z: -106 };
const STAKE = { x: 600, z: 80 }, SAWOFF = { x: 640, z: 172 }, SAW = { x: 680, z: 186 }, VCAR = { x: 690, z: -192 };
const muaraObj = { stacks: [], bollards: [], seals: [], blade: null, sawOn: true, clerk: null, regent: null, escort: null };
{
  const E = Math.PI / 2;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(MUARA.x1 - MUARA.x0 + 8, 2, MUARA.z1 - MUARA.z0 + 8), real(new THREE.MeshStandardMaterial({ color: 0x7a8450, roughness: 1 }), { kind: 'rumput' }));
  rng.skip(65536); floor.position.set((MUARA.x0 + MUARA.x1) / 2 + 2, -1.005, 0); floor.receiveShadow = true; scene.add(floor);
  const bare = [], patch = (x0, x1, z0, z1, col, y = 0.035) => { bare.push([x0, x1, z0, z1]); const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-E); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); addGeo(g, col, 'dirt'); };
  patch(H + 7, 792, EZ - 6.5, EZ + 6.5, '#3d3f45'); patch(553.5, 566.5, -226, 232, '#3d3f45'); patch(566.5, 792, 143.5, 156.5, '#3d3f45'); patch(410, 762, -156.5, -143.5, '#3d3f45');
  for (let x = 392; x < 786; x += 9) if (Math.abs(x - 560) > 8) { patch(x, x + 3.6, EZ - 0.15, EZ + 0.15, '#e9e9e9', 0.05); if (x > 570) patch(x, x + 3.6, 149.85, 150.15, '#e9e9e9', 0.05); if (x > 412 && x < 756) patch(x, x + 3.6, -150.15, -149.85, '#e9e9e9', 0.05); }
  const flag = (x, z) => flagAt(x, 0, z);
  const cols = (x, z, w, n, h) => { for (let k = 0; k < n; k++) addThing(once('pil' + h, () => B.pillar(h), 900), x - w / 2 + (k + 0.5) * w / n, 0, z); };
  // anti-graft commission office (red and white), Tipikor court
  addBuilding('ruko', 455, 24, 30, 18, 9, '#f5f5f5', '#8c8c8c'); for (const s of [-1, 1]) { addBox(455, 8.6, 24 + s * 9, 30.6, 1.7, 0.3, '#b01818', 'plain', 'cat'); addBox(455 + s * 15.1, 8.6, 24, 0.3, 1.7, 18, '#b01818', 'plain', 'cat'); } flag(472, 8);
  board(455, 12, 0, ['KOMISI ANTIRASUAH', 'Kantor Wilayah Nusa Kirana', 'Lapor! Jangan diam'], '#b01818', '#ffffff', 6.4, 2.6);
  addBuilding('ruko', 470, 112, 28, 16, 8, '#f1ede0', '#7c7468'); cols(470, 102.4, 26, 6, 7.6); addBox(470, 7.6, 102.6, 29, 1.2, 3.2, '#e2ddcc'); addBox(470, 0, 100.5, 26, 0.45, 5, '#cfcabb');
  board(452, 97, 0, ['PENGADILAN TIPIKOR', 'Nusa Kirana'], '#2b2d42', '#f5e9b8', 5.4, 2.2);
  // regent's office, forestry office, bank
  addBuilding('ruko', 470, -202, 42, 16, 9, '#f4ead0', '#9c3b28'); cols(470, -192.6, 30, 6, 8.6); addBox(470, 8.6, -192.6, 34, 1.3, 3.4, '#f4ead0'); addRoof(470, -202, 42, 16, 9.15, 3.4, '#b5482f', { over: 1 }); flag(492, -182);
  board(446, -180, 0, ['KANTOR BUPATI', 'Kabupaten Nusa Kirana'], '#f4f1e4', '#2b2d42', 5.6, 2.2);
  addBuilding('ruko', 430, -104, 20, 12, 7, '#cfe6c8', '#5c6b5a'); board(418, -116, 0, ['DINAS KEHUTANAN', 'Pelayanan Perizinan'], '#1f5a2e', '#ffffff', 5, 2.1);
  addBuilding('glass', 610, -93, 18, 14, 15, '#9cc4e4'); board(598, -106, 0, ['BANK KIRANA'], '#1e4f9a', '#ffffff', 4.4, 1.6);
  // the cukong's walled villa
  const wall = (x, z, w, d) => { addBox(x, 0, z, w, 2.6, d, '#efe8da'); addBox(x, 2.6, z, w + 0.3, 0.2, d + 0.3, '#9c3b28'); addCollider(x, z, w, d, 3); };
  wall(690, -236, 62, 0.8); wall(659.4, -209, 0.8, 54); wall(720.6, -209, 0.8, 54); wall(671.5, -182, 25, 0.8); wall(708.5, -182, 25, 0.8);
  addBuilding('ruko', 690, -220, 26, 14, 8, '#fffaf0', '#9c3b28'); addRoof(690, -220, 26, 14, 8.15, 3, '#b5482f', { over: 1 }); cols(690, -211.6, 12, 4, 6);
  patch(700, 716, -206, -190, '#3fb8d8', 0.06); addBox(708, 0, -198, 17, 0.12, 17, '#e8e2d2');
  // forestry law-enforcement post, restaurant
  addBuilding('ruko', 600, 8, 16, 10, 5.5, '#e9e4d0', '#2f6b3a'); addBox(600, 0.15, 8, 16.2, 1.1, 10.2, '#2f6b3a'); flag(612, -2);
  board(588, -1, 0, ['POS GAKKUM', 'Penegakan Hukum Kehutanan'], '#1f5a2e', '#ffffff', 5, 2.1);
  addBuilding('ruko', 622, 58, 18, 12, 6, '#f4b942', '#b5482f'); board(610, 66, 0, ['RM SARI LAUT', 'Ikan bakar · Sop buntut'], '#e8553d', '#fff4d6', 4.6, 2);
  // sawmill, log yard, log pond
  addBuilding('gudang', 680, 208, 52, 26, 9.5, '#8a9aa8', '#6f7b85'); addBuilding('ruko', 640, 181, 9, 7, 4.2, '#d8d2c0', '#6b6b6b');
  board(600, 162, 0, ['SAWMILL MUARA KAYU', 'CV Rimba Jaya Abadi'], '#3a2a1c', '#f2c230', 5.6, 2.2);
  addThing(one(() => B.sawBench()), 680, 0, 190);
  for (const [x, z, al] of [[592, 196, 1], [610, 236, 0], [736, 172, 0], [752, 250, 0]]) {
    for (const [o, y] of [[-0.8, 0.4], [0, 0.4], [0.8, 0.4], [-0.4, 1.08], [0.4, 1.08]]) logG(x + (al ? o : 0), y, z + (al ? 0 : o), 7, 0.4, al ? E : 0);
    addCollider(x, z, al ? 2.8 : 7.2, al ? 7.2 : 2.8, 1.7); muaraObj.stacks.push({ x: x + (al ? 4.2 : 0), z: z + (al ? 0 : -4.2), sx: x, sz: z });
  }
  for (const [x, z] of [[650, 240], [662, 240], [700, 236]]) { addThing(once('planks' + x % 3, () => B.planks(5, 1.6, 3, x % 3 + 1)), x, 0, z); addCollider(x, z, 5, 3, 2); }
  patch(718, 792, 186, 246, '#2e5d6e', 0.05);
  for (let k = 0; k < 14; k++) logG(726 + (k % 5) * 14 + (k * 7) % 5, 0.1, 194 + Math.floor(k / 5) * 18 + (k * 3) % 7, 7.5, 0.36, (k * 0.9) % 3, '#6f4c30');
  // timber quay with a loaded barge and tug in the channel
  addBox(790, 0, 100, 18, 0.5, 92, '#9a9388'); for (const z of [70, 100, 130]) { addThing(once('bollard', () => B.bollard()), 794, 0.5, z); muaraObj.bollards.push({ x: 790.5, z }); }
  addThing(one(() => B.barge(), 1000), 818, -0.6, 100); addCollider(818, 100, 20, 70, 6);
  for (let r = 0; r < 4; r++) for (const [o, y] of [[-3.2, 2.0], [-1.6, 2.0], [0, 2.0], [1.6, 2.0], [3.2, 2.0], [-2.4, 3.3], [-0.8, 3.3], [0.8, 3.3], [2.4, 3.3]]) logG(818 + o * 1.5, y, 74 + r * 13, 11, 0.68, E);
  for (const z of [78, 122]) addThing(once('crane', () => B.crane(), 1000), 786, 0.5, z);
  // shophouse rows and street trees so the town reads as a town
  const fills = [], row = (xs, z, w, d) => xs.forEach(x => fills.push([x, z, w, d]));
  row([402, 424, 446, 468, 490, 512, 534, 588, 632, 654, 676, 698, 720, 742, 764], -58, 18, 12); row([510, 532, 642, 664, 686, 708, 730, 752, 774], -16, 18, 10);
  row([520, 542, 580, 602, 624, 742], -176, 18, 12); row([480, 502, 524, 642, 664, 686, 708, 730], -126, 18, 12);
  [50, 72, 94, 116, -82, -104].forEach(z => fills.push([540, z, 12, 18])); [-82, -104, -126, 20, 104, 126].forEach(z => fills.push([580, z, 12, 18]));
  fills.forEach(([x, z, w, d], i) => { if (x === 580 && z === -126 || x === 588) return; addBuilding('ruko', x, z, w, d, 6.2 + (i * 5 % 4) * 1.4, RUKO_COLS[(i * 7 + 3) % RUKO_COLS.length], '#6b6b6b'); });
  const mt = [];
  for (let x = 396; x < 786; x += 19) if (Math.abs(x - 560) > 14) { mt.push([x, EZ - 9.5], [x + 9, EZ + 9.5]); if (x > 420 && x < 750) mt.push([x, -159.5], [x + 9, -140.5]); if (x > 575) mt.push([x, 159.5], [x + 9, 140.5]); }
  for (const [x, z] of [[664, -190], [664, -228], [716, -228], [676, -200], [440, 100], [500, 100], [440, -186], [500, -186], [425, 40], [485, 40], [700, 60], [740, 40], [660, 90], [720, 110], [480, 190], [430, 170], [520, 230], [420, 230], [760, -100], [770, -200]]) mt.push([x, z]);
  plantMixed(mt.map((t, k) => [t[0], t[1], 0.85 + (k * 37 % 10) / 22, k * 1.7]), t => t[3] % 5.1 < 2.6 ? 'mahoni' : 'rindang');
  soilMuara = (x, z) => bare.some(b => x > b[0] - 0.5 && x < b[1] + 0.5 && z > b[2] - 0.5 && z < b[3] + 0.5) || x > 776 ? 0 : 1;
  for (const t of mt) addCollider(t[0], t[1], 0.6, 0.6, 5).prop = true;
  board(H + 14, EZ - 11, E, ['MUARA KAYU', 'Praja Kirana · Pelabuhan Kayu'], '#2b2d42', '#ffffff');
}

// south-beach airstrip and helipads
{
  const flat = (x0, x1, z0, z1, col, y = 0.03) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); addGeo(g, col, 'dirt'); };
  flat(46, 346, H + 17.5, H + 30.5, '#3a3c42'); for (let x = 56; x < 338; x += 16) flat(x, x + 7, H + 23.8, H + 24.2, '#f2f2f2', 0.045);
  for (const [x, z] of [[-70, H + 24], [POST.x + 26, RZ + 11], [668, 26]]) { flat(x - 6, x + 6, z - 6, z + 6, '#55575e', 0.045); flat(x - 5.4, x + 5.4, z - 5.4, z - 4.9, '#f2c230', 0.055); flat(x - 5.4, x + 5.4, z + 4.9, z + 5.4, '#f2c230', 0.055); flat(x - 5.4, x - 4.9, z - 5.4, z + 5.4, '#f2c230', 0.055); flat(x + 4.9, x + 5.4, z - 5.4, z + 5.4, '#f2c230', 0.055);
    flat(x - 2, x - 1.3, z - 2.4, z + 2.4, '#ffffff', 0.055); flat(x + 1.3, x + 2, z - 2.4, z + 2.4, '#ffffff', 0.055); flat(x - 1.3, x + 1.3, z - 0.35, z + 0.35, '#ffffff', 0.055); }
  addBox(40, 0, H + 33, 0.12, 5, 0.12, '#d9d9d9'); addBox(40.9, 4.3, H + 33, 1.8, 0.5, 0.5, '#e8552d');
}

/* ---------------------------------------------------- Jakarta Pusat (real map) */
// Streets, buildings, parks and water around Monas come from OpenStreetMap (via Overture Maps), at true scale: 1.44 km square.
const jZone = { key: 'jakarta', routes: [] };
const jLabel = new Array(JN * JN).fill(''), jPark = [], jSpots = {}, jMap = document.createElement('canvas');
{
  const jr = mulberry32(1527), ox = JKT.x, oz = JKT.z, V2 = THREE.Vector2;
  const ring = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push(new V2(ox + a[i] / 10, oz + a[i + 1] / 10)); return p; };
  const jAdd = b => { const i0 = clamp(Math.floor((b.minX - 4 - JKT.x0) / JC), 0, JN - 1), i1 = clamp(Math.floor((b.maxX + 4 - JKT.x0) / JC), 0, JN - 1), j0 = clamp(Math.floor((b.minZ - 4 - JKT.z0) / JC), 0, JN - 1), j1 = clamp(Math.floor((b.maxZ + 4 - JKT.z0) / JC), 0, JN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[N * N + i + j * JN].push(b); return b; };
  jSpots.add = jAdd; jSpots.drop = () => { for (let i = N * N; i < N * N + JN * JN; i++) if (cells[i].some(b => b.jalan)) cells[i] = cells[i].filter(b => !b.jalan); };
  const L = {}, tri = (k, a, b, c, cl) => { const l = L[k] || (L[k] = { p: [], c: [] }); if ((b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) < 0) [b, c] = [c, b]; l.p.push(a.x, 0.02, a.y, b.x, 0.02, b.y, c.x, 0.02, c.y); for (let q = 0; q < 3; q++) l.c.push(cl.r, cl.g, cl.b); };
  const flat = (k, pts, cl) => { for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) tri(k, pts[f[0]], pts[f[1]], pts[f[2]], cl); };
  const ribbon = (k, pts, w, cl) => { const n = pts.length, A = [], B = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b.x - a.x, dz = b.y - a.y; const l = Math.hypot(dx, dz) || 1; dx *= w / 2 / l; dz *= w / 2 / l; A.push(new V2(pts[i].x - dz, pts[i].y + dx)); B.push(new V2(pts[i].x + dz, pts[i].y - dx)); }
    for (let i = 0; i < n - 1; i++) { tri(k, A[i], B[i], B[i + 1], cl); tri(k, A[i], B[i + 1], A[i + 1], cl); } };
  // minimap layer
  jMap.width = jMap.height = 760; const mc = jMap.getContext('2d'), ms = 760 / (2 * JKT.hx), mpath = (pts, close) => { mc.beginPath(); pts.forEach((p, i) => mc[i ? 'lineTo' : 'moveTo']((p.x - JKT.x0) * ms, (p.y - JKT.z0) * ms)); if (close) mc.closePath(); };
  mc.fillStyle = '#b9b5a4'; mc.fillRect(0, 0, 760, 760);
  // ground slab and bridge
  addBox(ox, -2, oz, 2 * JKT.hx + 6, 2, 2 * JKT.hz + 6, '#b3ae9c');
  { const z0 = JKT.z1, z1 = -BOUND + 2, zc = (z0 + z1) / 2, len = z1 - z0; addBox(BRX, -0.7, zc, 30, 0.7, len, '#3b3d42');
    for (const s of [-1, 1]) { addBox(BRX + s * 14.6, 0, zc, 0.5, 1.1, len, '#d8d4c8'); addCollider(BRX + s * 14.6, zc, 0.5, len, 1.1); }
    for (let z = z0 + 14; z < z1; z += 28) addBox(BRX, -7, z, 24, 6.3, 3, '#8f8b82');
    for (let z = z0 + 6; z < z1 - 4; z += 12) { const g = new THREE.PlaneGeometry(0.3, 5); g.rotateX(-Math.PI / 2); g.translate(BRX, 0.03, z); addGeo(g, '#e8e8e0', 'dirt'); }
    const ap = new THREE.PlaneGeometry(16, BOUND - H - 6); ap.rotateX(-Math.PI / 2); ap.translate(BRX, 0.03, -(BOUND + H + 6) / 2); addGeo(ap, '#3b3d42', 'dirt'); }
  // parks, plazas, water
  const GC = [C('#707b48'), C('#7f8857'), C('#c9c2ad')], parks = [];
  for (const [k, , a] of JK.green) { const pts = ring(a); if (pts.length < 3) continue; flat(k === 2 ? 'g2' : 'g', pts, GC[k]); mpath(pts, true); mc.fillStyle = ['#5f9a48', '#79ad55', '#c9c2ad'][k]; mc.fill(); if (k === 0) parks.push(pts); }
  for (const a of JK.water) { const pts = ring(a); if (pts.length < 3) continue; flat('w', pts, C('#2f7f95')); mpath(pts, true); mc.fillStyle = '#2f7f95'; mc.fill(); }
  for (const [w, a] of JK.rivers) { const pts = ring(a); ribbon('w', pts, w, C('#3d7f86')); mpath(pts); mc.strokeStyle = '#2f7f95'; mc.lineWidth = w * ms; mc.stroke(); }
  // streets
  const WID = { primary: 15, secondary: 11, tertiary: 9, residential: 6.5, unclassified: 6.5, living_street: 5, service: 4, pedestrian: 5, footway: 2.2, path: 2, unknown: 4 }, foot = { footway: 1, path: 1, pedestrian: 1 };
  const rpts = Array.from({ length: JN * JN }, () => []), named = [], jc = (x, z) => clamp(Math.floor((x - JKT.x0) / JC), 0, JN - 1) + clamp(Math.floor((z - JKT.z0) / JC), 0, JN - 1) * JN;
  const asph = C('#3b3d42'), asph2 = C('#46484d'), pav = C('#cfc8b4'); let rk = 0;
  for (const [cls, name, a] of JK.roads) { const pts = ring(a), w = WID[cls]; if (pts.length > 1) jZone.routes.push({ p: pts.map(q => [q.x, q.y]), w, foot: !!foot[cls], drive: !foot[cls] && cls !== 'service' }); ribbon(foot[cls] ? 'p' : 'r', pts, w, foot[cls] ? pav : cls === 'service' ? asph2 : asph);
    mpath(pts); mc.strokeStyle = foot[cls] ? '#d8d2c0' : '#3a3c42'; mc.lineWidth = Math.max(1, w * ms); mc.stroke();
    for (let i = 0; i < pts.length - 1; i++) { const a0 = pts[i], b0 = pts[i + 1], l = a0.distanceTo(b0), n = Math.max(1, Math.ceil(l / 3));
      for (let q = 0; q <= n; q++) { const x = lerp(a0.x, b0.x, q / n), z = lerp(a0.y, b0.y, q / n); rpts[jc(x, z)].push(x, z, w / 2); if (name && q % 4 === 0) named.push([x, z, name]); }
      if (!foot[cls] && cls !== 'primary' && cls !== 'service' && l > 34 && rk++ % 3 === 0) { const dx = (b0.x - a0.x) / l, dz = (b0.y - a0.y) / l, o = w / 2 - 1.25; jPark.push([(a0.x + b0.x) / 2 - dz * o, (a0.y + b0.y) / 2 + dx * o, Math.atan2(dx, dz)]); } } }
  for (const a of JK.rails) { const pts = ring(a); ribbon('r', pts, 2.6, C('#5b4a3c')); }
  const nearRoad = (x, z, pad) => { const ci = clamp(Math.floor((x - JKT.x0) / JC), 0, JN - 1), cj = clamp(Math.floor((z - JKT.z0) / JC), 0, JN - 1);
    for (let j = Math.max(0, cj - 1); j <= Math.min(JN - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(JN - 1, ci + 1); i++) { const r = rpts[i + j * JN]; for (let q = 0; q < r.length; q += 3) if (Math.hypot(x - r[q], z - r[q + 1]) < r[q + 2] + pad) return true; } return false; };
  const lay = (k, off) => { const l = L[k]; if (!l) return; const g = new THREE.BufferGeometry(), kind = { g: 'rumput', g2: 'paving', p: 'paving', r: 'aspal' }[k]; g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(l.c, 3));
    const nn = new Float32Array(l.p.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const m = new THREE.Mesh(g, (m => kind ? real(m, { kind }) : m)(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: k === 'w' ? 0.12 : 1, polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off }))); m.receiveShadow = true; scene.add(m); };
  lay('g', 1); lay('g2', 2); lay('w', 3); lay('p', 4); lay('r', 5);
  // buildings: extruded real footprints with window bands; colliders are thin east-west strips so any shape works
  const W_ = lists(), R_ = { p: [], n: [], c: [], k: [] };
  const WALL = [['#e8e0d0', '#d9c7a8', '#cfd6d8', '#e6d3b8', '#c9b79c', '#f0ead8', '#dcd2c2'], ['#f4f4ee', '#eef0e6'], ['#efe7d2', '#e3dcc8', '#f2efe6'], ['#9fb4c4', '#b8c4cc', '#8fa3b5'], ['#b9bcc0'], ['#8c8f94']];
  const TILE = ['#b5532f', '#a84a2c', '#c0623a', '#8f4a35', '#9c5a40'], labels = [], gl = C('#55667a'), gl3 = C('#3f6885'), from = [];
  for (const [h, kind, name, a] of JK.bld) {
    from.push([W_.p.length, R_.p.length]); let pts = ring(a); if (pts.length < 3) continue; if (THREE.ShapeUtils.area(pts) > 0) pts.reverse();
    const area = Math.abs(THREE.ShapeUtils.area(pts)), sd = seedAt(pts[0].x, pts[0].y), jr2 = (sd * 7.31) % 1, wc = C(WALL[kind][Math.floor(jr() * WALL[kind].length)]);
    const rc = C(kind === 1 ? '#2f8f6f' : kind === 2 ? '#9c4a35' : kind === 5 ? '#7d8388' : kind === 0 && area < 380 ? TILE[Math.floor(jr() * TILE.length)] : jr() < 0.5 ? '#a3a39b' : '#8d9094');
    const nf = clamp(Math.round(h / 3.5), 1, 16), fh = h / nf, wcol = kind === 3 ? gl3 : gl; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], dx = q.x - p.x, dz = q.y - p.y, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.y); z1 = Math.max(z1, p.y);
      const road = nearRoad((p.x + q.x) / 2 + nx * 6, (p.y + q.y) / 2 + nz * 6, 3); wallInto(W_, p.x, p.y, q.x, q.y, 0, h, wc, l < 1.8 || kind === 5 ? FRONT.polos : frontOf(kind, area, h, road, l, jr2), sd); } void nf; void fh; void wcol;
    topOf(R_, pts, h, kind, area, rc, sd);
    const ns = Math.max(1, Math.round((z1 - z0) / clamp((z1 - z0) / 10, 2.5, 8))), st = (z1 - z0) / ns;
    for (let s = 0; s < ns; s++) { const zc = z0 + (s + 0.5) * st, xs = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p.y > zc) !== (q.y > zc)) xs.push(p.x + (zc - p.y) / (q.y - p.y) * (q.x - p.x)); }
      xs.sort((u, v) => u - v); for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.4) jAdd({ minX: xs[i], maxX: xs[i + 1], minZ: zc - st / 2, maxZ: zc + st / 2, h }); }
    mpath(pts, true); mc.fillStyle = name ? '#f2efe6' : '#d6d2c8'; mc.fill();
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (name && name.length > 4 && !/^[A-Z]?\d/.test(name)) labels.push([x0, x1, z0, z1, name]);
    if (name === 'Monumen Nasional') { jSpots.monas = { x: cx, z: cz };      // the obelisk and its gilded flame
      const sh = new THREE.CylinderGeometry(2.6, 5.4, 98, 4); sh.rotateY(Math.PI / 4); sh.translate(cx, h + 49, cz); addGeo(sh, '#ece7da');
      const cup = new THREE.CylinderGeometry(9, 5.4, 4, 4); cup.rotateY(Math.PI / 4); cup.translate(cx, h + 99, cz); addGeo(cup, '#e3ddcd');
      const fl = new THREE.ConeGeometry(3.4, 13, 10); fl.translate(cx, h + 107.5, cz); addGeo(fl, '#e8b923'); jAdd({ minX: cx - 4, maxX: cx + 4, minZ: cz - 4, maxZ: cz + 4, h: 120 }); }
    if (name === 'Masjid Istiqlal') { jSpots.istiqlal = { x: cx, z: cz }; const d = new THREE.SphereGeometry(22, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); d.translate(cx, h, cz); addGeo(d, '#f4f4ee');
      const mn = new THREE.CylinderGeometry(1.6, 2.2, 66, 10); mn.translate(x1 - 6, 33, z1 - 6); addGeo(mn, '#eef0e6'); }
    if (name === 'Katedral Jakarta') for (const s of [-1, 1]) { const sp = new THREE.ConeGeometry(2.6, 28, 8); sp.translate(cx + s * 5, h + 14, z1 - 5); addGeo(sp, '#d9d6cc'); }
  }
  { const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }, parts = [add(wallGeo(W_), fasadMat), add(topGeo(R_), plainMat)]; jSpots.mesh = parts[0];
    // hide or show single buildings (where the detailed street stands in for them)
    from.push([W_.p.length, R_.p.length]); const was = [W_.p, R_.p]; jSpots.plain = (ids, yes) => { parts.forEach((o, n) => { const at = o.geometry.attributes.position; at.clearUpdateRanges(); for (const i of ids) { const a = from[i][n], b = from[i + 1][n]; if (a === b) continue; for (let k = a; k < b; k++) at.array[k] = yes ? was[n][k] : 0; at.addUpdateRange(a, b - a); } at.needsUpdate = true; }); }; }
  // what the HUD calls each spot: the named building you stand at, else the street
  for (let j = 0; j < JN; j++) for (let i = 0; i < JN; i++) { const x = JKT.x0 + (i + 0.5) * JC, z = JKT.z0 + (j + 0.5) * JC; let best = '', bd = 30;
    for (const [a0, a1, c0, c1, nm] of labels) { const d = Math.hypot(x - clamp(x, a0, a1), z - clamp(z, c0, c1)); if (d < bd) { bd = d; best = nm; } }
    if (!best) { bd = 70; for (const [rx, rz, nm] of named) { const d = Math.hypot(x - rx, z - rz); if (d < bd) { bd = d; best = nm; } } }
    jLabel[i + j * JN] = best.length > 38 ? best.slice(0, 36) + '…' : best; }
  // park trees
  const inPoly = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i].y > z) !== (pts[j].y > z) && x < (pts[j].x - pts[i].x) * (z - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x) c = !c; return c; };
  const trees = [];
  for (const pts of parks) { const ar = Math.abs(THREE.ShapeUtils.area(pts)); if (ar < 300) continue; let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9; for (const p of pts) { a0 = Math.min(a0, p.x); a1 = Math.max(a1, p.x); c0 = Math.min(c0, p.y); c1 = Math.max(c1, p.y); }
    for (let n = Math.min(70, ar / 260), t = 0; n > 0 && t < 400; t++) { const x = a0 + jr() * (a1 - a0), z = c0 + jr() * (c1 - c0); if (!inPoly(pts, x, z) || nearRoad(x, z, 2.5) || surfaceAt(x, z, 200) > 1) continue; trees.push([x, z, 0.8 + jr() * 0.7, jr() * 6.3]); n--; } }
  plantMixed(trees, t => t[2] > 1.25 ? ['trembesi', 0.85] : t[3] < 3.4 ? 'rindang' : 'mahoni'); for (const [x, z, sc] of trees) { const b = jAdd({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35, h: Math.round(7.2 * sc) }); b.prop = b.tree = true; }
  jSpots.trees = trees.length; jSpots.free = (x, z, r) => !nearRoad(x, z, r) && !cells[cellIndex(x, z)].some(b => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r);
  board(BRX + 17.5, JKT.z1 - 6, 0, ['JAKARTA PUSAT', 'peta asli · © OpenStreetMap'], '#1f6f3f', '#ffffff', 9, 3.2);
}

/* --------------------------------------------------- things to interact with */
const USE = [];      // { x, z, kind, label } - press E beside one
{
  const cart = (x, z, solid) => { cartAt(x, groundY(x, z), z);
    if (solid) addCollider(x, z, 1.8, 1.0, 2.2).prop = true; USE.push({ x, z: z + 1.2, kind: 'warung', label: 'eat at the warung (Rp 15.000, +50 health)' }); };
  for (const [i, j] of [[1, 1], [3, 2], [5, 5], [7, 4], [2, 7], [4, 3], [6, 7], [0, 4], [8, 2], [4, 6]]) { const b = blockAt(i, j); let ok = null; for (let t = 8; t < 52 && !ok; t += 4) if (pointFree(b.x0 + 2.2, b.z0 + t, 1.7) && pointFree(b.x0 + 2.2, b.z0 + t + 1.2, 1)) ok = [b.x0 + 2.2, b.z0 + t]; atStart = Math.abs(i - 4) < 2 && Math.abs(j - 4) < 2; if (ok) { cart(ok[0], ok[1], true); if (atStart) startPlain.cart = ok; } atStart = false; }
  cart(POST.x - 9, POST.z + 3, true); cart(GAK.x + 7, GAK.z + 6, true); cart(BRX + 9, JKT.z1 - 14, false);
  const rs = blocks.find(b => b.type === 'rs'), pol = blocks.find(b => b.type === 'polisi');
  USE.push({ x: rs.cx, z: rs.cz + 15.5, kind: 'rs', label: 'get treated at the hospital (Rp 50.000, full health)' }, { x: pol.cx, z: pol.cz + 10.5, kind: 'polisi', label: 'pay your fine at the police station' });
}

/* ------------------------------------------------- Nusantara (real outlines) */
function townHouse(x, z, w, d, h, col, roof) {      // a building in one of the island capitals: a tiled house, or a shop house with a flat top
  if (h > 5) { addWalls(x, z, w, d, 0, h, col, FRONT.ruko); const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, h, z); addGeo(g, '#8d8478', 'plain', 'beton'); for (const s of [-1, 1]) { addBox(x, h, z + s * (d / 2 - 0.06), w, 0.4, 0.12, col, 'plain', 'tembok'); addBox(x + s * (w / 2 - 0.06), h, z, 0.12, 0.4, d - 0.24, col, 'plain', 'tembok'); } addThing(once('tangki', () => B.tank('#d8772a', 0.4), 400), x + w * 0.2, h, z - d * 0.2, 0, 0.45); }
  else { addWalls(x, z, w, d, 0, h, col, FRONT.rumah); addBox(x, 0, z, w + 0.12, 0.3, d + 0.12, '#7c766c', 'plain', 'batu'); addRoof(x, z, w, d, h, Math.min(w, d) * 0.3, roof, { over: 0.4, ridge: seedAt(x, z) > 0.6 ? 1 : 0, wall: col }); }
}
const nuSites = {}, nuHubs = [], nuFleet = [], nuCones = []; let nuWorld = null, alam = null;      // nuWorld: towns, roads and trouble spots (src/pulau.js); alam: weather and disasters (src/alam.js)
{
  const jr = mulberry32(1945), V2 = THREE.Vector2, P3 = [], C3 = [], N3 = [];
  const KG = []; let kg = 0; const v = (x, y, z, nx, ny, nz, cl) => { KG.push(cl === sand ? K.pasir : kg); P3.push(x, y, z); N3.push(nx, ny, nz); C3.push(cl.r, cl.g, cl.b); }, sand = C('#d9c999'), tc = new THREE.Color();
  NUS.forEach(([code, , rings], i) => { kg = ['JK', 'JB', 'JT', 'JI', 'YO', 'BT', 'NT', 'NB', 'BA', 'LA', 'RI'].includes(code.slice(3)) ? K.rumput : K.hutan; const cl = new THREE.Color().setHSL((74 + (i * 37) % 24) / 360, (30 + (i * 13) % 10) / 100, (25 + (i * 7) % 7) / 100);
    for (const r of rings) { const pts = []; for (let k = 0; k < r.length; k += 2) pts.push(new V2(nuX(r[k] / 100), nuZ(r[k + 1] / 100)));
      for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) { let [a, b, c] = [pts[f[0]], pts[f[1]], pts[f[2]]]; if ((b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) < 0) [b, c] = [c, b]; v(a.x, 0, a.y, 0, 1, 0, cl); v(b.x, 0, b.y, 0, 1, 0, cl); v(c.x, 0, c.y, 0, 1, 0, cl); }
      const sg = THREE.ShapeUtils.area(pts) > 0 ? -1 : 1;
      for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length], l = a.distanceTo(b) || 1, nx = -(b.y - a.y) / l * sg, nz = (b.x - a.x) / l * sg, [p, q] = sg > 0 ? [a, b] : [b, a];
        v(p.x, -1.4, p.y, nx, 0, nz, sand); v(q.x, -1.4, q.y, nx, 0, nz, sand); v(q.x, 0, q.y, nx, 0, nz, sand); v(p.x, -1.4, p.y, nx, 0, nz, sand); v(q.x, 0, q.y, nx, 0, nz, sand); v(p.x, 0, p.y, nx, 0, nz, sand); } } });
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); g.setAttribute('nk', new THREE.Float32BufferAttribute(KG, 1));
    const m = new THREE.Mesh(g, plainMat); m.receiveShadow = true; scene.add(m); }
  // a spot on the map by longitude / latitude, nudged onto land (or onto open water for sea targets)
  const spot = (lon, lat, sea) => { const x0 = nuX(lon), z0 = nuZ(lat), ok = (x, z) => sea ? !isLand(x, z) && !isLand(x + 4, z) && !isLand(x - 4, z) && !isLand(x, z + 4) && !isLand(x, z - 4) : isLand(x, z) && isLand(x + 3, z) && isLand(x - 3, z) && isLand(x, z + 3) && isLand(x, z - 3);
    for (let r = 0; r < 60; r += 1.5) for (let a = 0; a < 6.28; a += r ? 1.2 / r : 7) { const x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; if (ok(x, z)) return { x, z }; } return { x: x0, z: z0 }; };
  const used = [], far = (x, z, d) => used.every(u => Math.hypot(u.x - x, u.z - z) > d + u.r), box = (x, z, w, d, h, col) => { addBox(x, 0, z, w, h, d, col); nAdd({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h }); };
  // towns at their real coordinates
  const WALLS = ['#e8e0d0', '#d9c7a8', '#cfd6d8', '#e6d3b8', '#f0ead8', '#9fb4c4'], ROOFS = ['#b5532f', '#a84a2c', '#8d9094', '#9c4a35'];
  for (const [name, lon, lat, big] of [['Banda Aceh', 95.32, 5.55], ['Medan', 98.67, 3.59, 1], ['Padang', 100.36, -0.95], ['Pekanbaru', 101.45, 0.51], ['Palembang', 104.75, -2.99, 1], ['Bandar Lampung', 105.26, -5.43], ['Jakarta', 106.83, -6.2, 1], ['Bandung', 107.61, -6.91], ['Semarang', 110.42, -6.99, 1], ['Yogyakarta', 110.37, -7.8], ['Surabaya', 112.75, -7.26, 1], ['Denpasar', 115.22, -8.65], ['Mataram', 116.11, -8.58], ['Kupang', 123.6, -10.17], ['Pontianak', 109.33, -0.03], ['Palangka Raya', 113.92, -2.21], ['Banjarmasin', 114.59, -3.32], ['Samarinda', 117.15, -0.5, 1], ['Nusantara (IKN)', 116.7, -0.97], ['Tarakan', 117.63, 3.3], ['Makassar', 119.43, -5.14, 1], ['Palu', 119.87, -0.9], ['Kendari', 122.52, -3.99], ['Manado', 124.84, 1.49], ['Ternate', 127.38, 0.79], ['Ambon', 128.18, -3.7], ['Sorong', 131.25, -0.88], ['Manokwari', 134.08, -0.86], ['Jayapura', 140.7, -2.55, 1], ['Wamena', 138.95, -4.1], ['Merauke', 140.4, -8.49]]) {
    const c = spot(lon, lat); nuSites[name] = c; used.push({ x: c.x, z: c.z, r: 13 });
    for (let k = 0, n = big ? 6 : 3; k < n; k++) { const a = k / n * 6.28 + jr(), r = 6.5 + jr() * 3.5, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, w = 2.6 + jr() * 2.4, d = 2.6 + jr() * 2.4, h = big && k % 3 === 0 ? 9 + jr() * 9 : 3 + jr() * 3;
      if (!isLand(x - w, z - d) || !isLand(x + w, z + d) || !isLand(x - w, z + d) || !isLand(x + w, z - d)) continue; townHouse(x, z, w, d, h, WALLS[Math.floor(jr() * WALLS.length)], ROOFS[Math.floor(jr() * ROOFS.length)]); nAdd({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h }); }
    board(c.x, c.z - 3.2, 0, [name.toUpperCase()], '#1f4f8f', '#ffffff', Math.max(3.2, name.length * 0.42), 1.2);
  }
  // volcanoes and peaks: climbable
  for (const [lon, lat, r, h, snow] of [[98.39, 3.17, 7, 9], [101.26, -1.7, 10, 14], [100.47, -0.38, 7, 10], [105.42, -6.1, 4, 5], [107.6, -6.77, 6, 8], [110.45, -7.54, 6.4, 10], [112.92, -8.11, 9, 13], [112.95, -7.94, 6, 8], [115.51, -8.34, 7, 11], [116.46, -8.41, 9, 13], [118.0, -8.25, 9, 10], [121.71, -8.32, 6, 8], [124.79, 1.36, 6, 8], [127.33, 0.8, 5, 8], [119.9, -3.0, 8, 11], [116.0, 1.2, 9, 9], [137.16, -4.08, 13, 18, 1], [138.7, -4.25, 11, 14, 1], [140.3, -4.7, 10, 13], [122.77, -8.54, 5.5, 8], [127.63, 1.49, 6, 8]]) {
    const c = spot(lon, lat); if (!far(c.x, c.z, r)) continue; used.push({ x: c.x, z: c.z, r }); nuCones.push({ lon, lat, x: c.x, z: c.z, r, h });
    addThing(one(() => B.mountain(r, h, !!snow, Math.round(lon * 7 + lat * 31)), 1500), c.x, 0, c.z);
    for (let k = 0; k < 4; k++) { const f = 1 - (k + 0.5) / 4, w = r * f * 1.3; nAdd({ minX: c.x - w / 2, maxX: c.x + w / 2, minZ: c.z - w / 2, maxZ: c.z + w / 2, h: h * (k + 1) / 4.4 }); } }
  // mission sites: a few tents, crates or a marker pole so there is something to find
  const camp = (c, col) => { for (const [dx, dz, ry] of [[2.2, 0, -0.5], [-1.6, 1.8, 0.7]]) addThing(once('tent' + col, () => B.tent(col, 2, 2.4, 1.5)), c.x + dx, 0, c.z + dz, ry); addThing(once('crate', () => B.crate()), c.x - 1.9, 0, c.z - 1.6, 0.4); addThing(once('crate', () => B.crate()), c.x - 1.85, 0.45, c.z - 1.6, 0.9, 0.8); addThing(once('jerryb', () => B.jerry('#2f7fd6')), c.x - 1.2, 0, c.z - 1.7, 1); addThing(once('flag', () => B.flag(), 500), c.x, 0, c.z + 2.6, 0, 0.42); return c; };
  const S = (key, lon, lat, col, sea) => { const c = spot(lon, lat, sea); if (!sea) camp(c, col || '#e8552d'); return (nuSites[key] = c); };
  const hub = (key, lon, lat) => { const c = S(key, lon, lat, '#1f4f8f'); used.push({ x: c.x, z: c.z, r: 8 }); nuHubs.push(c); let sea = null; for (let r = 6; r < 80 && !sea; r += 3) for (let a = 0; a < 6.28 && !sea; a += 0.5) { const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (z > NU.z0 && !isLand(x, z) && !isLand(x + 5, z) && !isLand(x - 5, z) && !isLand(x, z + 5) && !isLand(x, z - 5)) sea = [x, z]; }
    nuFleet.push(['heli', c.x + 9, c.z + 4, 0], ['motor', c.x - 4.5, c.z + 3.5, 0], ['sedan', c.x - 4.5, c.z - 4, 0]); if (sea) nuFleet.push(['perahu', sea[0], sea[1], 0]); return c; };
  hub('hSum', 98.75, 3.45); S('tamiang', 98.05, 4.25); S('sibolga', 98.85, 1.78); S('agam', 100.2, -0.3);
  hub('hJaw', 110.35, -7.08); S('demak', 110.62, -6.9, '#2f7f95'); S('pekalongan', 109.67, -6.93, '#2f7f95'); S('muarabaru', 106.8, -6.17, '#2f7f95');
  hub('hKal', 116.9, -1.2); S('pit', 117.2, -0.42, '#3a3a3a'); S('soeharto', 116.98, -0.85, '#3a3a3a'); S('ikn', 116.62, -1.02, '#1f6f3f');
  hub('hSul', 122.45, -4.05); S('morowali', 122.1, -2.85, '#8f3a2a'); S('pomalaa', 121.62, -4.15, '#8f3a2a'); S('kabaena', 121.95, -5.25, '#8f3a2a');
  hub('hPap', 140.5, -2.62); S('wamena', 138.9, -4.0, '#f4b942'); S('dekai', 139.48, -4.86, '#f4b942'); S('agats', 138.2, -5.5, '#f4b942');
  hub('hBal', 115.18, -8.6); S('kuta', 115.17, -8.72, '#1b998b'); S('suwung', 115.23, -8.71, '#555555'); S('sumba', 120.25, -9.62, '#1b998b'); S('kupang', 123.68, -10.1, '#1b998b');
  hub('hMal', 128.2, -3.62); S('banda', 129.6, -4.9, 0, 1); S('aru', 133.6, -6.9, 0, 1); S('seram', 129.4, -2.45, 0, 1);
  for (const k of ['banda', 'aru', 'seram']) nuFleet.push(['perahu', nuSites[k].x, nuSites[k].z, 1.2]);
  // towns, roads and trouble spots; the trees grow around them
  for (const k in nuSites) if (/^h[A-Z]/.test(k)) used.push({ x: nuSites[k].x, z: nuSites[k].z, r: 13 }); else if (/^[a-z]/.test(k) && isLand(nuSites[k].x, nuSites[k].z)) used.push({ x: nuSites[k].x, z: nuSites[k].z, r: 5 });
  nuWorld = settle({ THREE, C, addThing, once, addBox, nAdd, isLand, used, spot, nuSites, cones: nuCones, cells, cellIndex, NU, map: nuMap, rnd: mulberry32(2026) }); for (const m of nuWorld.meshes) { m.receiveShadow = true; scene.add(m); } real(nuWorld.meshes[0].material, { kind: 'aspal' });
  for (const t of nuWorld.stalls) { const dear = ['PE', 'PT', 'PS', 'PA'].includes(NUS[nuProv(t.x, t.z) - 1]?.[0].slice(3)), cost = dear ? 35000 : 15000; USE.push({ x: t.x, z: t.z, kind: 'warung', cost, label: `eat and drink at the warung (${dear ? 'Rp 35.000, everything comes by plane' : 'Rp 15.000'})` }); }
  { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), lampBulbMat, nuWorld.lamps.length), M = new THREE.Matrix4(); nuWorld.lamps.forEach(([x, z], i) => { m.setMatrixAt(i, M.makeTranslation(x, 4.33, z + 0.72)); lampSpots.push([x, z]); }); m.computeBoundingSphere(); scene.add(m); }
  // forest: thick where rainforest still stands, thin on Java and the dry south-east
  const trees = [], dens = { KB: 1.4, KT: 1.5, KI: 1.4, KU: 1.6, KS: 0.9, PA: 1.6, PB: 1.6, PD: 1.5, PE: 1.3, PS: 1.2, PT: 1.5, AC: 1.2, RI: 0.7, JA: 0.9, SB: 1.1, ST: 1.2, MA: 1.1, MU: 1.2, JK: 0, JB: 0.3, JT: 0.3, JI: 0.3, BA: 0.4, NT: 0.25, NB: 0.3 };
  for (let t = 0; t < 26000 && trees.length < 3000; t++) { const x = NU.x0 + jr() * (NU.x1 - NU.x0), z = NU.z0 + jr() * (NU.z1 - NU.z0), pv = nuProv(x, z); if (!pv) continue; const dn = dens[NUS[pv - 1][0].slice(3)]; if (jr() > (dn === undefined ? 0.6 : dn) / 1.6 || !far(x, z, 2) || !nuWorld.offRoad(x, z, 4.2) || !isLand(x + 2, z) || !isLand(x - 2, z) || !isLand(x, z + 2) || !isLand(x, z - 2)) continue; trees.push([x, z, 0.55 + jr() * 0.6, jr() * 6.3]); }
  const wet = new Set(['KB', 'KT', 'KI', 'KU', 'KS', 'PA', 'PB', 'PD', 'PE', 'PS', 'PT', 'AC', 'SB', 'ST', 'MA', 'MU', 'JA', 'SG', 'GO', 'SU', 'BE', 'SS']), shore = (x, z) => !isLand(x + 9, z) || !isLand(x - 9, z) || !isLand(x, z + 9) || !isLand(x, z - 9);
  plantMixed(trees, t => { const c = NUS[nuProv(t[0], t[1]) - 1]?.[0].slice(3); return shore(t[0], t[1]) ? ['kelapa', 0.85] : wet.has(c) && t[3] < 4.6 ? [t[3] < 2.6 ? 'rimba' : 'rimba2', 0.52] : t[3] < 1.2 ? ['pisang', 0.95] : t[3] < 3.6 ? ['rindang', 0.95] : ['mahoni', 0.95]; });
  for (const [x, z, sc] of trees) { const b = nAdd({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, h: Math.round(6.8 * sc) }); b.prop = b.tree = true; }
  nuSites.trees = trees.length;
  board(110, H + 34, Math.PI, ['NUSANTARA  ↓', '1,5 km ke selatan · terbang atau berlayar'], '#1f4f8f', '#ffffff', 8.5, 2.6);
}

// merge the static world
/* ------------------------------------- seven city districts (real maps, true scale) */
// Medan, Semarang, Samarinda, Makassar, Jayapura, Kuta and Ambon: streets, buildings, parks and water from OpenStreetMap (via Overture Maps).
function buildKota(k) {
  const D = k.d, ox = k.x, oz = k.z, kr = mulberry32(310 + k.i), V2 = THREE.Vector2, base = KB + k.i * KN * KN, grp = new THREE.Group(); k.g = grp; scene.add(grp);
  const ring = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push(new V2(ox + a[i] / 5, oz + a[i + 1] / 5)); return p; };
  const kAdd = b => { const i0 = clamp(Math.floor((b.minX - 4 - k.x0) / KC), 0, KN - 1), i1 = clamp(Math.floor((b.maxX + 4 - k.x0) / KC), 0, KN - 1), j0 = clamp(Math.floor((b.minZ - 4 - k.z0) / KC), 0, KN - 1), j1 = clamp(Math.floor((b.maxZ + 4 - k.z0) / KC), 0, KN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[base + i + j * KN].push(b); return b; };
  const Ls = {}, tri = (key, a, b, c, cl) => { const l = Ls[key] || (Ls[key] = { p: [], c: [] }); if ((b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) < 0) [b, c] = [c, b]; l.p.push(a.x, 0.02, a.y, b.x, 0.02, b.y, c.x, 0.02, c.y); for (let q = 0; q < 3; q++) l.c.push(cl.r, cl.g, cl.b); };
  const flat = (key, pts, cl) => { for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) tri(key, pts[f[0]], pts[f[1]], pts[f[2]], cl); };
  const ribbon = (key, pts, w, cl) => { const n = pts.length, A = [], B = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b.x - a.x, dz = b.y - a.y; const l = Math.hypot(dx, dz) || 1; dx *= w / 2 / l; dz *= w / 2 / l; A.push(new V2(pts[i].x - dz, pts[i].y + dx)); B.push(new V2(pts[i].x + dz, pts[i].y - dx)); }
    for (let i = 0; i < n - 1; i++) { tri(key, A[i], B[i], B[i + 1], cl); tri(key, A[i], B[i + 1], A[i + 1], cl); } };
  const MP = 480, map = k.map = document.createElement('canvas'); map.width = map.height = MP; const mc = map.getContext('2d'), ms = MP / (2 * KH), mpath = (pts, close) => { mc.beginPath(); pts.forEach((p, i) => mc[i ? 'lineTo' : 'moveTo']((p.x - k.x0) * ms, (p.y - k.z0) * ms)); if (close) mc.closePath(); };
  mc.fillStyle = '#b9b5a4'; mc.fillRect(0, 0, MP, MP);
  addBox(ox, -2, oz, 2 * KH + 4, 2, 2 * KH + 4, '#b3ae9c');
  const GC = ['#5f9a48', '#79ad55', '#c9c2ad', '#e6d7a8'], parks = [];
  for (const [t, a] of D.green) { const pts = ring(a); if (pts.length < 3) continue; flat(t >= 2 ? 'g2' : 'g', pts, C(['#707b48', '#7f8857', '#c9c2ad', '#e6d7a8'][t])); mpath(pts, true); mc.fillStyle = GC[t]; mc.fill(); if (t === 0) parks.push(pts); }
  const pools = []; k.wet = (x, z, r = 0) => pools.some(p => x > p.x0 - r && x < p.x1 + r && z > p.z0 - r && z < p.z1 + r && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => inRing(p.pts, x + a, z + b)));      // sea, lakes and ponds inside the city
  for (const a of D.water) { const pts = ring(a); if (pts.length < 3) continue; flat('w', pts, C('#2f7f95')); pools.push({ pts, x0: Math.min(...pts.map(p => p.x)), x1: Math.max(...pts.map(p => p.x)), z0: Math.min(...pts.map(p => p.y)), z1: Math.max(...pts.map(p => p.y)) }); mpath(pts, true); mc.fillStyle = '#2f7f95'; mc.fill(); }
  for (const [w, a] of D.rivers) { const pts = ring(a); for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / l * w / 2, ny = (q.x - p.x) / l * w / 2, box = [new V2(p.x + nx, p.y + ny), new V2(q.x + nx, q.y + ny), new V2(q.x - nx, q.y - ny), new V2(p.x - nx, p.y - ny)]; pools.push({ pts: box, x0: Math.min(...box.map(p => p.x)), x1: Math.max(...box.map(p => p.x)), z0: Math.min(...box.map(p => p.y)), z1: Math.max(...box.map(p => p.y)) }); } ribbon('w', pts, w, C('#3d7f86')); mpath(pts); mc.strokeStyle = '#2f7f95'; mc.lineWidth = w * ms; mc.stroke(); }
  const WID = [14, 11, 9, 6.5, 6.5, 5, 4, 5, 2.2, 2, 4, 15], isFoot = c => c >= 7 && c <= 9;
  const rpts = Array.from({ length: KN * KN }, () => []), named = [], kc = (x, z) => clamp(Math.floor((x - k.x0) / KC), 0, KN - 1) + clamp(Math.floor((z - k.z0) / KC), 0, KN - 1) * KN;
  const asph = C('#3b3d42'), asph2 = C('#46484d'), pav = C('#cfc8b4'); let rk = 0;
  for (const [cls, name, a] of D.roads) { const pts = ring(a), w = WID[cls], ft = isFoot(cls); if (pts.length < 2) continue; k.routes.push({ p: pts.map(q => [q.x, q.y]), w, foot: ft, drive: !ft && cls !== 6 }); ribbon(ft ? 'p' : 'r', pts, w, ft ? pav : cls === 6 ? asph2 : asph);
    mpath(pts); mc.strokeStyle = ft ? '#d8d2c0' : '#3a3c42'; mc.lineWidth = Math.max(1, w * ms); mc.stroke();
    for (let i = 0; i < pts.length - 1; i++) { const a0 = pts[i], b0 = pts[i + 1], l = a0.distanceTo(b0), n = Math.max(1, Math.ceil(l / 3));
      for (let q = 0; q <= n; q++) { const x = lerp(a0.x, b0.x, q / n), z = lerp(a0.y, b0.y, q / n); rpts[kc(x, z)].push(x, z, w / 2); if (!ft && cls !== 6 && q % 2 === 0) k.rs.push(x, z); if (name && q % 4 === 0) named.push([x, z, name]); }
      if (!ft && cls > 0 && cls !== 6 && cls !== 11 && l > 30 && rk++ % 4 === 0) { const dx = (b0.x - a0.x) / l, dz = (b0.y - a0.y) / l, o = w / 2 - 1.25; k.park.push([(a0.x + b0.x) / 2 - dz * o, (a0.y + b0.y) / 2 + dx * o, Math.atan2(dx, dz)]); } } }
  const nearRoad = (x, z, pad) => { const ci = clamp(Math.floor((x - k.x0) / KC), 0, KN - 1), cj = clamp(Math.floor((z - k.z0) / KC), 0, KN - 1);
    for (let j = Math.max(0, cj - 1); j <= Math.min(KN - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(KN - 1, ci + 1); i++) { const r = rpts[i + j * KN]; for (let q = 0; q < r.length; q += 3) if (Math.hypot(x - r[q], z - r[q + 1]) < r[q + 2] + pad) return true; } return false; };
  const lay = (key, off) => { const l = Ls[key]; if (!l) return; const g = new THREE.BufferGeometry(), kind = { g: 'rumput', g2: k.key === 'kuta' ? 'pasir' : 'paving', p: 'paving', r: 'aspal' }[key]; g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(l.c, 3));
    const nn = new Float32Array(l.p.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const m = new THREE.Mesh(g, (m => kind ? real(m, { kind }) : m)(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: key === 'w' ? 0.12 : 1, polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off }))); m.receiveShadow = true; grp.add(m); };
  lay('g', 1); lay('g2', 2); lay('w', 3); lay('p', 4); lay('r', 5);
  const W_ = lists(), R_ = { p: [], n: [], c: [], k: [] };
  const WALL = [['#e8e0d0', '#d9c7a8', '#cfd6d8', '#e6d3b8', '#c9b79c', '#f0ead8', '#dcd2c2', '#f2d9c4', '#d6e3d0'], ['#f4f4ee', '#eef0e6'], ['#efe7d2', '#e3dcc8', '#f2efe6'], ['#9fb4c4', '#b8c4cc', '#8fa3b5'], ['#b9bcc0']];
  const TILE = ['#b5532f', '#a84a2c', '#c0623a', '#8f4a35', '#9c5a40', '#6f7a80'], labels = [], gl = C('#55667a'), gl3 = C('#3f6885');
  for (const [h, kind, name, a] of D.bld) {
    let pts = ring(a); if (pts.length < 3) continue; if (THREE.ShapeUtils.area(pts) > 0) pts.reverse();
    const area = Math.abs(THREE.ShapeUtils.area(pts)), sd = seedAt(pts[0].x, pts[0].y), jr2 = (sd * 7.31) % 1, wc = C(WALL[kind][Math.floor(kr() * WALL[kind].length)]), small = area < 140 && h < 7;
    const rc = C(kind === 1 ? '#2f8f6f' : kind === 2 ? '#9c4a35' : kind === 0 && area < 380 ? TILE[Math.floor(kr() * TILE.length)] : kr() < 0.5 ? '#a3a39b' : '#8d9094');
    const nf = clamp(Math.round(h / 3.5), 1, 16), fh = h / nf, wcol = kind === 3 ? gl3 : gl; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], dx = q.x - p.x, dz = q.y - p.y, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.y); z1 = Math.max(z1, p.y);
      const road = nearRoad((p.x + q.x) / 2 + nx * 5, (p.y + q.y) / 2 + nz * 5, 3); wallInto(W_, p.x, p.y, q.x, q.y, 0, h, wc, l < 1.8 ? FRONT.polos : frontOf(kind, area, h, road, l, jr2), sd); } void nf; void fh; void wcol; void small;
    topOf(R_, pts, h, kind, area, rc, sd);
    const ns = Math.max(1, Math.round((z1 - z0) / clamp((z1 - z0) / 10, 2.5, 8))), st = (z1 - z0) / ns;
    for (let q = 0; q < ns; q++) { const zc = z0 + (q + 0.5) * st, xs = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], r = pts[(i + 1) % pts.length]; if ((p.y > zc) !== (r.y > zc)) xs.push(p.x + (zc - p.y) / (r.y - p.y) * (r.x - p.x)); }
      xs.sort((u, v) => u - v); for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.4) kAdd({ minX: xs[i], maxX: xs[i + 1], minZ: zc - st / 2, maxZ: zc + st / 2, h }); }
    mpath(pts, true); mc.fillStyle = name ? '#f2efe6' : '#d6d2c8'; mc.fill();
    if (name && !/^[A-Z]?\d/.test(name)) labels.push([x0, x1, z0, z1, name]);
    if (kind === 1 && area > 500) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = new THREE.SphereGeometry(Math.min(9, Math.sqrt(area) / 4), 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); d.translate(cx, h, cz); const m = new THREE.Mesh(colorize(d.toNonIndexed(), C('#e9e4d4')), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); grp.add(m); }
  }
  for (const [g, m] of [[wallGeo(W_), fasadMat], [topGeo(R_), plainMat]]) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; grp.add(o); } k.tris = (W_.p.length + R_.p.length) / 9;
  for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) { const x = k.x0 + (i + 0.5) * KC, z = k.z0 + (j + 0.5) * KC; let best = '', bd = 30;
    for (const [a0, a1, c0, c1, nm] of labels) { const d = Math.hypot(x - clamp(x, a0, a1), z - clamp(z, c0, c1)); if (d < bd) { bd = d; best = nm; } }
    if (!best) { bd = 70; for (const [rx, rz, nm] of named) { const d = Math.hypot(x - rx, z - rz); if (d < bd) { bd = d; best = nm; } } }
    k.label[i + j * KN] = best.length > 38 ? best.slice(0, 36) + '…' : best; }
  k.clear = (x, z, r) => Math.abs(x - ox) < KH - 3 && Math.abs(z - oz) < KH - 3 && !nearRoad(x, z, r) && !k.wet(x, z, r) && free(x, z, r); const free = k.free = (x, z, r) => !cells[cellIndex(x, z)].some(b => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r);
  const inPoly = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i].y > z) !== (pts[j].y > z) && x < (pts[j].x - pts[i].x) * (z - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x) c = !c; return c; };
  const trees = [];
  for (const pts of parks) { const ar = Math.abs(THREE.ShapeUtils.area(pts)); if (ar < 300) continue; let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9; for (const p of pts) { a0 = Math.min(a0, p.x); a1 = Math.max(a1, p.x); c0 = Math.min(c0, p.y); c1 = Math.max(c1, p.y); }
    for (let n = Math.min(50, ar / 260), t = 0; n > 0 && t < 300; t++) { const x = a0 + kr() * (a1 - a0), z = c0 + kr() * (c1 - c0); if (!inPoly(pts, x, z) || nearRoad(x, z, 2.5) || !free(x, z, 1)) continue; trees.push([x, z, 0.8 + kr() * 0.7, kr() * 6.3]); n--; } }
  for (let t = 0; t < 900 && trees.length < 150; t++) { const q = Math.floor(kr() * k.rs.length / 2) * 2, a = kr() * 6.3, x = k.rs[q] + Math.sin(a) * 9, z = k.rs[q + 1] + Math.cos(a) * 9; if (Math.abs(x - ox) > KH - 4 || Math.abs(z - oz) > KH - 4 || nearRoad(x, z, 1.6) || !free(x, z, 1.2)) continue; trees.push([x, z, 0.7 + kr() * 0.5, kr() * 6.3]); }      // street trees
  plantMixed(trees, t => k.key === 'kuta' ? (t[3] < 3.6 ? 'kelapa' : 'rindang') : t[2] > 1.3 ? ['trembesi', 0.8] : t[3] < 3.4 ? 'rindang' : 'mahoni'); for (const [x, z, sc] of trees) { const b = kAdd({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35, h: Math.round(7.2 * sc) }); b.prop = b.tree = true; }
  // the nearest drivable street point to a place, clear of walls
  const street = k.street = (x, z, avoid = []) => { let best = null, bd = 1e9; for (let q = 0; q < k.rs.length; q += 2) { const rx = k.rs[q], rz = k.rs[q + 1], d = Math.hypot(rx - x, rz - z); if (d < bd && Math.abs(rx - ox) < KH - 12 && Math.abs(rz - oz) < KH - 12 && free(rx, rz, 1.6) && avoid.every(o => Math.hypot(rx - o.x, rz - o.z) > 60)) { bd = d; best = { x: rx, z: rz }; } } return best || { x: ox, z: oz }; };
  const nameAt = (x, z) => { let best = '', bd = 90; for (const [rx, rz, nm] of named) { const d = Math.hypot(x - rx, z - rz); if (d < bd) { bd = d; best = nm; } } return best || k.title; };
  k.arr = street(ox, oz); k.arr.name = nameAt(k.arr.x, k.arr.z);
  const Q = [[-260, -250], [260, -240], [250, 260], [-250, 250]];
  for (let i = 0; i < 4; i++) { const po = D.pois[i], tx = po ? ox + po[1] : ox + Q[i][0], tz = po ? oz + po[2] : oz + Q[i][1], s2 = street(tx, tz, [k.arr, ...k.pl]); s2.name = po && Math.hypot(s2.x - tx, s2.z - tz) < 130 ? po[0] : nameAt(s2.x, s2.z); k.pl.push(s2); }
  k.post = street(k.arr.x + 30, k.arr.z + 30, [k.arr]); if (Math.hypot(k.post.x - k.arr.x, k.post.z - k.arr.z) < 20) k.post = { x: k.arr.x + 24, z: k.arr.z };
  // arrival gate, a sign, and two warung
  { const x = k.arr.x, z = k.arr.z; gateAt(x, 0, z);
    USE.push({ x, z, kind: 'gate', to: () => nuSites[k.hub], toName: 'Nusantara', label: 'travel back to Nusantara' }); }
  for (let n = 0, t = 0; n < 2 && t < 200; t++) { const q = Math.floor(kr() * k.rs.length / 2) * 2, a = kr() * 6.3, x = k.rs[q] + Math.sin(a) * 6.5, z = k.rs[q + 1] + Math.cos(a) * 6.5; if (Math.abs(x - ox) > KH - 20 || Math.abs(z - oz) > KH - 20 || nearRoad(x, z, 1.2) || !free(x, z, 2.2)) continue;
    cartAt(x, 0, z); kAdd({ minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.5, maxZ: z + 0.5, h: 2.2 }).prop = true;
    USE.push({ x, z: z + 1.3, kind: 'warung', label: 'eat at the warung (Rp 15.000, +50 health)' }); n++; }
}
for (const k of KOTA) buildKota(k);
// a travel gate beside every island post in Nusantara
for (const k of KOTA) { const h = nuSites[k.hub]; let g = null; for (let r = 9; r < 30 && !g; r += 3) for (let a = 0; a < 6.28 && !g; a += 0.6) { const x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; if (isLand(x, z, -2) && surfaceAt(x, z, 50) < 0.5) g = { x, z }; } g = g || { x: h.x + 9, z: h.z };
  gateAt(g.x, 0, g.z); k.gate = g;
  USE.push({ x: g.x, z: g.z, kind: 'gate', to: () => k.arr, toName: k.title, label: `travel to ${k.title} (real streets, true scale)` }); }
const seaNear = p => { for (let r = 6; r < 800; r += r < 60 ? 3 : 8) for (let a = 0; a < 6.28; a += r < 60 ? 0.4 : 0.12) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!isLand(x, z, 4)) return { x, z }; } return null; };
function travel(to, name) {      // on foot, or with whatever you are driving, sailing or flying
  if (state.wanted || state.hunt) { banner('', 'Not while they are after you.', '#ff6b81', 2); return false; }
  const c = player.car; let x = to.x, z = to.z, how = ''; for (const [ox, oz] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) if (isLand(to.x + ox, to.z + oz, -1.5) && surfaceAt(to.x + ox, to.z + oz, 1) < 0.5) { x = to.x + ox; z = to.z + oz; break; }
  if (c) { if (c.spec.boat) { const s = seaNear(to); if (!s) { banner('', 'No water to moor at there. Leave the boat first.', '#ff6b81', 2.5); return false; } x = s.x; z = s.z; how = 'by sea'; } else how = c.spec.air ? 'by air' : 'by ferry';
    c.x = x; c.z = z; c.vx = c.vz = c.vy = 0; c.vF = c.speed = 0; c.rt = null; c.wp.length = 0; c.ay = c.y = groundY(x, z); c.g.position.set(x, c.y, z); player.x = x; player.z = z; player.y = c.y; }
  else { player.x = x; player.z = z; player.y = groundY(x, z); player.vy = 0; }
  state.hidden = false; banner(name.toUpperCase(), zoneName(player.x, player.z) + (how ? '  ·  ' + how : ''), '#ffffff', 3); sfx.pick(); return true;
}
const NU_NAMES = { hSum: 'Sumatra', hJaw: 'Jawa', hKal: 'Kalimantan', hSul: 'Sulawesi', hPap: 'Papua', hBal: 'Bali & Nusa Tenggara', hMal: 'Maluku' };
const TRAVEL = [['Nusa Kirana', () => ({ x: roadC(4) + 9, z: roadC(5) + 9 })], ['Jakarta Pusat', () => ({ x: BRX + 6, z: JKT.z1 - 20 })], ['Jalan Veteran (full detail)', () => ({ x: JKT.x + 239, z: JKT.z - 611, look: -0.35 })], ...KOTA.map(k => [k.title, () => k.arr]),
  ['Rimba Kirana (forest)', () => ({ x: POST.x + 8, z: POST.z + 14 })], ['Muara Kayu', () => ({ x: KYARD.x + 6, z: KYARD.z + 6 })], ...KOTA.map(k => ['Nusantara · ' + NU_NAMES[k.hub], () => k.gate]), ['Where help is needed now', () => alam.goal()]];

/* ------------------------------ hospitals, police stations and workshops in every city */
// Plesetan of real names from OpenStreetMap / Overture Maps places; positions are metres east / south of the district centre.
// The last value is true when the real place stands there, false when it is outside the district (or a game spot).
const CIVIC = {
  medan: { rs: ['RS Murni Teguk', 392, -23, true], pol: ['Polsek Medan Timun', 289, 2, true] },
  semarang: { rs: ['RS Panti Wilasa Cita Rasa', -130, 60, false], pol: ['Polsek Semarang Udara', 238, 196, true] },          // RS Panti Wilasa Citarum
  samarinda: { rs: ['RS Ibu & Anak Kos Aisyiyah', 417, -1, true], pol: ['Polsek Mulawarung', 354, 134, true] },
  makassar: { rs: ['RSiap Sitti Khadijah', 399, -58, true], pol: ['Polsek Ujung Rendang', 97, -22, true] },
  jayapura: { rs: ['RS Provitamin Jayapura', -113, -2, true], pol: ['Poldadar Papua', 60, -26, true] },
  kuta: { rs: ['BIMSalabim Hospital', 110, -110, false], pol: ['Satgas Santai Kuta', -110, 110, false] },                  // BIMC Hospital, Satgas Pantai Kuta
  ambon: { rs: ['RS Sumber Hidung', 69, 103, true], pol: ['Polsek Sirimie', 35, -150, true] },
  jakarta: { rs: ['RS YPK Mentega', -197, 551, true], pol: ['Polsek Metro Gambreng', 250, 380, false] },                   // Polsek Metro Gambir
};
const WORKSHOPS = [], civicPark = [], SITES = [];
function civicZone(Z) {      // Z: { key, x, z, hx, hz, free(x,z,r), segs: [[ax,az,bx,bz,width]], zone, taken: [] }
  const pts = [];
  for (const [ax, az, bx, bz, w] of Z.segs) { const l = Math.hypot(bx - ax, bz - az); if (l < 1) continue; const dx = (bx - ax) / l, dz = (bz - az) / l;
    for (let d = 0; d <= l; d += 3) pts.push({ x: ax + dx * d, z: az + dz * d, dx, dz, w }); }
  const inside = q => Math.abs(q.x - Z.x) < Z.hx - 14 && Math.abs(q.z - Z.z) < Z.hz - 14;
  const near = (tx, tz, gap) => { let best = null, bd = 1e9; for (const q of pts) { const d = Math.hypot(q.x - tx, q.z - tz); if (d < bd && inside(q) && Z.free(q.x, q.z, 1.6) && Z.taken.every(o => Math.hypot(q.x - o.x, q.z - o.z) > gap)) { bd = d; best = q; } } return best; };
  const place = (tx, tz) => { const q = near(tx, tz, 38) || near(tx, tz, 12) || { x: tx, z: tz, dx: 1, dz: 0, w: 6 }; const nx = q.dz, nz = -q.dx;
    let side = 1, off = q.w / 2 + 1.6; for (const [sd, of] of [[1, q.w / 2 + 1.6], [-1, q.w / 2 + 1.6], [1, q.w / 2 + 3], [-1, q.w / 2 + 3], [1, q.w / 2 - 0.6]]) { side = sd; off = of; if (Z.free(q.x + nx * sd * of, q.z + nz * sd * of, 1.4)) break; }
    const u = Math.max(0, q.w / 2 - 1.4), at = { x: q.x + nx * side * u, z: q.z + nz * side * u, road: { x: q.x, z: q.z }, sx: q.x + nx * side * off, sz: q.z + nz * side * off, ry: Math.atan2(-q.dz, q.dx) }; Z.taken.push(at); return at; };
  const park = (at, type, count) => { let n = 0; for (const q of pts) { if (n >= count) break; const d = Math.hypot(q.x - at.x, q.z - at.z); if (d < 7 || d > 60 || !inside(q)) continue;
    for (const sd of [1, -1]) { const x = q.x + q.dz * sd * Math.max(0, q.w / 2 - 1.2), z = q.z - q.dx * sd * Math.max(0, q.w / 2 - 1.2);
      if (!Z.free(x, z, 1.5) || Z.taken.some(o => Math.hypot(x - o.x, z - o.z) < 6)) continue; civicPark.push([type, x, z, Math.atan2(q.dx, q.dz)]); Z.taken.push({ x, z }); n++; break; } } };
  const post = (x, z, col) => { addBox(x, 0, z, 0.22, 4.4, 0.22, '#d8d4c8'); addBox(x, 4.4, z, 0.55, 0.55, 0.55, col); };
  const site = kind => { const [name, e, so, real] = CIVIC[Z.key][kind], at = place(Z.x + e, Z.z + so), rs = kind === 'rs';
    board(at.sx, at.sz, at.ry, [rs ? '✚ RUMAH SAKIT' : 'KANTOR POLISI', name], rs ? '#ffffff' : '#1e3f7a', rs ? '#c8102e' : '#ffffff', 4.6, 2.1, 50);
    post(at.sx + Math.cos(at.ry) * 2.8, at.sz - Math.sin(at.ry) * 2.8, rs ? '#e8323c' : '#2f7fff');
    if (rs) { const cx = at.sx + Math.cos(at.ry) * 2.8, cz = at.sz - Math.sin(at.ry) * 2.8; addBox(cx, 5.2, cz, 1.0, 0.3, 0.22, '#e8323c'); addBox(cx, 4.85, cz, 0.3, 1.0, 0.22, '#e8323c'); }
    const o = { x: at.x, z: at.z, name, real, road: at.road };
    USE.push({ x: o.x, z: o.z, kind: rs ? 'rs' : 'polisi', name, zone: Z.key, label: rs ? `get treated at ${name} (Rp 50.000, full health)` : `pay your fine at ${name}` });
    park(o, rs ? 'ambulans' : 'polisi', rs ? 1 : 2); return o; };
  const out = { hosp: site('rs'), cop: site('pol') };
  const g = place(Z.x + Z.garage[0], Z.z + Z.garage[1]);
  board(g.sx, g.sz, g.ry, ['BENGKEL', 'servis & cat ulang'], '#14532d', '#7dffa8', 4.2, 1.9);
  const mk = makeMarker(0x5dff8a, 2.6); mk.position.set(g.road.x, 0.1, g.road.z); mk.visible = true; WORKSHOPS.push({ x: g.road.x, z: g.road.z });
  Z.zone.hosp = out.hosp; Z.zone.cop = out.cop; SITES.push({ key: Z.key, ...out, garage: g.road });
}
const solidFree = (x, z, r) => isLand(x, z, -3) && !cells[cellIndex(x, z)].some(b => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r);      // on land and clear of walls (roads allowed)
const segsOf = routes => routes.filter(r => r.drive).flatMap(r => r.p.slice(1).map((b, i) => [r.p[i][0], r.p[i][1], b[0], b[1], r.w]));
for (const k of KOTA) civicZone({ key: k.key, zone: k, x: k.x, z: k.z, hx: KH, hz: KH, free: k.free, segs: segsOf(k.routes), garage: [-140, 140], taken: [k.arr, k.post, ...k.pl] });
civicZone({ key: 'jakarta', zone: jZone, x: JKT.x, z: JKT.z, hx: JKT.hx, hz: JKT.hz, free: solidFree, segs: segsOf(jZone.routes), garage: [60, 600], taken: [{ x: BRX + 6, z: JKT.z1 - 20 }] });
const muara = {};
{ const free = solidFree;
  const spot = (tx, tz) => { for (let r = 0; r < 60; r += 3) for (let a = 0; a < 6.28; a += 0.4) { const x = tx + Math.sin(a) * r, z = tz + Math.cos(a) * r; if (free(x, z, 3)) return { x, z }; } return { x: tx, z: tz }; };
  for (const [kind, name, tx, tz] of [['rs', 'Puskesmas Muara Kayu', KYARD.x + 30, KYARD.z - 34], ['polisi', 'Polsek Muara Kayu', KYARD.x + 4, KYARD.z + 34]]) { const at = spot(tx, tz), rs = kind === 'rs'; muara[rs ? 'hosp' : 'cop'] = { x: at.x, z: at.z + 1.6, name };
    board(at.x, at.z - 1, 0, [rs ? '✚ RUMAH SAKIT' : 'KANTOR POLISI', name], rs ? '#ffffff' : '#1e3f7a', rs ? '#c8102e' : '#ffffff', 4.6, 2.1, 50);
    USE.push({ x: at.x, z: at.z + 1.6, kind, name, zone: 'muara', label: rs ? `get treated at ${name} (Rp 50.000, full health)` : `pay your fine at ${name}` });
    civicPark.push([rs ? 'ambulans' : 'polisi', ...(p => [p.x, p.z])(spot(at.x + 8, at.z + 4)), 0]); } }

/* everything that stands still, joined by neighbourhood, so that only what is near and in view is drawn */
const tiles = [];
{ const mid = new THREE.Vector3(); for (const name in batches) { const S = 300, by = new Map(); for (const g of batches[name]) { if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getCenter(mid); const k = `${Math.floor(mid.x / S)},${Math.floor(mid.z / S)}`; let l = by.get(k); if (!l) by.set(k, l = []); l.push(g); }
  for (const list of by.values()) {
    let from = 0; const runs = []; for (const g of list) { const n = g.attributes.position.count; if (g.userData.atStart) { const q = runs[runs.length - 1]; if (q && q[1] === from) q[1] += n; else runs.push([from, from + n]); } from += n; }
    const geo = mergeGeometries(list), mesh = new THREE.Mesh(geo, batchMats[name] || plainMat); geo.computeBoundingSphere(); if (runs.length) startPlain.runs.push({ at: geo.attributes.position, runs, was: runs.map(([a, b]) => geo.attributes.position.array.slice(a * 3, b * 3)) });
    mesh.name = 'tile'; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh); tiles.push(mesh); } batches[name] = null; } }
const THINGS = [0.4, 0.7, 1]; let landList = null;
const lands = () => landList ||= scene.children.filter(m => m.isMesh && !m.isInstancedMesh && m.geometry.boundingSphere?.radius > 400 && m.geometry.boundingSphere.radius < 2900 && m.material.fog !== false && !tiles.includes(m) && m.name !== 'air').map(m => { m.geometry.computeBoundingBox(); m.updateMatrixWorld(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); return { m, x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, cast: m.castShadow }; });
function cullTiles(p) {      // the haze has swallowed the rest
  for (const b of boards) if (b.userData.off === undefined) b.traverse(m => { if (m.isMesh) m.visible = Math.hypot(b.position.x - p.x, b.position.z - p.z) < Math.min([200, 330, 480][opt.things], scene.fog.far); });
  const far = scene.fog.far, high = Math.max(0, p.y - 60) * 2, share = THINGS[opt.things]; for (const m of tiles) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - p.x, s.center.z - p.z) < far + 10 + s.radius + high; }
  for (const b of lands()) { const d = Math.hypot(Math.max(b.x0 - p.x, p.x - b.x1, 0), Math.max(b.z0 - p.z, p.z - b.z1, 0)); b.m.visible = d < far + 10 + high; if (b.cast) b.m.castShadow = d < 130; }      // whole islands and cities: not drawn from beyond the haze, and no shadow sums from afar
  let best = null, bd = 1e9; for (const q of spots3.values()) { const d = Math.hypot(q.x - p.x, q.z - p.z) - q.r, on = d < Math.min(q.see * share, far) + (q.see > 900 ? high : 0); if (q.mesh) { q.mesh.visible = on; if (on) q.mesh.castShadow = d < (q.see < 300 ? 60 : 130); if (q.words) q.words.visible = on; if (d > q.see * 1.5 + 300) dropThings(q); } else if (on && !q.empty) { if (d < 45) buildThings(q); else if (d < bd) { bd = d; best = q; } } }      // what is close at hand at once, the rest one square a frame
  if (best) buildThings(best);
}

function zoneName(x, z) {
  const kk = kotaAt(x, z, 2); if (kk) { const l = kk.label[cellIndex(x, z) - KB - kk.i * KN * KN]; return kk.title + (l ? ' · ' + l : ''); }
  if (z > 1500) { const pv = nuProv(x, z); if (!pv) return 'Laut Nusantara'; const s = nuWorld.sites.find(s => dist2(s.x, s.z, x, z) < s.r + 8), t = s || nuWorld.towns.find(t => dist2(t.x, t.z, x, z) < 17); return (t ? t.name + ' · ' : 'Nusantara · ') + NUS[pv - 1][1]; }
  if (!isLand(x, z)) return 'Selat Kirana';
  if (z < -BOUND - 5) { if (z > JKT.z1 + 2) return 'Jembatan Thamrin'; const l = jLabel[cellIndex(x, z) - N * N]; return 'Jakarta Pusat' + (l ? ' · ' + l : ''); }
  if (x > BOUND) {
    if (x > 655 && z < -178) return 'Villa Cukong';
    if (x > 770 && z > 50 && z < 150) return 'Pelabuhan Kayu';
    if (x > 575 && z > 156) return 'Sawmill Muara Kayu';
    if (z < -60) return 'Praja Kirana';
    return 'Muara Kayu';
  }
  if (x < -BOUND) {
    if (dist2(x, z, CAMP.x, CAMP.z) < 46) return 'Kamp Pembalakan Liar';
    if (dist2(x, z, ADAT.x, ADAT.z) < 38) return 'Kampung Adat Rimba';
    if (dist2(x, z, POST.x, POST.z + 14) < 36) return 'Pos Polhut Rimba';
    if (x > SAWIT.x0 && x < SAWIT.x1 && z > SAWIT.z0 && z < SAWIT.z1) return 'Kebun Sawit Ilegal';
    if (x > PEAT.x0 && x < PEAT.x1 && z > PEAT.z0 - 16 && z < PEAT.z1) return 'Lahan Gambut Terbakar';
    return 'Hutan Lindung Rimba Kirana';
  }
  if (x > H + 8 || Math.abs(z) > H + 8 && z < 0 || x < -H - 8) return 'Pantai Jingga';
  if (z > H + 8) return 'Dermaga Karang';
  const b = blocks[cellIndex(x, z)];
  return { alun: 'Alun-Alun Kirana', pusat: 'Segitiga Emas', kampung: 'Kampung Melati', pelabuhan: 'Pelabuhan Karang', pantai: 'Pantai Jingga', pasar: 'Pasar Lama', masjid: 'Kampung Melati', polisi: 'Jalan Merdeka', rs: 'Jalan Sehat' }[b.type] || (b.j < 4 ? 'Ruko Raya' : 'Kota Baru');
}

/* ------------------------------------------------------- collision helpers */
const hitOut = { nx: 0, nz: 0, impact: 0 };
function surfaceAt(x, z, y) {      // what a foot or a skid at height y would stand on: the ground, or a roof / treetop / post below it
  let g = groundY(x, z);
  for (const b of cells[cellIndex(x, z)]) { const m = b.prop ? 0.5 : 0.05, t = b.h + 0.15; if (b.h < 90 && t > g && t <= y + 0.6 && x > b.minX - m && x < b.maxX + m && z > b.minZ - m && z < b.maxZ + m) g = t; }
  for (const d of decks) if (d.y > g && d.y <= y + 0.6 && Math.abs(x - d.x) < d.hx && Math.abs(z - d.z) < d.hz && !d.gap(x, z)) g = d.y;
  return g;
}
function wallNear(x, z, y, reach, eps = 0.6) {  // something taller than the player right beside them
  let best = null, bd = reach;
  for (const b of cells[cellIndex(x, z)]) {
    if (b.h + 0.15 <= y + eps) continue;
    const d = Math.hypot(x - clamp(x, b.minX, b.maxX), z - clamp(z, b.minZ, b.maxZ)); if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function collideCircle(o, px, pz, r, vel, y) {      // pushes object o so circle (px,pz) leaves all boxes; returns impact speed
  let impact = 0;
  for (const b of cells[cellIndex(px, pz)]) {
    if (y !== undefined && (b.h + 0.15 <= y + 0.6 || (b.ramp && y > 0.2))) continue;      // already above it
    const qx = clamp(px, b.minX, b.maxX), qz = clamp(pz, b.minZ, b.maxZ);
    let dx = px - qx, dz = pz - qz; const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    let nx, nz, pen;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = r - d; }
    else {
      const a = px - b.minX, c = b.maxX - px, e = pz - b.minZ, f = b.maxZ - pz, m = Math.min(a, c, e, f);
      if (m === a) { nx = -1; nz = 0; } else if (m === c) { nx = 1; nz = 0; } else if (m === e) { nx = 0; nz = -1; } else { nx = 0; nz = 1; }
      pen = m + r;
    }
    o.x += nx * pen; o.z += nz * pen; px += nx * pen; pz += nz * pen;
    if (vel) { const vn = o.vx * nx + o.vz * nz; if (vn < 0) { o.vx -= vn * nx * 1.25; o.vz -= vn * nz * 1.25; impact = Math.max(impact, -vn); } }
    hitOut.nx = nx; hitOut.nz = nz;
  }
  return impact;
}
function clampBounds(o, r, sea) {
  const wd = Math.hypot(o.x - WCX, o.z - WCZ); if (wd > WORLD) { o.x = WCX + (o.x - WCX) * WORLD / wd; o.z = WCZ + (o.z - WCZ) * WORLD / wd; }
  if (sea) return;      // swimmers, boats and cars the player drives may leave the land
  { const kk = kotaAt(o.x, o.z, 40); if (kk) { o.x = clamp(o.x, kk.x0 + r, kk.x1 - r); o.z = clamp(o.z, kk.z0 + r, kk.z1 - r); return; } }
  if ((o.z < -BOUND - 2 || o.z > 560 || Math.abs(o.x) > 1200) && isLand(o.x, o.z, -r)) return;      // on the bridge or in Jakarta
  if (o.x < -BOUND) { o.x = Math.max(o.x, RIMBA.x0 + r); o.z = clamp(o.z, RIMBA.z0 + r, RIMBA.z1 - r); return; }
  if (o.x > BOUND) { o.x = Math.min(o.x, MUARA.x1 - r); o.z = clamp(o.z, MUARA.z0 + r, MUARA.z1 - r); return; }
  o.x = clamp(o.x, o.z > RIMBA.z0 + r && o.z < RIMBA.z1 - r ? -BOUND - 1 : -BOUND + r, o.z > MUARA.z0 + r && o.z < MUARA.z1 - r ? BOUND + 1 : BOUND - r);
  if (o.z < -BOUND + r) o.z = -BOUND + r;
  if (o.z > BOUND - r) {
    if (Math.abs(o.x) < 5 - r) { o.x = clamp(o.x, -(4 - r), 4 - r); o.z = Math.min(o.z, JETTY - r); }
    else o.z = BOUND - r;
  }
}
function pointFree(x, z, r) {
  if (Math.abs(x) > BOUND - r || Math.abs(z) > BOUND - r) return false;
  return clearOf(x, z, r);
}
function clearOf(x, z, r) { for (const b of cells[cellIndex(x, z)]) if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) return false; return true; }
const standFree = (x, z, r) => (Math.abs(x) > BOUND - r || Math.abs(z) > BOUND - r ? isLand(x, z, -r) : true) && clearOf(x, z, r);      // room to stand beside a vehicle, on any island

/* ------------------------------------------------------------------ people */
const BOX = new THREE.BoxGeometry(1, 1, 1);
const SPH = new THREE.SphereGeometry(0.5, 14, 10);
const CAP = new THREE.CapsuleGeometry(0.5, 1, 4, 10); CAP.scale(1, 0.5, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const lam = {};
const L = hex => lam[hex] || (lam[hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8 }));
function part(parent, mat, w, h, d, x, y, z, geo = BOX) {
  const m = new THREE.Mesh(geo, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function limb(parent, mat, w, h, d, x, y, endMat, foot) {
  const g = new THREE.Group(); g.position.set(x, y, 0); part(g, mat, w, h, d, 0, -h / 2, 0, CAP);
  if (foot) part(g, endMat, w * 0.95, 0.1, 0.3, 0, -h + 0.05, 0.05); else part(g, endMat, 0.11, 0.12, 0.11, 0, -h + 0.02, 0, SPH);
  parent.add(g); return g;
}
const SKIN = [0xc68642, 0xd9a066, 0xa5673f, 0xe0ac69];
const SHIRT = [0xd7263d, 0x1b998b, 0xf4b942, 0xffffff, 0x2e4057, 0xf46036, 0x7b4fbf, 0x5aa02c, 0xe79ab5, 0x8a5a2b];
const PANTS = [0x2b2d42, 0x3a3a3a, 0x4a5a78, 0x6b4a2f, 0x1d1d1d];
const people = createPeople({ scene, camera, renderer, small: PHONE });
function makePerson(shirt, pants, skin, head, kind, look) {    // head: 0 hair, 1 hijab, 2 peci, 3 cap; kind: the detailed character that takes over once its files are in
  const g = new THREE.Group();
  part(g, L(shirt), 0.46, 0.68, 0.3, 0, 1.1, 0, CAP);
  part(g, L(pants), 0.4, 0.3, 0.28, 0, 0.82, 0, CAP);
  part(g, L(skin), 0.29, 0.33, 0.3, 0, 1.62, 0, SPH);
  if (head === 1) { const hc = L(shirt === 0xffffff ? 0x1b998b : 0xffffff); part(g, hc, 0.38, 0.4, 0.38, 0, 1.63, -0.03, SPH); part(g, hc, 0.5, 0.3, 0.33, 0, 1.38, -0.01, CAP); part(g, L(skin), 0.23, 0.26, 0.12, 0, 1.61, 0.14, SPH); }
  else if (head === 2) { part(g, L(0x1a1410), 0.31, 0.2, 0.32, 0, 1.68, -0.03, SPH); part(g, L(0x111111), 0.28, 0.13, 0.3, 0, 1.81, 0, CYL); }
  else if (head === 3) { part(g, L(0xf2f2f2), 0.32, 0.12, 0.32, 0, 1.78, 0, CYL); part(g, L(0xf2f2f2), 0.28, 0.03, 0.2, 0, 1.74, 0.2); }
  else part(g, L(0x1a1410), 0.32, 0.26, 0.33, 0, 1.7, -0.025, SPH);
  const shoe = L(0x1b1b1f);
  const o = { g, legL: limb(g, L(pants), 0.19, 0.8, 0.2, -0.12, 0.8, shoe, true), legR: limb(g, L(pants), 0.19, 0.8, 0.2, 0.12, 0.8, shoe, true),
    armL: limb(g, L(shirt), 0.13, 0.6, 0.14, -0.3, 1.4, L(skin)), armR: limb(g, L(shirt), 0.13, 0.6, 0.14, 0.3, 1.4, L(skin)) };
  o.simple = [...g.children]; scene.add(g); return people.dress(o, kind || ['raka', 'siti', 'budi', 'joko'][head], look || { shirt: head === 2 ? undefined : shirt, pants });
}
function animPerson(m, phase, amp) {
  const s = Math.sin(phase) * amp;
  m.legL.rotation.x = s; m.legR.rotation.x = -s; m.armL.rotation.x = -s * 0.8; m.armR.rotation.x = s * 0.8;
}

/* ---------------------------------------------------------------- vehicles */
const SPECS = {
  sedan: { name: 'Lestari Keluarga', w: 1.9, l: 4.4, bh: 0.62, ch: 0.58, cab: 0.5, cz: -0.15, max: 46, acc: 13, grip: 7, turn: 2.2, hp: 100 },
  taksi: { name: 'Taksi Biru', w: 1.9, l: 4.4, bh: 0.62, ch: 0.58, cab: 0.5, cz: -0.15, max: 46, acc: 13, grip: 7, turn: 2.2, hp: 100 },
  sport: { name: 'Halilintar GT', w: 2.0, l: 4.5, bh: 0.5, ch: 0.45, cab: 0.4, cz: -0.25, max: 66, acc: 21, grip: 8.5, turn: 2.3, hp: 90 },
  angkot: { name: 'Angkot', w: 1.9, l: 4.3, bh: 0.7, ch: 0.85, cab: 0.82, cz: -0.2, max: 37, acc: 10.5, grip: 6.5, turn: 2.1, hp: 120 },
  ambulans: { name: 'Ambulans', w: 1.95, l: 4.5, bh: 0.7, ch: 0.85, cab: 0.82, cz: -0.2, max: 46, acc: 14, grip: 7, turn: 2.2, hp: 150 },
  polisi: { name: 'Mobil Polisi', w: 1.95, l: 4.5, bh: 0.62, ch: 0.58, cab: 0.5, cz: -0.15, max: 58, acc: 19, grip: 8, turn: 2.3, hp: 140 },
  pedati: { name: 'Pedati Sapi', era: 'tradisi kuno', w: 1.8, l: 5.4, max: 4.6, acc: 2, grip: 9, turn: 1.3, hp: 150, noEngine: true, animal: true, trad: true },
  delman: { name: 'Delman', era: 'abad ke-19', w: 1.6, l: 4.6, max: 10.5, acc: 4.2, grip: 8, turn: 1.7, hp: 90, noEngine: true, animal: true, bell: true, trad: true },
  onthel: { name: 'Sepeda Onthel', era: 'era kolonial', w: 0.6, l: 1.9, max: 9.5, acc: 4.5, grip: 9, turn: 2.6, hp: 40, bike: true, noEngine: true, bell: true, trad: true },
  becak: { name: 'Becak', era: '1930-an', w: 1.15, l: 2.9, max: 7.5, acc: 3.6, grip: 9, turn: 2.0, hp: 60, noEngine: true, bell: true, trad: true },
  bemo: { name: 'Bemo', era: '1960-an', w: 1.4, l: 3.1, max: 21, acc: 6.5, grip: 6.5, turn: 2.2, hp: 80, trad: true, pitchHi: true },
  bentor: { name: 'Bentor', era: 'masa kini', w: 1.3, l: 3.2, max: 22, acc: 8, grip: 7, turn: 2.2, hp: 70, trad: true, pitchHi: true },
  perahu: { name: 'Perahu Ketinting', era: 'perahu nelayan', w: 1.5, l: 6.5, max: 19, acc: 7, grip: 1.8, turn: 1.5, hp: 150, trad: true, boat: true, pitchHi: true },
  heli: { name: 'Helikopter', w: 2.2, l: 7, max: 46, acc: 15, grip: 3, turn: 1.7, hp: 160, trad: true, air: 'heli' },
  pesawat: { name: 'Pesawat Perintis', w: 2.4, l: 8, max: 62, acc: 12, grip: 6, turn: 1.6, hp: 140, trad: true, air: 'plane' },
  truk: { name: 'Truk Kayu', w: 2.3, l: 7.2, max: 24, acc: 6, grip: 7, turn: 1.7, hp: 260, trad: true, cabin: true },
  motor: { name: 'Motor Bebek', w: 0.7, l: 1.9, max: 48, acc: 17, grip: 8, turn: 2.7, hp: 50, bike: true },
  matic: { name: 'Motor Matic', w: 0.7, l: 1.9, max: 44, acc: 15, grip: 8, turn: 2.8, hp: 50, bike: true },
  pikap: { name: 'Pikap Bak', w: 1.7, l: 4.1, max: 38, acc: 10.5, grip: 6.5, turn: 2.1, hp: 130, trad: true, cabin: true, high: 1.85, cg: 0.66, seat: 0.9 },
  damkar: { name: 'Mobil Damkar', w: 2.3, l: 6.2, max: 34, acc: 9.5, grip: 7.5, turn: 1.8, hp: 320, trad: true, cabin: true, high: 2.6, cg: 1.0, seat: 2.3, cam: 11, livery: true, power: 'air' },
  horeg: { name: 'Truk Sound Horeg', w: 2.3, l: 6.2, max: 21, acc: 6, grip: 7, turn: 1.6, hp: 280, trad: true, cabin: true, high: 4, cg: 1.5, seat: 2.3, cam: 13, livery: true, power: 'bas' },
  bus: { name: 'Bus Pariwisata', w: 2.5, l: 12, max: 33, acc: 7, grip: 7.5, turn: 1.25, hp: 420, trad: true, cabin: true, high: 3.6, cg: 1.25, seat: 4.9, cam: 15, doorL: true, livery: true, power: 'angin' },
  jalur: { name: 'Jalur', w: 1.35, l: 25, max: 12, acc: 0, grip: 1.2, turn: 0, hp: 900, noEngine: true, boat: true, trad: true, row: true, cam: 20 },      // the racing longboat: the crew is its engine (src/pacu.js)
};
for (const k of ['polisi', 'ambulans', 'taksi']) SPECS[k].livery = true;
/* the circles two vehicles touch each other with: a long one gets more of them. far: how much further than a car it reaches */
function reach(s) { s.cr = s.w / 2 + 0.1; const e = s.l / 2 - s.w / 2 - 0.05, n = s.l > 5.8 && !s.air ? Math.ceil(2 * e / (s.w * 1.1)) : 1; s.offs = Array.from({ length: n + 1 }, (_, k) => e - 2 * e * k / n); s.far = Math.max(0, s.l / 2 - 2.8); }
for (const k in SPECS) {
  const s = SPECS[k]; s.key = k;
  if (s.bike) { s.cr = 0.65; s.offs = [0]; s.far = 0; } else reach(s);
}
const CAR_COLS = [0xd7263d, 0xf5f5f5, 0x2b2d42, 0x9aa5b1, 0x1e6fd9, 0x0f5f4a, 0x8a1c1c, 0xcfcfcf, 0x4a4a4a];
const ANGKOT_COLS = [0x1e9be0, 0x2fae4e, 0xe8552d, 0xf2c230];
const MOTOR_COLS = [0xd7263d, 0x111111, 0x1e6fd9, 0xf5f5f5, 0xf4b942, 0xff5fa2];
const phong = {};
const bodyMat = hex => phong[hex] || (phong[hex] = new THREE.MeshPhysicalMaterial({ name: 'paint', color: hex, metalness: 0.5, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.07 }));
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1016, metalness: 0.95, roughness: 0.05 });
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.95 }), charMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 1 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xc4c8cf, metalness: 1, roughness: 0.28 });
const headMat = new THREE.MeshBasicMaterial({ color: 0xbbbbbb }), tailMat = new THREE.MeshBasicMaterial({ color: 0x7a1010 });
const redMat = new THREE.MeshBasicMaterial({ color: 0xff2222 }), blueMat = new THREE.MeshBasicMaterial({ color: 0x2255ff }), partyMat = [new THREE.MeshBasicMaterial({ color: 0xff40d0 }), new THREE.MeshBasicMaterial({ color: 0x30e0ff })], OJOL = 0x128a3c;      // party: the rings of light on the sound truck; ojol: a rider's green jacket
const fireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.8, 0.3) });
const WHEEL = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12); WHEEL.rotateZ(Math.PI / 2);
const PROF = {
  sedan: { hoodF: 0.72, belt: 0.93, deck: 0.9, roof: 1.43, f0: 0.78, f1: 0.2, r1: -1.0, r0: -1.6 },
  sport: { hoodF: 0.58, belt: 0.78, deck: 0.82, roof: 1.15, f0: 0.55, f1: -0.1, r1: -0.85, r0: -1.75 },
  angkot: { hoodF: 0.98, belt: 1.02, deck: 1.02, roof: 1.86, f0: 1.78, f1: 1.38, r1: -1.98, r0: -2.08 },
};
PROF.taksi = PROF.polisi = PROF.sedan; PROF.ambulans = PROF.angkot;
const nonIdx = g => g.index ? g.toNonIndexed() : g;
const mg = list => mergeGeometries(list.map(nonIdx));
const boxG = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
function extrude(shape, width, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(width - 2 * bevel) / 2); g.rotateY(-Math.PI / 2); return g;
}
const carGeo = {};
const kitMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
const wheelGeos = {};
function wheelGeo(r, style) {
  const key = style + r; if (wheelGeos[key]) return wheelGeos[key];
  const acc = [], add = (g, col) => acc.push(colorize(nonIdx(g), C(col)));
  const disc = (rad, w, col) => { const g = new THREE.CylinderGeometry(rad, rad, w, 18); g.rotateZ(Math.PI / 2); add(g, col); };
  const bars = (n, len, w, th, col) => { for (let k = 0; k < n; k++) { const g = new THREE.BoxGeometry(w, th, len); g.rotateX(k * Math.PI / n); add(g, col); } };
  const ring = (rad, tube, col) => { const g = new THREE.TorusGeometry(rad - tube, tube, 6, 22); g.rotateY(Math.PI / 2); add(g, col); };
  if (style === 'car') { disc(r, 0.26, '#111214'); disc(r * 0.62, 0.28, '#3a3d44'); bars(5, r * 1.2, 0.3, 0.06, '#c9cdd4'); }
  else if (style === 'moto') { disc(r, 0.13, '#111214'); disc(r * 0.6, 0.15, '#3a3d44'); bars(3, r * 1.15, 0.16, 0.05, '#c9cdd4'); }
  else if (style === 'wood') { ring(r, 0.055, '#5a3d24'); disc(0.11, 0.22, '#3d2817'); bars(4, r * 1.9, 0.05, 0.05, '#7a5433'); }
  else { ring(r, 0.035, '#151515'); disc(0.05, 0.1, '#999999'); bars(4, r * 1.9, 0.015, 0.015, '#b8b8b8'); }
  return (wheelGeos[key] = mergeGeometries(acc));
}
function buildCarGeo(s) {
  const Lh = s.l / 2, w = s.w, y0 = 0.3, ar = 0.44, xw = s.l * 0.31, p = PROF[s.key], sh = new THREE.Shape();
  sh.moveTo(-Lh + 0.12, y0); sh.lineTo(-xw - ar, y0); sh.absarc(-xw, y0, ar, Math.PI, 0, true); sh.lineTo(xw - ar, y0); sh.absarc(xw, y0, ar, Math.PI, 0, true);
  sh.lineTo(Lh - 0.12, y0); sh.lineTo(Lh, y0 + 0.14); sh.lineTo(Lh, p.hoodF); sh.lineTo(Lh - 0.3, p.hoodF + 0.07); sh.lineTo(p.f0, p.belt); sh.lineTo(p.r0, p.belt);
  sh.lineTo(-Lh + 0.18, p.deck); sh.lineTo(-Lh, p.deck - 0.09); sh.lineTo(-Lh, y0 + 0.14); sh.closePath();
  const cab = new THREE.Shape(); cab.moveTo(p.r0, p.belt - 0.03); cab.lineTo(p.f0, p.belt - 0.03); cab.lineTo(p.f1, p.roof); cab.lineTo(p.r1, p.roof); cab.closePath();
  const midZ = (p.f1 + p.r1) / 2, body = [extrude(sh, w, 0.07), boxG(w * 0.8, 0.07, p.f1 - p.r1 + 0.1, 0, p.roof + 0.045, midZ), boxG(w * 0.875, p.roof - p.belt, 0.1, 0, (p.roof + p.belt) / 2, midZ)];
  for (const sx of [-1, 1]) body.push(boxG(0.14, 0.1, 0.2, sx * (w / 2 + 0.07), p.belt + 0.08, p.f0 - 0.2));
  if (s.key === 'sport') { body.push(boxG(w * 0.92, 0.05, 0.36, 0, p.deck + 0.24, -Lh + 0.25)); for (const sx of [-1, 1]) body.push(boxG(0.07, 0.2, 0.1, sx * w * 0.36, p.deck + 0.12, -Lh + 0.25)); }
  const dark = [boxG(w * 0.84, 0.34, s.l * 0.92, 0, 0.42, 0), boxG(w * 0.72, 0.16, 0.08, 0, y0 + 0.2, Lh + 0.05), boxG(w * 0.9, 0.1, 0.1, 0, y0 + 0.1, -Lh - 0.04)];
  const head = [], tail = [], wheels = [];
  for (const sx of [-1, 1]) {
    head.push(boxG(0.44, 0.13, 0.1, sx * w * 0.31, p.hoodF - 0.1, Lh + 0.045)); tail.push(boxG(0.46, 0.11, 0.1, sx * w * 0.31, p.deck - 0.22, -Lh - 0.045));
    wheels.push([sx * (w / 2 - 0.1), xw, 0.37, 1, 'car'], [sx * (w / 2 - 0.1), -xw, 0.37, 0, 'car']);
  }
  const door = boxG(0.05, p.belt - 0.5, 1.05, 0, (p.belt + 0.5) / 2, -0.525);
  return { body: mg(body), glass: extrude(cab, w * 0.86, 0.05), dark: mg(dark), rim: boxG(w * 0.5, 0.05, 0.05, 0, p.hoodF - 0.04, Lh + 0.06), head: mg(head), tail: mg(tail), top: p.roof, wheels, door, doorZ: p.f0 - 0.25 };
}

/* traditional vehicles: built from coloured primitives merged into one or two meshes per vehicle */
function makeKit() {
  const lists = { paint: [], fixed: [], rider: [] }, wheels = [], legs = [];
  const put = (g, col, x, y, z, rx, ry, rz) => {
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)));
    g.translate(x, y, z); lists[K.to].push(colorize(nonIdx(g), C(col))); return K;
  };
  const K = {
    to: 'fixed', lists, wheels, legs,
    b: (w, h, d, x, y, z, col, rx, ry, rz) => put(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz),
    p: (w, h, d, x, y, z, col, rx, ry, rz) => { const g = CAP.clone(); g.scale(w, h, d); return put(g, col, x, y, z, rx, ry, rz); },
    s: (w, h, d, x, y, z, col) => { const g = SPH.clone(); g.scale(w, h, d); return put(g, col, x, y, z); },
    c: (r, h, x, y, z, col, rTop) => put(new THREE.CylinderGeometry(rTop === undefined ? r : rTop, r, h, 14), col, x, y, z),
    wheel: (x, z, r, steer, style) => { wheels.push([x, z, r, steer, style]); return K; },
    leg: (x, y, z, len, th, col) => { legs.push([x, y, z, len, th, col]); return K; },
  };
  return K;
}
function buildTrad(key) {
  const K = makeKit(), W = '#ffffff', wood = '#7a5433', dk = '#2a2a2a', HP = Math.PI / 2;
  const person = (x, y, z, shirt, hat) => {
    const t = K.to; K.to = 'rider';
    K.p(0.44, 0.62, 0.28, x, y + 0.45, z, shirt).s(0.3, 0.33, 0.3, x, y + 0.95, z, '#c68642')
      .p(0.17, 0.55, 0.19, x - 0.12, y + 0.14, z + 0.25, '#2b2d42', HP).p(0.17, 0.55, 0.19, x + 0.12, y + 0.14, z + 0.25, '#2b2d42', HP)
      .p(0.11, 0.5, 0.12, x - 0.27, y + 0.5, z + 0.2, '#c68642', 1.2).p(0.11, 0.5, 0.12, x + 0.27, y + 0.5, z + 0.2, '#c68642', 1.2);
    if (hat === 'caping') K.c(0.42, 0.22, x, y + 1.19, z, '#d9c07a', 0.01); else if (hat === 'blangkon') K.b(0.31, 0.13, 0.33, x, y + 1.13, z, '#3d2817'); else K.s(0.34, 0.3, 0.36, x, y + 1.0, z, '#b3262e');
    K.to = t;
  };
  const horse = z => {
    const br = '#6b4226';
    K.p(0.5, 1.55, 0.58, 0, 1.28, z, br, HP).p(0.27, 0.8, 0.32, 0, 1.72, z + 0.72, br, 0.75).p(0.2, 0.58, 0.25, 0, 2.02, z + 1.12, br, 1.45)
      .b(0.05, 0.5, 0.45, 0, 1.95, z + 0.6, '#1d120a', 0.75).p(0.1, 0.65, 0.1, 0, 1.15, z - 0.85, '#1d120a', -0.35)
      .b(0.06, 0.12, 0.06, 0.08, 2.28, z + 0.95, br).b(0.06, 0.12, 0.06, -0.08, 2.28, z + 0.95, br);
    for (const sx of [-1, 1]) K.leg(sx * 0.17, 1.12, z + 0.55, 1.12, 0.13, 0x6b4226).leg(sx * 0.17, 1.12, z - 0.55, 1.12, 0.13, 0x6b4226);
  };
  const ox = z => {
    const cr = '#d8d2c4';
    K.p(0.72, 1.75, 0.8, 0, 1.22, z, cr, HP).s(0.42, 0.34, 0.5, 0, 1.72, z + 0.5, cr).p(0.36, 0.7, 0.4, 0, 1.32, z + 1.1, cr, 1.25)
      .b(0.05, 0.05, 0.3, 0.17, 1.62, z + 1.25, '#3a3a3a', -0.6).b(0.05, 0.05, 0.3, -0.17, 1.62, z + 1.25, '#3a3a3a', -0.6).p(0.06, 0.7, 0.06, 0, 1.1, z - 0.95, '#4a4038', -0.2);
    for (const sx of [-1, 1]) K.leg(sx * 0.24, 0.98, z + 0.6, 0.98, 0.17, 0xd8d2c4).leg(sx * 0.24, 0.98, z - 0.6, 0.98, 0.17, 0xd8d2c4);
  };
  if (key === 'becak') {
    K.to = 'paint'; K.b(0.95, 0.5, 0.95, 0, 0.78, 0.72, W).b(0.95, 0.65, 0.1, 0, 1.25, 0.28, W).b(1.05, 0.06, 1.15, 0, 1.9, 0.62, W);
    K.to = 'fixed'; K.b(0.85, 0.12, 0.55, 0, 1.06, 0.72, '#b3262e').b(0.8, 0.06, 0.45, 0, 0.52, 1.38, '#5a4632').b(0.06, 0.06, 1.5, 0, 0.72, -0.45, dk).b(0.05, 0.45, 0.05, 0, 0.9, -0.7, dk)
      .b(0.22, 0.08, 0.3, 0, 1.14, -0.7, '#1a1a1a').b(0.9, 0.05, 0.05, 0, 1.3, 0.2, '#888888');
    for (const sx of [-1, 1]) K.b(0.04, 0.75, 0.04, sx * 0.47, 1.52, 0.22, '#333333').b(0.03, 0.82, 0.03, sx * 0.47, 1.49, 1.15, '#333333');
    K.wheel(0.52, 0.72, 0.38, 1, 'spoke').wheel(-0.52, 0.72, 0.38, 1, 'spoke').wheel(0, -1.1, 0.38, 0, 'spoke'); person(0, 1.18, -0.7, '#5a7d4a', 'caping');
  } else if (key === 'onthel') {
    K.to = 'paint'; K.b(0.04, 0.04, 0.95, 0, 0.9, 0.02, W).b(0.04, 0.04, 0.9, 0, 0.64, 0.05, W, 0.6).b(0.04, 0.72, 0.04, 0, 0.66, -0.36, W, -0.2).b(0.04, 0.85, 0.04, 0, 0.72, 0.5, W, -0.2);
    K.to = 'fixed'; K.b(0.2, 0.07, 0.3, 0, 1.03, -0.4, '#3d2817').b(0.56, 0.04, 0.04, 0, 1.12, 0.44, '#999999').b(0.2, 0.04, 0.42, 0, 0.76, -0.72, '#333333').s(0.1, 0.1, 0.1, 0, 1.0, 0.56, '#fff3c0');
    K.wheel(0, 0.55, 0.36, 1, 'spoke').wheel(0, -0.55, 0.36, 0, 'spoke'); person(0, 1.0, -0.4, '#f2f2f2', 'blangkon');
  } else if (key === 'delman') {
    K.to = 'paint'; K.b(1.3, 0.42, 1.55, 0, 1.08, -1.0, W).b(1.55, 0.07, 1.9, 0, 2.42, -1.0, W).b(1.3, 0.5, 0.08, 0, 1.5, -1.75, W);
    K.to = 'fixed'; K.b(1.2, 0.1, 0.5, 0, 1.36, -0.72, '#8a1c1c').b(1.2, 0.1, 0.5, 0, 1.36, -1.4, '#8a1c1c').b(1.56, 0.14, 0.04, 0, 2.33, -0.05, '#e8b923').b(1.56, 0.14, 0.04, 0, 2.33, -1.95, '#e8b923').b(1.0, 0.06, 0.3, 0, 0.75, -0.12, wood);
    for (const sx of [-1, 1]) K.b(0.05, 1.1, 0.05, sx * 0.62, 1.85, -0.2, dk).b(0.05, 1.1, 0.05, sx * 0.62, 1.85, -1.8, dk).b(0.05, 0.05, 2.5, sx * 0.42, 1.05, 0.55, wood);
    K.wheel(0.78, -1.0, 0.62, 0, 'wood').wheel(-0.78, -1.0, 0.62, 0, 'wood'); horse(1.45); person(0.3, 1.42, -0.62, '#f2f2f2', 'blangkon');
  } else if (key === 'pedati') {
    K.b(1.45, 0.14, 2.7, 0, 1.1, -1.2, wood).b(1.0, 0.06, 2.6, 0.4, 2.05, -1.2, '#c9ad6a', 0, 0, -0.62).b(1.0, 0.06, 2.6, -0.4, 2.05, -1.2, '#c9ad6a', 0, 0, 0.62)
      .b(0.09, 0.09, 3.0, 0, 1.08, 1.2, wood).b(1.0, 0.09, 0.09, 0, 1.62, 2.2, wood).s(0.6, 0.4, 0.8, 0.25, 1.4, -1.7, '#cdbb8f').s(0.6, 0.4, 0.8, -0.3, 1.4, -1.1, '#bfae85');
    for (const sx of [-1, 1]) K.b(0.06, 0.4, 2.7, sx * 0.7, 1.36, -1.2, '#6a4728').b(0.06, 0.75, 0.06, sx * 0.68, 1.65, -0.1, '#6a4728').b(0.06, 0.75, 0.06, sx * 0.68, 1.65, -2.3, '#6a4728');
    K.wheel(0.92, -1.2, 0.82, 0, 'wood').wheel(-0.92, -1.2, 0.82, 0, 'wood'); ox(1.75); person(0, 1.18, -0.1, '#5a7d4a', 'caping');
  } else if (key === 'bemo') {
    K.to = 'paint'; K.b(1.36, 0.62, 2.5, 0, 0.72, -0.15, W).s(1.3, 0.62, 0.9, 0, 0.74, 1.05, W).b(1.3, 0.06, 2.45, 0, 1.7, -0.2, W).b(1.3, 0.62, 0.07, 0, 1.38, -1.4, W);
    for (const sx of [-1, 1]) for (const z of [1.0, 0.1, -0.65]) K.b(0.07, 0.62, 0.07, sx * 0.62, 1.38, z, W);
    K.to = 'fixed'; K.b(1.22, 0.56, 2.3, 0, 1.36, -0.2, '#101820').s(0.22, 0.22, 0.12, 0, 0.86, 1.48, '#fff3c0').b(1.0, 0.1, 0.1, 0, 0.48, 1.42, dk);
    K.wheel(0, 1.1, 0.3, 1, 'moto').wheel(0.62, -0.95, 0.3, 0, 'moto').wheel(-0.62, -0.95, 0.3, 0, 'moto');
  } else if (key === 'perahu') {      // long-tail fishing boat with bamboo outriggers
    K.to = 'paint'; K.b(1.3, 0.6, 5.0, 0, 0.3, 0, W).b(0.95, 0.56, 0.9, 0, 0.36, 2.9, W).b(0.55, 0.5, 0.8, 0, 0.5, 3.7, W).b(0.25, 0.5, 0.5, 0, 0.7, 4.25, W).b(1.0, 0.55, 0.7, 0, 0.34, -2.8, W);
    K.to = 'fixed'; K.b(1.06, 0.08, 4.7, 0, 0.6, 0, '#5a4630').b(1.25, 0.08, 0.3, 0, 0.66, 1.2, '#7a5433').b(1.25, 0.08, 0.3, 0, 0.66, -0.4, '#7a5433').b(0.4, 0.42, 0.55, 0, 0.9, -2.8, '#3a3a3a').b(0.06, 0.06, 2.6, 0, 0.55, -4.3, '#9aa0a6', 0.12);
    for (const sx of [-1, 1]) K.p(0.14, 5.2, 0.14, sx * 1.7, 0.22, 0.2, '#d9c07a', HP); for (const z of [1.7, -1.3]) K.b(3.5, 0.07, 0.1, 0, 0.68, z, '#d9c07a');
    person(0, 0.6, -1.9, '#1e6fd9', 'caping');
  } else if (key === 'heli') {
    K.to = 'paint'; K.s(2.0, 2.0, 3.4, 0, 1.55, 0.5, W).b(0.42, 0.42, 3.8, 0, 1.85, -2.7, W).b(0.12, 1.4, 0.8, 0, 2.4, -4.4, W).b(1.3, 0.1, 0.5, 0, 2.0, -4.3, W).b(1.1, 0.5, 1.4, 0, 2.55, 0.3, W);
    K.to = 'fixed'; K.s(1.75, 1.35, 1.7, 0, 1.68, 1.45, '#101820').c(0.09, 0.5, 0, 3.0, 0.3, dk).c(0.5, 0.06, 0.22, 2.4, -4.4, '#3a3a3a');
    for (const sx of [-1, 1]) K.b(0.1, 0.1, 3.4, sx * 0.95, 0.08, 0.5, dk).b(0.07, 0.75, 0.07, sx * 0.85, 0.45, 1.3, dk, 0, 0, sx * 0.2).b(0.07, 0.75, 0.07, sx * 0.85, 0.45, -0.3, dk, 0, 0, sx * 0.2);
  } else if (key === 'pesawat') {
    K.to = 'paint'; K.p(1.35, 7.4, 1.35, 0, 1.45, 0, W, HP).b(10.4, 0.14, 1.5, 0, 2.15, 0.7, W).b(3.6, 0.1, 0.95, 0, 1.6, -3.3, W).b(0.12, 1.35, 1.1, 0, 2.2, -3.3, W);
    K.to = 'fixed'; K.b(1.12, 0.5, 1.3, 0, 1.92, 1.35, '#101820').c(0.3, 0.5, 0, 1.45, 3.75, '#9aa0a6', 0.12);
    for (const sx of [-1, 1]) K.b(0.07, 1.0, 0.07, sx * 0.85, 0.85, 0.9, dk, 0, 0, sx * 0.5).b(0.06, 0.95, 0.06, sx * 1.6, 1.75, 0.7, '#9aa0a6', 0, 0, sx * 0.9);
    K.wheel(1.1, 0.9, 0.32, 0, 'car').wheel(-1.1, 0.9, 0.32, 0, 'car').wheel(0, -3.2, 0.18, 1, 'moto');
  } else if (key === 'truk') {
    K.to = 'paint'; K.b(2.2, 1.55, 1.7, 0, 1.6, 2.55, W).b(2.1, 0.5, 0.5, 0, 0.95, 3.3, W);
    K.to = 'fixed'; K.b(1.9, 0.3, 7.0, 0, 0.78, 0, dk).b(2.25, 0.12, 5.0, 0, 0.98, -1.0, '#4a3a2a').b(2.0, 0.62, 0.06, 0, 1.95, 3.41, '#101820').b(2.2, 0.16, 0.2, 0, 0.6, 3.6, '#3a3a3a')
      .s(0.26, 0.22, 0.1, 0.75, 1.0, 3.56, '#fff3c0').s(0.26, 0.22, 0.1, -0.75, 1.0, 3.56, '#fff3c0').b(0.3, 0.14, 0.06, 0.8, 0.95, -3.52, '#b01818').b(0.3, 0.14, 0.06, -0.8, 0.95, -3.52, '#b01818');
    for (const [x, y] of [[-0.66, 1.37], [0, 1.37], [0.66, 1.37], [-0.33, 1.94], [0.33, 1.94]]) K.p(0.64, 4.7, 0.64, x, y, -1.0, x ? '#8b5e3c' : '#7a5231', HP);
    for (const sx of [-1, 1]) for (const z of [1.2, -1.0, -3.2]) K.b(0.09, 1.35, 0.09, sx * 1.08, 1.7, z, '#3a3a3a');
    for (const sx of [-1, 1]) K.wheel(sx * 1.0, 2.5, 0.5, 1, 'car').wheel(sx * 1.0, -1.7, 0.5, 0, 'car').wheel(sx * 1.0, -2.85, 0.5, 0, 'car');
  } else if (key === 'pikap' || key === 'damkar' || key === 'horeg') {
    const small = key === 'pikap', w = small ? 1.6 : 2.15, f = small ? 1.3 : 2.35, r = small ? 0.29 : 0.42, t = small ? -0.75 : -0.95, d = small ? 2.5 : 4.3;
    K.to = 'paint'; K.b(w, small ? 1.25 : 1.5, small ? 1.45 : 1.5, 0, small ? 1.1 : 1.4, f, W); if (!small) K.b(w, key === 'damkar' ? 1.5 : 0.4, d, 0, key === 'damkar' ? 1.6 : 0.95, t, W);
    K.to = 'fixed'; K.b(w * 0.8, 0.2, d + 1.6, 0, r + 0.18, 0, dk).b(w * 0.86, small ? 0.5 : 0.6, 0.06, 0, small ? 1.4 : 1.75, f + (small ? 0.73 : 0.76), '#101820'); for (const sx of [-1, 1]) K.s(0.24, 0.2, 0.1, sx * w * 0.36, small ? 0.75 : 0.95, f + (small ? 0.73 : 0.77), '#fff3c0').b(0.24, 0.13, 0.06, sx * w * 0.4, 0.8, t - d / 2 - 0.03, '#b01818');
    if (small) { K.b(w, 0.06, d, 0, 0.72, t, '#e8e8e4').b(w, 0.4, 0.05, 0, 0.92, t - d / 2, '#e8e8e4'); for (const sx of [-1, 1]) K.b(0.05, 0.4, d, sx * w / 2, 0.92, t, '#e8e8e4'); }
    if (key === 'damkar') { for (const sx of [-1, 1]) K.b(0.03, 0.28, d, sx * (w / 2 + 0.01), 1.5, t, '#f4f4f0').b(0.08, 0.08, d * 0.9, sx * 0.4, 2.45, t, '#c9ced4'); K.b(0.5, 0.14, 0.3, 0, 2.25, f, '#2255ff'); }
    if (key === 'horeg') for (let y = 0; y < 3; y++) for (let x = -1; x < 2; x++) { K.b(0.68, 0.92, d * 0.8, x * 0.71, 1.65 + y * 0.95, t, y % 2 ? '#1c1c1f' : '#26262b'); for (const sz of [-1, 1]) K.p(0.56, 0.06, 0.56, x * 0.71, 1.65 + y * 0.95, t + sz * d * 0.41, x ? '#c9a227' : '#7a4fd0', HP); }
    for (const sx of [-1, 1]) K.wheel(sx * (w / 2 - 0.12), f - (small ? 0.15 : 0.1), r, 1, 'car').wheel(sx * (w / 2 - 0.12), small ? -1.1 : -1.5, r, 0, 'car');
  } else if (key === 'bus') {
    K.to = 'paint'; K.b(2.5, 1.35, 12, 0, 1.1, 0, W).b(2.5, 0.5, 12, 0, 3.25, 0, W); K.to = 'fixed'; K.b(2.46, 1.2, 11.9, 0, 2.4, 0, '#14181e').b(2.53, 0.14, 11.6, 0, 1.72, 0, '#f4f4f0').b(2.2, 0.2, 11, 0, 0.45, 0, dk); for (const sx of [-1, 1]) K.s(0.3, 0.24, 0.1, sx * 0.9, 0.95, 6.0, '#fff3c0').b(0.24, 0.6, 0.06, sx * 1.05, 1.2, -6.02, '#b01818').wheel(sx * 1.08, 3.26, 0.48, 1, 'car').wheel(sx * 1.08, -2.68, 0.48, 0, 'car');
  } else {   // bentor
    K.to = 'paint'; K.b(1.2, 0.5, 1.15, 0, 0.72, 0.95, W).b(1.2, 0.6, 0.08, 0, 1.22, 0.42, W).b(1.28, 0.06, 2.0, 0, 1.85, 0.45, W).p(0.38, 1.0, 0.4, 0, 0.72, -0.85, W, HP);
    K.to = 'fixed'; K.b(1.05, 0.12, 0.6, 0, 1.02, 0.95, '#1f4e79').b(0.34, 0.12, 0.7, 0, 0.98, -0.95, '#1c1c1f').b(0.75, 0.05, 0.05, 0, 1.25, -0.25, '#333333').b(0.06, 0.6, 0.06, 0, 0.95, -0.3, '#333333');
    for (const sx of [-1, 1]) K.b(0.04, 0.8, 0.04, sx * 0.56, 1.45, 1.45, '#333333').b(0.04, 0.8, 0.04, sx * 0.56, 1.45, 0.42, '#333333');
    K.wheel(0.56, 0.95, 0.3, 1, 'moto').wheel(-0.56, 0.95, 0.3, 1, 'moto').wheel(0, -1.25, 0.33, 0, 'moto'); person(0, 1.0, -0.95, '#f4b942', 'helm');
  }
  // centre the model on its own length so the collision box matches what you see
  let zMin = 1e9, zMax = -1e9;
  for (const g of [...K.lists.paint, ...K.lists.fixed]) { g.computeBoundingBox(); zMin = Math.min(zMin, g.boundingBox.min.z); zMax = Math.max(zMax, g.boundingBox.max.z); }
  for (const l of K.legs) { zMin = Math.min(zMin, l[2] - 0.1); zMax = Math.max(zMax, l[2] + 0.1); }
  const zc = (zMin + zMax) / 2, sp = SPECS[key];
  for (const k in K.lists) for (const g of K.lists[k]) g.translate(0, 0, -zc);
  K.wheels.forEach(w => { w[1] -= zc; }); K.legs.forEach(l => { l[2] -= zc; });
  sp.l = zMax - zMin; if (!sp.bike) reach(sp);
  const m = list => list.length ? mergeGeometries(list) : null;
  return { paint: m(K.lists.paint), fixed: m(K.lists.fixed), rider: m(K.lists.rider), wheels: K.wheels, legs: K.legs, zc };
}
const tradLib = {};
function addWheels(c, list) {
  c.wheels = [];
  for (const [x, z, r, steer, style] of list) {
    const m = new THREE.Mesh(wheelGeo(r, style), kitMat); m.rotation.order = 'YXZ'; m.position.set(x, r, z); m.castShadow = true;
    m.userData.r = r; m.userData.steer = steer; m.name = 'wheel_' + (z > 0 ? 'f' : 'r') + (x > 0 ? 'l' : x < 0 ? 'r' : ''); c.g.add(m); c.wheels.push(m);
  }
}
let vehicles = null;      // the detailed vehicles, once their files are in
function makeCarMesh(c, plain) {
  const s = c.spec, g = new THREE.Group(), ch = new THREE.Group(); g.rotation.order = 'YXZ'; g.add(ch); c.g = g; c.chassis = ch; ch.name = 'chassis';
  const add = (geo, mat, shadow = true, name = '') => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.name = name; ch.add(m); return m; };
  c.paint = []; c.door = null; c.legs = null; c.rider = null; c.body = null;
  if (s.row) c.wheels = [];
  else if (s.trad) {
    const T = tradLib[s.key] || (tradLib[s.key] = buildTrad(s.key));
    if (T.paint) { c.body = add(T.paint, bodyMat(c.color), true, 'body'); c.paint.push(c.body); }
    add(T.fixed, kitMat, true, 'frame');
    if (T.rider) c.rider = add(T.rider, kitMat, true, 'rider');
    if (T.legs.length) c.legs = T.legs.map(([x, y, z, len, th, col]) => { const l = new THREE.Group(); l.position.set(x, y, z); part(l, L(col), th, len, th, 0, -len / 2, 0, CAP); part(l, L(0x2a2420), th * 1.05, 0.1, th * 1.05, 0, -len + 0.05, 0, CYL); ch.add(l); return l; });
    addWheels(c, T.wheels);
    if (s.air) {      // main rotor / propeller: the one part that keeps turning
      const r = new THREE.Group(), bm = L(0x1c1c1f); c.rotor = r; ch.add(r);
      if (s.air === 'heli') { r.position.set(0, 3.28, 0.3 - T.zc); part(r, bm, 9.6, 0.05, 0.3, 0, 0, 0); part(r, bm, 0.3, 0.05, 9.6, 0, 0, 0); }
      else { r.position.set(0, 1.45, 3.98 - T.zc); part(r, bm, 2.3, 0.2, 0.05, 0, 0, 0); part(r, bm, 0.2, 2.3, 0.05, 0, 0, 0); }
    }
  } else if (s.bike) {
    c.body = part(ch, bodyMat(c.color), 0.4, 0.4, 1.2, 0, 0.72, -0.1, CAP); c.body.name = 'body';
    const fr = part(ch, bodyMat(c.color), 0.36, 0.62, 0.16, 0, 0.9, 0.55, CAP); c.paint.push(c.body, fr);
    part(ch, L(0x1c1c1f), 0.34, 0.14, 0.75, 0, 0.98, -0.32, CAP);
    part(ch, L(0x222222), 0.72, 0.05, 0.05, 0, 1.22, 0.55);
    part(ch, headMat, 0.2, 0.16, 0.08, 0, 1.08, 0.64, SPH); part(ch, tailMat, 0.18, 0.1, 0.06, 0, 0.82, -0.72);
    part(ch, rimMat, 0.07, 0.07, 0.6, 0.2, 0.42, -0.5, CYL).rotation.x = Math.PI / 2;
    addWheels(c, [[0, 0.72, 0.33, 1, 'moto'], [0, -0.68, 0.33, 0, 'moto']]);
    const r = new THREE.Group(); r.name = 'rider'; ch.add(r); c.rider = r;
    const sk = L(0xc68642), pn = L(0x2b2d42);
    part(r, L(mpick(SHIRT)), 0.44, 0.62, 0.28, 0, 1.45, -0.22, CAP); part(r, bodyMat(mpick([0x111111, 0xd7263d, 0xffffff, 0x1e6fd9])), 0.34, 0.34, 0.36, 0, 1.94, -0.18, SPH);
    part(r, glassMat, 0.26, 0.14, 0.1, 0, 1.94, -0.03);
    part(r, pn, 0.17, 0.6, 0.19, -0.2, 1.06, 0.0, CAP).rotation.x = Math.PI / 2; part(r, pn, 0.17, 0.6, 0.19, 0.2, 1.06, 0.0, CAP).rotation.x = Math.PI / 2;
    part(r, sk, 0.1, 0.55, 0.1, -0.27, 1.42, 0.2, CAP).rotation.x = Math.PI / 2.4; part(r, sk, 0.1, 0.55, 0.1, 0.27, 1.42, 0.2, CAP).rotation.x = Math.PI / 2.4;
  } else {
    const G = carGeo[s.key] || (carGeo[s.key] = buildCarGeo(s));
    c.body = add(G.body, bodyMat(c.color), true, 'body'); add(G.glass, glassMat, true, 'glass'); add(G.dark, tyreMat, true, 'underbody'); add(G.rim, rimMat, false, 'trim'); add(G.head, headMat, false, 'headlights'); add(G.tail, tailMat, false, 'taillights');
    const dp = new THREE.Group(); dp.name = 'door_r'; dp.position.set(-(s.w / 2 + 0.04), 0, G.doorZ); const dm = new THREE.Mesh(G.door, bodyMat(c.color)); dm.name = 'door_panel'; dp.add(dm); ch.add(dp);
    c.door = dp; c.paint.push(c.body, dm);
    if (s.key === 'polisi') {
      part(ch, bodyMat(0x1e4fa8), s.w + 0.16, 0.18, s.l * 0.3, 0, 0.66, -1.2);
      part(ch, redMat, 0.45, 0.13, 0.28, -0.32, G.top + 0.15, -0.35); part(ch, blueMat, 0.45, 0.13, 0.28, 0.32, G.top + 0.15, -0.35);
    } else if (s.key === 'ambulans') {
      part(ch, bodyMat(0xd7263d), s.w + 0.16, 0.2, s.l * 0.62, 0, 0.74, -0.5); part(ch, bodyMat(0xd7263d), 0.9, 0.04, 0.26, 0, G.top + 0.03, -1.1); part(ch, bodyMat(0xd7263d), 0.26, 0.05, 0.9, 0, G.top + 0.04, -1.1);
      part(ch, redMat, 0.45, 0.14, 0.28, -0.32, G.top + 0.15, 0.45); part(ch, blueMat, 0.45, 0.14, 0.28, 0.32, G.top + 0.15, 0.45);
    } else if (s.key === 'taksi') part(ch, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2, 0.9) }), 0.6, 0.18, 0.25, 0, G.top + 0.17, -0.3);
    else if (s.key === 'angkot') part(ch, bodyMat(0xf5f5f5), s.w + 0.16, 0.14, s.l * 0.3, 0, 0.72, -1.2);
    addWheels(c, G.wheels);
  }
  c.fire = part(ch, fireMat, 0.6, 0.6, 0.6, 0, 1.1, s.bike || s.trad ? 0 : s.l * 0.3, SPH); c.fire.visible = false; c.fire.castShadow = false; c.fire.name = 'fx';
  g.traverse(m => { if (m.isMesh) m.userData.mat = m.material; });
  scene.add(g);
  if (plain) return; if (modelLib[s.key]) applyModel(c); else vehicles?.apply(c);
}
function setPaint(c, hex) {
  c.color = hex;
  for (const m of c.paint) {
    if (c.lib) { const base = m.userData.mat0 || (m.userData.mat0 = m.material), k = base.uuid + hex; m.material = c.lib.paints[k] || (c.lib.paints[k] = Object.assign(base.clone(), { name: base.name })); m.material.color.setHex(hex); }
    else m.material = c.coach ? vehicles.paint(hex) : bodyMat(hex);
    m.userData.mat = m.material;
  }
}

/* glTF pipeline: any vehicle type can be replaced by a .glb with named parts (see models/README.md) */
const gltfLoader = new GLTFLoader(), modelLib = {};
function registerModel(key, gltf) {
  const s = SPECS[key]; if (!s) return false;
  gltf.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltf.scene), size = box.getSize(new THREE.Vector3());
  if (!(size.z > 0.01)) return false;
  const k = s.l / size.z;
  modelLib[key] = { scene: gltf.scene, k, off: new THREE.Vector3(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k), paints: {} };
  for (const c of cars) if (c.spec.key === key) applyModel(c);
  banner('', '3D model loaded: ' + s.name, '#9fe8ff', 2.5);
  return true;
}
function applyModel(c) {
  const lib = modelLib[c.spec.key]; if (!lib) return;
  const fire = c.fire, wreck = c.mode === 'wreck', riderOn = c.rider ? c.rider.visible : false;
  for (const m of [...c.g.children]) c.g.remove(m);
  const ch = new THREE.Group(); c.g.add(ch); c.chassis = ch; ch.add(fire);
  const root = lib.scene.clone(true); root.scale.setScalar(lib.k); root.position.copy(lib.off); ch.add(root);
  c.lib = lib; c.coach = null; c.wheels = []; c.door = null; c.legs = null; c.rider = null; c.paint = []; c.body = null;
  root.traverse(o => {
    const n = o.name.toLowerCase();
    if (/^wheel/.test(n)) { o.userData.q0 = o.quaternion.clone(); o.userData.steer = /^wheel_?f/.test(n) ? 1 : 0; c.wheels.push(o); }
    else if (!c.door && /^door/.test(n)) { o.userData.q0 = o.quaternion.clone(); c.door = o; }
    else if (/^(rider|driver)/.test(n)) c.rider = o;
    if (o.isMesh) { o.castShadow = true; o.userData.mat = o.material; if (/paint/i.test(o.material.name || '')) c.paint.push(o); }
  });
  const y = c.g.rotation.y; c.g.rotation.y = 0; c.g.updateMatrixWorld(true);
  for (const w of c.wheels) { const b = new THREE.Box3().setFromObject(w); w.userData.r = Math.max(0.12, (b.max.y - b.min.y) / 2); }
  c.g.rotation.y = y;
  setPaint(c, c.color); if (c.rider) c.rider.visible = riderOn;
  if (wreck) c.g.traverse(m => { if (m.isMesh && m !== fire) m.material = charMat; });
}
function exportModel(key) {      // the built-in model as a .glb template with the expected part names
  if (!SPECS[key]) return Promise.reject(new Error('no built-in ' + key)); const c = { spec: SPECS[key], color: 0xd7263d }; makeCarMesh(c, true); scene.remove(c.g);
  const g = c.g.clone(true); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true; g.traverse(o => { if (o.name === 'fx') o.visible = false; if (o.name === 'rider') o.visible = true; });
  return new Promise((res, rej) => new GLTFExporter().parse(g, res, rej, { binary: true }));
}
function loadModelBuffer(key, buf) { return new Promise((res, rej) => gltfLoader.parse(buf, '', g => res(registerModel(key, g)), rej)); }
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault();
  for (const f of e.dataTransfer.files) {
    const key = f.name.replace(/\.glb$/i, '').toLowerCase();
    if (!/\.glb$/i.test(f.name) || !SPECS[key]) { banner('', 'Name the file after a vehicle, for example sedan.glb or becak.glb', '#fff', 3.5); continue; }
    f.arrayBuffer().then(b => loadModelBuffer(key, b)).catch(() => banner('', 'That model could not be read', '#ff4d6d', 3));
  }
});
if (/^https?:$/.test(location.protocol)) {
  fetch('models/manifest.json').then(r => r.ok ? r.json() : {}).then(m => { for (const k in m) if (SPECS[k] && /^[\w.-]+\.glb$/.test(m[k])) gltfLoader.load('models/' + m[k], g => registerModel(k, g), undefined, () => {}); }).catch(() => {});
}

/* fake suspension, wheel spin, legs and doors */
const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
function spring(c, k, target, stiff, damp, dt) { const v = k + 'V'; c[v] = (c[v] || 0) + ((target - (c[k] || 0)) * stiff - (c[v] || 0) * damp) * dt; c[k] = (c[k] || 0) + c[v] * dt; }
function animateCar(c, dt, d) {
  const s = c.spec;
  if (s.air) {
    const fly = c.mode === 'player' && !state.dead; c.spool = lerp(c.spool || 0, fly ? 1 : 0, Math.min(1, dt * (fly ? 1.5 : 0.5)));
    if (s.air === 'heli') c.rotor.rotation.y += dt * 34 * c.spool; else c.rotor.rotation.z += dt * 40 * c.spool;
    const up = c.ay > surfaceAt(c.x, c.z, c.ay) + 0.1 ? 1 : 0;
    c.chassis.rotation.x = lerp(c.chassis.rotation.x, up * (s.air === 'heli' ? c.vF * 0.007 : -c.vy * 0.045), Math.min(1, dt * 4));
    c.chassis.rotation.z = lerp(c.chassis.rotation.z, up * -c.steer * (s.air === 'heli' ? 0.16 : 0.5), Math.min(1, dt * 4));
    for (const w of c.wheels) w.rotation.x += c.vF * dt / w.userData.r * (up ? 0 : 1);
    if (c.door) { c.doorT = Math.max(0, (c.doorT || 0) - dt); c.door.rotation.y = Math.sin(Math.PI * clamp(1 - c.doorT / 0.75, 0, 1)) * 1.15; }
    if (c.coach) vehicles.animate(c, dt); return;
  }
  c.lean = lerp(c.lean || 0, s.bike && !(c.airT > 0.1) ? -clamp(c.steer * c.vF * 0.02, -0.55, 0.55) : 0, Math.min(1, dt * 9)); c.g.rotation.z = c.lean + (c.roll3 || 0);
  if (d > 150 || dt <= 0) return;
  const acc = clamp((c.vF - (c.pvF === undefined ? c.vF : c.pvF)) / dt, -40, 40); c.pvF = c.vF;
  if (c.thump) { c.bobV = (c.bobV || 0) - Math.min(4.5, c.thump * 0.42); c.pitchV = (c.pitchV || 0) + Math.min(0.9, c.thump * 0.05); c.thump = 0; }
  if (!s.bike) {
    spring(c, 'pitch', c.airT > 0.1 ? 0 : clamp(-acc * 0.0045, -0.07, 0.07), 70, 9, dt);
    spring(c, 'roll', clamp(c.steer * c.vF * 0.005, -0.09, 0.09) + (c.broken ? 0.28 : 0), 60, 8, dt);
    c.bobV = (c.bobV || 0) + (Math.random() - 0.5) * c.speed * 0.012; spring(c, 'bob', c.airT > 0.1 ? 0.09 : 0, 90, 10, dt);
    const q = c.coach ? c.coach.stiff : 1; c.chassis.rotation.x = c.pitch * q; c.chassis.rotation.z = c.roll * q; c.chassis.position.y = clamp(c.bob, -0.17, 0.15) * (c.coach ? 0.5 : 1) * q;
  }
  c.spin = (c.spin || 0) + c.vF * dt;
  for (const w of c.wheels) {
    const a = c.spin / w.userData.r, st = w.userData.steer * c.steer * 0.5;
    if (w.userData.q0) w.quaternion.copy(w.userData.q0).multiply(tmpQ.setFromEuler(tmpE.set(a, st, 0))); else w.rotation.set(a, st, 0);
  }
  if (c.coach) vehicles.animate(c, dt);
  if (c.legs) { const amp = 0.55 * Math.min(1, c.speed / 2.5), ph = c.spin * 2.2; c.legs.forEach((l, k) => { l.rotation.x = Math.sin(ph + (k === 0 || k === 3 ? 0 : Math.PI)) * amp; }); }
  if (c.door) {
    let a = 0; if (c.doorT > 0) { c.doorT -= dt; a = Math.sin(Math.PI * clamp(1 - c.doorT / 0.75, 0, 1)) * 1.15; }
    if (c.door.userData.q0) c.door.quaternion.copy(c.door.userData.q0).multiply(tmpQ.setFromEuler(tmpE.set(0, a, 0))); else c.door.rotation.y = a;
  }
}
function obbHit(c, b) {         // oriented car box against an axis-aligned collider (separating axis test)
  const fx = Math.sin(c.h), fz = Math.cos(c.h), hw = c.spec.w / 2, hl = c.spec.l / 2, afx = Math.abs(fx), afz = Math.abs(fz);
  const ex = (b.maxX - b.minX) / 2, ez = (b.maxZ - b.minZ) / 2, dx = c.x - (b.minX + b.maxX) / 2, dz = c.z - (b.minZ + b.maxZ) / 2;
  const oX = ex + hl * afx + hw * afz - Math.abs(dx); if (oX <= 0) return 0;
  const oZ = ez + hl * afz + hw * afx - Math.abs(dz); if (oZ <= 0) return 0;
  const pf = dx * fx + dz * fz, oF = hl + ex * afx + ez * afz - Math.abs(pf); if (oF <= 0) return 0;
  const pr = dx * fz - dz * fx, oR = hw + ex * afz + ez * afx - Math.abs(pr); if (oR <= 0) return 0;
  const m = Math.min(oX, oZ, oF, oR);
  if (m === oX) { hitOut.nx = Math.sign(dx) || 1; hitOut.nz = 0; } else if (m === oZ) { hitOut.nx = 0; hitOut.nz = Math.sign(dz) || 1; }
  else if (m === oF) { const q = Math.sign(pf) || 1; hitOut.nx = fx * q; hitOut.nz = fz * q; } else { const q = Math.sign(pr) || 1; hitOut.nx = fz * q; hitOut.nz = -fx * q; }
  return m;
}
function obbWorld(c) {
  let impact = 0;
  for (const b of cells[cellIndex(c.x, c.z)]) {
    if (b.h + 0.15 <= c.y + 0.45 || (b.ramp && c.y > 0.2)) continue;      // it is flying or driving over it
    const pen = obbHit(c, b); if (!pen) continue;
    const nx = hitOut.nx, nz = hitOut.nz;
    if (b.lamp !== undefined && c.vx * nx + c.vz * nz < -9 && !c.spec.animal && !c.spec.noEngine && knockLamp(b, c)) { impact = Math.max(impact, 5.5); continue; } c.x += nx * pen; c.z += nz * pen;
    const vn = c.vx * nx + c.vz * nz;
    if (vn < 0) {
      c.vx -= vn * nx * 1.25; c.vz -= vn * nz * 1.25; impact = Math.max(impact, -vn); tip(c, -nx, -nz, -vn * 0.8);
      const fx = Math.sin(c.h), fz = Math.cos(c.h), fn = fx * nx + fz * nz, tx = fx - fn * nx, tz = fz - fn * nz;   // glance along the wall
      if (-vn > 1 && fn < 0) c.h += Math.sign(fz * tx - fx * tz) * Math.min(0.22, -vn * 0.012) * -fn;
    }
  }
  return impact;
}
const cars = [];
function makeCar(type, color, role) {
  const c = { spec: SPECS[type], color, role, mode: 'idle', x: 0, z: 0, h: 0, vx: 0, vz: 0, vF: 0, speed: 0, steer: 0, hp: SPECS[type].hp,
    ay: 0, vy: 0, airT: 0, roll3: 0, spinV: 0, tilt: 0, tiltV: 0, overT: 0, lean: 0, thump: 0, wp: [], ni: 0, nj: 0, dx: 0, dz: 1, blockT: 0, ignoreT: 0, stuckT: 0, revT: 0, burnT: 0, hitCD: 0, y: 0, abandoned: false, home: null, temp: false, coach: null, shirt: 0, off: 0, offW: 0, passT: 0, rush: 0, seek: false, slow: 1, wrong: false, contra: false, seg: null, cargo: null, pax: null, extra: null };      // same fields on every vehicle: browsers are much quicker with that
  makeCarMesh(c); c.g.visible = false; cars.push(c); return c;      // shown once it is placed
}
function placeCar(c, x, z, h, mode) {
  c.x = x; c.z = z; c.h = h; c.vx = c.vz = 0; c.vF = c.speed = 0; c.mode = mode; c.hp = c.spec.hp; c.burnT = 0; c.wp.length = 0;
  c.blockT = c.ignoreT = c.stuckT = c.revT = 0; c.abandoned = false; c.broken = false; c.sunk = false; c.sinkT = 0; c.ay = groundY(x, z); c.vy = 0; c.doorT = 0; c.holdT = 0; c.airT = c.roll3 = c.spinV = c.tilt = c.tiltV = c.overT = c.lean = c.thump = 0; c.off = c.passT = 0; c.contra = false; c.seg = null; c.g.rotation.x = c.g.rotation.z = 0; c.g.visible = true; c.fire.visible = false;
  c.g.traverse(m => { if (m.isMesh && m !== c.fire) m.material = m.userData.mat; });
  if (c.rider) c.rider.visible = mode === 'traffic' || mode === 'chase';
  c.y = groundY(x, z); c.g.position.set(x, c.y, z); c.g.rotation.y = h;
}
function hideCar(c) { c.mode = 'idle'; c.g.visible = false; c.vx = c.vz = 0; }

// road graph (left-hand traffic, like Indonesia)
const validNode = (i, j) => i >= 0 && i <= N && j >= 0 && j <= N;
function approachPt(ni, nj, dx, dz) { return [roadC(ni) - dx * (RW / 2 + 2) + dz * LANE, roadC(nj) - dz * (RW / 2 + 2) - dx * LANE]; }
function exitPt(ni, nj, dx, dz) { return [roadC(ni) + dx * (RW / 2 + 2) + dz * LANE, roadC(nj) + dz * (RW / 2 + 2) - dx * LANE]; }
function chooseDir(ni, nj, dx, dz, tx, tz) {
  let opts = [[dx, dz], [dz, -dx], [-dz, dx]].filter(d => validNode(ni + d[0], nj + d[1]));
  if (!opts.length) opts = [[-dx, -dz], [1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => validNode(ni + d[0], nj + d[1]));
  if (tx === undefined) return (opts[0][0] === dx && opts[0][1] === dz && Math.random() < 0.5) ? opts[0] : mpick(opts);
  let best = opts[0], bd = 1e9;
  for (const d of opts) { const dd = dist2(roadC(ni + d[0]), roadC(nj + d[1]), tx, tz); if (dd < bd) { bd = dd; best = d; } }
  return best;
}
function spawnOnRoad(c, mode, minD, maxD = 1e9) {
  for (let t = 0; t < 80; t++) {
    const ni = Math.floor(Math.random() * (N + 1)), nj = Math.floor(Math.random() * (N + 1));
    const d = mpick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (!validNode(ni + d[0], nj + d[1])) continue;
    const f = mr(14, 50), x = roadC(ni) + d[0] * f + d[1] * LANE, z = roadC(nj) + d[1] * f - d[0] * LANE;
    const pd = dist2(x, z, player.x, player.z);
    if (pd < minD || pd > maxD || (maxD < 200 && t < 70 && inView(x, z, 150))) continue;
    if (cars.some(o => o !== c && o.mode !== 'idle' && dist2(o.x, o.z, x, z) < 9)) continue;
    placeCar(c, x, z, Math.atan2(d[0], d[1]), mode);
    c.ni = ni + d[0]; c.nj = nj + d[1]; c.dx = d[0]; c.dz = d[1];
    c.wp.push(approachPt(c.ni, c.nj, d[0], d[1]));
    return true;
  }
  return false;
}
function toTraffic(c) {          // resume normal driving from wherever the car is
  if (c.rt && c.zone) { c.mode = 'traffic'; c.wp.length = 0; return; }
  c.mode = 'traffic'; c.wp.length = 0;
  c.ni = clamp(Math.round((c.x + H) / P), 0, N); c.nj = clamp(Math.round((c.z + H) / P), 0, N);
  const fx = Math.sin(c.h), fz = Math.cos(c.h);
  if (Math.abs(fx) > Math.abs(fz)) { c.dx = Math.sign(fx); c.dz = 0; } else { c.dx = 0; c.dz = Math.sign(fz) || 1; }
}

function stepCar(c, thr, steer, brake, hb, dt) {
  const sp = c.spec;
  let fx = Math.sin(c.h), fz = Math.cos(c.h);
  let vF = c.vx * fx + c.vz * fz;
  if (c.airT > 0.05 || Math.abs(c.roll3) > 0.6) {      // in the air, or lying on its side: the wheels do nothing
    const slide = c.airT > 0.05 ? 0 : 9 * dt, v = Math.hypot(c.vx, c.vz), k = v > slide ? 1 - slide / v : 0; c.vx *= k; c.vz *= k; if (c.airT > 0.05) c.h += steer * 0.35 * dt;
    c.x += c.vx * dt; c.z += c.vz * dt; c.vF = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h); c.speed = Math.hypot(c.vx, c.vz); c.slip = 0; return;
  }
  c.h += steer * sp.turn * (clamp(vF / 5, -1, 1) / (1 + Math.abs(vF) / 28)) * dt;
  fx = Math.sin(c.h); fz = Math.cos(c.h);
  const rx = fz, rz = -fx;
  vF = c.vx * fx + c.vz * fz; let vS = c.vx * rx + c.vz * rz;
  thr = alam.drive(c, thr, dt); const pk = c.mode === 'player' ? 1 + 0.06 * skill.setir : 1;
  if (thr > 0) vF += thr * sp.acc * pk * dt * Math.max(0, 1 - vF / (sp.max * pk));
  else if (thr < 0) vF += thr * sp.acc * 0.6 * dt * Math.max(0, 1 + vF / (sp.max * 0.35));
  if (brake > 0) { const d = brake * 24 * alam.brake() * (c.mode === 'player' ? ramai.brake(c) : 1) * dt; vF = Math.abs(vF) <= d ? 0 : vF - Math.sign(vF) * d; }
  vF -= vF * (thr === 0 ? 0.5 : 0.1) * dt;
  if (hb) { const d = 9 * dt; vF = Math.abs(vF) <= d ? 0 : vF - Math.sign(vF) * d; }
  c.slip = Math.abs(vS); vS *= Math.exp(-(hb ? 1.6 : sp.grip * alam.grip()) * dt);
  c.vx = fx * vF + rx * vS; c.vz = fz * vF + rz * vS;
  c.x += c.vx * dt; c.z += c.vz * dt; c.vF = vF; c.speed = Math.hypot(c.vx, c.vz);
}
function damageCar(c, amount) {
  if (c.mode === 'wreck' || c.mode === 'idle' || amount <= 0) return;
  c.hp -= amount;
  if (c.hp <= 0 && c.burnT <= 0) {
    c.hp = 0;
    if (c.spec.noEngine) { if (player.car === c) exitCar(true); c.mode = 'wreck'; c.broken = true; if (c.rider) c.rider.visible = false; if (dist2(c.x, c.z, player.x, player.z) < 60) sfx.crash(14, c); }
    else { c.burnT = 4.5; c.fire.visible = true; }
  }
}
function carWorldCollide(c) {
  const fx = Math.sin(c.h), fz = Math.cos(c.h); let impact = 0;
  if (c.spec.bike) impact = collideCircle(c, c.x, c.z, c.spec.cr, true, c.airT > 0 || rampY(c.x, c.z) ? c.y : undefined); else impact = obbWorld(c);
  void fx; void fz;
  const bx = c.x, bz = c.z; clampBounds(c, 1.2, c.mode === 'player' || c.sinkT > 0 || c.spec.boat);
  if (bx !== c.x) c.vx *= -0.2; if (bz !== c.z) c.vz *= -0.2;
  return impact;
}
function carPairCollide(a, b) {
  const afx = Math.sin(a.h), afz = Math.cos(a.h), bfx = Math.sin(b.h), bfz = Math.cos(b.h), rs = a.spec.cr + b.spec.cr;
  for (const oa of a.spec.offs) for (const ob of b.spec.offs) {
    const dx = (b.x + bfx * ob) - (a.x + afx * oa), dz = (b.z + bfz * ob) - (a.z + afz * oa), d2 = dx * dx + dz * dz;
    if (d2 >= rs * rs || d2 < 1e-8) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, pen = rs - d;
    const ma = a.spec.bike ? 0.25 : 1, mb = b.spec.bike ? 0.25 : 1, wa = mb / (ma + mb), wb = ma / (ma + mb);
    a.x -= nx * pen * wa; a.z -= nz * pen * wa; b.x += nx * pen * wb; b.z += nz * pen * wb;
    const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (vn < 0) {
      const j = -1.3 * vn;
      a.vx -= j * wa * nx; a.vz -= j * wa * nz; b.vx += j * wb * nx; b.vz += j * wb * nz;
      tip(a, -nx, -nz, j * wa); tip(b, nx, nz, j * wb); onCarImpact(a, b, -vn);
    }
  }
}

/* ------------------------------------------------------------------- state */
const player = { x: roadC(4) - RW / 2 - 1.5, y: 0.15, z: roadC(4) + P / 2, h: Math.PI / 2, vy: 0, kx: 0, kz: 0, mx: 0, mz: 0, yo: 0, rolling: 0, slow: 0, down: false, st: 'walk', hp: 100, car: null, phase: 0, mesh: makePerson(0x18b3a4, 0x23263a, 0xc68642, 3, 'raka', {}) }; people.hero = player.mesh;
const state = { started: false, paused: true, time: 15.2, cash: 50000, hunt: 0, ambushT: 0, amb: 0, anger: 35, tax: 0.05, taxT: 150, taxPaid: 0, newsT: 60, unrest: 0, wanted: 0, evadeT: 0, bustT: 0, crimeCD: 0, copSpawnCD: 0,
  dead: null, shake: 0, tokens: 0, jobs: 0, rep: 0, autoRun: false, hq: true, lit: 0, bannerT: 0, tick: 0, t: 0, sprayCD: 0, nightF: 0 };
const keys = {}, stick = { x: 0, y: 0 };      // the keyboard, and the joystick on a phone screen
player.mesh.g.rotation.order = 'YXZ';
let camYaw = Math.PI / 2, camPitch = 0.28, camDist = 6, mouseIdle = 9, play = null, pausedAt = 0;      // play: how the game is controlled (src/play.js)

// population
// two wheels lead, and nine in ten of them are automatic scooters; small pickups sell as well as family cars (2025 and 2026 sales, see README)
const trafficMix = ['matic', 'matic', 'matic', 'motor', 'matic', 'sedan', 'pikap', 'sedan', 'angkot', 'matic', 'angkot', 'taksi', 'sport'];
const TRAD_COLS = [0xd7263d, 0x1e6fd9, 0xf4b942, 0x1b998b, 0xe8552d, 0x2fae4e];
const LIVERY = { damkar: 0xc4161c, horeg: 0x5b21a6, bus: 0x1f55ad }, PIKAP_COLS = [0xf1f1ee, 0xf1f1ee, 0x17181b, 0xb9bdc2, 0x7a1d22], MATIC_COLS = [0x17181b, 0x17181b, 0xb3191f, 0xf1f1ee, 0x1f4f9c, 0x7c8087, 0x3b2b24];
const colorFor = t => LIVERY[t] ? LIVERY[t] : t === 'pikap' ? mpick(PIKAP_COLS) : t === 'matic' ? mpick(MATIC_COLS) : t === 'onthel' ? mpick([0x0c0d0e, 0x0c0d0e, 0x0c0d0e, 0x10261c, 0x3a0d10, 0x101c38]) : SPECS[t].trad ? mpick(TRAD_COLS) : t === 'motor' ? mpick(MOTOR_COLS) : t === 'angkot' ? mpick(ANGKOT_COLS) : t === 'taksi' ? 0x2f7fd6 : t === 'polisi' || t === 'ambulans' ? 0xf2f2f2 : mpick(CAR_COLS);
for (let k = 0; k < 46; k++) { const t = trafficMix[k % trafficMix.length]; makeCar(t, colorFor(t), 'traffic'); }
for (const t of ['becak', 'becak', 'becak', 'onthel', 'onthel', 'onthel', 'delman', 'delman', 'bemo', 'bemo', 'bentor', 'bentor', 'pedati']) makeCar(t, colorFor(t), 'traffic');
for (let k = 0; k < 3; k++) makeCar('polisi', 0xf2f2f2, 'traffic');
for (let k = 0; k < 2; k++) makeCar('bus', LIVERY.bus, 'traffic');
const copPool = []; for (let k = 0; k < 4; k++) copPool.push(makeCar('polisi', 0xf2f2f2, 'cop'));
const missionCar = makeCar('sport', 0xff3fa4, 'mission');
const logTruck = makeCar('truk', 0xe8a020, 'rimba'), blackCar = makeCar('sedan', 0x15151a, 'camp'), superCar = makeCar('sport', 0xf4c20d, 'camp');
function addParked(type, x, z, h) { const c = makeCar(type, colorFor(type), 'parked'); c.home = { x, z, h }; placeCar(c, x, z, h, 'parked'); return c; }
addParked('sport', roadC(4) - 6.7, roadC(4) + P / 2 + 7, Math.PI).color;
addParked('motor', roadC(4) - 7.1, roadC(4) + P / 2 - 2, Math.PI);
for (const k of [0, 1]) setPaint(addParked('motor', POST.x - 3 + k * 2.2, RZ + 19.5, Math.PI), 0x2f6b3a);   // ranger trail bikes
[['sedan', 438, 6, 0], ['motor', 444, 6, 0], ['sedan', 592, 88, Math.PI / 2], ['sedan', 444, -128, Math.PI / 2], ['motor', 590, -18, 0], ['sedan', 612, -20, Math.PI / 2], ['angkot', 500, -170, Math.PI / 2], ['sedan', 655, 164, Math.PI / 2], ['motor', 478, 90, 0]].forEach(([t, x, z, h]) => addParked(t, x, z, h));   // Muara Kayu
[[7.6, JETTY - 9, 0], [-7.6, JETTY - 24, Math.PI], [60, -BOUND - 8, Math.PI / 2], [300, BOUND + 8, Math.PI / 2], [RIMBA.x0 - 9, 24, 0], [-600, RIMBA.z0 - 8, Math.PI / 2], [813, 44, 0], [470, MUARA.z1 + 8, Math.PI / 2]].forEach(([x, z, h]) => addParked('perahu', x, z, h));   // boats
[['heli', -70, H + 24, 0], ['pesawat', 64, H + 24, Math.PI / 2], ['heli', POST.x + 26, RZ + 11, 0], ['heli', 668, 26, 0]].forEach(([t, x, z, h]) => setPaint(addParked(t, x, z, h), t === 'heli' ? 0xf2f2f2 : 0xe8552d));   // aircraft
for (const [t, x, z, h] of civicPark) addParked(t, x, z, h);
{ const b = blocks.find(q => q.type === 'rs'); addParked('ambulans', b.cx + 9, b.cz + 17.5, Math.PI / 2); }
/* the fire station, the yard of the sound truck with the school kitchen beside it, a footbridge over the street, and a tourist bus at the terminal */
const HEBOH = (() => {
  const f = blockAt(6, 1), y = blockAt(7, 7), t = blockAt(1, 5), put = (key, make, x, z) => addThing(once(key, make, 500), x, 0.17, z), F = { x: f.cx - 12, z: f.cz }, Y = { x: y.cx - 13, z: y.cz - 2 }, K = { x: y.cx + 12.5, z: y.cz - 2 }, J = { x: roadC(5), z: roadC(2) + 30, y: 5.55, hx: 12, hz: 1.05, gone: new Set() };
  put('posdamkar', barang.posDamkar, F.x, F.z); addCollider(F.x, F.z - 4.5, 9.8, 0.4, 4.3); for (const s of [-4.8, 4.8]) addCollider(F.x + s, F.z, 0.4, 9, 4.3); addCollider(F.x + 0.9, F.z + 4.5, 0.4, 0.4, 4.3); addCollider(F.x + 2.9, F.z - 4, 3.6, 0.8, 1.2);
  put('gudanghoreg', barang.gudangHoreg, Y.x, Y.z); addCollider(Y.x - 1.4, Y.z - 1.5, 3.6, 0.8, 2.1); addCollider(Y.x + 1.9, Y.z - 1.2, 1, 1, 1.05); addCollider(Y.x + 2.6, Y.z + 0.8, 0.9, 1.3, 0.8);
  put('dapur', barang.dapur, K.x, K.z); addCollider(K.x, K.z - 1.7, 8, 0.8, 0.9); addCollider(K.x - 1.9, K.z + 1.6, 4.3, 0.7, 0.8);
  addThing(once('jpo', barang.jpo, 500), J.x, 0.15, J.z); for (const s of [-1, 1]) { for (let k = 0; k < 12; k++) addCollider(J.x + s * 11.2, J.z + 1.36 + k * 0.62, 1.6, 0.62, 5.4 - 0.45 * k); addCollider(J.x + s * 10.5, J.z, 0.5, 1.9, 4.6); }
  const plates = new THREE.Mesh(barang.lantai(), plainMat); plates.position.set(J.x, 0.15, J.z); plates.castShadow = plates.receiveShadow = true; scene.add(plates); J.at = k => ({ x: J.x - 11.25 + (k >> 1) * 1.5, z: J.z + (k % 2 ? 0.5 : -0.5) }); J.redo = () => { plates.geometry.dispose(); plates.geometry = barang.lantai(J.gone); };
  J.gap = (px, pz) => { if (!J.gone.size) return false; const u = px - J.x + 12, c = Math.floor(u / 1.5), e = u - c * 1.5; return e > 0.12 && e < 1.38 && Math.abs(pz - J.z) > 0.08 && J.gone.has(c * 2 + (pz > J.z ? 1 : 0)); }; decks.push(J);
  const P0 = { damkar: addParked('damkar', F.x - 1.95, F.z + 0.9, 0), horeg: addParked('horeg', Y.x + 0.5, Y.z + 9, Math.PI / 2), pikap: addParked('pikap', K.x - 1, K.z + 8, Math.PI / 2), bus: addParked('bus', t.cx - 9, t.cz + 5, Math.PI / 2) };
  return { fire: F, yard: Y, kitchen: K, jpo: J, park: P0, take: [[F.x, F.z, 7.5], [Y.x, Y.z, 6], [K.x, K.z, 6.5], [J.x - 11, J.z + 4, 5], [J.x + 11, J.z + 4, 5]] };
})();
for (const [t, x, z, h] of nuFleet) { const c = addParked(t, x, z, h); if (t === 'heli') setPaint(c, 0xf2f2f2); }      // Nusantara: a helicopter, a boat and two vehicles at every mission post
{ const jr = mulberry32(88), T = ['sedan', 'pikap', 'matic', 'motor', 'angkot', 'taksi', 'bemo', 'becak', 'bentor', 'matic']; let n = 0;      // Jakarta: vehicles parked along the real streets, a helicopter by Monas, a boat at the bridge
  for (const [x, z, h] of jPark) { if (n >= 42 || !cells[cellIndex(x, z)].every(b => x < b.minX - 2.6 || x > b.maxX + 2.6 || z < b.minZ - 2.6 || z > b.maxZ + 2.6)) continue; addParked(T[Math.floor(jr() * T.length)], x, z, h); n++; }
  for (const k of KOTA) { let c = 0; for (const [x, z, h] of k.park) { if (c >= 12 || Math.abs(x - k.x) > KH - 8 || Math.abs(z - k.z) > KH - 8 || !k.free(x, z, 2.6)) continue; addParked(T[Math.floor(jr() * T.length)], x, z, h); c++; }
    addParked('motor', k.arr.x - 2.2, k.arr.z + 2.5, 0); let hp = null; for (let r = 20; r < 300 && !hp; r += 10) for (let a = 0; a < 6.28 && !hp; a += 0.35) { const x = k.arr.x + Math.sin(a) * r, z = k.arr.z + Math.cos(a) * r; if (Math.abs(x - k.x) < KH - 12 && Math.abs(z - k.z) < KH - 12 && k.free(x, z, 7.5)) hp = [x, z]; }
    if (hp) { setPaint(addParked('heli', hp[0], hp[1], 0), 0xf2f2f2); k.heli = hp; }
    addParked('perahu', k.x + 8, k.z1 + 8, Math.PI / 2); addParked('perahu', k.x - 8, k.z0 - 8, Math.PI / 2); }      // a boat off the south and north shore of every district
  const m = jSpots.monas || { x: JKT.x, z: JKT.z }; let hp = null; for (let r = 40; r < 140 && !hp; r += 8) for (let a = 0; a < 6.28 && !hp; a += 0.4) { const x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r; if (jSpots.free(x, z, 7)) hp = [x, z]; }
  if (hp) { setPaint(addParked('heli', hp[0], hp[1], 0), 0xf2f2f2); jSpots.heli = { x: hp[0], z: hp[1] }; }
  addParked('perahu', BRX + 40, JKT.z1 + 10, Math.PI / 2); addParked('sedan', BRX + 9, JKT.z1 + 30, 0); }
for (const [t, s, d] of [['motor', 21, 1], ['motor', 22.2, 1], ['angkot', 58, -1], ['becak', 109, 1], ['bemo', 146, -1], ['sedan', 176, 1], ['motor', 206, -1], ['motor', 207.3, -1], ['delman', 226, 1]]) if (SPECS[t]) { const p = roadLine.at(s), k = d * 3.45; addParked(t, JKT.x + p.x - p.tz * k, JKT.z + p.z + p.tx * k, Math.atan2(p.tx, p.tz)); }      // along Jalan Veteran
[['becak', 12], ['onthel', 18], ['bentor', 24], ['bemo', 30], ['delman', 38], ['pedati', 47]].forEach(([t, z]) => addParked(t, roadC(4) + 6.7, roadC(4) + z, 0));   // heritage line-up beside the alun-alun
for (let k = 0; k < 16; k++) {
  const i = Math.floor(rr(0, N + 1)), j = Math.floor(rr(0, N)), vert = rng() < 0.5, s = rng() < 0.5 ? 1 : -1, t = roadC(j) + rr(20, 56);
  const type = pick(['sedan', 'motor', 'matic', 'angkot', 'pikap', 'sport']);
  if (vert) addParked(type, roadC(i) + s * 6.7, t, s > 0 ? 0 : Math.PI); else addParked(type, t, roadC(i) + s * 6.7, s > 0 ? -Math.PI / 2 : Math.PI / 2);
}
for (const b of parkirBlocks) for (let k = 0; k < 5; k++) {
  const slot = Math.floor(rr(-4, 4)), s = rng() < 0.5 ? 1 : -1;
  addParked(pick(['sedan', 'sedan', 'motor', 'angkot', 'sport', 'taksi']), b.cx + slot * 5.5 + (k % 2 ? 0.1 : 0), b.cz + s * 17 + k * 0.01, s > 0 ? Math.PI : 0);
}
// separate any overlapping parked cars deterministically
for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
  const A = cars[a], B = cars[b];
  if (A.mode === 'parked' && B.mode === 'parked' && dist2(A.x, A.z, B.x, B.z) < 5) { hideCar(B); B.role = 'spare'; }
}

/* what fills the streets (src/jalanan.js), written down now that every wall, tree and parked car has its place */
const sellers = [], signals = [];      // sellers: who stands behind a cart; signals: crossings with traffic lights
{
  const mine = roadLine ? Array.from({ length: 27 }, (_, k) => roadLine.at(k * 10)).filter(p => p && Number.isFinite(p.x)).map(p => [JKT.x + p.x, JKT.z + p.z]) : [], at0 = (yes, fn) => { const was = atStart; atStart = yes; fn(); atStart = was; }, plants = {}, still = cars.filter(c => c.mode === 'parked');
  startPlain.solid = []; startPlain.sellers = []; const first = (x, z) => dist2(x, z, player.x, player.z) > 4.5;      // the first steps of a new player stay free
  sellers.filled = fillStreets({ blocks, roadC, N, P, RW, H, BOUND, bridge: BRX, once, sellers: { push: s => { s.off = atStart; sellers.push(s); } }, seed: seedAt, add: addThing, solid: (x, z, w, d, h) => { const b = addCollider(x, z, w, d, h); if (atStart) startPlain.solid.push(b); return b; }, free: (x, z, r) => first(x, z) && clearOf(x, z, r), road: (x, z, r) => first(x, z) && still.every(c => dist2(c.x, c.z, x, z) > r + 1.2) && clearOf(x, z, 1.1),
    tree: (kind, l) => (plants[kind + (atStart ? 1 : 0)] ||= []).push(l), light: (x, z) => lampSpots.push([x, z]), start: (b, fn) => at0(Math.abs(b.i - 4) < 2 && Math.abs(b.j - 4) < 2, fn), startAt: (x, z, fn) => at0(Math.max(Math.abs(x), Math.abs(z)) < 118, fn),
    zones: [{ key: 'jakarta', routes: jZone.routes, clear: (x, z, r) => Math.abs(x - JKT.x) < JKT.hx - 3 && Math.abs(z - JKT.z) < JKT.hz - 3 && jSpots.free(x, z, r) && mine.every(m => dist2(m[0], m[1], x, z) > 24) }, ...KOTA.map(k => ({ key: k.key, routes: k.routes, clear: k.clear }))] });
  for (const k in plants) { const h = pohon.plant(k.slice(0, -1), plants[k]); if (k.endsWith('1')) startPlain.plants.push(h); }
  const COST = { tenda: ['nasi and sambal', 25000], kopi: ['coffee', 8000], cendol: ['es cendol', 10000], kelapa: ['a young coconut', 15000], gorengan: ['gorengan', 10000] };
  for (const s of sellers) { const [what, cost] = COST[s.what] || [{ mieayam: 'mie ayam', nasgor: 'nasi goreng' }[s.what] || s.what, 15000], o = s.what === 'tenda' ? 3.3 : 2.1, u = { x: s.x + Math.sin(s.h) * o, z: s.z + Math.cos(s.h) * o, kind: 'warung', cost, seller: s, food: what, label: `buy ${what} (${rupiah(cost)}, +50 health)` }; USE.push(u); if (s.off) startPlain.sellers.push(u); }
  /* traffic lights */
  const list = []; for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) if ((i * 3 + j * 5) % 7 < 3) { const g = { i, j, off: (i * 7 + j * 11) % 26, was: -1, at: list.length }; signals.push(g); for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = roadC(i) - dx * (RW / 2 + 4) + dz * (RW / 2 + 0.45), z = roadC(j) - dz * (RW / 2 + 4) - dx * (RW / 2 + 0.45), ry = Math.atan2(-dx, -dz); at0(Math.max(Math.abs(x), Math.abs(z)) < 118, () => addThing(once('lampu lalin', signal, 200), x, 0.15, z, ry)); const b = addCollider(x, z, 0.3, 0.3, 5); b.prop = true; if (Math.max(Math.abs(x), Math.abs(z)) < 118) startPlain.solid.push(b);
    for (const [lx, ly, lz] of LENS) for (let k = 0; k < 3; k++) list.push([x + lx * Math.cos(ry) + lz * Math.sin(ry), 0.15 + ly + 0.22 - k * 0.3, z - lx * Math.sin(ry) + lz * Math.cos(ry), ry, dz ? 0 : 1, k]); } }
  const lens = signals.lens = new THREE.InstancedMesh(new THREE.CircleGeometry(0.105, 12), new THREE.MeshBasicMaterial(), list.length), M = new THREE.Matrix4(); list.forEach((l, k) => { lens.setMatrixAt(k, M.makeRotationY(l[3]).setPosition(l[0], l[1], l[2])); lens.setColorAt(k, C('#111111')); }); lens.frustumCulled = false; scene.add(lens); signals.list = list;
}
const phaseOf = g => (state.t + g.off) % 26, greenFor = (g, axis) => { const p = phaseOf(g); return axis ? p >= 13 && p < 23.5 ? 2 : p >= 23.5 ? 1 : 0 : p < 10.5 ? 2 : p < 13 ? 1 : 0; };      // axis 0: north-south; 2 green, 1 amber, 0 red
const signalAt = new Map(signals.map(g => [g.i + ',' + g.j, g])), mustWait = (ni, nj, dx) => { const g = signalAt.get(ni + ',' + nj); return !!g && greenFor(g, dx ? 1 : 0) < 2; };
const LAMP = [[3.4, 0.25, 0.12], [3.2, 1.7, 0.15], [0.2, 3.0, 0.7]].map(c => new THREE.Color(...c)), LOFF = [[0.09, 0.02, 0.02], [0.09, 0.06, 0.01], [0.01, 0.08, 0.03]].map(c => new THREE.Color(...c));
function updateSignals() { for (const g of signals) { const now = greenFor(g, 0) * 3 + greenFor(g, 1); if (now === g.was) continue; g.was = now; for (let k = g.at; k < g.at + 24; k++) { const l = signals.list[k], s = greenFor(g, l[4]); signals.lens.setColorAt(k, s === l[5] ? LAMP[s] : LOFF[l[5]]); } signals.lens.instanceColor.needsUpdate = true; } }
/* the people behind the carts: the same characters as everybody else, moved to whichever carts are close */
const keepers = Array.from({ length: PHONE ? 3 : 6 }, (_, k) => { const who = ['joko', 'sri', 'agus', 'siti', 'budi', 'joko'][k], m = makePerson(0xe8e4d8, 0x2b2d42, 0xc68642, { siti: 1, sri: 1, budi: 2, joko: 3 }[who] || 0, who, { shirt: [0x2f6b9a, 0xb5432f, 0xf4f0e2, 0x2f8f6f, undefined, 0xd9a441][k], size: 0.96 + k * 0.012 }); m.g.visible = false; scene.add(m.g); return { m, s: null, t: k }; }); let keepT = 0;
function updateKeepers(dt) {
  keepT -= dt; if (keepT <= 0) { keepT = 0.6; const near = sellers.filter(s => Math.abs(s.x - player.x) < 70 && Math.abs(s.z - player.z) < 70 && !(s.off && startPlain.off)).map(s => [dist2(s.x, s.z, player.x, player.z), s]).sort((a, b) => a[0] - b[0]).slice(0, keepers.length).map(q => q[1]); for (const k of keepers) if (k.s && !near.includes(k.s)) { k.s = null; k.m.g.visible = false; } for (const s of near) if (!keepers.some(k => k.s === s)) { const k = keepers.find(q => !q.s); if (!k) break; k.s = s; k.h = s.h; k.m.g.visible = true; } }
  for (const k of keepers) if (k.s) { const s = k.s, d = dist2(s.x, s.z, player.x, player.z), want = d < 7 ? Math.atan2(player.x - s.x, player.z - s.z) : s.h + Math.sin(state.t * 0.3 + k.t) * 0.25; k.h += wrapA(s.h + clamp(wrapA(want - s.h), -0.9, 0.9) - k.h) * Math.min(1, dt * 5); k.m.g.position.set(s.x, groundY(s.x, s.z), s.z); k.m.g.rotation.set(0, k.h, 0); animPerson(k.m, 0, 0); }
}
const peds = [];
const umbrellaGeo = mergeGeometries([(() => { const g = new THREE.ConeGeometry(0.62, 0.3, 9, 1, true); g.translate(0, 2.12, 0.05); return g; })(), (() => { const g = new THREE.CylinderGeometry(0.012, 0.012, 1.05, 5); g.translate(0, 1.72, 0.05); return g; })()]);
function umbrellaFor(m, k) { const o = new THREE.Mesh(umbrellaGeo, new THREE.MeshStandardMaterial({ color: [0xd7263d, 0x2f7fd6, 0xf4b942, 0x1b998b, 0x7b4fbf][k % 5], roughness: 0.6, side: THREE.DoubleSide })); o.position.set(0.27, 0, 0.12); o.castShadow = true; o.visible = false; m.g.add(o); return o; }
for (let k = 0; k < 48; k++) {
  const who = passer(k), m = makePerson(mpick(SHIRT), mpick(PANTS), mpick(SKIN), { siti: 1, budi: 2, agus: 2, joko: 3 }[who.kind] || 0, who.kind, who.o);
  const umbrella = k % 3 === 1 ? umbrellaFor(m, k) : null;
  peds.push({ m, umbrella, night: k % 5 < 3, x: 0, z: 0, y: 0, h: 0, b: null, k: 0, dir: 1, off: mr(1.15, 2.2), sp: mr(1.1, 1.7), phase: mr(0, 6), st: 'walk', t: 0, vx: 0, vy: 0, vz: 0, flee: 0 });
}
function upright(m) { m.fall = m.up = null; m.g.rotation.set(0, 0, 0); m.rolling = undefined; }
function pedCorner(p, k) {
  const b = p.b, o = p.off, kk = ((k % 4) + 4) % 4;
  return [(kk === 0 || kk === 3) ? b.x0 + o : b.x1 - o, kk < 2 ? b.z0 + o : b.z1 - o];
}
const inView = (x, z, far) => { const dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz); if (d > far) return false; const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; return (-dx * e[8] - dz * e[10]) / (l * d) > 0.45; };      // could the player see something appear here?
function spawnPed(p, minD, maxD) {
  for (let t = 0; t < 40; t++) {
    const b = mpick(blocks), bd = dist2(b.cx, b.cz, player.x, player.z); if (bd < minD || bd > maxD + 40) continue;
    p.b = b; p.k = Math.floor(Math.random() * 4); p.dir = Math.random() < 0.5 ? 1 : -1;
    const a = pedCorner(p, p.k), c = pedCorner(p, p.k - p.dir), f = Math.random();
    p.x = lerp(c[0], a[0], f); p.z = lerp(c[1], a[1], f); if (maxD && t < 36 && (dist2(p.x, p.z, player.x, player.z) > maxD || dist2(p.x, p.z, player.x, player.z) < 30 || inView(p.x, p.z, 90))) continue; break;
  }
  p.st = 'walk'; p.y = 0.15; p.flee = 0; upright(p.m); p.m.g.visible = true;
}
peds.forEach(p => spawnPed(p, 0));
cars.forEach(c => { if (c.role === 'traffic') spawnOnRoad(c, 'traffic', 25); });

/* ---------------------------------------------------------- markers / fx */
function makeMarker(color, r) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.4, 28, 1, true), mat); ring.position.y = 0.7; g.userData.soft = () => { const d = dist2(g.position.x, g.position.z, player.x, player.z), k = clamp((d - 4) / 22, 0, 1); beam.material.opacity = 0.3 * k * k; mat.opacity = 0.16 + 0.4 * k; ring.scale.y = 0.18 + 0.82 * k; ring.position.y = 0.7 * ring.scale.y; }; softMarkers.push(g);      // bright from far away, quiet once you stand in it
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 90, 8, 1, true), mat.clone()); beam.material.opacity = 0.3; beam.position.y = 45;
  g.add(ring, beam); g.visible = false; scene.add(g); return g;
}
const jobMarker = makeMarker(0x35e0ff, 3), objMarker = makeMarker(0xffd23f, 3.5), sprayMarker = makeMarker(0x5dff8a, 3);
const SPRAY = { x: blockAt(6, 1).cx, z: blockAt(6, 1).cz };
sprayMarker.position.set(SPRAY.x, 0.15, SPRAY.z); sprayMarker.visible = true; WORKSHOPS.unshift(SPRAY);
const tokens = [];
{
  const spots = [...kampungSpots.slice(0, 7), ...rukoFourCenters.slice(0, 7), [0, JETTY - 3], [blockAt(4, 4).cx + 9, blockAt(4, 4).cz + 9], [H + 30, -H + 20], [-H - 28, 60], [blockAt(6, 3).cx + 5.2, blockAt(6, 3).cz], [60, -H - 30]];
  const geo = new THREE.OctahedronGeometry(0.6), mat = new THREE.MeshBasicMaterial({ color: 0xff5fd2 });
  for (const [x, z] of spots) { const m = new THREE.Mesh(geo, mat); m.position.set(x, 1.4, z); scene.add(m); tokens.push({ x, z, m, got: false }); }
}
const booms = [];
for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.6, 0.4), transparent: true, opacity: 0 })); m.visible = false; scene.add(m); booms.push({ m, t: 1 }); }
const headLamp = new THREE.SpotLight(0xfff0d0, 0, 70, 0.6, 0.6, 1.4); scene.add(headLamp, headLamp.target);
const lampLights = []; for (let k = 0; k < 5; k++) { const l = new THREE.PointLight(0xffd9a0, 0, 32, 1.5); scene.add(l); lampLights.push(l); }
const copLight = new THREE.PointLight(0xff2222, 0, 40, 1.5); scene.add(copLight);
/* Any number of lamps may ask to shine; the few nearest really do. Their number never changes while playing, or every surface would have to be prepared anew. */
const asking = [], shining = [], LAMPS = [0, 3, 6], lampAt = new THREE.Vector3();
function gatherLamps() { scene.traverse(o => { if (o.isPointLight && !o.userData.pool && !o.userData.far) { o.userData.far = true; o.layers.set(9); asking.push(o); } }); }
function shareLamps() {
  const n = LAMPS[opt.lamps]; while (shining.length > n) { const l = shining.pop(); scene.remove(l); l.dispose(); } while (shining.length < n) { const l = new THREE.PointLight(0, 0, 1, 1.5); l.userData.pool = true; l.layers.enable(1); scene.add(l); shining.push(l); }
  if (!n) return; const on = []; for (const l of asking) { if (!(l.intensity > 0)) continue; let q = l; while (q && q.visible && q !== scene) q = q.parent; if (q !== scene) continue; const d = l.getWorldPosition(lampAt).distanceTo(camera.position) - l.distance; if (d < 190) on.push([d, l]); }
  on.sort((a, b) => a[0] - b[0]); on.length = Math.min(on.length, n); const free = shining.filter(s => { const k = on.findIndex(q => q[1] === s.userData.of); if (k < 0) return true; on.splice(k, 1); lampAs(s, s.userData.of); return false; });
  for (const s of free) { const q = on.shift(); if (q) { s.userData.of = q[1]; lampAs(s, q[1]); } else { s.userData.of = null; s.intensity = 0; } }
}
function lampAs(s, l) { l.getWorldPosition(s.position); s.color.copy(l.color); s.intensity = l.intensity; s.distance = l.distance; s.decay = l.decay; }
const puffTex = (() => { const c = mkCanvas(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const puffs = [];
for (let k = 0; k < 110; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; scene.add(m); puffs.push({ m, t: 1, life: 1 }); }
let puffI = 0;
function puff(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, op, add) {
  if (opt.puffs < 2 && (!opt.puffs || Math.random() < 0.55)) return;
  const p = puffs[puffI = (puffI + 1) % puffs.length];
  Object.assign(p, { t: 0, life, x, y, z, vx, vy, vz, s0, s1, op }); p.m.visible = true; p.m.material.color.setRGB(r, g, b);
  p.m.material.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending; p.m.material.needsUpdate = true;
}
function updatePuffs(dt) {
  for (const p of puffs) {
    if (p.t >= 1) continue; p.t += dt / p.life;
    if (p.t >= 1) { p.m.visible = false; continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.m.position.set(p.x, p.y, p.z);
    p.m.scale.setScalar(lerp(p.s0, p.s1, p.t)); p.m.material.opacity = p.op * (1 - p.t);
  }
}
function carFx(c, dt) {
  const fx = Math.sin(c.h), fz = Math.cos(c.h), near = Math.abs(c.x - player.x) < 90 && Math.abs(c.z - player.z) < 90;
  if (!near) return;
  if ((c.slip || 0) > 5 && c.speed > 5 && Math.random() < dt * 40) puff(c.x - fx * 1.6 + mr(-0.7, 0.7), 0.25, c.z - fz * 1.6 + mr(-0.7, 0.7), mr(-0.5, 0.5), 0.7, mr(-0.5, 0.5), 1.1, 0.7, 3, 0.85, 0.85, 0.88, 0.3);
  if (c.spec.boat) { if (c.speed > 2.5 && c.mode !== 'wreck' && Math.random() < dt * (12 + c.speed * 2)) { const k = Math.random() < 0.6 ? -c.spec.l * 0.55 - 1 : c.spec.l * 0.3, s = k > 0 ? mpick([-1, 1]) : mr(-0.3, 0.3), o = k > 0 ? 0.5 : 1; puff(c.x + fx * k + fz * s * o, SEA + 0.12, c.z + fz * k - fx * s * o, fz * s * 1.6, mr(0.4, 1.1), -fx * s * 1.6, 0.9, c.spec.row ? 0.12 : 0.35, c.spec.row ? 0.6 : 1.9, 0.95, 0.98, 1, 0.34); } }      // spray from the bow and the screw
  else if (c.speed > 9 && !(c.spec.air && c.ay > groundY(c.x, c.z) + 4) && (Math.abs(c.x) > H + 9 || Math.abs(c.z) > H + 9) && Math.random() < dt * 30) puff(c.x - fx * 1.5, 0.3, c.z - fz * 1.5, mr(-1, 1), 1, mr(-1, 1), 1, 0.8, 3.4, 0.85, 0.76, 0.56, 0.35);
  const hx = c.x + fx * (c.spec.bike ? 0 : c.spec.l * 0.3), hz = c.z + fz * (c.spec.bike ? 0 : c.spec.l * 0.3);
  if (c.burnT > 0) {
    if (Math.random() < dt * 50) puff(hx + mr(-0.4, 0.4), 1.1, hz + mr(-0.4, 0.4), mr(-0.4, 0.4), mr(2, 3.5), mr(-0.4, 0.4), 0.5, 0.9, 0.2, 5, 1.6 + Math.random(), 0.25, 0.8, true);
    if (Math.random() < dt * 25) puff(hx, 1.6, hz, mr(-0.5, 0.5), mr(2.5, 4), mr(-0.5, 0.5), 2.2, 0.8, 4.5, 0.08, 0.08, 0.08, 0.6);
  } else if (c.mode !== 'wreck' && !c.spec.noEngine && c.hp < c.spec.hp * 0.4 && Math.random() < dt * 14) puff(hx, 1.0, hz, mr(-0.3, 0.3), mr(1.2, 2), mr(-0.3, 0.3), 1.6, 0.4, 2.4, 0.55, 0.55, 0.55, 0.4);
  else if (c.mode === 'wreck' && !c.broken && Math.random() < dt * 5) puff(c.x, 1.2, c.z, mr(-0.3, 0.3), mr(1.5, 2.5), mr(-0.3, 0.3), 3, 0.8, 4, 0.1, 0.1, 0.1, 0.45);
}
function sparks(x, z, n) { for (let k = 0; k < n; k++) puff(x, mr(0.4, 1), z, mr(-5, 5), mr(1, 5), mr(-5, 5), mr(0.2, 0.45), 0.25, 0.05, 6, 4, 1.2, 1, true); }

/* -------------------------------------------------------------------- audio */
const audio = createAudio({ small: PHONE }), sfx = audio.sfx, HER = new Set(['ayu', 'siti', 'putri', 'sri', 'maria', 'dewi']), isHer = m => HER.has(m.kind);
/* what is under the feet, for the sound of a step */
function stepOn() {
  const x = player.x, z = player.z, g = groundY(x, z); if (!isLand(x, z) || alam.depth(x, z, Math.max(player.y, g)) > 0.05) return 'air';
  if (player.y > g + 0.5) { if (decks.some(d => Math.abs(d.y - player.y) < 0.3 && Math.abs(x - d.x) < d.hx && Math.abs(z - d.z) < d.hz)) return 'logam'; const b = cells[cellIndex(x, z)].find(b => x > b.minX - 0.5 && x < b.maxX + 0.5 && z > b.minZ - 0.5 && z < b.maxZ + 0.5); return !b ? 'beton' : b.tree ? 'kayu' : b.prop ? 'logam' : b.h < 6 ? 'kerikil' : 'beton'; }      // roof tiles crunch
  if (x < -BOUND && z < 560) return Math.abs(x) < BOUND + 500 && soilRimba(x, z) > 0 ? 'rumput' : 'kerikil'; if (x > BOUND && Math.abs(z) < 300) return soilMuara(x, z) ? 'rumput' : 'kerikil';
  if (z > 1500) return nuWorld.offRoad(x, z, 0.2) ? 'rumput' : 'beton'; if (lifeZone() || z < -BOUND - 5) return inBlock(x, z) ? 'ubin' : 'beton'; if (z > BOUND && Math.abs(x) < 6) return 'kayu';
  if (Math.abs(x) > H + 8 || z < -H - 8 || z > H + 8) return 'pasir'; if (!inBlock(x, z)) return 'beton'; const b = blocks[cellIndex(x, z)], dx = Math.abs(x - b.cx), dz = Math.abs(z - b.cz), edge = Math.max(dx, dz) > P / 2 - RW / 2 - 3.5; return edge ? 'ubin' : { alun: 'rumput', kampung: 'kerikil', masjid: 'ubin', pusat: 'ubin', pasar: 'ubin', pantai: 'pasir', rs: 'ubin' }[b.type] || 'beton';
}

/* --------------------------------------------------------------------- HUD */
const el = { cash: $('cash'), stars: $('stars'), health: $('health').firstChild, carbar: $('carbar'), clock: $('clock'), zone: $('zone'), job: $('job'),
  timer: $('timer'), prompt: $('prompt'), banner: $('banner'), fade: $('fade'), speed: $('speed'), carname: $('carname'), tokens: $('tokens'), radio: $('radio'), alam: $('alam'), overlay: $('overlay'), go: $('go') };
function banner(big, small, color = '#ffd23f', secs = 3.5) {
  el.banner.innerHTML = big + (small ? `<small>${small}</small>` : ''); el.banner.classList.toggle('note', !big); el.banner.style.color = color; el.banner.style.opacity = 1; state.bannerT = secs;
}
const MB = JETTY + 40, MBX = 40 - RIMBA.x0, MS = 512 / (2 * MB), mapCv = document.createElement('canvas'); mapCv.width = Math.ceil((MBX + MUARA.x1 + 40) * MS); mapCv.height = 512;
{
  const c = mapCv.getContext('2d'), R = (x0, z0, x1, z1, col) => { c.fillStyle = col; c.fillRect((x0 + MBX) * MS, (z0 + MB) * MS, (x1 - x0) * MS, (z1 - z0) * MS); };
  R(-MBX, -MB, MUARA.x1 + 40, MB, '#1b6f8a'); R(MUARA.x0, MUARA.z0, MUARA.x1, MUARA.z1, '#aaa69c');
  R(H + 7, EZ - 7, 792, EZ + 7, '#3a3c42'); R(553, -226, 567, 232, '#3a3c42'); R(567, 143, 792, 157, '#3a3c42'); R(410, -157, 762, -143, '#3a3c42'); R(718, 186, 792, 246, '#2e6f86'); R(-BOUND, -BOUND, BOUND, BOUND, '#e0cf9f'); R(-4, BOUND, 4, JETTY, '#8a6a45');
  R(RIMBA.x0, RIMBA.z0, RIMBA.x1, RIMBA.z1, '#2c6a33');
  R(CAMP.x - 42, CAMP.z - 40, CAMP.x + 42, CAMP.z + 40, '#8a7450'); R(ADAT.x - 34, ADAT.z - 32, ADAT.x + 34, ADAT.z + 32, '#a99a70'); R(POST.x - 34, RZ + 4, POST.x + 30, RZ + 44, '#b5a888');
  R(SAWIT.x0, SAWIT.z0, SAWIT.x1, SAWIT.z1, '#9bb04a'); R(PEAT.x0, PEAT.z0, PEAT.x1, PEAT.z1, '#3a302a'); R(RIMBA.x0 + 14, CANAL_Z - 3, PEAT.x1, CANAL_Z + 3, '#1c2f3a');
  R(RIMBA.x0 + 12, RZ - 5, -H - 7, RZ + 5, '#a8895c'); R(CAMP.x - 5, CAMP.z + 22, CAMP.x + 5, RZ, '#a8895c'); R(ADAT.x - 5, ADAT.z + 26, ADAT.x + 5, RZ, '#a8895c'); R(-705, RZ, -695, SAWIT.z0 + 4, '#a8895c');
  R(-H - 8, -H - 8, H + 8, H + 8, '#3a3c42');
  const tc = { alun: '#4f9a3f', parkir: '#55575e', kampung: '#a99a80', pasar: '#b08a5a' };
  for (const b of blocks) R(b.x0, b.z0, b.x0 + 60, b.z0 + 60, tc[b.type] || '#8f8b82');
  for (const b of allColliders) if (b.maxX - b.minX > 3) R(b.minX, b.minZ, b.maxX, b.maxZ, '#d6d2c8');
}
const mapCtx = $('map').getContext('2d');
function drawMap() {
  const c = mapCtx, R = 95, zoom = 0.8, a = camYaw - Math.PI, ca = Math.cos(a), sa = Math.sin(a);
  const tm = (wx, wz, edge) => {
    let x = (wx - player.x) * zoom, y = (wz - player.z) * zoom; [x, y] = [x * ca - y * sa, x * sa + y * ca];
    const d = Math.hypot(x, y); if (d > R - 8) { if (!edge) return null; x *= (R - 8) / d; y *= (R - 8) / d; }
    return [R + x, R + y];
  };
  const dot = (p, col, r) => { if (!p) return; c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, 6.3); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke(); };
  c.save(); c.beginPath(); c.arc(R, R, R, 0, 6.3); c.clip();
  c.fillStyle = '#1b6f8a'; c.fillRect(0, 0, 190, 190);
  c.translate(R, R); c.rotate(a); c.scale(zoom / MS, zoom / MS); c.drawImage(mapCv, -(player.x + MBX) * MS, -(player.z + MB) * MS);
  c.fillStyle = '#3a3c42'; c.fillRect((BRX - 15 - player.x) * MS, (JKT.z1 - player.z) * MS, 30 * MS, (-BOUND - JKT.z1) * MS); c.drawImage(nuMap, (NU.x0 - player.x) * MS, (NU.z0 - player.z) * MS, NU.W * 2 * MS, NU.H * 2 * MS); c.drawImage(jMap, (JKT.x0 - player.x) * MS, (JKT.z0 - player.z) * MS, 2 * JKT.hx * MS, 2 * JKT.hz * MS);
  for (const k of KOTA) if (Math.abs(player.x - k.x) < KH + 260 && Math.abs(player.z - k.z) < KH + 260) c.drawImage(k.map, (k.x0 - player.x) * MS, (k.z0 - player.z) * MS, 2 * KH * MS, 2 * KH * MS);
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const w of WORKSHOPS) dot(tm(w.x, w.z, false), '#5dff8a', 4);
  for (const u of USE) if ((u.kind === 'rs' || u.kind === 'polisi') && dist2(u.x, u.z, player.x, player.z) < 400) { const q = tm(u.x, u.z, false); if (q) { c.fillStyle = u.kind === 'rs' ? '#ffffff' : '#2f6fe0'; c.fillRect(q[0] - 6, q[1] - 6, 12, 12); c.fillStyle = u.kind === 'rs' ? '#d7263d' : '#ffffff'; if (u.kind === 'rs') { c.fillRect(q[0] - 1.5, q[1] - 4.5, 3, 9); c.fillRect(q[0] - 4.5, q[1] - 1.5, 9, 3); } else { c.beginPath(); c.arc(q[0], q[1], 3, 0, 6.3); c.fill(); } } }
  for (const k of cars) if (k.mode === 'chase') dot(tm(k.x, k.z, false), (state.t * 4 | 0) % 2 ? '#ff3344' : '#3366ff', 4);
  if (misi.rute.path) { const p = misi.rute.path; c.strokeStyle = job.m ? '#ffd23f' : misi.pin ? misi.pin.css : '#35e0ff'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < p.length; i++) { let x = (p[i][0] - player.x) * zoom, y = (p[i][1] - player.z) * zoom; [x, y] = [R + x * ca - y * sa, R + x * sa + y * ca]; i ? c.lineTo(x, y) : c.moveTo(x, y); if (Math.hypot(x - R, y - R) > R * 1.6) break; } c.stroke(); }
  if (job.spot && !job.m) dot(tm(job.spot.x, job.spot.z, true), '#35e0ff', 6);
  { const e = job.m ? null : ramai.dot(); if (e) dot(tm(e.x, e.z, true), (state.t * 3 | 0) % 2 ? '#ffd23f' : '#ff6b57', 6.5); }
  if (!job.m) { for (const k of [{ pos: POST, css: '#9dff5a' }, ...CAMPS]) if (!(k.lock && k.lock())) { const d = dist2(k.pos.x, k.pos.z, player.x, player.z); if (d < 420) dot(tm(k.pos.x, k.pos.z, true), k.css, d < 200 ? 5 : 3.5); } if (misi.pin) dot(tm(misi.pin.x, misi.pin.z, true), misi.pin.css, 7); }
  if (job.m) { const t = jobTarget(); if (t) dot(tm(t.x, t.z, true), '#ffd23f', 6); }
  const n = tm(player.x, player.z - 1000, true); c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('U', n[0], n[1]);
  const h = player.car ? player.car.h : player.h, fx = Math.sin(h), fz = Math.cos(h), dx = fx * ca - fz * sa, dy = fx * sa + fz * ca;
  c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath();
  c.moveTo(R + dx * 9, R + dy * 9); c.lineTo(R - dx * 6 - dy * 6, R - dy * 6 + dx * 6); c.lineTo(R - dx * 6 + dy * 6, R - dy * 6 - dx * 6); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
const seen = {};
function fresh(node, key, secs) {      // on a phone some texts show only for a while after they change; true while this one is new
  const s = seen[node.id] || (seen[node.id] = { key: null, till: 0 }); if (s.key !== key) { s.key = key; s.till = state.t + secs; } const on = state.t < s.till; node.classList.toggle('new', on); return on;
}
function touchMode() {      // which on-screen buttons make sense right now
  const c = player.car, w = player.wall, high = player.y > 3 && !player.air, gate = c && USE.some(u => u.kind === 'gate' && dist2(u.x, u.z, player.x, player.z) < 9);
  touch.update({ kind: c ? c.spec.air ? 'air' : 'car' : 'foot', run: !!state.autoRun, menu: state.paused || !state.started, map: bm.on,
    show: { KeyF: c || state.hidden ? true : !state.dead && !!nearestCar(), KeyE: c ? gate || (/^(ambulans|damkar)$/.test(c.spec.key) && !job.m) || !!cerita.photo || ramai.dial || heboh.irama.on : !state.hidden && (!!useTarget() || !!cerita.photo || !!cerita.dial || ramai.dial), KeyC: c ? true : !!(state.hidden || w || high || player.climbing), Space: !state.hidden },
    names: c ? c.spec.bell ? { KeyH: 'BELL' } : c.spec.power ? { KeyH: { air: 'WATER', bas: 'BASS', angin: 'TELOLET' }[c.spec.power], ...(c.spec.power === 'air' && !job.m ? { KeyE: 'CALL' } : null) } : null : { KeyF: state.hidden ? 'COME OUT' : 'GET IN', KeyC: state.hidden ? 'COME OUT' : high || player.climbing ? 'DOWN' : 'HIDE', Space: w && w.h < 90 ? 'CLIMB' : 'JUMP' } });
}
function updateHUD() {
  el.cash.textContent = rupiah(state.cash);
  [...el.stars.children].forEach((s, k) => s.className = k < state.wanted ? 'on' : '');
  el.stars.className = state.wanted && state.evadeT > 2 ? 'flash' : '';
  el.health.style.width = clamp(player.hp / maxHp() * 100, 0, 100) + '%';
  const c = player.car;
  el.carbar.style.visibility = c ? 'visible' : 'hidden';
  if (c) el.carbar.firstChild.style.width = clamp(c.hp / c.spec.hp * 100, 0, 100) + '%';
  const hh = Math.floor(state.time), mm = Math.floor((state.time % 1) * 60);
  el.clock.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ' WIB';
  el.zone.textContent = zoneName(player.x, player.z); fresh(el.zone, el.zone.textContent, 5);
  el.speed.innerHTML = c ? Math.round(c.speed * 3.6) + '<small>km/j</small>' : '';
  const small = touch.on || touch.phone;
  el.carname.textContent = c && small ? c.spec.air ? Math.round(c.ay - groundY(c.x, c.z)) + ' m up' : '' : c ? c.spec.name + (c.spec.air ? ' · ' + Math.round(c.ay - groundY(c.x, c.z)) + ' m' : c.spec.era ? ' · ' + c.spec.era : '') : touch.on ? '' : (state.autoRun ? 'RUN MODE ON · X = walk' : 'WALK · hold Shift or press X to run');
  el.tokens.textContent = `◆ ${state.tokens}/${tokens.length}  ·  jobs ${state.jobs}  ·  rimba ${rimba.stage}  ·  kayu ${CAMPS[0].stage}  ·  korupsi ${CAMPS[1].stage}  ·  ♥ ${state.rep}  ·  amarah ${Math.round(state.anger)}%  ·  pajak ${(state.tax * 100).toFixed(1)}%${ramai.line()}`;
  el.radio.textContent = '♪ ' + audio.stationName() + (small ? '' : '  [R next · T game/live]'); fresh(el.radio, audio.stationName(), 5);
  touchMode(); const ev = job.m ? null : ramai.ev, read = fresh(el.job, job.m ? job.m.title + job.m.step : ev ? ev.name : alam.site ? alam.site.key : '', 9) || el.job.classList.contains('open');
  el.job.innerHTML = small && !read ? `<span style="color:#ffd23f">${job.m ? job.m.title : ev ? ev.name : alam.site ? alam.site.name : 'Find a job'}</span> ▸` : touch.words(job.m ? `<span style="color:#ffd23f">${job.m.title}</span><br>${job.m.steps[job.m.step].text}${stepNote()}${misi.note()}${misi.far && !(player.car && player.car.spec.air) ? '<br><span style="opacity:.8;font-size:.8em;font-weight:400">Far away: press <b>1</b> for the map to travel, or fly.</span>' : ''}` : ramai.note() || alam.note() || `${misi.pin ? `The arrows lead to <span style="color:${misi.pin.css}">${misi.pin.name}</span>.` : 'Follow the <span style="color:#35e0ff">blue light</span> to find a job.'} <span style="opacity:.75;font-weight:400">${small ? 'Somebody waits beside every light on the map. <b>☰</b> then <b>MISSIONS</b> opens the mission book with everything there is to do. Tap the small map to travel to the islands and the other cities.' : '<b>6</b> opens the mission book, <b>1</b> the map.'}</span>`);
  el.alam.textContent = alam.line();
  el.timer.textContent = job.m && job.m.t != null ? Math.max(0, Math.ceil(job.m.t)) + ' s' : '';
  let pr = ''; const signs = [];
  if (!state.dead) {
    if (c) { if (c.burnT > 0) pr = 'It is going to blow! Press <b>F</b> to bail out'; else if (c.spec.key === 'ambulans' && !job.m) pr = 'Press <b>E</b> to take an ambulance call'; else if (c.spec.power) pr = (heboh.irama.on ? '' : ramai.prompt()); else if (c.spec.air) pr = c.spec.air === 'heli' ? '<b>Space</b> up · <b>C</b> down · <b>W S</b> forward / back · <b>A D</b> turn' : '<b>W</b> throttle · <b>Space</b> climb (needs speed) · <b>C</b> descend · <b>A D</b> turn'; }
    else if (state.hidden) pr = 'Hiding inside. Press <b>C</b> to come out';
    else { const n = nearestCar(), w = player.wall, u = useTarget(); if (u || n) { if (u) signs.push(signOf(u)); if (n) signs.push({ code: 'KeyF', key: u ? 'F' : 'E', name: n.spec.name, act: n.mode === 'traffic' ? 'Take it' : n.spec.bike ? 'Ride' : n.spec.boat ? 'Board' : 'Get in', x: n.x, y: n.y + Math.min(2.6, n.spec.cab ? n.spec.cab + 1.5 : 1.9), z: n.z }); } else if (player.y > 3 && !player.air && !player.climbing) pr = 'Way down: step off the edge and hold <b>C</b> to climb down';
      else if (w && w.h < 90 && !player.climbing) pr = 'Hold <b>Space</b> to climb' + (!w.prop && w.h >= 3 && player.y < 0.5 ? ' · <b>C</b> to hide inside' : ''); }
  }
  pr = alam.prompt() || pr; pr = touch.words(pr); el.prompt.innerHTML = pr; el.prompt.style.display = pr ? 'block' : 'none'; if (cerita.photo && !cerita.dial) { signs.length = 0; signs.push({ code: 'KeyE', key: 'E', name: '', act: 'Take the picture', x: player.x, y: player.y + 0.4, z: player.z }); } play.offer(state.paused || bm.on || misi.isOpen() || misi.shown === 'ask' || player.entering ? [] : signs); play.lit({ KeyX: state.autoRun, KeyV: play.lock, KeyU: skillEl.style.display !== 'none', KeyJ: misi.isOpen() });
}
const SIGN = { gate: 'Travel gate', warung: 'Food stall', rs: 'Hospital', polisi: 'Police station' };
function signOf(u) {      // what floats over the thing E would use
  const up = s => s[0].toUpperCase() + s.slice(1); if (u.ped) return { code: 'KeyE', key: 'E', name: u.ped.name || 'Resident', act: up(u.label), x: u.ped.x, y: u.ped.y + 2.15, z: u.ped.z };
  if (u.sign) return { code: 'KeyE', key: 'E', ...u.sign, x: u.x, y: groundY(u.x, u.z) + 1.9, z: u.z };
  const name = SIGN[u.kind] || '', text = u.kind === 'gate' ? up(u.label.replace(/^travel (back )?to /, 'To ')) : up(u.label.replace(/ at (the )?(hospital|police station|warung)/, '').replace(/^eat( and drink)?/, 'Eat')); return { code: 'KeyE', key: 'E', name, act: text, x: u.x, y: groundY(u.x, u.z) + 1.7, z: u.z };
}

/* ---------------------------------------------------------------- missions */
const job = { m: null, spot: null, wait: 0 };
const GARAGE = { x: roadC(4) + P / 2, z: roadC(8) };
function roadSpot(fx, fz, minD, maxD) {
  let best = null;
  for (let t = 0; t < 120; t++) {
    const i = Math.floor(Math.random() * (N + 1)), j = Math.floor(Math.random() * N), v = Math.random() < 0.5;
    const s = v ? { x: roadC(i), z: roadC(j) + P / 2 } : { x: roadC(j) + P / 2, z: roadC(i) };
    best = s; const d = dist2(s.x, s.z, fx, fz); if (d >= minD && d <= maxD) return s;
  }
  return best;
}
function zoneSpot(zone, fx, fz, minD, maxD) {      // a clear point on a real street of a district
  let best = null;
  for (let t = 0; t < 300; t++) { const r = zone.routes[Math.floor(Math.random() * zone.routes.length)]; if (!r.drive) continue; const [x, z] = r.p[Math.floor(Math.random() * r.p.length)];
    if (!isLand(x, z, -8) || cells[cellIndex(x, z)].some(b => x > b.minX - 1.6 && x < b.maxX + 1.6 && z > b.minZ - 1.6 && z < b.maxZ + 1.6)) continue;
    best = best || { x, z }; const d = dist2(x, z, fx, fz); if (d >= minD && d <= maxD) return { x, z }; }
  return best || { x: fx, z: fz };
}
const spotIn = (zone, fx, fz, minD, maxD) => zone ? zoneSpot(zone, fx, fz, minD, maxD) : roadSpot(fx, fz, minD, maxD);
const patient = makePerson(0xf2f2f2, 0x33415c, 0xc68642, 0, 'agus', {}); patient.g.visible = false; patient.g.rotation.x = -Math.PI / 2; scene.add(patient.g);
function startAmbulance() {
  const amb = player.car; if (!amb || amb.spec.key !== 'ambulans' || job.m || state.dead) return;
  let h = null, hd = 700; for (const u of USE) if (u.kind === 'rs') { const d = dist2(u.x, u.z, player.x, player.z); if (d < hd) { hd = d; h = u; } }
  if (!h) { banner('', 'No hospital near enough to take calls from here.', '#fff', 2.5); return; }
  const zone = lifeZone(), A = spotIn(zone, h.x, h.z, 100, 320), lvl = Math.floor(state.amb / 3), d1 = dist2(player.x, player.z, A.x, A.z), d2 = dist2(A.x, A.z, h.x, h.z), name = h.name || 'the hospital';
  jobMarker.visible = false; sfx.pick();
  job.m = { title: 'AMBULANS', side: true, amb: A, reward: Math.round((300000 + d2 * 600 + lvl * 100000) / 1000) * 1000, steps: [
    { pos: A, r: 7, hold: 3, needCar: amb, time: d1 / Math.max(7, 9 - lvl) + 30, text: 'A call: someone is hurt. Get there in the ambulance and lift them aboard.' },
    { pos: { x: h.x, z: h.z }, r: 8, needCar: amb, time: d2 / Math.max(7, 9 - lvl) + 30, text: `Take the patient to ${name}.` }] };
  openJob(job.m, null); banner('AMBULANS', 'Someone needs you. Drive carefully and fast.', '#ff6b81', 4);
}
function newJobSpot() { const zone = lifeZone(); job.zone = zone; job.spot = spotIn(zone, player.x, player.z, 70, 260); jobMarker.position.set(job.spot.x, 0, job.spot.z); jobMarker.visible = true; }
const jobTypes = zone => zone ? ['kurir', 'ojek', 'balap'] : ['kurir', 'titipan', 'balap'], jobType = () => replay && replay.key === 'kerja' ? replay.type : jobTypes(lifeZone())[state.jobs % 3];
let replay = null;      // a mission picked again in the book: { key, i } or { key: 'kerja', type }
const JOBS = { kurir: 0, titipan: 1, balap: 2, ojek: 3 };
/** somebody at a light asks: what they want is known before anything is set up */
function askFor(key, i, lvl, giver, css, pos, go) { const [title, pay] = BOOK[key][i]; misi.ask({ key, title, giver, css, pos, reward: pay + lvl * (key === 'kerja' ? [100000, 200000, 150000, 100000][i] : 100000), go }); }
function again(pos, go) { return () => { if (state.dead) return; if (player.car) exitCar(true); state.wanted = 0; setHunt(0); state.evadeT = 0; for (const c of cars) if (c.mode === 'chase') toTraffic(c); player.x = pos.x; player.z = pos.z; player.y = groundY(pos.x, pos.z); player.vy = 0; player.hp = Math.max(player.hp, maxHp() * 0.7); job.wait = 0; go(); }; }
function startJob(type = jobType()) {
  const zone = lifeZone(), lvl = Math.floor(state.jobs / 3), from = { x: job.spot.x, z: job.spot.z }, fresh = type === jobTypes(zone)[state.jobs % 3]; replay = null;
  jobMarker.visible = false; sfx.pick();
  if (type === 'ojek') {
    const A = spotIn(zone, player.x, player.z, 80, 260), B = spotIn(zone, A.x, A.z, 200, 480);
    job.m = { title: 'OJEK', reward: 400000 + lvl * 100000, steps: [
      { pos: A, r: 6, hold: 2, needVehicle: true, text: 'A passenger is waiting. Pick them up (any vehicle).' },
      { pos: B, r: 6, needVehicle: true, time: dist2(A.x, A.z, B.x, B.z) / (8 + lvl) + 22, text: 'Take them where they are going.' }] };
  } else if (type === 'kurir') {
    const A = spotIn(zone, player.x, player.z, zone ? 90 : 140, zone ? 260 : 380), B = spotIn(zone, A.x, A.z, zone ? 180 : 260, zone ? 450 : 620);
    job.m = { title: 'KURIR KILAT', reward: 350000 + lvl * 100000, steps: [
      { pos: A, text: 'Pick up the nasi kotak order.' },
      { pos: B, text: 'Deliver it while it is still hot!', time: dist2(A.x, A.z, B.x, B.z) / (9 + lvl) + 18 }] };
  } else if (type === 'titipan') {
    const A = roadSpot(player.x, player.z, 150, 420), vert = Math.abs(((A.x + H) % P)) < 1;
    if (player.car === missionCar) exitCar(true);
    placeCar(missionCar, A.x + (vert ? 6.7 : 0), A.z + (vert ? 0 : 6.7), vert ? 0 : -Math.PI / 2, 'parked');
    job.m = { title: 'MOBIL TITIPAN', reward: 800000 + lvl * 200000, steps: [
      { car: missionCar, text: 'Take the pink Halilintar GT.' },
      { pos: GARAGE, needCar: missionCar, text: 'Bring it to the harbour garage in one piece.' }] };
  } else {
    const steps = []; let p = { x: player.x, z: player.z }, total = 0;
    for (let k = 0; k < 6; k++) { const q = spotIn(zone, p.x, p.z, zone ? 110 : 150, zone ? 260 : 330); total += dist2(p.x, p.z, q.x, q.z); steps.push({ pos: q, needVehicle: true, text: `Balap liar - checkpoint ${k + 1}/6 (any vehicle).` }); p = q; }
    steps[0].time = total / (11 + lvl) + 35;
    job.m = { title: 'BALAP LIAR', reward: 600000 + lvl * 150000, steps };
  }
  job.m.giver = type; job.m.replay = !fresh; openJob(job.m, again(from, () => startJob(type)));
}
function enterStep() { const s = job.m.steps[job.m.step]; state.ambushT = 0; setHunt(s.hunt); if (s.time) job.m.t = s.time; s.prog = 0; s.near = s.far = 0; if (s.enter) s.enter(); }
function jobTarget() { const s = job.m.steps[job.m.step]; return s.target ? s.target() : s.car || s.chase || s.tail || s.pos; }
function openJob(m, again) { m.step = 0; m.t = null; job.m = m; misi.begin(m, again); enterStep(); }      // the start of every mission
function stepNote() {
  const s = job.m.steps[job.m.step]; if (s.note) return s.note();
  if (s.tail) { const d = dist2(player.x, player.z, s.tail.x, s.tail.z); return d < s.min ? ' <b style="color:#ff4d6d">Too close!</b>' : d > s.max ? ' <b style="color:#ff4d6d">You are losing it!</b>' : ` <b style="color:#9dff5a">${Math.round(d)} m</b>`; }
  if (s.hold && s.prog > 0) return ` <b style="color:#9dff5a">${Math.round(Math.min(1, s.prog / s.hold) * 100)}%</b>`;
  if (s.foot && player.car && dist2(player.x, player.z, s.pos.x, s.pos.z) < 14) return ' <b style="color:#ffd23f">Get out first (F).</b>';
  return '';
}
function endJob(ok, why) {
  const m = job.m; job.m = null; objMarker.visible = false; job.wait = 4; setHunt(0); if (ok) m.reward = Math.round(m.reward * misi.finish(true, '', m, m.reward) / 1000) * 1000; else misi.finish(false, why, m, 0);
  if (ok && m.camp && !m.camp.nus && !m.camp.war && !m.camp.kota && m.camp.key !== 'suara' && !m.camp.story && !m.replay && Math.random() < 0.5) state.ambushT = 58;
  if (ok) {
    state.cash += m.reward; sfx.pass(); audio.tell(m.rimba || m.camp && m.camp.key === 'kayu' ? 'hutan' : m.camp && m.camp.key === 'korup' ? 'korupsi' : state.rep > 10 ? 'juara' : ''); calm(m.camp && m.camp.key === 'suara' ? 22 : m.camp && !m.camp.nus ? 12 : 5); if (m.camp && m.camp.key === 'suara') state.tax = Math.max(0.01, state.tax - 0.007);
    if (m.rimba) { if (!m.replay) { rimba.stage++; if (rimba.stage % 7 === 0) banner('RIMBA TERJAGA!', 'The forest is safe, for now. The patrols never end.', '#9dff5a', 5); } }
    else if (m.camp) { const k = m.camp; if (!m.replay) { k.stage++; if (k.stage % k.n === 0 && !k.story) banner(k.finale, k.nus || k.kota ? '' : 'The whole network is exposed, for now.', k.css, 5); } }
    else if (m.side) { state.amb++; state.rep++; } else if (!m.replay) state.jobs++;
    if (m.done) m.done();
  } else { sfx.fail(); if (m.fail) m.fail(); }
  if (m.rimba) rimba.cd = 5; if (m.camp) m.camp.cd = 5;
  if (missionCar.mode !== 'idle' && player.car !== missionCar && (ok || missionCar.mode === 'wreck')) hideCar(missionCar);
}
function updateJob(dt) {
  { const am = job.m && job.m.amb && job.m.step === 0 ? job.m.amb : null; patient.g.visible = !!am; if (am) patient.g.position.set(am.x + 1.6, groundY(am.x, am.z) + 0.18, am.z); }
  if (!job.m) {
    if (job.spot && job.wait <= 0 && lifeZone() !== job.zone) newJobSpot();
    rimba.cd -= dt;
    if (rimba.cd <= 0 && !state.dead && dist2(player.x, player.z, POST.x, POST.z) < 4.5) { const i = replay && replay.key === 'rimba' ? replay.i : rimba.stage % 7; return askFor('rimba', i, Math.floor(rimba.stage / 7), 'rimba', '#9dff5a', POST, () => startRimba(i)); }
    for (const k of CAMPS) { k.cd -= dt; if (k.cd <= 0 && !state.dead && !(k.lock && k.lock()) && dist2(player.x, player.z, k.pos.x, k.pos.z) < 4.5) { const i = replay && replay.key === k.key ? replay.i : k.stage % k.n; return askFor(k.key, i, k.story ? 0 : Math.floor(k.stage / k.n), k.key, k.css, k.pos, () => startCamp(k, i)); } }
    if (job.wait > 0) { job.wait -= dt; if (job.wait <= 0) newJobSpot(); return; }
    if (job.spot && !state.dead && dist2(player.x, player.z, job.spot.x, job.spot.z) < 4.5) { const t = jobType(); askFor('kerja', JOBS[t], Math.floor(state.jobs / 3), t, '#35e0ff', job.spot, () => startJob(t)); }
    return;
  }
  const m = job.m, s = m.steps[m.step], t = jobTarget();
  objMarker.visible = !!t && !s.quiet; if (t) objMarker.position.set(t.x, s.car || s.chase || s.tail ? 2.6 : 0, t.z); let done = false;
  if (m.t != null) { m.t -= dt; if (m.t <= 0) { if (s.late && s.late()) done = true; else return endJob(false, 'Out of time'); } }
  if ((s.car || s.needCar) && (s.car || s.needCar).mode === 'wreck') return endJob(false, 'The vehicle was destroyed');
  if (done) { /* time is up, and it was enough */ } else if (s.play) { const r = s.play(dt); if (typeof r === 'string') return endJob(false, r); if (!job.m) return; done = !!r; }
  else if (s.tail) {
    const d = dist2(player.x, player.z, t.x, t.z);
    s.near = d < s.min ? s.near + dt : Math.max(0, s.near - dt); s.far = d > s.max ? s.far + dt : 0;
    if (s.near > 2.5) return endJob(false, 'The driver spotted you'); if (s.far > 7) return endJob(false, 'You lost the truck');
    if (s.tail.mode === 'wreck') return endJob(false, 'The truck was destroyed'); if (s.tail.gone) done = true;
  } else if (s.chase) { if (s.chase.gone) return endJob(false, s.failText); if (player.car === s.chase || s.chase.stopT > 1.5 || s.chase.mode === 'wreck') done = true; }
  else if (s.car) { if (player.car === s.car) { done = true; crime(2, true); } }
  else if (dist2(player.x, player.z, t.x, t.z) < (s.r || 5) && (!s.needCar || player.car === s.needCar) && (!s.needVehicle || player.car) && (!s.foot || !player.car)) {
    if (s.hold) { s.prog += dt; if (s.fx) s.fx(); done = s.prog >= s.hold; } else done = true;
  }
  if (!done) return;
  if (s.act) s.act();
  m.step++;
  if (m.step >= m.steps.length) {
    if (s.needCar && player.car === s.needCar) { exitCar(true); hideCar(s.needCar); }
    endJob(true);
  } else { sfx.pick(); enterStep(); }
}

/* ----------------------------------------- Jaga Rimba: ranger missions, modelled on real forest protection work */
const rimba = { stage: 0, carry: false, cd: 0, sawT: 0 };
const postMarker = makeMarker(0x9dff5a, 3); postMarker.position.set(POST.x, 0, POST.z); postMarker.visible = true;
{
  const O = rimbaObj, grp = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); return g; };
  for (const [x, z] of [[-630, 150], [-584, 176], [-616, 214], [-578, 242]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), fireMat); m.position.set(x, 1.1, z); scene.add(m); O.fires.push({ x, z, m, on: true }); }
  for (const x of [-800, -745, -612]) { const g = grp(x, CANAL_Z); part(g, L(0x7a5433), 1.0, 1.0, 5.2, 0, 0.3, 0); for (const sz of [-1, 0, 1]) { part(g, L(0xcdbb8f), 0.9, 0.4, 1.3, 0.75, 0.25, sz * 1.5, CAP); part(g, L(0xbfae85), 0.9, 0.4, 1.3, -0.75, 0.25, sz * 1.5, CAP); } g.visible = false; O.dams.push({ x, z: CANAL_Z + 4.6, g }); }
  for (const s of O.saws) { const g = grp(s.x, s.z); part(g, L(0xe8552d), 0.3, 0.28, 0.5, 0, 0.98, -0.1); part(g, L(0x9aa0a6), 0.05, 0.12, 0.7, 0, 0.94, 0.45); part(g, L(0x1c1c1f), 0.08, 0.1, 0.4, 0, 1.17, -0.1); s.g = g; }
  for (const [x, z, ry] of [[-700, SAWIT.z0 + 12, 0], [-762, 200, Math.PI / 2], [-688, 252, Math.PI / 2]]) { const g = board(x + 5, z, ry, ['DISEGEL', 'Kebun sawit di dalam kawasan hutan', 'Lahan dikuasai kembali oleh negara'], '#b01818', '#ffffff', 4.6, 2.3); g.visible = false; O.seals.push({ x, z, g }); }
  O.tape = grp(EXC.x, EXC.z); for (const [w, d, x, z] of [[5.6, 0.06, 0, 3.6], [5.6, 0.06, 0, -3.6], [0.06, 7.2, 2.8, 0], [0.06, 7.2, -2.8, 0]]) part(O.tape, L(0xffd400), w, 0.14, d, x, 1.0, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(O.tape, L(0x333333), 0.08, 1.1, 0.08, sx * 2.8, 0.55, sz * 3.6); O.tape.visible = false;
  for (const [x, z] of [[-640, 138], [-598, 158], [-628, 236], [-592, 222]]) { const g = grp(x, z); for (let k = 0; k < 6; k++) { const a = k * 1.05, r = k ? 2.1 : 0; part(g, L(0x6a523a), 0.09, 1.1, 0.09, Math.sin(a) * r, 0.55, Math.cos(a) * r, CYL); part(g, L(0x3fae45), 0.75, 0.75, 0.75, Math.sin(a) * r, 1.3, Math.cos(a) * r, SPH); } g.visible = false; O.plots.push({ x, z, g }); }
  const ou = grp(OU.x, OU.z), fur = L(0xb5561d), face = L(0x6b4a3a);
  part(ou, fur, 0.62, 0.72, 0.5, 0, 0.55, 0, CAP); part(ou, fur, 0.42, 0.4, 0.42, 0, 1.08, 0.04, SPH); part(ou, face, 0.26, 0.24, 0.16, 0, 1.05, 0.2, SPH);
  for (const sx of [-1, 1]) { part(ou, fur, 0.17, 0.85, 0.17, sx * 0.4, 0.62, 0.05, CAP).rotation.z = sx * 0.25; part(ou, fur, 0.2, 0.42, 0.2, sx * 0.18, 0.16, 0.12, CAP); }
  O.ou = ou;
}
const FACTS = [
  'Peat fires come back every dry season; in 2015 about 2.6 million hectares burned. Manggala Agni crews fight them hotspot by hotspot.',
  'Drained peat burns. Damming plantation canals (sekat kanal) lifts the water table and keeps the peat wet.',
  'Illegal loggers go for valuable hardwoods such as ulin, merbau and meranti, often inside protected forest.',
  'Legal Indonesian timber carries SVLK legality certification and transport papers. This load has neither.',
  'Millions of hectares of oil palm stand inside the state forest zone. Since 2025 the Satgas PKH task force has been taking such estates back.',
  'Bornean, Sumatran and Tapanuli orangutans are all critically endangered. Clearing leaves them stranded in plantations.',
  'Customary forest (hutan adat) is not state forest, the Constitutional Court ruled in 2012. Communities guard and replant it.'];
function placeOu(x, z) { rimbaObj.ou.position.set(x, 0, z); rimbaObj.ou.rotation.set(0, 0, 0); rimbaObj.ou.visible = true; }
function startRimba(k = rimba.stage % 7) {
  const fresh = k === rimba.stage % 7; replay = null; const lvl = Math.floor(rimba.stage / 7), O = rimbaObj, onFoot = ' (on foot)';
  jobMarker.visible = false; sfx.pick();
  if (logTruck.mode !== 'idle' && player.car !== logTruck) hideCar(logTruck);
  if (k === 0 && rimba.stage > 0) { O.dams.forEach(d => d.g.visible = false); O.saws.forEach(s => s.g.visible = true); O.seals.forEach(s => s.g.visible = false); O.plots.forEach(p => p.g.visible = false); O.tape.visible = false; placeOu(OU.x, OU.z); }
  let m;
  if (k === 0) {
    O.fires.forEach(f => f.on = true);
    m = { title: 'PADAMKAN KARHUTLA', reward: 600000, steps: O.fires.map((f, i) => ({ pos: f, r: 9, hold: 4, text: `Peat fire ${i + 1}/4: stay close and pump water until it is out. Not too close!`,
      fx: () => { if (Math.random() < 0.5) puff(f.x + mr(-1.5, 1.5), 1, f.z + mr(-1.5, 1.5), mr(-1, 1), mr(2, 4), mr(-1, 1), 1.2, 1, 4, 1, 1, 1, 0.55, false); }, act: () => { f.on = false; sfx.spray(); } })) };
    m.steps[0].time = Math.max(120, 210 - lvl * 20);
  } else if (k === 1) {
    O.dams.forEach(d => d.g.visible = false);
    m = { title: 'SEKAT KANAL', reward: 500000, steps: O.dams.map((d, i) => ({ pos: d, r: 4.5, hold: 3.5, foot: true, text: `Canal block ${i + 1}/3: dam the drainage canal to rewet the peat${onFoot}.`, act: () => { d.g.visible = true; sfx.land(); } })) };
  } else if (k === 2) {
    O.saws.forEach(s => s.g.visible = true);
    m = { title: 'OPERASI GERGAJI', reward: 700000, steps: [{ pos: { x: CAMP.x, z: CAMP.z + 30 }, r: 7, text: 'Chainsaws are running inside the protected forest. Find the logging camp.' },
      ...O.saws.map((s, i) => ({ pos: s, r: 3.4, hold: 2.2, foot: true, text: `Confiscate chainsaw ${i + 1}/3${onFoot}.`, act: () => { s.g.visible = false; sfx.pick(); } }))] };
  } else if (k === 3) {
    if (player.car === logTruck) exitCar(true);
    placeCar(logTruck, CAMP.x, CAMP.z + 36, 0, 'convoy'); logTruck.cruise = 12.5; logTruck.gone = false; logTruck.stopT = 0;
    logTruck.wp.push([CAMP.x - 1, RZ - 22], [CAMP.x + 16, RZ - LANE], [-H - 12, RZ - LANE], [roadC(5) - 10, RZ - LANE], [roadC(5) + LANE, RZ + 12], [roadC(5) + LANE, roadC(8) - 10], [roadC(5) - 8, roadC(8) + LANE], [GARAGE.x + 4, roadC(8) + LANE]);
    m = { title: 'HADANG TRUK KAYU', reward: 900000, fail: () => { if (player.car !== logTruck) hideCar(logTruck); },
      steps: [{ chase: logTruck, failText: 'The illegal logs reached the harbour', text: 'A log truck with no papers is heading for Pelabuhan Karang. Block its path or climb in and take it.', act: () => { if (logTruck.mode === 'convoy') logTruck.mode = 'parked'; } },
        { pos: YARD, r: 6, needCar: logTruck, text: 'Drive the truck to the ranger post as evidence.' }] };
  } else if (k === 4) {
    O.seals.forEach(s => s.g.visible = false); O.tape.visible = false;
    m = { title: 'SEGEL KEBUN SAWIT', reward: 800000, steps: [...O.seals.map((s, i) => ({ pos: s, r: 4.5, hold: 2.5, foot: true, text: `Seizure board ${i + 1}/3: mark the illegal oil-palm estate${onFoot}.`, act: () => { s.g.visible = true; sfx.land(); } })),
      { pos: { x: EXC.x + 5, z: EXC.z }, r: 5, hold: 4, foot: true, text: `Seal the excavator that is opening new forest${onFoot}.`, act: () => { O.tape.visible = true; sfx.door(); } }] };
  } else if (k === 5) {
    rimba.carry = false; placeOu(OU.x, OU.z);
    m = { title: 'EVAKUASI ORANGUTAN', reward: 750000, fail: () => { rimba.carry = false; placeOu(OU.x, OU.z); },
      steps: [{ pos: OU, r: 3.6, hold: 2.5, foot: true, text: `An orangutan is stranded among the oil palms. Approach slowly${onFoot}.`, act: () => { rimba.carry = true; sfx.pick(); } },
        { pos: YARD, r: 6, time: 160, text: 'It is holding on to you. Bring it to the rescue crate at the ranger post.', act: () => { rimba.carry = false; placeOu(YARD.x, YARD.z + 9); rimbaObj.ou.position.y = 0.2; } }] };
  } else {
    O.plots.forEach(p => p.g.visible = false);
    m = { title: 'TANAM KEMBALI', reward: 650000, steps: [{ pos: NURS, text: 'Collect peat-swamp seedlings (jelutung, ramin, meranti rawa) at the Kampung Adat nursery.' },
      ...O.plots.map((p, i) => ({ pos: p, r: 4.5, hold: 2.5, foot: true, text: `Plant plot ${i + 1}/4 on the burnt peat${onFoot}.`, act: () => { p.g.visible = true; sfx.land(); } }))] };
  }
  m.rimba = true; m.giver = 'rimba'; m.css = '#9dff5a'; m.replay = !fresh; m.reward += lvl * 100000; openJob(m, again(POST, () => startRimba(k)));
  banner('', FACTS[k], '#9dff5a', 9);
}
function updateRimba(dt) {
  const O = rimbaObj, px = player.x, pz = player.z;
  postMarker.visible = !job.m; postMarker.scale.copy(jobMarker.scale);
  if (rimba.carry) { const c = player.car; O.ou.position.set(px - Math.sin(player.h) * 0.42, player.y + (c ? (c.spec.bike ? 0.75 : 0.9) : 0.55), pz - Math.cos(player.h) * 0.42); O.ou.rotation.set(0.25, player.h, 0); }
  if (px > -BOUND + 260) return;
  for (const f of O.fires) {
    f.m.visible = f.on; if (!f.on) continue;
    const d = dist2(f.x, f.z, px, pz); f.m.scale.set(1 + Math.random() * 0.3, 0.9 + Math.random() * 0.9, 1 + Math.random() * 0.3);
    if (d < 260 && Math.random() < dt * 5) puff(f.x + mr(-1.2, 1.2), 2, f.z + mr(-1.2, 1.2), mr(0.4, 1.4), mr(2.5, 4.5), mr(-0.4, 0.4), 3.2, 2, 9, 0.2, 0.19, 0.18, 0.55, false);
    if (d < 90 && Math.random() < dt * 5) puff(f.x + mr(-1, 1), 0.8, f.z + mr(-1, 1), mr(-0.4, 0.4), mr(2, 4), mr(-0.4, 0.4), 0.6, 1.6, 0.3, 6, 2.2, 0.4, 0.9, true);
    if (!player.car && d < 2.5 && !state.dead) hurt(dt * 22);
  }
  if (O.saws.some(s => s.g.visible)) { rimba.sawT -= dt; const d = dist2(px, pz, CAMP.x, CAMP.z); if (rimba.sawT <= 0 && d < 190) { rimba.sawT = mr(0.8, 2.4); sfx.saw(1, CAMP); } }
}

/* ------------------------- Buru Kayu and Buru Koruptor: follow the logs, then follow the money (Muara Kayu) */
{
  const O = muaraObj, grp = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); return g; };
  O.stacks.forEach((s, i) => { const g = grp(s.sx, s.sz); part(g, L(i % 2 ? 0x35c46a : 0xe0312e), 0.9, 0.9, 0.9, 0, 2.3, 0, SPH); part(g, L(0xf5f5f5), 0.5, 0.34, 0.05, (s.x - s.sx) * 0.35, 0.9, (s.z - s.sz) * 0.35); g.visible = false; s.g = g; s.legal = !!(i % 2); });
  O.blade = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0xc4c8cf, metalness: 1, roughness: 0.3 })); O.blade.rotation.z = Math.PI / 2; O.blade.position.set(680, 1.5, 190); scene.add(O.blade);
  for (const x of [676, 704]) { const g = board(x, -177, 0, ['DISITA NEGARA', 'Aset hasil tindak pidana', 'Dilarang masuk'], '#b01818', '#ffffff', 4.6, 2.3); g.visible = false; O.seals.push({ x, z: -174, g }); }
  O.clerk = makePerson(0x2e4057, 0x2b2d42, 0xd9a066, 1); O.regent = makePerson(0xff7a00, 0x2b2d42, 0xc68642, 2, 'budi', { shirt: 0xff7a00, pants: 0x2b2d42 });
}
const putPerson = (m, x, z, h = 0) => { m.g.position.set(x, groundY(x, z), z); m.g.rotation.set(0, h, 0); m.g.visible = true; };
putPerson(muaraObj.clerk, DIN.x, DIN.z + 1.5, Math.PI); putPerson(muaraObj.regent, BUP.x, BUP.z - 1.5, 0); muaraObj.regent.g.visible = false;
const E_ = Math.PI / 2;
function flee(car, x, z, h, cruise, wps) { if (player.car === car) exitCar(true); placeCar(car, x, z, h, 'convoy'); car.cruise = cruise; car.gone = false; car.stopT = 0; car.wp.push(...wps); if (car.rider) car.rider.visible = true; }
const park = car => { if (car.mode === 'convoy') car.mode = 'parked'; };
function buildKayu(k, lvl) {
  const O = muaraObj, onFoot = ' (on foot)';
  if (k === 0) return { title: 'JEJAK TRUK', reward: 700000, fail: () => { if (player.car !== logTruck) hideCar(logTruck); },
    steps: [{ pos: { x: roadC(0) + 12, z: RZ + 13 }, r: 6, text: 'A truck is hauling logs out of the forest. Wait for it at the west gate of the city.',
        act: () => flee(logTruck, -H - 30, RZ - LANE, E_, 12.5, [[roadC(9) - 12, RZ - LANE], [roadC(9) - LANE, RZ - 12], [roadC(9) - LANE, EZ + 8], [roadC(9) + 10, EZ - LANE], [548, EZ - LANE], [560 + LANE, EZ + 10], [560 + LANE, 138], [574, 150 - LANE], [648, 150 - LANE]]) },
      { tail: logTruck, min: 9, max: 85, text: 'Tail the truck and see where the logs go. Stay back, but do not lose it.', act: () => park(logTruck) }] };
  if (k === 1) { O.stacks.forEach(s => s.g.visible = false);
    return { title: 'CEK BARCODE', reward: 500000, steps: O.stacks.map((s, i) => ({ pos: s, r: 4, hold: 2.5, foot: true, text: `Scan log stack ${i + 1}/4 for barcode tags${onFoot}. Red means no tag: illegal.`, act: () => { s.g.visible = true; s.legal ? sfx.pick() : sfx.fail(); } })) }; }
  if (k === 2) { O.sawOn = true;
    return { title: 'GEREBEK SAWMILL', reward: 900000, fail: () => { if (player.car !== blackCar) hideCar(blackCar); },
      steps: [{ pos: SAWOFF, r: 4, hold: 3, foot: true, text: `Seize the ledger in the sawmill office${onFoot}.`, act: () => sfx.pick() },
        { pos: SAW, r: 4.5, hold: 3, foot: true, text: `Shut down the saw line${onFoot}.`, act: () => { O.sawOn = false; sfx.door('gerbang');
          flee(blackCar, 660, 150 + LANE, -E_, 16 + lvl, [[568, 150 + LANE], [560 - LANE, 140], [560 - LANE, EZ + 10], [546, EZ + LANE], [roadC(6) + 12, EZ + LANE], [roadC(6) + LANE, EZ + 12], [roadC(6) + LANE, roadC(8) - 10], [roadC(6) - 8, roadC(8) + LANE], [GARAGE.x + 6, roadC(8) + LANE]]); } },
        { chase: blackCar, failText: 'The timber boss reached his boat', text: 'The cukong is running for the harbour in a black sedan. Block him or ram him to a stop!', act: () => park(blackCar) }] }; }
  return { title: 'TAHAN TONGKANG', reward: 800000, steps: O.bollards.map((b, i) => ({ pos: b, r: 4, hold: 3, foot: true, time: i ? 0 : Math.max(70, 120 - lvl * 10), text: `The barge is about to sail. Seal mooring line ${i + 1}/3${onFoot}.`, act: () => sfx.door() })) };
}
function buildKorup(k, lvl) {
  const O = muaraObj, onFoot = ' (on foot)';
  if (k === 0) { O.escort = null; putPerson(O.clerk, DIN.x, DIN.z + 1.5, Math.PI);
    return { title: 'LINDUNGI PELAPOR', reward: 600000, fail: () => { O.escort = null; putPerson(O.clerk, DIN.x, DIN.z + 1.5, Math.PI); },
      steps: [{ pos: DIN, r: 4, text: 'A clerk at Dinas Kehutanan wants to report forged logging permits. Meet her.', act: () => { O.escort = O.clerk; sfx.pick(); } },
        { pos: KYARD, r: 6, needVehicle: true, time: Math.max(60, 100 - lvl * 10), text: 'Drive her to the commission office before the cukong finds out (any vehicle).', act: () => { O.escort = null; putPerson(O.clerk, KOM.x + 6, KOM.z + 9, Math.PI); } }] }; }
  if (k === 1) return { title: 'JEJAK UANG', reward: 700000, steps: [
    { pos: DIN, r: 4, hold: 3, foot: true, text: `Copy the forged permit file at Dinas Kehutanan${onFoot}.`, act: () => sfx.pick() },
    { pos: BANK, r: 4, hold: 3, foot: true, text: `Pull the transfer records at Bank Kirana${onFoot}.`, act: () => sfx.pick() },
    { pos: SAWOFF, r: 4, hold: 3, foot: true, text: `Photograph the payment ledger at the sawmill office${onFoot}.`, act: () => sfx.pick() }] };
  if (k === 2) return { title: 'OPERASI TANGKAP TANGAN', reward: 1000000, fail: () => { if (player.car !== blackCar) hideCar(blackCar); },
    steps: [{ pos: STAKE, r: 5, hold: 6, text: 'Stake out the restaurant car park and wait for the envelope to change hands.',
        act: () => { sfx.star(); flee(blackCar, 630, 74, -E_, 16 + lvl, [[572, 74], [560 - LANE, 62], [560 - LANE, EZ + 10], [546, EZ + LANE], [roadC(7) + 12, EZ + LANE], [roadC(7) - LANE, EZ - 10], [roadC(7) - LANE, roadC(0) + 14]]); } },
      { chase: blackCar, failText: 'The courier got away with the cash', text: 'Now! The courier is driving off with the bribe. Stop the black sedan!', act: () => park(blackCar) }] };
  if (k === 3) { O.seals.forEach(s => s.g.visible = false); if (player.car === superCar) exitCar(true); placeCar(superCar, VCAR.x, VCAR.z, 0, 'parked');
    return { title: 'SITA ASET', reward: 900000, fail: () => { if (player.car !== superCar) hideCar(superCar); },
      steps: [...O.seals.map((s, i) => ({ pos: s, r: 4.5, hold: 2.5, foot: true, text: `Seizure board ${i + 1}/2 at the cukong's villa${onFoot}.`, act: () => { s.g.visible = true; sfx.land(); } })),
        { pos: VCAR, r: 5, needCar: superCar, text: 'Get into the supercar bought with bribe money.' },
        { pos: KYARD, r: 6, needCar: superCar, text: 'Deliver it to the commission office for the state auction. No scratches!' }] }; }
  O.escort = null; putPerson(O.regent, BUP.x, BUP.z - 1.5, 0);
  return { title: 'ANTAR KE TIPIKOR', reward: 1200000, fail: () => { O.escort = null; O.regent.g.visible = false; },
    steps: [{ pos: BUP, r: 4.5, hold: 3, foot: true, text: `The regent who sold the permits is at Kantor Bupati. Arrest him${onFoot}.`, act: () => { O.escort = O.regent; sfx.star(); } },
      { pos: COURT, r: 6, needVehicle: true, time: Math.max(70, 110 - lvl * 10), text: 'Take him to the Tipikor court (any vehicle).', act: () => { O.escort = null; putPerson(O.regent, COURT.x + 4, COURT.z + 3, Math.PI); } }] };
}
const CAMPS = [
  { key: 'kayu', pos: GAK, color: 0xffa23a, css: '#ffa23a', n: 4, stage: 0, cd: 0, build: buildKayu, finale: 'JARINGAN KAYU TERBONGKAR!', facts: [
    'Illegal logs are often laundered: mixed with legal timber at a sawmill and sold on with borrowed documents.',
    'Legal logs in Indonesia carry a barcode tag registered in the online SIPUHH system, so each one can be traced back to its felling site.',
    'Forestry investigators (Gakkum) can add money-laundering charges to forestry charges, to reach the financiers and not only the men with chainsaws.',
    'Much illegal timber leaves by sea. Shipments of merbau from Papua have been seized in containers at major ports.'] },
  { key: 'korup', pos: KOM, color: 0xff5a7a, css: '#ff5a7a', n: 5, stage: 0, cd: 0, build: buildKorup, finale: 'KORUPTOR TERTANGKAP!', facts: [
    'Witnesses and whistleblowers in Indonesia can ask for protection from LPSK, the Witness and Victim Protection Agency.',
    'Bribes for forestry and plantation permits are a recurring pattern: governors and regents have gone to prison for them.',
    'An OTT (operasi tangkap tangan) is a sting: investigators move in at the moment the bribe changes hands.',
    'Under the money-laundering law (TPPU), houses, cars and land bought with crime proceeds can be seized and auctioned for the state.',
    'Corruption cases go to special Tipikor courts. Detainees of the anti-graft commission are led in wearing orange vests.'] }];

/* --------------------------- Nusantara: one mission per island group, each built on a real, current problem there */
{
  const st = (key, text, o = {}) => ({ pos: nuSites[key], r: 7, hold: 3, text, ...o }), mk = (key, hub, color, css, title, reward, finale, fact, steps) => ({ key, nus: true, pos: nuSites[hub], color, css, n: 1, stage: 0, cd: 0, finale, facts: [fact],
    build: lvl => { const m = { title, reward, steps: steps() }; m.steps[0].time = Math.max(200, 420 - lvl * 30); return m; } });
  CAMPS.push(
    mk('sumatra', 'hSum', 0x4fc3f7, '#4fc3f7', 'BANJIR BANDANG SUMATRA', 900000, 'BANTUAN SAMPAI!', 'In late November 2025 floods and landslides after Cyclone Senyar hit Aceh, North Sumatra and West Sumatra, killing more than a thousand people and cutting off whole districts. Logged-over hillsides upstream made it worse.', () => [
      st('tamiang', 'Roads are cut. Take relief supplies to Aceh Tamiang, north-west up the coast: a helicopter is the fast way.'), st('sibolga', 'Next drop: Sibolga and Tapanuli Tengah on the west coast, where the landslides came down.'), st('agam', 'Last drop: Agam in West Sumatra. Stay until the supplies are unloaded.', { hold: 4 })]),
    mk('jawa', 'hJaw', 0x5dd6c0, '#5dd6c0', 'BANJIR ROB PANTURA', 800000, 'PANTURA BERTAHAN!', 'Java\'s north coast is sinking as groundwater is pumped out, in places by more than 10 cm a year, while the sea rises. Villages in Demak such as Timbulsloko are now under water at every high tide, and North Jakarta lies below sea level behind a sea wall.', () => [
      st('demak', 'The tide is in the houses again. Evacuate families in Sayung, Demak, just east of Semarang.', { hold: 4 }), st('pekalongan', 'Start the flood pumps in Pekalongan, west along the coast.'), st('muarabaru', 'Check the sea wall at Muara Baru, North Jakarta: far to the west.', { hold: 4 })]),
    mk('kalimantan', 'hKal', 0xb0b0b0, '#c8c8c8', 'LUBANG TAMBANG', 850000, 'LUBANG DITUTUP!', 'East Kalimantan is pitted with abandoned coal-mine pits that were never filled in; dozens of people, most of them children, have drowned in them since 2011. Illegal coal mining goes on inside Bukit Soeharto forest, beside the new capital Nusantara (IKN).', () => [
      st('pit', 'An abandoned coal pit near Samarinda has no fence. Put up a fence and warning signs (on foot).', { foot: true, r: 5, hold: 4 }), st('soeharto', 'Illegal miners are digging coal in Bukit Soeharto forest. Shut the dig down (on foot).', { foot: true, r: 5, hold: 4 }), st('ikn', 'Hand your report to the forest authority at Nusantara, the new capital.')]),
    mk('sulawesi', 'hSul', 0xd9603a, '#ff7a4d', 'LAUT MERAH NIKEL', 850000, 'SAMPEL TERKUMPUL!', 'Indonesia mines more than half of the world\'s nickel, most of it on Sulawesi and Halmahera. Around Morowali, Pomalaa and Kabaena island, runoff from stripped hills turns rivers and the sea red-brown; fishers and Bajau sea people report shrinking catches.', () => [
      st('morowali', 'Take a water sample on the coast at Morowali, north across the gulf, below the smelters (on foot).', { foot: true, r: 5 }), st('pomalaa', 'Sample the river mouth at Pomalaa on the west coast (on foot).', { foot: true, r: 5 }), st('kabaena', 'Sample the shore of Kabaena island to the south, home of Bajau fishers (on foot).', { foot: true, r: 5 }), { pos: nuSites.hSul, r: 7, text: 'Bring the samples back to the laboratory in Kendari.' }]),
    mk('papua', 'hPap', 0xffd23f, '#ffd23f', 'PENERBANGAN PERINTIS', 1000000, 'OBAT TIBA!', 'Much of highland Papua has no road to the coast: food, fuel and medicine arrive by small pioneer aircraft, prices are several times those of Java, and remote districts such as Yahukimo and Asmat have suffered deadly hunger and measles outbreaks.', () => [
      st('wamena', 'Fly medicine and food to Wamena in the central highlands, south-west over the mountains.'), st('dekai', 'Next strip: Dekai, Yahukimo, on the southern foothills.'), st('agats', 'Last stop: Agats in Asmat, on the south-coast swamps. Stay until the clinic has unloaded.', { hold: 4 })]),
    mk('bali', 'hBal', 0x1bd1b0, '#1bd1b0', 'SAMPAH DAN KEMARAU', 800000, 'PANTAI BERSIH!', 'Every rainy season the currents dump tonnes of plastic on Kuta and Jimbaran beaches, while Bali\'s main landfill at Suwung is over capacity. East of Bali, Sumba and Timor face long droughts and villages rely on water trucked in.', () => [
      st('kuta', 'The monsoon has covered Kuta beach in plastic. Collect it (on foot).', { foot: true, r: 5, hold: 4 }), st('suwung', 'Take the sorted waste to the recycling station at Suwung.'), st('sumba', 'Now the drought: carry drinking water to Waingapu on Sumba, far to the east.'), st('kupang', 'Last delivery: villages outside Kupang on Timor.', { hold: 4 })]),
    mk('maluku', 'hMal', 0x6f8cff, '#8fa6ff', 'JAGA LAUT ARAFURA', 950000, 'LAUT TERJAGA!', 'The Banda and Arafura seas are among Indonesia\'s richest fishing grounds and a target for illegal, unreported fishing; blast fishing with home-made bombs also destroys the reefs that small-scale fishers in Maluku depend on.', () => [
      st('seram', 'A boat is blast-fishing on the reef north of Ambon, off Seram. Go alongside and inspect it: take a boat or a helicopter.', { r: 10, hold: 4 }), st('banda', 'An unlicensed trawler is working the Banda Sea to the south-east. Inspect it.', { r: 10, hold: 4 }), st('aru', 'Last one: a trawler with no papers off the Aru islands in the Arafura Sea, far to the east.', { r: 10, hold: 4 })]));
}

/* ----------- Darurat Kirana: what happens when the exposed turn the state's power on the one who exposed them (fiction) */
{
  const near = (x, z) => { for (let r = 0; r < 30; r += 2) for (let a = 0; a < 6.28; a += 0.7) { const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (pointFree(px, pz, 1.5)) return { x: px, z: pz }; } return { x, z }; };
  const blk = t => blocks.find(b => b.type === t), al = blk('alun'), posko = near(al.x0 + 3, al.z0 + 3), corner = t => { const b = blk(t); return near(b.x0 - 3, b.z0 - 3); };
  CAMPS.push({ key: 'perang', war: true, pos: posko, color: 0xff3b4f, css: '#ff3b4f', n: 4, stage: 0, cd: 0, finale: 'RAKYAT MENANG!', lock: () => CAMPS[1].stage < 1, facts: [
    'Turning the law on critics is an old tactic: whistleblowers and activists get hit with defamation suits or invented charges. Indonesia\'s 2009 Environment Law has an anti-SLAPP article meant to shield people who defend the environment.',
    'Evidence that only one person holds can be made to vanish along with that person. Evidence that thousands have seen cannot.',
    'In 1998, peaceful mass protest by students and ordinary citizens ended 32 years of authoritarian rule in Indonesia. It is remembered as Reformasi.',
    'No office is above the law. Abusing public authority for private gain is itself a crime under Indonesia\'s anti-corruption law.'],
    build: (i, lvl) => i === 0 ? { title: 'FITNAH', reward: 900000, steps: [
        { pos: ADAT, r: 9, hunt: 3, text: 'The regent you exposed has declared an emergency and signed a false warrant with your name on it. His men are coming. Get out of the city to the customary village in the western forest, which will shelter you.' }] }
      : i === 1 ? { title: 'SIARKAN BUKTI', reward: 1000000, steps: [
        { pos: { x: POST.x, z: POST.z + 6 }, r: 7, hold: 15, hunt: 3, text: 'They want you gone before the files get out. Upload the evidence from the ranger post radio link: stay there until it is sent.' },
        { pos: KYARD, r: 7, hunt: 4, text: 'It is out. Now put the originals in the commission\'s hands in Muara Kayu, across the whole island. They will try to stop you on the road.' }] }
      : i === 2 ? { title: 'RAKYAT BERGERAK', reward: 1000000, steps: [
        { pos: corner('pasar'), r: 6, hold: 4, foot: true, hunt: 3, text: 'People have seen the files. Speak to the traders at Pasar Lama (on foot): ask them to come to the square.' },
        { pos: corner('masjid'), r: 6, hold: 4, foot: true, hunt: 3, text: 'Now the neighbourhood of Kampung Melati (on foot).' },
        { pos: posko, r: 6, hold: 5, foot: true, hunt: 4, text: 'Back to the people\'s post at Alun-Alun Kirana (on foot). The square is filling up.' }] }
      : { title: 'PERANG KIRANA', reward: 2000000, steps: [
        { pos: posko, r: 1e6, hold: Math.min(90, 60 + lvl * 10), hunt: 5, text: 'The regent has ordered everything he has onto the streets to make you disappear. Do not fight them: survive. Hide (C), climb, swim, fly, keep moving.' },
        { pos: BUP, r: 8, hold: 6, foot: true, hunt: 4, text: 'The crowd has surrounded the regent\'s office in Praja Kirana and his men are deserting. Go there and stand with the investigators as they serve the real warrant (on foot).' }] } });
}

/* ------- Suara Rakyat: prices, taxes that give nothing back, a council that pays itself first. Fiction, built on real patterns. */
const rakyat = { tyres: [], crowd: [], posko: null };
{
  const near = (x, z) => { for (let r = 0; r < 30; r += 2) for (let a = 0; a < 6.28; a += 0.7) { const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (pointFree(px, pz, 1.5)) return { x: px, z: pz }; } return { x, z }; };
  const blk = (t, n = 0) => blocks.filter(b => b.type === t)[n] || blocks[(n * 7 + 12) % blocks.length], corner = (t, n) => { const b = blk(t, n); return near(b.x0 - 3, b.z0 - 3); };
  const hub = near(blockAt(3, 5).x0 - 3, blockAt(3, 5).z0 + 30), posko = CAMPS.find(k => k.key === 'perang').pos, K1 = corner('kampung', 0), K2 = corner('kampung', 1), K3 = corner('kampung', 2), PAS = corner('pasar'), MAS = corner('masjid'), PEL = corner('pelabuhan'), PRK = corner('parkir', 1);
  const pol = blocks.find(b => b.type === 'polisi'), rs = blocks.find(b => b.type === 'rs'), POL = { x: pol.cx, z: pol.cz + 13 }, RS = { x: rs.cx, z: rs.cz + 16 }, BRG = { x: BRX, z: -BOUND + 8 };
  rakyat.posko = posko; const F = ' (on foot)';
  CAMPS.push({ key: 'suara', name: 'Suara Rakyat', pos: hub, color: 0xffb347, css: '#ffb347', n: 6, stage: 0, cd: 0, finale: 'RAKYAT BERDAULAT!', facts: [
    'When rice and cooking oil jump in price, Indonesian cities run "operasi pasar": subsidised staples sold straight from trucks. For poor households food is more than half of all spending.',
    'In August 2025 a regency in Central Java raised land and building tax by up to 250%. Tens of thousands took to the streets, and the increase was cancelled.',
    'In August 2025 a housing allowance of Rp 50 million a month for members of parliament, about ten times the Jakarta minimum wage, set off protests across Indonesia.',
    'During those protests a motorcycle-taxi driver was run over and killed by a police armoured vehicle. Citizens drew up the "17+8 demands" for accountability and reform.',
    'Under the banner "Indonesia Gelap" (Dark Indonesia), students marched in February 2025 against budget cuts to education and services. Fictitious and marked-up projects are a classic way public money disappears.',
    'In August 2024 the "Peringatan Darurat" (Emergency Warning) protests stopped parliament from overriding a Constitutional Court ruling on election rules. Volunteers also photograph tally sheets at polling stations to guard the count.'],
    build: (i, lvl) => i === 0 ? { title: 'BERAS MURAH', reward: 600000, steps: [
        { pos: PEL, r: 7, hold: 3, time: Math.max(150, 260 - lvl * 20), text: 'Rice is up a third and wages are not. Load cheap rice from the cooperative at the harbour.' },
        { pos: K1, r: 7, hold: 3, text: 'Sell it at cost in the first kampung.' }, { pos: K2, r: 7, hold: 3, text: 'Second kampung: the queue is already there.' }, { pos: K3, r: 7, hold: 3, text: 'Last stop. Nobody goes home with an empty bag today.' }] }
      : i === 1 ? { title: 'PAJAK MENCEKIK', reward: 700000, steps: [
        { pos: PAS, r: 6, hold: 3, foot: true, text: `The regent has raised land tax by 250% overnight. Collect signatures from the traders at Pasar Lama${F}.` },
        { pos: MAS, r: 6, hold: 3, foot: true, text: `Signatures in Kampung Melati${F}.` }, { pos: K1, r: 6, hold: 3, foot: true, text: `More signatures: families who would lose their homes to the tax${F}.` },
        { pos: BUP, r: 8, hold: 4, foot: true, text: `Hand the petition in at the regent\'s office in Praja Kirana, out east${F}. Thousands of names.` }] }
      : i === 2 ? { title: 'TUNJANGAN DEWAN', reward: 800000, steps: [
        { pos: { x: BUP.x + 10, z: BUP.z + 12 }, r: 9, hold: 6, foot: true, text: `The council has voted itself a housing allowance worth ten minimum wages. Photograph the new official cars at Praja Kirana${F}.` },
        { pos: hub, r: 7, hunt: 2, text: 'Council security wants your camera. Get the photos back to the people\'s desk in town.' },
        { pos: hub, r: 7, hold: 5, foot: true, hunt: 2, text: `Publish them${F}. Stay until the upload is done.` }] }
      : i === 3 ? { title: 'AKSI DAMAI', reward: 900000, steps: [
        { pos: posko, r: 7, hold: 4, foot: true, text: `People are gathering at Alun-Alun Kirana. Join them and help marshal the march: no stones, no fire${F}.` },
        { pos: { x: roadC(4) + 9, z: roadC(3) + 9 }, r: 8, foot: true, text: `Lead the march north up the avenue${F}. Keep it on one side so ambulances can pass.` },
        { pos: POL, r: 8, hold: 6, foot: true, text: `Stop in front of the police headquarters and read out the demands${F}: accountability, fair taxes, an end to the allowance.` },
        { pos: RS, r: 7, time: 100, text: 'A marcher has been hurt in the crush. Get them to the hospital: any way you can.' }] }
      : i === 4 ? { title: 'PROYEK FIKTIF', reward: 900000, steps: [
        { pos: BRG, r: 9, hold: 3, text: 'The budget says this bridge approach was resurfaced twice last year. Photograph what is really there.' },
        { pos: K2, r: 7, hold: 3, foot: true, text: `A school renovation, fully paid: three classrooms still have no roof. Photograph it${F}.` },
        { pos: PRK, r: 7, hold: 3, foot: true, text: `On paper a community clinic stands here. In reality: a car park. Photograph it${F}.` },
        { pos: KYARD, r: 7, text: 'Take the file to the commission in Muara Kayu. Public money, public evidence.' }] }
      : { title: 'KAWAL SUARA', reward: 1200000, steps: [
        { pos: K3, r: 7, hold: 4, foot: true, text: `Election day. Photograph the signed tally sheet at the polling station before anyone can change it${F}.` },
        { pos: COURT, r: 8, hunt: 3, time: Math.max(170, 240 - lvl * 15), text: 'Men on motorbikes want that ballot box "lost". Escort it to the election court in Muara Kayu. Do not stop.' },
        { pos: COURT, r: 8, hold: 5, foot: true, hunt: 3, text: `Hand over the box and the photographs${F}. Stay until they are signed for.` }] } });
  // burning-tyre roadblocks and the standing protest: shown when anger runs high
  for (const [i, j] of [[3, 3], [5, 3], [3, 5], [5, 5]]) { const g = new THREE.Group(); g.position.set(roadC(i) + 2, 0, roadC(j) - 2); for (let k = 0; k < 4; k++) part(g, L(0x18181a), 1.0, 0.32, 1.0, (k % 2) * 0.9 - 0.45, 0.16 + Math.floor(k / 2) * 0.3, (k % 3) * 0.3 - 0.3, CYL);
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), fireMat); f.position.y = 1.1; g.add(f); g.visible = false; scene.add(g); rakyat.tyres.push({ x: g.position.x, z: g.position.z, g, f }); }
  const SH = [0xd7263d, 0xffffff, 0x1f4f8f, 0x2f6b3a, 0xf4b942, 0x333333];
  for (let k = 0; k < 18; k++) { const who = ['yosua', 'siti', 'ayu', 'joko', 'raka', 'maria', 'budi', 'dewi', 'wayan', 'putri'][(k * 3 + Math.floor(k / 6)) % 10], m = makePerson(SH[k % 6], 0x23263a, 0xc68642, k % 4, who, { shirt: who === 'putri' ? 0xffffff : who === 'budi' ? undefined : SH[(k * 5 + Math.floor(k / 6) * 2) % 6], size: 0.95 + (k * 7 % 10) / 100 }), x = posko.x + 4 + (k % 6) * 1.5, z = posko.z + 3 + Math.floor(k / 6) * 1.6; m.g.position.set(x, groundY(x, z), z); m.g.rotation.y = Math.PI; scene.add(m.g);
    if (k % 2 === 0) { part(m.g, L(0x8a6a45), 0.05, 1.3, 0.05, 0.32, 1.9, 0.1); part(m.g, L(k % 4 ? 0xffffff : 0xffd23f), 0.9, 0.55, 0.04, 0.32, 2.5, 0.1); } m.g.visible = false; m.fist = k % 2 === 1; m.face = { angry: 0.7 }; m.talk = true; rakyat.crowd.push(m); }
}
const NEWS = ['The regency raises land and building tax again. Nothing is said about what it will pay for.', 'Council members award themselves a new housing allowance.', 'Rice and fuel are up again. Wages are not.', 'The road budget is spent. The potholes are still there.',
  'A new levy on street traders. The mall owner gets a tax holiday.', 'School and clinic budgets are cut "for efficiency". The official car fleet is renewed.', 'An official shows off a luxury watch online while factories lay workers off.', 'The audit finds projects that exist only on paper. Nobody is charged.'];
function updateRakyat(dt) {
  if (state.dead) return;
  state.anger = clamp(state.anger + dt / 25, 0, 100); state.newsT -= dt; state.taxT -= dt;
  if (state.newsT <= 0 && !job.m) { state.newsT = 95 + Math.random() * 50; state.anger = Math.min(100, state.anger + 8); banner('', 'KABAR · ' + ((player.z > 1500 || Math.random() < 0.5) && alam.news() || NEWS[Math.floor(Math.random() * NEWS.length)]) + '  Amarah rakyat +8', '#ffb347', 6); }
  if (state.taxT <= 0) { state.taxT = 150; if (state.anger >= 100) banner('', 'PAJAK · Nobody is paying today: the tax office is surrounded.', '#ffb347', 4); else if (state.cash > 100000) { const t = Math.round(state.cash * state.tax / 1000) * 1000; state.cash -= t; state.taxPaid += t; state.anger = Math.min(100, state.anger + 2);
      banner('', `PAJAK ${(state.tax * 100).toFixed(1)}% · −${rupiah(t)} taken. The roads stay broken. Win Suara Rakyat missions to force the rate down.`, '#ffb347', 6); } }
  const lv = state.anger >= 80 ? 2 : state.anger >= 50 ? 1 : 0;
  if (lv !== state.unrest) { if (lv > state.unrest) banner(lv === 2 ? 'KERUSUHAN' : 'UNJUK RASA', lv === 2 ? 'Anger has boiled over: tyres are burning at the crossroads. Calm it by winning for the people.' : 'A protest is growing at Alun-Alun Kirana.', '#ffb347', 5); state.unrest = lv; }
  const show = lv >= 1 && Math.abs(player.x - rakyat.posko.x) < 170 && Math.abs(player.z - rakyat.posko.z) < 170; state.chant = (state.chant || 0) + dt * 6;
  rakyat.crowd.forEach((m, k) => { m.g.visible = show; if (show) { animPerson(m, 0, 0); m.g.position.y = groundY(m.g.position.x, m.g.position.z) + Math.max(0, Math.sin(state.chant + k * 1.7)) * 0.12; } });
  for (const t of rakyat.tyres) { t.g.visible = lv === 2 && !(t.out > state.t); if (!t.g.visible) continue; const d = dist2(t.x, t.z, player.x, player.z); if (d > 160) continue; t.f.scale.setScalar(0.85 + Math.random() * 0.4);
    if (Math.random() < dt * 5) puff(t.x + mr(-0.5, 0.5), 1.6, t.z + mr(-0.5, 0.5), mr(-0.4, 0.4), mr(2, 3.5), mr(-0.4, 0.4), 2.4, 1, 5, 0.12, 0.12, 0.12, 0.5, false); if (d < 2.3 && !player.car) hurt(18 * dt); }
}
function calm(n) { state.anger = clamp(state.anger - n, 0, 100); }

/* ------- City missions on the real streets: what each place is living through. Fiction on real maps; no real office or person is accused. */
{
  const T = { medan: ['BANJIR DELI', 'PUNGLI JALANAN', 'When the Deli and Babura rivers overflow, parts of Medan flood within hours; clogged drains and building on the riverbanks make it worse.', 'Illegal levies ("pungli") on drivers and traders are common enough that Indonesia set up a national task force, Saber Pungli, in 2016.',
      ['The water reached the windows again last night. Collect flood reports from the traders near {0}', 'More reports from residents near {2}', 'Ask for a public hearing on the drainage budget: hand the reports in at {3}'],
      ['Thugs are collecting "parking fees" from angkot drivers near {1}. Photograph them quietly', 'They saw you. Get the photos to the residents\' forum near {0}', 'The drivers\' union is waiting near {2}. Deliver the copies']],
    semarang: ['ROB KOTA LAMA', 'TANAH TURUN', 'Parts of Semarang\'s north coast sink by up to about 10 cm a year. Tidal floods ("rob") regularly reach the old town and the railway station.', 'Pumping groundwater is a main cause of the sinking. Piped water still does not reach many households in northern Semarang.',
      ['The tide is coming over the wall. Load sandbags and a pump near {2}', 'Get them to {0} before the platforms flood', 'One more load for the houses near {3}'],
      ['Read the subsidence marker near {0}', 'Read the next marker near {1}', 'Last marker, near {3}', 'Deliver the readings to the residents\' meeting near {2}. The numbers speak for themselves']],
    samarinda: ['LUBANG TAMBANG SAMARINDA', 'BANJIR MAHAKAM', 'Samarinda is ringed by coal concessions. Abandoned, unfenced mine pits have drowned dozens of children in East Kalimantan since 2011.', 'Cleared hills upstream and silted drains mean ordinary rain now floods Samarinda; coal barges pass on the Mahakam day and night.',
      ['Families of the children lost in the mine pits will testify. Meet them near {0}', 'Collect the second testimony near {2}', 'Bring both to the legal-aid volunteers near {1}'],
      ['The Mahakam is rising. Load a rubber boat near {3}', 'Pull people out of the low streets near {0}', 'Take the last family to dry ground near {1}']],
    makassar: ['NELAYAN LOSARI', 'PASIR LAUT', 'Reclamation off Makassar\'s waterfront took traditional fishing grounds. Fishing families have protested for years.', 'Sand for reclamation was dredged from the sea off the Spermonde islands; islanders say their catch collapsed.',
      ['The fishers have a petition. Collect signatures near {1}', 'More signatures near {2}', 'And near {3}', 'Hand the petition in at {0} and ask for a public hearing'],
      ['An islander has photographs of the dredger working inside the fishing zone. Meet near {3}', 'Get the photographs to the journalists near {1} before the evening deadline', 'Leave a copy with the students near {2}']],
    jayapura: ['BUKU UNTUK PAPUA', 'HARGA DI TIMUR', 'Papua has Indonesia\'s lowest literacy rates; many highland schools go without teachers or books for months.', 'Goods cost far more in Papua than in Java. In the highlands a sack of cement can cost many times the Java price.',
      ['A shipment of schoolbooks has arrived. Load them near {0}', 'First drop: the reading house near {1}', 'Second drop near {2}', 'Last boxes for the teachers near {3}'],
      ['Record today\'s prices for rice, oil and fuel near {0}', 'Compare at the stalls near {2}', 'Bring the price list to the community radio near {1}: people should know what things really cost']],
    kuta: ['SAMPAH KIRIMAN', 'AIR UNTUK WARGA', 'Every rainy season the tide leaves tonnes of plastic on Kuta beach. Volunteers and beach workers clear it by hand.', 'Hotels and villas draw so much groundwater that wells in parts of southern Bali have dropped or turned salty.',
      ['The tide brought the rubbish in again. Help clear the beach end near {0}', 'Clear the stretch near {1}', 'Take the sorted plastic to the banjar\'s collection point near {3}'],
      ['The neighbourhood wells are dry. Fill the water tank near {2}', 'Deliver water to the families near {3}', 'Second round for the lanes near {1}']],
    ambon: ['PELA GANDONG', 'KOTA MUSIK', 'After the conflict of 1999-2002, Ambon rebuilt on "pela gandong", the old pact of brotherhood between villages of different faiths.', 'In 2019 UNESCO named Ambon a City of Music. Choirs and bands were part of how the city came back together.',
      ['Youth groups are planning a joint feast. Collect the invitation near {0}', 'Carry it across town to the market traders near {3}', 'Deliver the final list to the organisers near {1}'],
      ['The peace concert starts soon. Collect the instruments near {2}', 'Pick up the sound system near {3}', 'Get everything to the stage near {0} before the choir goes on']] };
  const COL = [0x4dd2ff, 0xff9f43, 0x9dff5a, 0xffd23f, 0xff6bcb, 0x5dffd0, 0xc59bff];
  for (const k of KOTA) { const [t1, t2, f1, f2, s1, s2] = T[k.key], nm = i => k.pl[i].name, txt = s => s.replace(/\{(\d)\}/g, (_, i) => nm(+i)), idx = s => +(/\{(\d)\}/.exec(s) || [0, 0])[1];
    const steps = (arr, lvl, timed) => arr.map((s, i) => ({ pos: k.pl[idx(s)], r: 7, hold: 3, text: txt(s) + '.', ...(timed && i === 1 ? { time: Math.max(90, 150 - lvl * 10) } : {}) }));
    const hex = COL[k.i];
    CAMPS.push({ key: 'k_' + k.key, kota: k, name: k.title, pos: k.post, color: hex, css: '#' + hex.toString(16).padStart(6, '0'), n: 2, stage: 0, cd: 0, finale: k.title.toUpperCase() + ' BERGERAK!', facts: [f1, f2],
      build: (i, lvl) => i === 0 ? { title: t1, reward: 600000, steps: steps(s1, lvl, false) } : { title: t2, reward: 700000, steps: steps(s2, lvl, true) } }); }
}
for (const k of CAMPS) { k.marker = makeMarker(k.color, 3); k.marker.position.set(k.pos.x, 0, k.pos.z); k.marker.visible = true; }
function startCamp(k, i = k.stage % k.n) {
  const lvl = Math.floor(k.stage / k.n), fresh = i === k.stage % k.n; replay = null;
  jobMarker.visible = false; sfx.pick();
  for (const c of [logTruck, blackCar, superCar]) if (c.mode !== 'idle' && player.car !== c) hideCar(c);
  const m = k.nus ? k.build(lvl) : k.build(i, lvl); m.camp = k; m.giver = k.giver || k.key; m.css = k.css; m.replay = !fresh; if (!k.story) m.reward += lvl * 100000; openJob(m, again(k.pos, () => startCamp(k, i)));
  banner('', k.facts[i], k.css, 9);
}
function updateCamps(dt) {
  const O = muaraObj;
  for (const k of CAMPS) { k.marker.visible = !job.m && !(k.lock && k.lock()); k.marker.scale.copy(jobMarker.scale); }
  if (O.escort) { const g = O.escort.g; g.visible = !player.car; g.position.set(player.x - Math.cos(player.h) * 0.9 - Math.sin(player.h) * 0.5, player.y, player.z + Math.sin(player.h) * 0.9 - Math.cos(player.h) * 0.5); g.rotation.y = player.h; }
  if (player.x < BOUND - 200) return;
  if (O.sawOn) { O.blade.rotation.x += dt * 30; rimba.sawT -= dt; const d = dist2(player.x, player.z, SAW.x, SAW.z); if (rimba.sawT <= 0 && d < 150) { rimba.sawT = mr(0.5, 1.3); sfx.saw(0.8, SAW); } }
}

/* -------------------------------------------------------------- wanted/cops */
const TALK = ['Selamat siang! Hot today, isn\'t it?', 'Careful on the road, the angkot drivers never look.', 'The warung on the corner does the best nasi goreng.', 'They say the regent\'s friends own half of Muara Kayu.', 'My cousin is a ranger out west. The peat fires get worse every dry season.',
  'Have you been to Jakarta? Just follow the avenue north over the bridge.', 'If the police chase you, do not run forever. Hide, or pay your fine at the station.', 'A becak is slow, but nobody ever crashed one at 100 km/h.', 'From the south beach you can fly to all of Nusantara.', 'Mind the speed in town. The police fine anyone over 100.'];
function useTarget() {      // what E would act on right now
  if (player.car || state.dead || state.hidden) return null; let best = null, bd = 3;
  for (const p of peds) { if (!p.m.g.visible) continue; const d = dist2(p.x, p.z, player.x, player.z); if (d < bd) { bd = d; best = { ped: p, label: p.st === 'up' ? 'talk' : p.st === 'down' ? 'help them up' : p.talk > 0 ? 'give Rp 10.000' : 'talk' }; } }
  for (const u of USE) { if (u.off) continue; const d = dist2(u.x, u.z, player.x, player.z); if (d < Math.min(bd, 2.6)) { bd = d; best = u; } }
  if (!best) { const a = satwa.touch(player.x, player.z); if (a) best = { ...a, kind: 'satwa' }; }
  return best;
}
function interact() {
  const t = useTarget(); if (!t) return;
  const pay = n => { if (state.cash < n) { banner('', 'Not enough money', '#ff6b81', 2); sfx.fail(); return false; } state.cash -= n; return true; };
  if (t.ped) { const p = t.ped;
    if (p.st === 'down') { getUp(p, p.m); p.helped = true; p.flee = 0; state.rep++; calm(1); banner('', '"Terima kasih..." You helped them up.  ♥ ' + state.rep, '#7dffb0', 2.5); sfx.pick(); sfx.say('terima', p, isHer(p.m)); }
    else if (p.talk > 0) { if (pay(10000)) { state.rep++; calm(1); p.talk = 3; banner('', '"Terima kasih banyak!"  ♥ ' + state.rep, '#7dffb0', 2.5); sfx.cash(); sfx.say('terima', p, isHer(p.m)); } }
    else if (p.flee > 0) banner('', 'They are too scared to talk.', '#fff', 2);
    else { p.talk = 5; banner('', (alam.talk(p) || '"' + TALK[Math.floor(Math.random() * TALK.length)] + '"') + '  ·  E again: give Rp 10.000', '#fff', 6); sfx.say('halo', p, isHer(p.m)) || sfx.pick(); }
  } else if (t.kind === 'alam' || t.kind === 'proyek') { t.act();
  } else if (t.kind === 'satwa') { const l = t.act(); state.pets = (state.pets || 0) + 1; player.hp = Math.min(maxHp(), player.hp + 3); banner('', l + '  ♥', '#ffd9a0', 3);
  } else if (t.kind === 'gate') { travel(t.to(), t.toName);
  } else if (t.kind === 'warung') { const drank = alam.stall(); if (player.hp >= maxHp()) banner('', drank ? 'Cold water and a fresh mask. Free, of course.' : 'You are not hungry.', '#fff', 2.5); else if (pay(t.cost || 15000)) { player.hp = Math.min(maxHp(), player.hp + 50); banner('', (t.food ? t.food[0].toUpperCase() + t.food.slice(1) : 'Nasi goreng, es teh') + '. Enak!  +50', '#7dffb0', 2.5); sfx.pick(); } }
  else if (t.kind === 'rs') { if (player.hp >= maxHp()) banner('', 'The nurse says you are fine.', '#fff', 2); else if (pay(50000)) { player.hp = maxHp(); banner('', 'Patched up at the hospital.', '#7dffb0', 2.5); sfx.pick(); } }
  else if (t.kind === 'polisi') { if (!state.wanted) banner('', 'Nothing against your name.', '#fff', 2); else if (state.hunt) banner('', 'These are not real police. Paying will not help.', '#ff6b81', 3); else if (state.wanted > 2) banner('', 'Too serious for a fine. Lose them first.', '#ff6b81', 3);
    else if (pay(150000 * state.wanted)) { state.wanted = 0; state.evadeT = 0; for (const c of cars) if (c.mode === 'chase') toTraffic(c); banner('DENDA DIBAYAR', 'Fine paid. You are free to go.', '#7dffb0', 3); sfx.clear(); } }
}
function copSees(r = 60) { for (const c of cars) if (c.spec.key === 'polisi' && c.mode !== 'idle' && c.mode !== 'wreck' && c.mode !== 'parked' && c !== player.car && dist2(c.x, c.z, player.x, player.z) < r) return true; return false; }
function offence(why, n, floor) {      // a broken rule: tell the player why the police are coming
  const before = state.wanted; crime(n, floor); if (state.wanted > before && !state.hunt) banner('', 'PELANGGARAN · ' + why, '#4dc3ff', 3);
}
function crime(n, floor) {
  const before = state.wanted;
  state.wanted = floor ? Math.max(state.wanted, n) : Math.min(5, state.wanted + n); state.evadeT = 0;
  if (state.wanted > before) { sfx.star(); if (state.wanted > 1) audio.tell(before > 1 ? 'kejar2' : 'kejar1', true); }
}
function onCarImpact(a, b, v) {
  for (const c of [a, b]) if (c.spec.bike && v > (a === player.car || b === player.car || a.rush || b.rush || a.mode === 'chase' || b.mode === 'chase' ? 7 : 12) && (c.mode === 'traffic' || c.mode === 'chase')) spill(c, v);
  if (v > 4) { const k = a === player.car || b === player.car ? 2.2 : 0.6; damageCar(a, (v - 4) * k); damageCar(b, (v - 4) * k); }
  const pc = player.car;
  if (pc === a || pc === b) {
    const o = pc === a ? b : a;
    if (v > 3) { sfx.crash(v, a === player.car || b === player.car ? null : a); if (v > 6) sparks((a.x + b.x) / 2, (a.z + b.z) / 2, 6); }
    if (v > 7 && o.spec.key === 'polisi' && state.crimeCD <= 0) { offence('Ramming a police car', 1); state.crimeCD = 4; }
    else if (v > 8 && o.spec.key !== 'polisi' && o.mode === 'traffic' && state.crimeCD <= 0 && copSees()) { offence('Tabrak lari: you hit another vehicle', 1); state.crimeCD = 6; }
    if (pc.spec.bike && v > 9) thrownOff(v); else if (v > 16) hurt((v - 16) * 1.5);
  }
}
/* ------------------------------------------------------------- skills: spend cash to level the character up */
const SKILLS = [['lari', 'Stamina', 'run and sprint faster'], ['panjat', 'Climbing', 'climb walls and trees faster'], ['renang', 'Swimming', 'swim faster'], ['sehat', 'Health', '+20 health per level, quicker recovery'],
  ['setir', 'Driving', 'more acceleration and top speed in cars, bikes and boats'], ['pilot', 'Piloting', 'faster helicopters and planes'], ['siluman', 'Stealth', 'the police lose your trail sooner']];
const skill = {}; for (const [k] of SKILLS) skill[k] = 0;
const maxHp = () => 100 + 20 * skill.sehat, skillCost = k => 200000 * (skill[k] + 1);
const skillEl = document.createElement('div'); skillEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;display:none;background:rgba(12,18,30,.92);color:#fff;padding:18px 22px;border-radius:12px;font:15px/1.5 system-ui,sans-serif;min-width:min(480px,calc(100vw - 60px));max-height:calc(100vh - 60px);overflow-y:auto;border:2px solid #ffd23f'; document.body.appendChild(skillEl);
function drawSkills() { skillEl.innerHTML = '<div style="font-size:22px;font-weight:900;color:#ffd23f">UPGRADE · ' + rupiah(state.cash) + '</div>' + (touch.on ? '<button type="button" id="skillClose" style="float:right;margin-top:-34px">Close</button><div style="opacity:.75;margin-bottom:8px">Tap a skill to buy the next level.</div>' : '<div style="opacity:.75;margin-bottom:8px">Press a number to buy the next level. <b>U</b> closes.</div>') +
  SKILLS.map(([k, n, d], i) => `<div style="display:flex;gap:10px;align-items:center;padding:3px 0;cursor:pointer" data-k="${k}"><b style="color:#ffd23f;width:18px">${i + 1}</b><span style="width:92px;font-weight:700">${n}</span><span style="letter-spacing:2px;color:#7dffb0">${'■'.repeat(skill[k])}<span style="color:#55606e">${'■'.repeat(5 - skill[k])}</span></span><span style="flex:1;opacity:.8;font-size:13px">${d}</span><span style="color:${skill[k] >= 5 ? '#7dffb0' : state.cash >= skillCost(k) ? '#fff' : '#ff6b81'}">${skill[k] >= 5 ? 'MAX' : rupiah(skillCost(k))}</span></div>`).join(''); }
function buySkill(k) { if (skill[k] >= 5) return false; const c = skillCost(k); if (state.cash < c) { sfx.fail(); return false; } state.cash -= c; skill[k]++; if (k === 'sehat') player.hp = Math.min(maxHp(), player.hp + 20); sfx.pass(); users.save(); drawSkills(); return true; }
function toggleSkills(on = skillEl.style.display === 'none') { skillEl.style.display = on ? 'block' : 'none'; if (on) drawSkills(); }
skillEl.addEventListener('click', e => { if (e.target.id === 'skillClose') return toggleSkills(false); const r = e.target.closest('[data-k]'); if (r) buySkill(r.dataset.k); });
function hurt(n) { if (!state.dead) player.hp -= n; }
function thrownOff(v) {      // over the handlebars
  const c = player.car, fx = Math.sin(c.h), fz = Math.cos(c.h), k = Math.min(15, v * 0.75); exitCar(true); hurt(v * 1.6); player.x = c.x; player.z = c.z; player.y = c.y + 0.25; player.mesh.g.position.set(player.x, player.y, player.z); player.mesh.g.rotation.set(0.35, c.h, 0);
  c.spinV += (Math.random() < 0.5 ? -1 : 1) * 3.4; knockPlayer({ x: fx * k, y: 3.2 + v * 0.1, z: fz * k }, { low: -0.35, skip: c }); state.shake = Math.min(1, v / 16);
}
function setHunt(n) {      // the corrupt network's hired men: black cars that will not give up while the hunt lasts
  n = n || 0; if (!!n !== !!state.hunt) for (const c of cars) if (c.spec.key === 'polisi' && c.role !== 'parked') setPaint(c, n ? 0x15171c : 0xf2f2f2);
  if (!n && state.hunt) { state.wanted = 0; state.evadeT = 0; for (const c of cars) if (c.mode === 'chase') toTraffic(c); }
  state.hunt = n;
}
/* ---------------------------------------------------------- officers on foot */
// When a patrol car cannot reach you, its officer gets out: runs through lanes, climbs after you, and searches the building you hid in.
const officers = [];
for (let k = 0; k < 6; k++) { const m = makePerson(0x5a5142, 0x2b2620, 0xc68642, 3, 'rahman', { size: 0.97 + k * 0.01, skin: 0.9 + k * 0.03 }); m.face = { angry: 0.45 }; m.g.visible = false; scene.add(m.g); officers.push({ m, on: false, x: 0, z: 0, y: 0, h: 0, phase: 0, stuck: 0, side: 1, sideT: 0, lx: 0, lz: 0, car: null }); }
function updateOfficers(dt) {
  if (!state.wanted || state.dead) { for (const o of officers) if (o.on) { o.on = false; o.m.g.visible = false; upright(o.m); } state.grabT = 0; return; }
  const pc = player.car, onFoot = !pc || pc.speed < 2.5, hid = state.hidden && !state.hidden.seen; let active = 0; for (const o of officers) if (o.on) active++;
  if (!hid) { state.seenX = player.x; state.seenZ = player.z; }
  const ms = job.m && job.m.steps[job.m.step], survive = !!(ms && ms.r > 1e5), safe = !!(ms && ms.hold && ms.pos && !survive && dist2(ms.pos.x, ms.pos.z, player.x, player.z) < (ms.r || 7) + 2);      // they keep back from witnesses while you finish a mission task
  if (onFoot || (pc && pc.speed < 6)) for (const c of cars) {      // get out of the car
    if (c.mode !== 'chase' || c.burnT > 0) continue; c.offCD = (c.offCD || 0) - dt; const d = dist2(c.x, c.z, state.seenX, state.seenZ);
    c.slowT = c.speed < 3 ? (c.slowT || 0) + dt : 0;
    if (c.offCD > 0 || !(d <= 75 && c.speed <= 8 || d <= 180 && c.slowT > 3) || safe || active >= (survive ? 2 : Math.min(6, state.wanted + 1))) continue;
    const o = officers.find(q => !q.on); if (!o) break; c.offCD = 14; active++;
    o.on = true; o.car = c; o.x = c.x + Math.cos(c.h) * 1.7; o.z = c.z - Math.sin(c.h) * 1.7; o.y = groundY(o.x, o.z); o.h = c.h; o.stuck = 0; o.sideT = 0; o.tries = 0; o.best = 1e9; o.climb = false; o.m.g.visible = true; upright(o.m); o.st = 'on'; if (dist2(o.x, o.z, player.x, player.z) < 40) sfx.door('tutup');
  }
  let grab = false, minD = 1e9;
  for (const o of officers) { if (!o.on) continue;
    if (o.st === 'down' || o.st === 'up') { lying(o, dt); if (o.st === 'down' && o.t > o.stay && !o.m.fall.awake) getUp(o, o.m); active--; continue; }
    for (const c of cars) if (c.speed > 6 && c.mode !== 'idle' && Math.abs(c.x - o.x) < 5 + c.spec.far && Math.abs(c.z - o.z) < 5 + c.spec.far && Math.abs(c.y - o.y) < 1.4 && c.spec.offs.some(k => dist2(c.x + Math.sin(c.h) * k, c.z + Math.cos(c.h) * k, o.x, o.z) < c.spec.cr + 0.35)) { knockPed(o, c.vx * 0.9, c.vz * 0.9, { low: 0.4 }); o.climb = false; if (c === player.car) offence('Hitting an officer', 1); break; }
    if (o.st === 'down') continue;
    const tx = state.seenX, tz = state.seenZ, ty = hid ? 0 : player.y, dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), pd = dist2(o.x, o.z, player.x, player.z);
    if (pd > 140 || (pc && pc.speed > 12 && pd > 60)) { o.on = false; o.m.g.visible = false; continue; }
    minD = Math.min(minD, pd); if (d < (o.best || 1e9) - 4) { o.best = d; o.tries = 0; } else if (d > (o.best || 0) + 25) o.best = d;
    const wet = !isLand(o.x, o.z), sp = wet ? 2.6 : 6.4; let ang = Math.atan2(dx, dz);
    if (o.sideT > 0) { o.sideT -= dt; ang += o.side * 1.45; }
    const wall = wallNear(o.x, o.z, o.y, 0.75, o.climb ? -0.05 : 0.6), above = ty > o.y + 0.5;
    let moving = d > (safe ? 10 : 1.1);
    if (wall && wall.h < 90 && (o.stuck > 0.35 || o.climb) && (above || wall.h - o.y < 2.6 || (o.tries >= 3 && wall.h - o.y < 16)) && !wet) { o.climb = true; o.y = Math.min(wall.h + 0.15, o.y + 3.6 * dt); if (o.y >= wall.h + 0.1) { o.climb = false; o.stuck = 0; o.tries = 0; o.sideT = 0; o.x += Math.sin(ang) * 0.5; o.z += Math.cos(ang) * 0.5; } }      // up and over
    else { o.climb = false;
      if (moving) { const ox = o.x, oz = o.z; o.x += Math.sin(ang) * sp * dt; o.z += Math.cos(ang) * sp * dt; collideCircle(o, o.x, o.z, 0.4, false, o.y);
        if (Math.hypot(o.x - ox, o.z - oz) < sp * dt * 0.45) { o.stuck += dt; if (o.stuck > 0.7 && o.sideT <= 0 && !(above && wall)) { o.tries = (o.tries || 0) + 1; if (o.tries % 2) o.side = -o.side; o.sideT = 0.8 + o.tries * 0.7 + Math.random() * 0.6; o.stuck = 0.36; } } else o.stuck = Math.max(0, o.stuck - dt * 2); }
      const g = wet ? SEA - 0.4 : surfaceAt(o.x, o.z, o.y); o.y = o.y > g ? Math.max(g, o.y - 14 * dt) : g; }
    o.h += wrapA(ang - o.h) * Math.min(1, dt * 10); o.phase += dt * (moving ? 14 : 0); animPerson(o.m, o.phase, moving ? 0.9 : 0); o.m.g.position.set(o.x, o.y, o.z); o.m.g.rotation.y = o.h; o.m.g.visible = pd < 170;
    if (hid) { if (pd < 3.2 && Math.random() < dt * 0.5) { state.hidden.seen = true; banner('', 'They searched the building and found you!', '#ff4d6d', 2.5); sfx.fail(); } }
    else if (pd < 1.9 && Math.abs(player.y - o.y) < 1.6 && onFoot && !safe) grab = true;
  }
  if (minD < 80 && !hid) state.evadeT = 0; else if (hid && minD < 70) state.evadeT = Math.max(0, state.evadeT - dt * 1.5);      // a search nearby: lying low takes much longer
  if (grab && !(state.hidden && !state.hidden.seen)) { state.grabT = (state.grabT || 0) + dt; if (state.grabT > 1.6) { state.grabT = 0; die(state.hunt ? 'DILENYAPKAN' : 'DITANGKAP', state.hunt ? '#ff3b4f' : '#4dc3ff'); } } else state.grabT = Math.max(0, (state.grabT || 0) - dt);
}
function updateWanted(dt) {
  state.crimeCD -= dt; state.copSpawnCD -= dt;
  if (state.ambushT > 0 && !job.m && !state.dead) {      // retaliation after a case: they come for you
    state.ambushT -= dt;
    if (!state.hunt && state.ambushT < 50) { setHunt(2); banner('SERANGAN BALIK', 'The network you exposed has sent hired men after you. Hide (C), climb or outrun them for 50 seconds.', '#ff3b4f', 6); sfx.star(); }
    if (state.ambushT <= 0) { setHunt(0); banner('MEREKA MUNDUR', 'They gave up, for now.', '#7dffb0', 3); sfx.clear(); }
  }
  if (state.hunt && state.wanted < state.hunt) state.wanted = state.hunt;
  { const c = player.car; if (c && !c.spec.air && !c.spec.boat && c.speed > 27.8 && state.crimeCD <= 0 && state.wanted < 2 && (Math.abs(c.x) < BOUND && Math.abs(c.z) < BOUND || lifeZone()) && copSees(55)) { offence('Ngebut: over 100 km/h in town', 1); state.crimeCD = 12; } }
  let near = 1e9, n = 0;
  for (const c of cars) {
    if (c.spec.key !== 'polisi' || c.mode === 'idle' || c.mode === 'wreck') continue;
    const d = dist2(c.x, c.z, player.x, player.z);
    if (state.wanted > 0 && c.mode === 'traffic' && d < 95 && c.burnT <= 0) { c.mode = 'chase'; c.wp.length = 0; }
    if (c.mode === 'chase' && c.rt && c.zone) { c.farT = d > 110 ? (c.farT || 0) + dt : 0; if (c.farT > 7) { c.farT = 0; const z = c.zone, keep = c.temp; if (spawnRoute(c, z, 60, 150, driveNear(z, 170))) { c.mode = 'chase'; c.wp.length = 0; c.temp = keep; if (c.rider) c.rider.visible = true; } } }      // lost in the side streets: come round another way
    if (c.mode === 'chase') { n++; near = Math.min(near, d); }
  }
  if (state.wanted === 0) { state.bustT = 0; return; }
  if (n < Math.min(4, state.wanted) && state.copSpawnCD <= 0) {
    const c = copPool.find(k => k.mode === 'idle');
    const zone = lifeZone(); if (c && zone) { c.rt = null; c.zone = null; if (spawnRoute(c, zone, 90, 260, driveNear(zone, 280))) { c.mode = 'chase'; c.wp.length = 0; c.temp = true; if (c.rider) c.rider.visible = true; } }
    else if (c) { c.rt = null; c.zone = null; if (spawnOnRoad(c, 'chase', 110, 210)) { c.wp.length = 0; c.temp = true; } }
    state.copSpawnCD = 3;
  }
  const perch = !player.car && player.y > 6 && surfaceAt(player.x, player.z, player.y) > 6 && cells[cellIndex(player.x, player.z)].some(b => b.tree && Math.abs(player.x - (b.minX + b.maxX) / 2) < 1.2 && Math.abs(player.z - (b.minZ + b.maxZ) / 2) < 1.2);
  const unseen = (state.hidden && !state.hidden.seen) || perch || (player.car && player.car.spec.air && player.car.ay > 30);
  if (near < 80 && !unseen) state.evadeT = 0; else state.evadeT += dt * (unseen ? 2 : 1) * (1 + 0.25 * skill.siluman) * (1 + Math.min(10, state.rep) * 0.03);
  if (state.hunt) state.evadeT = Math.min(state.evadeT, 5);
  if (state.evadeT > 9 + state.wanted * 2) {
    state.wanted = 0; banner('LOLOS!', 'You lost the police', '#7dffb0', 2.5); sfx.clear(); audio.tell('lolos');
    for (const c of cars) if (c.mode === 'chase') toTraffic(c);
  }
  const slow = player.car ? player.car.speed < 2.5 : true;
  if (near < (player.car ? 7.5 : 5.5) && slow && !state.dead && player.y < 3 && !(state.hidden && !state.hidden.seen)) { state.bustT += dt; if (state.bustT > 2.2) die(state.hunt ? 'DILENYAPKAN' : 'DITANGKAP', state.hunt ? '#ff3b4f' : '#4dc3ff'); }
  else state.bustT = Math.max(0, state.bustT - dt * 0.5);
}
function toggleHide() {
  if (state.hidden) { state.hidden = null; player.mesh.g.visible = true; sfx.door(); return; }
  if (player.car || state.dead || player.entering || player.down || player.y > groundY(player.x, player.z) + 0.3) return;
  const b = wallNear(player.x, player.z, player.y, 1.4); if (!b || b.prop || b.h < 3) return;
  let near = 1e9; for (const c of cars) if (c.mode === 'chase') near = Math.min(near, dist2(c.x, c.z, player.x, player.z)); for (const o of officers) if (o.on) near = Math.min(near, dist2(o.x, o.z, player.x, player.z) + 8);
  state.hidden = { seen: near < 28 }; sfx.door();
  banner('', state.hidden.seen ? 'They saw you go in! Hiding will not help now.' : state.wanted ? 'Hidden inside. Stay put until they give up.' : 'Hidden inside.', state.hidden.seen ? '#ff4d6d' : '#9fe8ff', 2.5);
}
function die(text, color) {
  if (state.dead) return;
  if (state.hidden) { state.hidden = null; player.mesh.g.visible = true; }
  state.dead = { t: 0, type: text, x: player.x, z: player.z }; banner(text, text === 'TEWAS' ? 'Wasted - patched up at the hospital' : text === 'DILENYAPKAN' ? 'They made you disappear. Friends got you out: try again.' : 'Busted - the police took a fine', color, 2.3);
  el.fade.style.opacity = 0.85; sfx.fail(); if (text !== 'TEWAS' && text !== 'DILENYAPKAN') { audio.tell('tangkap'); sfx.say('pol', null, undefined, { n: 5 }); } state.ambushT = 0; setHunt(0);
  dropJob();
}
function dropJob() { misi.offer = null; misi.close(); if (!job.m) return; const m = job.m; job.m = null; if (state.dead) misi.finish(false, 'You did not make it this time.', m, 0); misi.run = null; objMarker.visible = false; job.wait = 5; if (missionCar.mode !== 'idle' && player.car !== missionCar) hideCar(missionCar); if (m.fail) m.fail(); if (m.rimba) rimba.cd = 5; if (m.camp) m.camp.cd = 5; }
function resetCharacter() {      // stuck somewhere: back on your feet in the nearest town, free of charge. The police do not forget
  if (state.dead || !state.started) return; if (state.hidden) { state.hidden = null; player.mesh.g.visible = true; } if (player.car) exitCar(true); dropJob(); state.dead = { t: 0, type: 'RESET', x: player.x, z: player.z }; respawn(); sfx.pick();
}
function respawn() {
  const back = state.dead.type === 'RESET', hosp = state.dead.type === 'TEWAS', b = hosp ? blockAt(6, 6) : blockAt(2, 2);
  if (player.car) exitCar(true);
  if (missionCar.mode !== 'idle') hideCar(missionCar);
  player.x = b.cx; player.z = b.z1 - 1.5; player.y = 0.15; player.hp = maxHp();
  { const dx = state.dead.x, dz = state.dead.z, kk = kotaAt(dx, dz, 150); let at = null, where = '';      // wake up where it happened, not back on the home island
    if (kk) { const st = back ? null : hosp ? kk.hosp : kk.cop; at = st || kk.arr; where = st ? st.name + ', ' + kk.title : kk.title; }
    else if (dz < -BOUND - 60 && Math.abs(dx - JKT.x) < JKT.hx + 150 && Math.abs(dz - JKT.z) < JKT.hz + 150) { const st = hosp ? jZone.hosp : jZone.cop; at = st; where = st.name + ', Jakarta'; }
    else if (dz > 1700) { const k2 = KOTA.reduce((a, b) => dist2(a.gate.x, a.gate.z, dx, dz) < dist2(b.gate.x, b.gate.z, dx, dz) ? a : b); at = k2.gate; where = 'Nusantara · ' + NU_NAMES[k2.hub]; }
    else if (dx < -BOUND - 10 && Math.abs(dz) < 420) { at = { x: POST.x + 8, z: POST.z + 14 }; where = 'Pos Polhut Rimba'; }
    else if (dx > BOUND + 10 && Math.abs(dz) < 420) { const st = hosp ? muara.hosp : muara.cop; at = st; where = st.name; }
    if (at) { let x = at.x, z = at.z; for (const [ox, oz] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) if (isLand(at.x + ox, at.z + oz, -1.5) && surfaceAt(at.x + ox, at.z + oz, 1) < 0.5) { x = at.x + ox; z = at.z + oz; break; } player.x = x; player.z = z; player.y = groundY(x, z); banner('', (back ? 'Back in ' : hosp ? 'Patched up in ' : 'Released in ') + where, '#ffffff', 3); } } player.kx = player.kz = player.vy = player.mx = player.mz = player.rolling = 0; player.down = player.air = false; upright(player.mesh); player.h = 0; camYaw = 0;
  if (back) { state.dead = null; el.fade.style.opacity = 0; job.wait = Math.max(job.wait, 0.5); return; }
  state.cash = Math.max(0, state.cash - (hosp ? 100000 : 150000)); state.wanted = 0; state.bustT = 0; state.dead = null; el.fade.style.opacity = 0;
  for (const c of cars) if (c.mode === 'chase') { if (c.role === 'cop') hideCar(c); else toTraffic(c); }
  if (!job.spot || !jobMarker.visible) job.wait = Math.max(job.wait, 0.5);
}
function explode(c) {
  c.burnT = 0; c.fire.visible = false; c.mode = 'wreck'; c.temp = false; if (c.rider) c.rider.visible = false;
  c.g.traverse(m => { if (m.isMesh && m !== c.fire) m.material = charMat; });
  const b = booms.find(k => k.t >= 1) || booms[0]; b.t = 0; b.m.visible = true; b.m.position.set(c.x, 1.2, c.z);
  if (dist2(c.x, c.z, player.x, player.z) < 160) sfx.boom(c);
  for (let k = 0; k < 16; k++) puff(c.x + mr(-1, 1), mr(0.5, 2), c.z + mr(-1, 1), mr(-6, 6), mr(2, 9), mr(-6, 6), mr(0.5, 1), 1.5, 5, 5, 1.8 + Math.random(), 0.3, 0.9, true);
  for (let k = 0; k < 10; k++) puff(c.x + mr(-1.5, 1.5), mr(1, 3), c.z + mr(-1.5, 1.5), mr(-2, 2), mr(2, 5), mr(-2, 2), mr(2, 3.5), 2, 8, 0.07, 0.07, 0.07, 0.7);
  sparks(c.x, c.z, 14);
  if (player.car === c) { exitCar(true); player.hp = 0; }
  else { const d = dist2(c.x, c.z, player.x, player.z); if (d < 9 && !player.car) { hurt(70 * (1 - d / 9)); knockPlayer({ x: (player.x - c.x) / d * 9, y: 6.5 * (1.2 - d / 9), z: (player.z - c.z) / d * 9 }, { spin: 1 }); } state.shake = Math.max(state.shake, 1 - d / 60); }
  for (const o of cars) if (o !== c && o.mode !== 'idle') { const d = dist2(c.x, c.z, o.x, o.z); if (d < 8) { damageCar(o, 45); o.vx += (o.x - c.x) / d * 6; o.vz += (o.z - c.z) / d * 6; tip(o, (o.x - c.x) / d, (o.z - c.z) / d, 13 * (1 - d / 10)); if (!o.spec.air && !o.spec.boat) { o.vy = 6 * (1 - d / 8); o.y += 0.06; o.airT = 0.06; } } }
  c.vy = 5.5; c.y += 0.06; c.airT = 0.06; c.tiltV = mr(-0.8, 0.8); loose.blast(c.x, c.z, 10, 12);
  for (const p of [...peds, ...officers.filter(o => o.on)]) if (p.st !== 'down' && !p.home) { const d = dist2(c.x, c.z, p.x, p.z) || 1; if (d < 8) knockPed(p, (p.x - c.x) / d * 8, (p.z - c.z) / d * 8, { up: 6 * (1.2 - d / 8), spin: 1 }); }
}

/* ------------------------------------------------------------ enter / exit */
function nearestCar() {
  let best = null, bd = 3.6;
  for (const c of cars) {
    if (c.mode === 'idle' || c.mode === 'wreck' || c.mode === 'player') continue;      // every working vehicle can be taken
    if (c.locked || c.burnT > 0 || c.speed > 14 || Math.abs(c.y - player.y) > 2.2) continue;
    const k = c.spec.far && !c.spec.air ? clamp((player.x - c.x) * Math.sin(c.h) + (player.z - c.z) * Math.cos(c.h), -c.spec.l / 2 + 1, c.spec.l / 2 - 1) : 0, d = dist2(c.x + Math.sin(c.h) * k, c.z + Math.cos(c.h) * k, player.x, player.z) - (c.spec.bike ? 0 : 0.8); if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function doorAnchor(c) {        // driver's side is the right, as in Indonesia; the plane's captain sits on the left
  const fx = Math.sin(c.h), fz = Math.cos(c.h), side = (c.spec.w / 2 + 0.75) * (c.coach && c.spec.air === 'plane' || c.spec.doorL ? -1 : 1), az = c.spec.seat || (c.spec.bike || c.spec.trad ? 0 : c.spec.l * 0.08);
  return [c.x - fz * side + fx * az, c.z + fx * side + fz * az];
}
function tryEnter(c) {
  if (player.down) return;
  const a = doorAnchor(c);
  if (c.speed > 3 || !standFree(a[0], a[1], 0.4)) return enterCar(c);
  player.x = a[0]; player.z = a[1]; player.y = groundY(a[0], a[1]); player.h = Math.atan2(c.x - a[0], c.z - a[1]); player.kx = player.kz = 0;
  player.entering = { c, t: c.door ? 0.4 : 0.18 }; c.doorT = 0.75; c.holdT = 0.7; if (c.door) sfx.door('buka');
}
function onFoot(c) {      // the driver steps into the world: the person farthest from the player takes the part
  if (!peds.length) return null;
  const p = peds.reduce((a, b) => dist2(a.x, a.z, player.x, player.z) > dist2(b.x, b.z, player.x, player.z) ? a : b); p.st = 'walk'; p.talk = 0; upright(p.m); p.m.g.visible = true;
  p.x = c.x + Math.cos(c.h) * 1.8; p.z = c.z - Math.sin(c.h) * 1.8; p.y = groundY(p.x, p.z); p.h = c.h;
  if (c.rt) { p.rt = { r: c.rt.r, i: c.rt.i, dir: -c.rt.dir, side: c.rt.r.w / 2 + 0.8 }; p.zone = c.zone; }
  else { p.rt = null; p.zone = null; p.b = blocks[cellIndex(c.x, c.z)]; let bk = 0, bd = 1e9; for (let k = 0; k < 4; k++) { const q = pedCorner(p, k), d = dist2(q[0], q[1], p.x, p.z); if (d < bd) { bd = d; bk = k; } } p.k = bk; }
  return p;
}
function spill(c, v) {      // a rider comes off: the bike falls over and slides on, and the rider tumbles
  const cop = c.mode === 'chase', p = onFoot(c); if (c.rider) c.rider.visible = false; c.mode = 'parked'; c.abandoned = true; c.wp.length = 0; c.spinV += (Math.random() < 0.5 ? -1 : 1) * 3.2; void cop;
  if (!p) return; p.x = c.x; p.z = c.z; p.y = c.y + 0.3; p.m.g.position.set(p.x, p.y, p.z); p.m.g.rotation.set(0, c.h, 0); knockPed(p, c.vx * 0.8, c.vz * 0.8, { up: 2.6 + v * 0.08, skip: c, spin: 0.6 });
}
function enterCar(c) {
  if (c.mode === 'traffic') { const p = onFoot(c); if (p) p.flee = 8; if (c.spec.key === 'polisi') offence('Stealing a police car', 2); else if (state.wanted < 2) offence('Taking someone\'s vehicle', 1); }
  if (c.mode === 'chase') crime(2);
  if (c.mode === 'parked' && c.spec.key === 'polisi') offence('Stealing a police car', 2);
  player.mesh.fall = player.mesh.up = null; player.down = false; player.rolling = 0; if (Math.abs(c.roll3) > 0.2) c.righting = true; c.rt = null; c.mode = 'player'; c.abandoned = false; player.car = c; player.mesh.g.visible = false; if (c.rider) c.rider.visible = true;
  camDist = 9; sfx.door(c.spec.bike || c.spec.noEngine ? 'motor' : 'tutup');
}
function exitCar(force) {
  const c = player.car; if (!c) return;
  if (!force && c.speed > 9) { banner('', 'Slow down before jumping out', '#fff', 1.2); return; }
  if (!force && c.spec.air && c.ay > surfaceAt(c.x, c.z, c.ay) + 1.2) { banner('', 'Land first', '#fff', 1.2); return; }
  const fx = Math.sin(c.h), fz = Math.cos(c.h), side = c.spec.bike ? 1.3 : c.spec.w / 2 + 0.95, da = doorAnchor(c);
  c.doorT = 0.75;
  const opts = [[da[0] - c.x, da[1] - c.z], [-fz * side, fx * side], [fz * side, -fx * side], [-fx * 3.6, -fz * 3.6], [fx * 3.6, fz * 3.6]];
  let o = opts.find(q => standFree(c.x + q[0], c.z + q[1], 0.45)) || opts[0];
  player.x = c.x + o[0]; player.z = c.z + o[1]; player.y = c.spec.air ? c.ay : groundY(player.x, player.z); player.h = c.h; player.vy = 0;
  player.car = null; player.mesh.g.visible = true; if (c.rider) c.rider.visible = false;
  if (c.mode === 'player') { c.mode = 'parked'; c.abandoned = true; }
  camDist = 6; sfx.door(c.spec.bike || c.spec.noEngine ? 'motor' : 'tutup'); if (!c.spec.noEngine && c.spec.bike) c.standT = 1;
}

/* ------------------------------------------------------------------ update */
function aiDrive(c, dt, depth = 0) {
  const chase = c.mode === 'chase';
  let tx, tz, want;
  const pd = dist2(c.x, c.z, player.x, player.z);
  if (chase && pd < 55) {
    const pc = player.car; tx = player.x + (pc ? pc.vx * 0.4 : 0); tz = player.z + (pc ? pc.vz * 0.4 : 0);
    want = pc ? (pc.speed < 4 && pd < 12 ? 0 : 52) : clamp((pd - 7) * 1.2, 0, 15); c.wp.length = 0;
  } else {
    if (!c.wp.length && c.rt) { if (chase) routeChase(c, player.x, player.z); else if (!routeNext(c, c.zone, true)) c.deadEnd = (c.deadEnd || 0) + 1; c.wp.push(routePt(c.rt, chase ? 0.8 : c.rt.side)); }
    if (!c.wp.length) {
      if (chase) {
        c.ni = clamp(Math.round((c.x + H) / P), 0, N); c.nj = clamp(Math.round((c.z + H) / P), 0, N);
        if (dist2(c.x, c.z, roadC(c.ni), roadC(c.nj)) > 11) c.wp.push([roadC(c.ni), roadC(c.nj)]);
        const d = chooseDir(c.ni, c.nj, 9, 9, player.x, player.z);
        c.wp.push(exitPt(c.ni, c.nj, d[0], d[1])); c.ni += d[0]; c.nj += d[1]; c.wp.push([roadC(c.ni), roadC(c.nj)]);
      } else {
        const d = c.seek ? chooseDir(c.ni, c.nj, c.dx, c.dz, player.x, player.z) : chooseDir(c.ni, c.nj, c.dx, c.dz);
        c.wp.push(exitPt(c.ni, c.nj, d[0], d[1])); c.ni += d[0]; c.nj += d[1]; c.dx = d[0]; c.dz = d[1];
        c.wp.push(approachPt(c.ni, c.nj, d[0], d[1]));
      }
    }
    [tx, tz] = c.wp[0];
    if (dist2(c.x, c.z, tx, tz) < (chase ? 7 : 3.2)) { c.wp.shift(); if (chase && c.wp.length === 0 && depth < 4) return aiDrive(c, dt, depth + 1); if (c.wp.length) [tx, tz] = c.wp[0]; }
    want = chase ? 40 : c.rush || Math.min(c.spec.max * 0.8, c.spec.bike ? 15 : 13) * c.slow * (jam && !c.spec.bike ? 0.72 : 1); if (macet && !chase && !c.rush && !c.spec.bike && inQueue(c)) want = Math.min(want, 2.6 + 2.4 * Math.sin(state.t * 0.4 + (c.dx ? c.x : c.z) * 0.05));      // stop, a little further, stop
    c.waits = false; if (!chase && !c.rush && !c.rt && c.wp.length === 1) { const d = c.off ? Math.abs(c.dx ? tx - c.x : tz - c.z) : dist2(c.x, c.z, tx, tz); if (d < 26 && d > 3.3 && mustWait(c.ni, c.nj, c.dx)) { want = d < 5.4 ? 0 : Math.min(want, 2 + (d - 5.4) * 0.75); c.waits = want < 2 ? 1 : 0; } }
    if (!chase && !c.rt && (c.spec.bike || c.rush) && c.wp.length === 1) { const q = weave(c, dt); if (q) [tx, tz] = q; } else if (c.off) c.off = c.passT = 0;
  }
  const fx = Math.sin(c.h), fz = Math.cos(c.h);
  const err = wrapA(Math.atan2(tx - c.x, tz - c.z) - c.h);
  let steer = clamp(err * 2.5, -1, 1);
  if (Math.abs(err) > 0.35) want = Math.min(want, chase ? 13 : c.rush > 8 ? 8 : 6);
  if (c.burnT > 0) want = 0;
  if (c.holdT > 0) { c.holdT -= dt; want = 0; }
  // obstacle awareness
  if (!chase && c.ignoreT <= 0) {
    const look = 6 + c.spec.far + c.speed * 0.9, turns = !c.rt && (c.wp.length > 1 || Math.abs(steer) > 0.3); let blocked = false, lead = null, gap = 1e9; c.no ??= cars.indexOf(c); c.turns = turns;
    for (const o of cars) {
      if (o === c || o.mode === 'idle') continue;
      const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 24 || Math.abs(dz) > 24) continue;
      const f = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); if (c.off > 0.4 && !c.contra && lat < 2.9 && Math.abs(f) < 2 + o.spec.l / 2) c.passT = Math.max(c.passT, 0.6); if (f < 0.5 || f > look + (o.spec.bike ? 0 : 1.6) + (o.spec.far && Math.abs(Math.cos(o.h - c.h)) > 0.6 ? o.spec.far : 0)) continue;
      if (lat < (c.off > 1.2 ? 0.45 + o.spec.cr * 0.9 : 1.2 + o.spec.cr * 0.7)) { blocked = true; if (f < gap) { gap = f; lead = o; } }
      else if (c.speed > 2.5 && o.speed > 1.5 && o.mode === 'traffic' && !c.contra && Math.cos(o.h - c.h) < 0.6) {      // on the crossroads: will we be in the same place in a moment? Whoever turns gives way
        const vx = o.vx - c.vx, vz = o.vz - c.vz, t = -(dx * vx + dz * vz) / (vx * vx + vz * vz); if (t > 0.1 && t < 1.7 && Math.hypot(dx + vx * t, dz + vz * t) < 0.8 + (c.spec.cr + o.spec.cr) * 0.75 && (o.contra || turns === !!o.turns ? o.contra || c.no > (o.no ?? -1) : turns)) blocked = true; }
    }
    if (!blocked && !player.car) { const dx = player.x - c.x, dz = player.z - c.z, f = dx * fx + dz * fz; if (f > 0 && f < look && Math.abs(dx * fz - dz * fx) < 1.5) blocked = true; }
    if (blocked && lead && lead !== c.towed && !c.rt && !c.contra && (c.spec.bike && !lead.spec.bike || c.rush > 8) && c.wp.length === 1 && Math.cos(lead.h - c.h) > 0.6 && lead.vF < want - 1.5) { c.passT = Math.max(c.passT, 1.1); if (gap > 1.6 + c.spec.l / 2 + lead.spec.l / 2) { want = Math.min(want, c.rush ? 9 : 5); blocked = false; } }      // motorbikes squeeze past on the inside
    if (blocked && lead && gap > 5 + c.spec.far + lead.spec.l / 2 && lead.vF > 1.5 && Math.cos(lead.h - c.h) > 0.5) want = Math.min(want, lead.vF * 0.95);
    else if (blocked && lead && lead.waits && lead.waits < 30) { want = 0; c.waits = lead.waits + 1; } else if (blocked) { want = 0; c.blockT += dt; if (c.blockT > 1.4 && !c.honked && pd < 40) { c.honked = true; sfx.honk(pd, c.spec.bike, c); } if (c.blockT > 5) { c.ignoreT = 2.5; c.blockT = 0; } } else { c.blockT = Math.max(0, c.blockT - dt); if (c.blockT === 0) c.honked = false; }
  } else c.ignoreT -= dt;
  let thr = 0, brake = 0;
  if (c.revT > 0) { c.revT -= dt; thr = -1; steer = -steer; }
  else {
    if (c.vF < want - 0.5) thr = chase ? 1 : 0.6; else if (c.vF > want + 1.5) brake = want === 0 ? 1 : 0.5;
    if (want > 2 && c.speed < 0.8) { c.stuckT += dt; if (c.stuckT > (chase ? 1.6 : 4)) { c.revT = 1.3; c.stuckT = 0; } } else c.stuckT = Math.max(0, c.stuckT - dt * 2);
  }
  stepCar(c, thr, steer, brake, false, dt); c.steer = steer;
}
/* a motorbike slips between the lanes when the cars stand still, and now and then somebody rides on the wrong side because it is shorter */
let jam = false, macet = null;
const inQueue = c => macet && (c.dx ? !macet.up && c.nj === macet.k : macet.up && c.ni === macet.k);
/** rush hour: the street the player is in fills up, bumper to bumper, and the motorbikes slip through */
function queueUp(c) {
  const { up, k, way } = macet, me = up ? player.z : player.x; for (let t = 0; t < 30; t++) { const s = Math.random() < 0.7 ? way : -way, p = me + mr(-95, 95), d = up ? [0, s] : [s, 0], n = Math.floor((p + H) / P), f = (p + H) / P - n; if (Math.abs(p) > H - 14 || f < 0.16 || f > 0.84) continue;
    const x = up ? roadC(k) + d[1] * LANE : p, z = up ? p : roadC(k) - d[0] * LANE, pd = dist2(x, z, player.x, player.z), to = s > 0 ? n + 1 : n; if (pd < 22 || pd < 90 && inView(x, z, 90) || cars.some(o => o !== c && o.mode !== 'idle' && dist2(o.x, o.z, x, z) < 4.4 + o.spec.l / 2 + c.spec.l / 2)) continue;
    placeCar(c, x, z, Math.atan2(d[0], d[1]), 'traffic'); [c.ni, c.nj] = up ? [k, to] : [to, k]; c.dx = d[0]; c.dz = d[1]; c.wp.push(approachPt(c.ni, c.nj, d[0], d[1])); return true; }
  return false;
}
function weave(c, dt) {
  const seg = c.wp[0], d = Math.abs(c.dx ? seg[0] - c.x : seg[1] - c.z); if (c.seg !== seg) { c.seg = seg; c.contra = false; if (c.wrong && opt.wild && d > 34 && Math.random() < 0.7) { const w = LANE + 5.35, px = seg[0] - c.dz * w, pz = seg[1] + c.dx * w; c.contra = cars.every(o => o.mode !== 'parked' || (c.dx ? Math.abs(o.z - pz) > 2.6 || Math.abs(o.x - c.x - c.dx * d / 2) > d / 2 + 4 : Math.abs(o.x - px) > 2.6 || Math.abs(o.z - c.z - c.dz * d / 2) > d / 2 + 4)); } }
  if (c.contra && (d < 19 || c.blockT > 1.5)) { c.contra = false; c.blockT = 0; } c.passT = Math.max(0, c.passT - dt); const to = c.contra ? LANE + 5.35 : d > 6 && c.passT > 0 ? c.rush > 8 ? 2.6 : 1.9 : 0;
  c.off += clamp(to - c.off, -dt * 3.4, dt * 3.4) * Math.min(1, c.speed / 3); if (Math.abs(c.off) < 0.04 && !to) { c.off = 0; return null; } const a = Math.min(d, 5 + c.speed * 0.5); return c.dx ? [c.x + c.dx * a, seg[1] + c.dx * c.off] : [seg[0] - c.dz * c.off, c.z + c.dz * a];
}
function flyStep(c, dt) {      // helicopter and plane, arcade style
  const s = c.spec, fwd = keys.KeyW || keys.ArrowUp ? 1 : 0, back = keys.KeyS || keys.ArrowDown ? 1 : 0, alive = !state.dead && c.burnT <= 0;
  const st = alive ? clamp((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) - stick.x, -1, 1) : 0, up = alive && keys.Space ? 1 : 0, dn = alive && keys.KeyC ? 1 : 0;
  c.steer = lerp(c.steer, st, Math.min(1, dt * 6));
  const floor0 = surfaceAt(c.x, c.z, c.ay), air = c.ay > floor0 + 0.05;
  let fx = Math.sin(c.h), fz = Math.cos(c.h), vF = c.vx * fx + c.vz * fz, vS = c.vx * fz - c.vz * fx; const ak = 1 + 0.08 * skill.pilot;
  if (s.air === 'heli') {
    c.h += c.steer * s.turn * dt * (air ? 1 : 0.25);
    fx = Math.sin(c.h); fz = Math.cos(c.h);
    if (air && alive) vF += (fwd - back) * s.acc * ak * dt * Math.max(0, 1 - Math.abs(vF) / (s.max * ak));
    vF *= Math.exp(-(air ? 0.5 : 6) * dt); vS *= Math.exp(-(air ? 2.5 : 8) * dt);
    c.vy = alive ? lerp(c.vy, (up - dn * 0.6) * 10, Math.min(1, dt * 2.5)) : c.vy - 14 * dt;
  } else {
    const lift = vF > 23;
    c.h += c.steer * (air ? 0.85 : s.turn * clamp(vF / 6, -1, 1) / (1 + Math.abs(vF) / 12)) * dt;
    fx = Math.sin(c.h); fz = Math.cos(c.h);
    if (alive && fwd) vF += s.acc * ak * dt * Math.max(0, 1 - vF / (s.max * ak));
    if (back) vF -= (air ? 6 : 22) * dt * Math.sign(vF || 1) * (Math.abs(vF) > 0.3 ? 1 : 0);
    vF *= Math.exp(-(air ? 0.06 : 0.3) * dt); vS *= Math.exp(-5 * dt);
    c.vy = !alive ? c.vy - 14 * dt : lift ? lerp(c.vy, air || up ? (up - dn * 0.7) * 9 : 0, Math.min(1, dt * 2.2)) : air ? c.vy - 9 * dt : 0;
  }
  c.vx = fx * vF + fz * vS; c.vz = fz * vF - fx * vS; c.vF = vF;
  c.x += c.vx * dt; c.z += c.vz * dt;
  let imp = collideCircle(c, c.x, c.z, 1.5, true, c.ay); clampBounds(c, 1.5, true);
  const floor = surfaceAt(c.x, c.z, c.ay), ny = Math.min(320, c.ay + c.vy * dt);
  if (ny <= floor) { if (c.vy < -7) imp = Math.max(imp, (-c.vy - 7) * 3 + 4); c.ay = floor; c.vy = Math.max(0, c.vy); } else c.ay = ny;
  c.speed = Math.hypot(c.vx, c.vz); c.slip = 0;
  return imp;
}
function convoyDrive(c, dt) {      // the log truck: follows its waypoints, brakes for anything in its path
  let tx = c.x, tz = c.z, want = 0;
  if (c.wp.length) { [tx, tz] = c.wp[0]; if (dist2(c.x, c.z, tx, tz) < 6) { c.wp.shift(); if (c.wp.length) [tx, tz] = c.wp[0]; else c.gone = true; } want = c.cruise || 12.5; }
  const fx = Math.sin(c.h), fz = Math.cos(c.h), err = wrapA(Math.atan2(tx - c.x, tz - c.z) - c.h), steer = clamp(err * 2.5, -1, 1), look = 8 + c.speed;
  if (Math.abs(err) > 0.35) want = Math.min(want, 5);
  let blocked = false;
  for (const o of cars) {
    if (o === c || o.mode === 'idle') continue;
    const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue;
    const f = dx * fx + dz * fz; if (f > 2 && f < look + 3 && Math.abs(dx * fz - dz * fx) < 1.6 + o.spec.cr * 0.7) blocked = true;
  }
  if (!player.car) { const dx = player.x - c.x, dz = player.z - c.z, f = dx * fx + dz * fz; if (f > 2 && f < look + 3 && Math.abs(dx * fz - dz * fx) < 1.9) blocked = true; }
  if (c.ignoreT > 0) { c.ignoreT -= dt; blocked = false; } else if (blocked) { c.blockT += dt; if (c.blockT > 4) { c.blockT = 0; c.ignoreT = 2.5; } } else c.blockT = Math.max(0, c.blockT - dt);   // do not sit in a traffic jam for ever
  if (blocked || c.burnT > 0) want = 0;
  c.stopT = c.speed < 1 && dist2(c.x, c.z, player.x, player.z) < 16 ? (c.stopT || 0) + dt : 0;
  stepCar(c, c.vF < want - 0.5 ? 0.8 : 0, steer, c.vF > want + 1.5 ? 1 : 0, false, dt); c.steer = steer;
}
/* ------------------------------------------------- vehicles leave the ground, land, and fall over */
const cgOf = s => s.cg || (s.bike ? 0.55 : s.key === 'truk' ? 1.0 : s.trad ? 0.7 : s.cab > 0.7 ? 0.72 : 0.52), tallOf = s => s.high || (s.bike ? 1.05 : s.key === 'truk' ? 2.5 : s.trad ? 1.75 : s.cab > 0.7 ? 1.9 : 1.42), wideOf = s => s.bike ? 0.5 : s.w * 0.87;
const spinOf = s => { const w = wideOf(s) / 2, H = tallOf(s); return (w * w + H * H / 3) * 0.9 + 0.12; };
function measure(c) { const s = c.spec; if (s.high || s.bike || !c.coach || !c.body) return; const g = c.body.geometry; g.boundingBox || g.computeBoundingBox(); const h = g.boundingBox.max.y; if (h > 1 && h < 4) s.high = h; }      // the real height of a detailed model
function tip(c, nx, nz, dv) {      // a shove from the side at bumper height: enough of it and the vehicle goes over
  if (c.spec.air || c.spec.boat || c.mode === 'idle') return; const side = nx * Math.cos(c.h) - nz * Math.sin(c.h), v = Math.abs(side) * dv - (c.spec.bike ? 1.2 : 4.5); if (v > 0) c.spinV -= Math.sign(side) * Math.min(4.8, v * 1.2 * cgOf(c.spec) / spinOf(c.spec));
}
function wheels(c, dt, d) {
  const s = c.spec, fx = Math.sin(c.h), fz = Math.cos(c.h), L = s.l * 0.31, mid = Math.max(-0.3, groundY(c.x, c.z)); let a = Math.max(-0.3, groundY(c.x + fx * L, c.z + fz * L)), b = Math.max(-0.3, groundY(c.x - fx * L, c.z - fz * L));
  if (a < mid - 0.3) a = 2 * mid - b; else if (b < mid - 0.3) b = 2 * mid - a;      // an axle hanging over an edge: the body carries on the way it was going
  const g = groundY(c.x, c.z) < -0.4 ? groundY(c.x, c.z) : (a + b) / 2, slope = (a - b) / (2 * L), climb = clamp(c.vF * slope, -14, 14);
  const was = c.airT > 0; c.vy -= G * dt; const ny = c.y + c.vy * dt;
  if (ny <= g + (was ? 0 : 0.035)) {      // wheels on the ground
    const hit = climb - c.vy; if (was && c.airT > 0.12) landed(c, hit, d); else if (Math.abs(g - c.y) > 0.02 && c.speed > 2) c.bobV = (c.bobV || 0) + (g > c.y ? 1 : -0.7) * Math.min(1.4, c.speed * 0.09);
    c.airT = 0; c.y = ny < g - 0.3 ? g : lerp(c.y + climb * dt, g, Math.min(1, dt * 22)); c.vy = climb; const t = -Math.atan(slope), k = Math.min(1, dt * 12), o = c.tilt; c.tilt = lerp(c.tilt, t, k); c.tiltV = clamp((c.tilt - o) / dt, -1.4, 1.4);
  } else {      // in the air: it keeps turning a little, the heavy nose goes down
    c.airT += dt; c.y = ny; c.tiltV += (0.55 - c.tiltV * 0.8) * dt; c.tilt = clamp(c.tilt + c.tiltV * dt, -0.7, 0.75); if (!was) c.jumpX = c.x, c.jumpZ = c.z;
  }
  c.g.rotation.x = c.tilt;
  // falling over: a box that pivots on its lowest edge
  if (c.roll3 || c.spinV) {
    measure(c);
    const w = wideOf(s) / 2, H = tallOf(s), cg = cgOf(s), lead = c.roll3 + Math.sign(c.spinV) * 1e-3, sn = Math.sin(lead), cs = Math.cos(lead); let low = 9, px = 0; for (const [x, y] of [[w, 0], [-w, 0], [w, H], [-w, H]]) { const yy = x * sn + y * cs, xx = x * cs - y * sn; if (yy < low - 1e-6) { low = yy; px = xx; } } const mx = -cg * sn, I = spinOf(s);
    if (s.bike && !c.righting) {      // two wheels: it leans on its stand, and past that it drops on its handlebar
      const o = Math.abs(c.roll3), sd = Math.sign(c.roll3 || c.spinV); if (!(c.airT > 0.05)) c.spinV += (o < 0.22 ? -sd * 9 : sd * (3 + 13 * Math.sin(o))) * dt; c.roll3 += c.spinV * dt;
      if (Math.abs(c.roll3) >= LAID) { const v = Math.abs(c.spinV); c.roll3 = Math.sign(c.roll3) * LAID; if (v > 1.4 && d < 70) { sfx.crash(v * 2.6, c); sparks(c.x, c.z, 4); } c.spinV = v > 1.4 ? -c.spinV * 0.2 : 0; } else if (o < 0.22 && (Math.sign(c.roll3) !== sd || Math.abs(c.roll3) < 0.02)) { c.roll3 = 0; c.spinV = 0; }
      c.overT = o > 0.6 && c.speed < 1.5 ? c.overT + dt : 0; if (o > 0.6 && (c.mode === 'player' ? c.overT > 0.4 : (c.mode === 'traffic' || c.mode === 'chase') && c.overT > 2)) c.righting = true;
    } else if (c.righting) { const t = Math.round(c.roll3 / (Math.PI * 2)) * Math.PI * 2; c.spinV = 0; c.roll3 = lerp(c.roll3, t, Math.min(1, dt * 5)); if (Math.abs(c.roll3 - t) < 0.03) { c.roll3 = 0; c.righting = false; c.overT = 0; c.thump = 3; } }
    else {
      const o = c.roll3, q = Math.PI / 2, A = Math.round(o / q), flat = A * q; if (!(c.airT > 0.05) && !(c.spinV === 0 && o === flat)) c.spinV -= G * (mx - px) / I * dt; c.spinV = clamp(c.spinV, -7, 7); c.roll3 += c.spinV * dt;
      if (!(c.airT > 0.05) && o !== flat && Math.sign(o - flat) !== Math.sign(c.roll3 - flat) && Math.abs(o - flat) < 0.6) { const v = Math.abs(c.spinV); if (v > 1.2) { c.thump = v * 1.5; if (d < 70 && A) { sfx.crash(v * 3, c); sparks(c.x, c.z, 4); if (A % 4) damageCar(c, v * 2.5); } } if (v > 4.2) c.spinV *= 0.5; else { c.spinV *= -0.2; c.roll3 = flat + Math.sign(o - flat) * 1e-4; } if (Math.abs(c.spinV) < 0.35) { c.spinV = 0; c.roll3 = flat; } }
      if (Math.abs(c.roll3 - flat) < 0.025 && Math.abs(c.spinV) < 0.6) { c.roll3 = flat; c.spinV = 0; }
      if (Math.abs(c.roll3) > Math.PI * 2) c.roll3 -= Math.sign(c.roll3) * Math.PI * 2; const over = Math.abs(wrapA(c.roll3)) > 0.6; c.overT = over && c.speed < 1.5 && Math.abs(c.spinV) < 0.5 ? c.overT + dt : 0;
      const drive = c.mode === 'player' && !state.dead; if (over && c.mode !== 'wreck' && (drive ? c.overT > 0.7 && (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.Space || Math.abs(stick.x) > 0.4) || c.overT > 3 : (c.mode === 'traffic' || c.mode === 'chase' || c.mode === 'convoy') && c.overT > 4)) c.righting = true;      // rock it back onto its wheels
    }
  }
}
const LAID = 1.25;
function lift(c) { const w = wideOf(c.spec) / 2, H = tallOf(c.spec), sn = Math.sin(c.roll3), cs = Math.cos(c.roll3); let low = 0; for (const [x, y] of c.spec.bike ? [[0.05, 0], [-0.05, 0], [0.31, 0.78], [-0.31, 0.78]] : [[w, 0], [-w, 0], [w, H], [-w, H]]) low = Math.min(low, x * sn + y * cs); c.g.position.y = c.y - low; }      // the lowest edge rests on the road
function landed(c, v, d) {
  c.thump = Math.max(c.thump, v); if (d < 90 && v > 1.5) { if (v > 5) sfx.crash(v * 0.7, c === player.car ? null : c); else if (c === player.car) sfx.hole(v * 1.6); if (v > 3) for (let k = 0; k < 8; k++) { const a = k * 0.785; puff(c.x + Math.sin(a) * 1.2, c.y + 0.15, c.z + Math.cos(a) * 1.6, Math.sin(a) * 2, 0.7, Math.cos(a) * 2, 0.9, 0.6, 2.6, 0.82, 0.76, 0.64, 0.34); } }
  if (v > 11) damageCar(c, (v - 11) * 4); if (c.mode !== 'player') return; state.shake = Math.max(state.shake, Math.min(0.8, v / 16)); const far = dist2(c.x, c.z, c.jumpX, c.jumpZ); if (far > 9 && c.airT > 0.55) banner('', `Terbang! ${far.toFixed(1)} m · ${c.airT.toFixed(1)} s`, '#7dffb0', 2.2);
  if (c.spec.bike && v > 15) thrownOff(v);
}
/* street lamps: a fast vehicle breaks them off; they are back when nobody is looking */
const felled = [];
function knockLamp(b, c) {
  const k = b.lamp, M = new THREE.Matrix4(); lampParts[0].getMatrixAt(k, M); if (!M.elements[0]) return false; const cell = cells[cellIndex(lampSpots[k][0], lampSpots[k][1])], i = cell.indexOf(b); if (i < 0) return false; cell.splice(i, 1); lampSpots[k].down = true;
  const v = c.speed; felled.push({ b, k, cell, a: 0.04, v: 0.5 + v * 0.055, h: Math.atan2(c.vx, c.vz), t: 0 }); c.vx *= 0.72; c.vz *= 0.72; if (dist2(c.x, c.z, player.x, player.z) < 80) { sfx.knock('metal', v, c); sparks(lampSpots[k][0], lampSpots[k][1], 7); } if (c.mode === 'player') state.shake = Math.max(state.shake, 0.45); return true;
}
function updateLamps(dt) {
  for (let n = felled.length - 1; n >= 0; n--) { const f = felled[n], [x, z] = lampSpots[f.k]; f.t += dt; const back = f.t > 8 && dist2(x, z, player.x, player.z) > 190;
    if (back) { f.a = 0; f.cell.push(f.b); lampSpots[f.k].down = false; felled.splice(n, 1); } else { if (f.a >= 1.5 && !f.v) continue; f.v += G * 0.24 * Math.sin(f.a) * dt; f.a += f.v * dt; if (f.a >= 1.5) { f.a = 1.5; if (f.v > 0.8) { if (dist2(x, z, player.x, player.z) < 80) sfx.knock('metal', f.v * 5); f.v *= -0.22; } else f.v = 0; } }
    const yaw = lampYaw(lampSpots[f.k]); lampParts.forEach((m, i) => { dummy.position.set(x, 0.15, z); dummy.rotation.set(0, f.h, 0, 'YXZ'); dummy.rotateX(f.a); dummy.scale.setScalar(1); if (i === 2 && !back) dummy.scale.setScalar(0.0001); else dummy.rotateY(yaw - f.h); if (back) { dummy.rotation.set(0, i < 2 ? yaw : 0, 0); dummy.position.set(x + (i === 2 ? Math.sin(yaw) * 1.1 : 0), i === 2 ? 0.2 : 0.15, z + (i === 2 ? Math.cos(yaw) * 1.1 : 0)); } dummy.updateMatrix(); m.setMatrixAt(f.k, dummy.matrix); m.instanceMatrix.needsUpdate = true; }); dummy.rotation.order = 'XYZ'; }
}
function updateCars(dt) {
  for (const c of cars) {
    if (c.mode === 'idle') continue;
    c.hitCD -= dt; const ox = c.x, oz = c.z;
    if (c.mode === 'player') {
      const fwd = keys.KeyW || keys.ArrowUp, back = keys.KeyS || keys.ArrowDown;
      let thr = 0, brake = 0;
      if (!state.dead && c.burnT <= 0) { if (fwd) thr = 1; if (back) { if (c.vF > 1.5) brake = 1; else thr = -1; } }
      const st = state.dead ? 0 : clamp((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) - stick.x, -1, 1);
      c.steer = lerp(c.steer, st, Math.min(1, dt * 7));
      const n = c.speed > 24 ? 3 : 1; c.preImp = 0;
      if (c.spec.air) c.preImp = flyStep(c, dt);
      else { for (let k = 1; k < n; k++) { stepCar(c, thr, c.steer, brake, !!keys.Space, dt / n); c.preImp = Math.max(c.preImp, carWorldCollide(c)); }
        stepCar(c, thr, c.steer, brake, !!keys.Space, dt / n); }
    } else if (c.mode === 'traffic' || c.mode === 'chase') aiDrive(c, dt);
    else if (c.mode === 'convoy') convoyDrive(c, dt);
    else if (c.spec.air && c.ay > surfaceAt(c.x, c.z, c.ay) + 0.05) { c.vy -= 14 * dt; c.x += c.vx * dt; c.z += c.vz * dt; const f = surfaceAt(c.x, c.z, c.ay); c.ay += c.vy * dt; if (c.ay <= f) { c.ay = f; if (c.vy < -8 && c.mode !== 'wreck') { c.hp = 0; damageCar(c, 999); c.burnT = Math.min(c.burnT || 0.3, 0.3); } c.vy = 0; c.vx = c.vz = 0; } }      // nobody at the controls: it falls
    else if (c.speed > 0.02) stepCar(c, 0, 0, c.mode === 'wreck' ? 0.6 : 0.25, false, dt);
    else if (!(c.airT > 0)) { c.vx = c.vz = 0; c.speed = 0; }
    const flying = c.spec.air && (c.mode === 'player' || c.ay > groundY(c.x, c.z) + 0.3);
    const imp = flying ? (c.mode === 'player' ? c.preImp || 0 : 0) : Math.max(carWorldCollide(c), c.mode === 'player' ? c.preImp || 0 : 0);
    if (imp > 4) {
      damageCar(c, (imp - 4) * 2.6);
      if (imp > 7 && dist2(c.x, c.z, player.x, player.z) < 60) sparks(c.x + Math.sin(c.h) * 1.8, c.z + Math.cos(c.h) * 1.8, 5);
      if (c.spec.bike && imp > 8 && (c.mode === 'traffic' || c.mode === 'chase')) spill(c, imp);
      if (c.mode === 'player') { sfx.crash(imp); state.shake = Math.max(state.shake, Math.min(0.9, imp / 28)); if (c.spec.bike && imp > 10) thrownOff(imp); else if (imp > 17) hurt((imp - 17) * 1.6); }
    }
    if (c.spec.boat) { if (isLand(c.x, c.z, 1.2)) { c.x = ox; c.z = oz; c.vx *= -0.2; c.vz *= -0.2; } }      // boats stay afloat
    else if (!isLand(c.x, c.z) && !(c.spec.air && c.ay > SEA + 0.6)) {                                  // anything else drowns
      const k = Math.exp(-2.2 * dt); c.vx *= k; c.vz *= k; c.sinkT = (c.sinkT || 0) + dt;
      if (!c.sunk && c.sinkT > 1.8) { c.sunk = true; c.burnT = 0; c.fire.visible = false; if (player.car === c) { exitCar(true); banner('', 'The engine drowned. Swim for it!', '#9fe8ff', 2.5); } c.mode = 'wreck'; }
    } else if (!c.sunk) c.sinkT = 0;
    if (c.burnT > 0) { c.burnT -= dt; c.fire.scale.setScalar(0.5 + Math.random() * 0.5); if (c.burnT <= 0) explode(c); }
    carFx(c, dt);
  }
  for (let a = 0; a < cars.length; a++) {
    const A = cars[a]; if (A.mode === 'idle') continue;
    for (let b = a + 1; b < cars.length; b++) {
      const B = cars[b]; if (B.mode === 'idle') continue;
      const dx = A.x - B.x, dz = A.z - B.z; if (dx * dx + dz * dz > (5.5 + A.spec.far + B.spec.far) ** 2 || Math.abs(A.y - B.y) > 1.5) continue;
      carPairCollide(A, B);
    }
  }
  const chaseFlash = (state.t * 6 | 0) % 2;
  for (const c of cars) {
    if (c.mode === 'idle') continue;
    const d = dist2(c.x, c.z, player.x, player.z);
    c.g.visible = d < 330;
    if (c.spec.air && !(c.sinkT > 0)) c.y = c.ay; else if (!c.spec.boat && !(c.sinkT > 0) && d < 220) wheels(c, dt, d); else c.y = lerp(c.y, groundY(c.x, c.z) + (c.spec.row ? 0.25 + Math.sin(state.t * 1.7) * 0.02 : c.spec.boat ? 0.1 + Math.sin(state.t * 1.7 + c.x) * 0.05 : c.sinkT > 0 ? -Math.min(1.3, c.sinkT * 0.7) : 0), Math.min(1, dt * (c.sinkT > 0 ? 3 : 12)));
    c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.h;
    animateCar(c, dt, d); if (c.roll3) lift(c);
    if (c.spec.animal && c.speed > 0.5 && d < 35 && c.mode !== 'wreck') { c.clopT = (c.clopT || 0) - c.speed * dt; if (c.clopT <= 0) { c.clopT = 1.1; sfx.clop(1, c); } }
    void chaseFlash;
  }
  redMat.color.setRGB(chaseFlash ? 6 : 0.4, 0.05, 0.05); blueMat.color.setRGB(0.05, chaseFlash ? 0.1 : 0.6, chaseFlash ? 0.5 : 7);
  partyMat.forEach((m, k) => { const beat = state.t * 2.27 % 1, on = Math.exp(-beat * 5) * ((Math.floor(state.t * 2.27) + k) % 2 ? 1 : 0.35), h = (state.t * 0.13 + k * 0.5) % 1; m.color.setHSL(h, 1, 0.5).multiplyScalar(0.5 + on * 5); });
}
/* ------------------------------------------ street life on the real-map districts */
// Traffic and pedestrians follow the real street lines. The same cars and people as on Nusa Kirana move to whichever district you are in.
const nuZone = { routes: nuWorld.routes, title: 'Nusantara' }; let nuNear = [1e9, 1e9, false];
const nuLife = () => { if (player.z < 1500) return null; if (dist2(player.x, player.z, nuNear[0], nuNear[1]) > 12) nuNear = [player.x, player.z, nuZone.routes.some(r => player.x > r.x0 - 200 && player.x < r.x1 + 200 && player.z > r.z0 - 200 && player.z < r.z1 + 200)]; return nuNear[2] ? nuZone : null; };      // the towns, roads and villages of the real islands
const lifeZone = () => kotaAt(player.x, player.z, 60) || nuLife() || (player.z < -BOUND - 60 && Math.abs(player.x - JKT.x) < JKT.hx + 60 && Math.abs(player.z - JKT.z) < JKT.hz + 60 ? jZone : null);
function routeJoin(zone, r, x, z, drive) {      // another street that meets this point: [route, index, direction]
  const out = [];
  for (const o of zone.routes) { if (o === r || (drive ? !o.drive : false)) continue; const n = o.p.length;
    for (let i = 0; i < n; i++) { const q = o.p[i]; if (Math.abs(q[0] - x) < 4 && Math.abs(q[1] - z) < 4) { if (i < n - 1) out.push([o, i + 1, 1]); if (i > 0) out.push([o, i - 1, -1]); break; } } }
  return out.length ? out[Math.floor(Math.random() * out.length)] : null;
}
function routePt(rt, side) {      // the point to head for: the street's centre line pushed to one side
  const P0 = rt.r.p, n = P0.length, i = clamp(rt.i, 0, n - 1), a = P0[clamp(i - rt.dir, 0, n - 1)], b = P0[i]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  return [b[0] + dz * side, b[1] - dx * side];
}
function routeNext(o, zone, drive) {      // step along; at the end of a street turn into one that meets it, or turn back
  const rt = o.rt, n = rt.r.p.length; rt.i += rt.dir;
  if (rt.i >= 0 && rt.i < n) return true;
  const e = rt.r.p[rt.dir > 0 ? n - 1 : 0], j = routeJoin(zone, rt.r, e[0], e[1], drive);
  if (j) { rt.r = j[0]; rt.i = j[1]; rt.dir = j[2]; return true; }
  rt.dir = -rt.dir; rt.i = clamp(rt.i + rt.dir * 2, 0, n - 1); return false;
}
function routeChase(c, tx, tz) {      // pursuit on the real streets: at every point take whichever way closes on the target
  const rt = c.rt, P0 = rt.r.p, n = P0.length, d2 = q => Math.hypot(q[0] - tx, q[1] - tz);
  const here = clamp(rt.i, 0, n - 1), opts = []; if (here + 1 < n) opts.push([rt.r, here + 1, 1, d2(P0[here + 1])]); if (here - 1 >= 0) opts.push([rt.r, here - 1, -1, d2(P0[here - 1]) + (rt.dir > 0 ? 30 : 0)]); if (opts.length && rt.dir < 0 && opts[0][2] > 0) opts[0][3] += 30;
  const e = P0[here];
  for (const o of c.zone.routes) { if (o === rt.r || !o.drive) continue; const m = o.p.length; for (let i = 0; i < m; i++) { const q = o.p[i]; if (Math.abs(q[0] - e[0]) < 4 && Math.abs(q[1] - e[1]) < 4) { if (i < m - 1) opts.push([o, i + 1, 1, d2(o.p[i + 1]) + 3]); if (i > 0) opts.push([o, i - 1, -1, d2(o.p[i - 1]) + 3]); break; } } }
  if (!opts.length) return; opts.sort((a, b) => a[3] - b[3]); const b = opts[0]; rt.r = b[0]; rt.i = b[1]; rt.dir = b[2];
}
const driveNear = (zone, d) => zone.routes.filter(r => r.drive && r.p.some(q => Math.abs(q[0] - player.x) < d && Math.abs(q[1] - player.z) < d));
function spawnRoute(c, zone, minD, maxD, list) {
  for (let t = 0; t < 30 && list.length; t++) { const r = list[Math.floor(Math.random() * list.length)]; if (!r.drive || r.p.length < 2) continue;
    const i = Math.floor(Math.random() * (r.p.length - 1)), dir = Math.random() < 0.5 ? 1 : -1, a = r.p[dir > 0 ? i : i + 1], b = r.p[dir > 0 ? i + 1 : i], f = Math.random();
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz); if (l < 6) continue; dx /= l; dz /= l; const side = Math.min(2.2, r.w / 4), x = lerp(a[0], b[0], f) + dz * side, z = lerp(a[1], b[1], f) - dx * side, pd = dist2(x, z, player.x, player.z);
    if (pd < minD || pd > maxD || !isLand(x, z, -3)) continue; if (cars.some(o => o !== c && o.mode !== 'idle' && dist2(o.x, o.z, x, z) < 9)) continue;
    placeCar(c, x, z, Math.atan2(dx, dz), 'traffic'); c.rt = { r, i: dir > 0 ? i + 1 : i, dir, side }; c.zone = zone; c.deadEnd = 0; return true; }
  return false;
}
function spawnPedRoute(p, zone, minD, maxD, list = zone.near || zone.routes) {
  for (let t = 0; t < 30 && list.length; t++) { const r = list[Math.floor(Math.random() * list.length)]; if (r.p.length < 2) continue;
    const i = Math.floor(Math.random() * (r.p.length - 1)), dir = Math.random() < 0.5 ? 1 : -1, a = r.p[dir > 0 ? i : i + 1], b = r.p[dir > 0 ? i + 1 : i], f = Math.random();
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const side = r.foot ? mr(-0.6, 0.6) : (Math.random() < 0.5 ? 1 : -1) * (r.w / 2 + mr(0.5, 1.1)), x = lerp(a[0], b[0], f) + dz * side, z = lerp(a[1], b[1], f) - dx * side, pd = dist2(x, z, player.x, player.z);
    if (pd < minD || pd > maxD || !isLand(x, z, -2)) continue;
    p.x = x; p.z = z; p.rt = { r, i: dir > 0 ? i + 1 : i, dir, side: side * dir }; p.zone = zone; p.st = 'walk'; p.y = 0; p.flee = 0; p.talk = 0; upright(p.m); p.m.g.visible = true; return true; }
  return false;
}
function lifeKeeping() {      // once a second: bring the traffic and the people to the district the player is in, and send them home afterwards
  const zone = lifeZone(), inCity = Math.abs(player.x) < H + 90 && Math.abs(player.z) < H + 90; let drv = null, moved = 0;
  if (zone) { const nr = (r, d) => r.p.some(q => Math.abs(q[0] - player.x) < d && Math.abs(q[1] - player.z) < d); zone.near = zone.routes.filter(r => nr(r, 130)); drv = zone.routes.filter(r => r.drive && nr(r, 300)); }
  for (const c of cars) { if (c.role !== 'traffic' || c === player.car || c.mode === 'idle') continue; const d = dist2(c.x, c.z, player.x, player.z);
    if (zone) { if (c.zone !== zone || !c.rt ? d > 120 || c.zone !== zone : d > 330 || ((c.mode !== 'traffic' || c.blockT > 4 || c.deadEnd > 2) && d > 110)) spawnRoute(c, zone, 50, 300, drv); }
    else if (c.rt || c.zone) { if (d > 140) { c.rt = null; c.zone = null; spawnOnRoad(c, 'traffic', 120); } } }
  for (const p of peds) { const d = dist2(p.x, p.z, player.x, player.z);
    if (zone) { if (p.st !== 'down' && !(p.post && d < 150) && (p.zone !== zone || !p.rt || d > 150)) spawnPedRoute(p, zone, p.zone === zone ? 60 : 12, 130); }
    else if (p.rt || p.zone) { p.rt = null; p.zone = null; spawnPed(p, 110); }
    else if (d > 135 && moved < 4 && p.st === 'walk' && !p.post && !p.talk && !p.m.fall && inCity) { moved++; spawnPed(p, 0, 120); } }      // the people of the home city stay around the player too
  alam?.crew();
}
const CROWD = [10, 26, 1e9], DRIVERS = [16, 36, 1e9], resting = [];
function setCrowd() {      // fewer people or vehicles: the furthest go home; more: they come back out of sight
  const n = CROWD[opt.crowd], d = p => dist2(p.x, p.z, player.x, player.z); if (peds.length > n) { const go = peds.filter(p => !p.post && !p.talk && p.st === 'walk' && !p.m.fall).sort((a, b) => d(b) - d(a)).slice(0, peds.length - n); for (const p of go) { peds.splice(peds.indexOf(p), 1); p.m.g.visible = false; p.rt = p.zone = null; resting.push(p); } }
  while (peds.length < n && resting.length) { const p = resting.pop(), z = lifeZone(); peds.push(p); if (!z || !spawnPedRoute(p, z, 25, 130)) spawnPed(p, 40); }
  const T = cars.filter(c => c.role === 'traffic'), m = DRIVERS[opt.traffic] * (jam ? 1.4 : 1); T.forEach((c, i) => { const out = i * 37 % T.length >= m; if (out && !c.rest && c !== player.car && c.mode === 'traffic') { hideCar(c); c.rest = true; c.rt = c.zone = null; } else if (!out && c.rest) { c.rest = false; if (c !== player.car) spawnOnRoad(c, 'traffic', 60); } });
}
function housekeeping() {
  jam = ramai.rush();   looseSites(); loose.near(player.x, player.z, opt.things === 2);
  if (opt.crowd < 2 || opt.traffic < 2) setCrowd(); lifeKeeping(); let moved = 0; macet = null;
  if (jam && !job.m && Math.abs(player.x) < H && Math.abs(player.z) < H) { const i = clamp(Math.round((player.x + H) / P), 0, N), j = clamp(Math.round((player.z + H) / P), 0, N), up = Math.abs(player.x - roadC(i)) < Math.abs(player.z - roadC(j)), k = up ? i : j; macet = { up, k, way: (k + up + (state.time > 12)) % 2 ? 1 : -1 }; }
  let queue = macet ? cars.filter(c => c.mode === 'traffic' && inQueue(c) && dist2(c.x, c.z, player.x, player.z) < 100).length : 0;
  for (const c of cars) {
    if (c === player.car || c.mode === 'idle') continue;
    const d = dist2(c.x, c.z, player.x, player.z);
    if (c.role === 'traffic') {
      if (c.rt || c.zone) continue;
      if ((c.mode === 'wreck' || c.mode === 'parked') && d > 140) spawnOnRoad(c, 'traffic', 120);
      else if (c.mode === 'traffic' && d > 130 && (c.blockT > 4 || !pointFree(c.x, c.z, 0.2))) spawnOnRoad(c, 'traffic', 120);
      else if (macet && c.mode === 'traffic' && moved < 5 && queue < 26 && (d > 105 || d > 50 && !inQueue(c) && !inView(c.x, c.z, 200))) { if (queueUp(c)) { moved++; queue++; } }
      else if (c.mode === 'traffic' && d > 205 && moved < 3 && Math.abs(player.x) < H + 90 && Math.abs(player.z) < H + 90) { moved++; spawnOnRoad(c, 'traffic', 60, 195); }      // the traffic stays where the player is: busy streets with the same number of vehicles
    } else if (c.role === 'parked') {
      if ((c.mode === 'wreck' || c.abandoned) && d > 140 && dist2(c.home.x, c.home.z, player.x, player.z) > 110) placeCar(c, c.home.x, c.home.z, c.home.h, 'parked');
    } else if (c.role === 'cop') {
      if ((c.mode === 'wreck' && d > 110) || ((c.mode === 'traffic' || c.mode === 'parked') && d > 150)) hideCar(c);
    }
  }
}
/* ------------------------------------------------- people who fall: thrown, tumbling, lying, and getting up again */
const fallW = { ground: (x, z) => groundY(x, z), boxes: [], cars: [] };
function fallStep(f, dt) {      // one falling body among the walls and vehicles around it
  if (!f.awake) { f.t += dt; return; } const x = f.x, z = f.z, y = f.y; fallW.boxes = cells[cellIndex(x, z)].filter(b => x > b.minX - 3 && x < b.maxX + 3 && z > b.minZ - 3 && z < b.maxZ + 3 && b.h + 0.4 > y - 2.5); fallW.cars = cars.filter(c => c.mode !== 'idle' && !c.spec.boat && Math.abs(c.x - x) < 6 && Math.abs(c.z - z) < 6 && c.y < y + 1.5);
  f.step(dt, fallW); f.quiet = (f.quiet || 0) - dt; if (f.hard > 2.6 && f.quiet <= 0) { f.quiet = 0.16; const d = dist2(x, z, player.x, player.z); if (d < 40) sfx.thud(f.hard, { x, z }); if (f.hard > 5 && d < 40) puff(x, y, z, 0, 0.5, 0, 0.7, 0.5, 1.6, 0.8, 0.76, 0.68, 0.22); }
}
function place(m, f) { m.g.position.set(f.x, Math.max(groundY(f.x, f.z), f.y - 0.12), f.z); m.g.rotation.set(0, m.g.rotation.y, 0); if (!m.body) { const u = f.front(); eyeQ.setFromRotationMatrix(eyeM.makeBasis(fx3.crossVectors(fy3.subVectors(f.p[2], f.p[0]).normalize(), u).normalize(), fy3, fz3.crossVectors(fx3, fy3))); m.g.quaternion.copy(eyeQ); m.g.position.sub(fy3.multiplyScalar(0.85)); } }
const eyeQ = new THREE.Quaternion(), eyeM = new THREE.Matrix4(), fx3 = new THREE.Vector3(), fy3 = new THREE.Vector3(), fz3 = new THREE.Vector3();
function getUp(o, m) { const f = m.fall; if (!f) { o.st = 'walk'; upright(m); return; } const q = riseFrom(f), g = surfaceAt(q.x, q.z, f.y); o.x = q.x; o.z = q.z; o.y = g; o.h = q.h; m.fall = null; m.up = { t: 0, front: q.front, from: f }; o.st = 'up'; m.g.rotation.set(0, q.h, 0); m.g.position.set(o.x, o.y, o.z); }
function knockPed(p, vx, vz, o = {}) {
  p.home = false;
  const v = Math.hypot(vx, vz); if (p.st === 'down' && p.m.fall) return p.m.fall.push(vx * 0.6, 1, vz * 0.6); p.st = 'down'; p.t = 0; p.stay = 2.2 + v * 0.16 + Math.random() * 1.5; p.out = v > 17; p.talk = 0; p.m.up = null; p.m.fall = new Fall(p.m, new THREE.Vector3(vx, o.up ?? 0.9 + v * 0.07, vz), { low: o.low ?? 0, spin: o.spin ?? Math.random() * 0.6 - 0.3, skip: o.skip });
  if (dist2(p.x, p.z, player.x, player.z) < 45) sfx.yell(p, isHer(p.m));
}
/* one person on the ground: true while they are not on their feet yet */
function lying(p, dt) {
  const m = p.m; if (p.st === 'up') { m.up.t += dt / 1.45; m.g.position.set(p.x, p.y, p.z); m.g.rotation.set(0, p.h, 0); if (m.up.t >= 1) { m.up = null; p.st = 'walk'; } return true; }
  const f = m.fall; if (!f) { p.st = 'walk'; return false; } p.t += dt; fallStep(f, dt); p.x = f.x; p.z = f.z; p.y = Math.max(groundY(f.x, f.z), f.y - 0.12); place(m, f); return true;
}
function updatePeds(dt) {
  for (const p of peds) {
    if (p.st === 'down' || p.st === 'up') {
      const was = p.st; lying(p, dt); p.m.g.visible = Math.abs(p.x - player.x) < 160 && Math.abs(p.z - player.z) < 160;
      if (p.st === 'walk') { if (p.helped) { p.helped = false; p.talk = 3; } else p.flee = 5; if (!p.rt && p.b) { let bd = 1e9; for (let k = 0; k < 4; k++) { const q = pedCorner(p, k), d = dist2(q[0], q[1], p.x, p.z); if (d < bd) { bd = d; p.k = k; } } } }
      if (was === 'down' && p.st === 'down') {
        if (!p.out && p.t > p.stay && !p.m.fall.awake && p.y > -0.3) getUp(p, p.m);
        else if (p.t > 9 && dist2(p.x, p.z, player.x, player.z) > 30 || p.t > 25) { if (!(p.zone && spawnPedRoute(p, p.zone, 60, 130))) { p.rt = null; p.zone = null; spawnPed(p, 110); } }
      }
      continue;
    }
    if (p.zone && p.night && (state.time > 21.8 || state.time < 4.6)) { if (p.home || dist2(p.x, p.z, player.x, player.z) > 26) { p.home = true; p.m.g.visible = false; continue; } } else p.home = false;      // most people sleep at night
    if (p.umbrella) p.umbrella.visible = alam.W.rain > 0.3 && !p.post && !(p.flee > 0);
    { const at = p.post ? alam.atPost(p, dt) : false; if (at) { p.y = lerp(p.y, groundY(p.x, p.z), Math.min(1, dt * 10)); animPerson(p.m, p.phase, at === 'walk' ? 0.5 : 0); p.m.g.position.set(p.x, p.y, p.z); p.m.g.rotation.y = p.h; p.m.g.visible = Math.abs(p.x - player.x) < 160 && Math.abs(p.z - player.z) < 160; continue; } }
    if (p.talk > 0) { p.talk -= dt; p.h += wrapA(Math.atan2(player.x - p.x, player.z - p.z) - p.h) * Math.min(1, dt * 8); animPerson(p.m, 0, 0); p.m.g.position.set(p.x, p.y, p.z); p.m.g.rotation.y = p.h; if (p.flee > 0 || dist2(p.x, p.z, player.x, player.z) > 6) p.talk = 0; continue; }
    if (p.cheer > 0) {      // something is going on in the street: they turn round, wave and dance
      p.cheer -= dt; const end = p.cheer <= 0 || p.flee > 0; p.h += wrapA(Math.atan2(p.cx - p.x, p.cz - p.z) - p.h) * Math.min(1, dt * 7); p.m.mode = !end && p.night ? 'dance' : undefined; p.m.wave = !end && !p.night; p.m.face = end ? null : { smile: 1 }; if (end) p.cheer = 0;
      p.y = lerp(p.y, groundY(p.x, p.z), Math.min(1, dt * 10)); animPerson(p.m, 0, 0); p.m.g.position.set(p.x, p.y, p.z); p.m.g.rotation.y = p.h; continue; }
    const tgt = p.rt ? routePt(p.rt, p.rt.side) : pedCorner(p, p.k), dx = tgt[0] - p.x, dz = tgt[1] - p.z, d = Math.hypot(dx, dz);
    if (p.flee > 0) p.flee -= dt;
    const sp = (p.flee > 0 ? 5.5 : p.sp) * alam.pace(p);
    if (d < 0.4) { if (p.rt) { const sd = Math.abs(p.rt.side) * Math.sign(p.rt.side * p.rt.dir || 1); routeNext(p, p.zone, false); if (p.rt.r.foot) p.rt.side = clamp(p.rt.side, -0.6, 0.6); else p.rt.side = Math.sign(sd * p.rt.dir || 1) * (p.rt.r.w / 2 + 0.8); } else p.k += p.dir; }
    else { p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.h = lerp(p.h, p.h + wrapA(Math.atan2(dx, dz) - p.h), Math.min(1, dt * 8)); }
    p.y = lerp(p.y, groundY(p.x, p.z), Math.min(1, dt * 10));
    p.phase += dt * sp * 2.6; animPerson(p.m, p.phase, p.flee > 0 ? 0.9 : 0.5);
    p.m.g.position.set(p.x, p.y, p.z); p.m.g.rotation.y = p.h;
    p.m.g.visible = Math.abs(p.x - player.x) < 160 && Math.abs(p.z - player.z) < 160;
    for (const c of cars) {
      if (c.mode === 'idle') continue;
      const ddx = p.x - c.x, ddz = p.z - c.z, R5 = 5 + c.spec.far; if (Math.abs(ddx) > R5 || Math.abs(ddz) > R5) continue;
      const fx = Math.sin(c.h), fz = Math.cos(c.h);
      for (const o of c.spec.offs) {
        const qx = p.x - (c.x + fx * o), qz = p.z - (c.z + fz * o), q = Math.hypot(qx, qz), r = c.spec.cr + 0.3;
        if (q >= r) continue;
        if (c.speed > 4.5) {
          knockPed(p, c.vx * 0.95, c.vz * 0.95, { low: c.spec.cab > 0.7 || c.spec.trad ? 0.15 : 0.6 });
          if (c === player.car) { offence('Hitting a pedestrian', 1); sfx.crash(12); }
        } else { p.x += qx / (q || 1) * (r - q); p.z += qz / (q || 1) * (r - q); if (c.speed > 1.2) nudge(p.m, p.h, c.vx, c.vz, 0.35); if (c === player.car) p.flee = 4; }
        break;
      }
      if (p.st === 'down') break;
      if (c === player.car && (c.speed > 12 && Math.abs(ddx) < 4 && Math.abs(ddz) < 4 || keys.KeyH && !c.spec.power)) p.flee = 3;
    }
  }
}
function nudge(m, h, vx, vz, k) { if (m.bump) return; const s = Math.sin(h), c = Math.cos(h); m.bump = [(vx * c - vz * s) * k, (vx * s + vz * c) * k]; }      // a push that makes someone sway, in their own directions
function knockPlayer(v, o = {}) {      // the player is thrown and tumbles; they get up by themselves
  if (player.car || state.hidden) return; const m = player.mesh; player.entering = null; player.rolling = 0; m.rolling = undefined; m.up = null; player.down = true; player.climbing = false; player.st = 'down'; player.kx = player.kz = player.mx = player.mz = player.vy = 0; player.yo = 0;
  if (m.fall) { m.fall.push(v.x * 0.7, v.y * 0.7, v.z * 0.7); return; } m.g.position.set(player.x, player.y + 0.02, player.z); m.fall = new Fall(m, new THREE.Vector3(v.x, v.y, v.z), o);
}
function playerDown(dt) {
  const m = player.mesh, f = m.fall, push = !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.Space || stick.x || stick.y); m.mode = undefined; player.air = false; player.wall = null; player.climbing = false;
  if (m.up) { m.up.t += dt / (push ? 1.05 : 1.35); m.g.position.set(player.x, player.y, player.z); m.g.rotation.set(0, player.h, 0); if (m.up.t >= 1) { m.up = null; player.down = false; player.st = 'walk'; } return; }
  if (!f || dist2(f.x, f.z, player.x, player.z) > 8) { m.fall = null; player.down = false; upright(m); return; }      // moved somewhere else
  fallStep(f, dt); player.x = f.x; player.z = f.z; player.y = Math.max(isLand(f.x, f.z) ? groundY(f.x, f.z) : SEA - 0.4, f.y - 0.14); place(m, f); if (f.p[0].y < player.y - 0.4) player.y = f.y - 0.14;
  if (!isLand(f.x, f.z) && f.y < SEA) { m.fall = null; player.down = false; upright(m); player.y = SEA - 0.4; return; }      // into the water: swim
  if (!state.dead && ((!f.awake && f.t > 0.8) || (f.t > 1.1 && f.rest > 0.12 && push) || f.t > 6)) getUp(player, m);
}
function touchdown(v, wet) {      // both feet on the ground again, at v metres a second
  player.air = false; const m = player.mesh, go = Math.hypot(player.mx, player.mz); if (wet) { sfx.splash(0.4 + Math.min(0.6, v / 20)); for (let k = 0; k < 8; k++) puff(player.x, SEA + 0.2, player.z, mr(-2, 2), mr(1, 3), mr(-2, 2), 0.7, 0.4, 1.6, 0.9, 0.96, 1, 0.4); return; }
  sfx.land(v, stepOn()); const pain = Math.max(0, v - 15) * 7; if (v > 9) state.shake = Math.max(state.shake, Math.min(0.7, v / 28));
  if (state.dead) return; if (v > 19.5 || (v > 14.2 && go < 3)) { hurt(pain); knockPlayer({ x: player.mx * 0.7, y: 1.5, z: player.mz * 0.7 }, { low: 0.4, spin: 0.4 }); sfx.thud(v); }
  else if (v > 9.4 && go > 3) { hurt(pain * 0.5); player.rolling = 0.0001; player.h = Math.atan2(player.mx, player.mz); player.rollV = Math.max(5.4, go * 0.85); sfx.thud(5); }      // a shoulder roll takes the sting out of it
  else { hurt(pain); if (v > 2.5) m.land = v * 0.78; if (v > 8) player.slow = Math.min(0.45, (v - 5) * 0.06); if (v > 5.5) for (let k = 0; k < 4; k++) puff(player.x, player.y + 0.08, player.z, mr(-1.4, 1.4), 0.4, mr(-1.4, 1.4), 0.6, 0.3, 1.1, 0.8, 0.76, 0.68, 0.25); }
}
function updatePlayer(dt) {
  const c = player.car;
  if (c) { player.x = c.x; player.z = c.z; player.y = c.y; player.h = c.h; player.mx = player.mz = player.yo = 0; return; }
  if (state.hidden) { player.mesh.g.visible = false; return; }
  if (player.entering) {
    const e = player.entering; e.t -= dt;
    const ok = !state.dead && e.c.mode !== 'idle' && e.c.mode !== 'wreck' && dist2(e.c.x, e.c.z, player.x, player.z) < 4.5 + e.c.spec.far;
    if (!ok) player.entering = null; else if (e.t <= 0) { player.entering = null; enterCar(e.c); return; }
    else { const g = player.mesh.g; g.position.set(player.x, player.y, player.z); g.rotation.y = player.h; animPerson(player.mesh, 0, 0); return; }
  }
  if (state.dead && state.dead.type === 'TEWAS' && !player.down) knockPlayer({ x: player.mx * 0.8 + Math.sin(player.h) * 0.6, y: 0.2, z: player.mz * 0.8 + Math.cos(player.h) * 0.6 }, { spin: 0.3 });
  if (player.down) return playerDown(dt);
  let mx = 0, mz = 0;
  if (!state.dead) {
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + stick.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x;
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    mx = fx * f - fz * s; mz = fz * f + fx * s;
  }
  const wet = !isLand(player.x, player.z), ml = Math.hypot(mx, mz), run = !!(keys.ShiftLeft || keys.ShiftRight) !== state.autoRun, sp = wet ? (run ? 4.6 : 2.8) * (1 + 0.15 * skill.renang) * (cerita.gift.sea ? 1.5 : 1) : (run ? 8.6 : 4.2) * (1 + 0.07 * skill.lari) * alam.foot();
  // speed builds up and runs out over a few steps; in the air you keep the speed you jumped with
  if (player.slow > 0) player.slow -= dt; if (player.rolling > 0) { player.rolling += dt / 0.62; if (player.rolling >= 1) { player.rolling = 0; player.mesh.land = 3; } }
  if (ml > 0) { mx /= ml; mz /= ml; } const top = player.rolling ? player.rollV : ml > 0 ? sp * Math.min(1, ml) * (player.slow > 0 ? 0.55 : 1) : 0; if (player.rolling) { mx = Math.sin(player.h); mz = Math.cos(player.h); }
  { const dx = mx * top - player.mx, dz = mz * top - player.mz, d = Math.hypot(dx, dz), brake = mx * player.mx + mz * player.mz < -1, rate = (wet ? 11 : player.air ? 15 : ml > 0 ? brake ? 38 : 25 : 27) * dt; if (d <= rate || player.climbing) { player.mx = mx * top; player.mz = mz * top; } else { player.mx += dx / d * rate; player.mz += dz / d * rate; } if (brake && !player.air && Math.hypot(player.mx, player.mz) > 4.5 && Math.random() < dt * 40) puff(player.x, player.y + 0.05, player.z, player.mx * 0.2, 0.3, player.mz * 0.2, 0.5, 0.25, 0.9, 0.8, 0.76, 0.68, 0.22); }
  const gone = Math.hypot(player.mx, player.mz); if (play.turns() && !state.dead && !player.rolling && !player.climbing) player.h += wrapA(camYaw - player.h) * Math.min(1, dt * 22); else if (ml > 0 && !player.rolling) player.h += wrapA(Math.atan2(mx, mz) - player.h) * Math.min(1, dt * (player.air ? 8 : gone > 6 ? 10 : 14));
  if (gone > 0.4) { const ph = player.phase; player.phase += dt * gone * 2.4; if (Math.floor(ph / Math.PI) !== Math.floor(player.phase / Math.PI) && !player.air && !wet && !player.rolling) sfx.step(gone > 5, stepOn()); }
  const x0 = player.x, z0 = player.z, y0 = player.y; player.x += (player.mx + player.kx) * dt; player.z += (player.mz + player.kz) * dt;
  const kd = Math.exp(-4 * dt); player.kx *= kd; player.kz *= kd;
  const gy = isLand(player.x, player.z) ? surfaceAt(player.x, player.z, player.y) : SEA - 0.4;      // swimming: body lies in the water
  const wall = !wet && !state.dead ? wallNear(player.x, player.z, player.y, 0.8, 0.02) : null; player.wall = wall;
  if (wall && wall.h < 90 && keys.Space) {      // hold Space against a wall, tree or post to climb it
    const top = wall.h + 0.15; player.climbing = true; player.vy = 0; player.air = false; player.y = Math.min(top, player.y + (run ? 5.5 : 3.4) * (1 + 0.25 * skill.panjat) * dt); player.phase += dt * 9;
    if (player.y >= top - 0.01) { const m = Math.min(0.5, (wall.maxX - wall.minX) / 2, (wall.maxZ - wall.minZ) / 2); player.x = clamp(player.x, wall.minX + m, wall.maxX - m); player.z = clamp(player.z, wall.minZ + m, wall.maxZ - m); player.y = top; sfx.land(6, stepOn()); }
  } else {
    player.climbing = false;
    if (!player.air && player.vy <= 0 && player.y - gy < 0.42) {      // on the ground: small steps up and down are walked
      player.y = gy; player.vy = 0; if (keys.Space && !state.dead && !wet && !player.rolling) { player.vy = cerita.gift.moon ? 10.2 : 7.4; player.air = true; player.y += player.vy * dt; sfx.step(true, stepOn()); }
    } else {
      player.vy -= G * dt * (cerita.gift.moon ? 0.72 : 1); player.air = true; if (keys.KeyC && wall && !wet) player.vy = Math.max(player.vy, -4.5);      // hold C beside a wall to climb down
      player.y += player.vy * dt; if (player.y <= gy) { player.y = gy; const v = -player.vy; player.vy = 0; if (v >= 0) touchdown(v, wet); else player.air = false; }
    }
    if (!player.air && Math.abs(player.y - y0) < 0.6) player.yo = clamp((player.yo || 0) + y0 - player.y, -0.5, 0.5);
  }
  if (player.down) return playerDown(0); const hx = player.x, hz = player.z;
  collideCircle(player, player.x, player.z, 0.42, false, player.y); clampBounds(player, 0.5, true); player.yo = (player.yo || 0) * Math.exp(-13 * dt);
  { const px = player.x - hx, pz = player.z - hz, pd = Math.hypot(px, pz); if (pd > 1e-4 && !player.climbing) { const nx = px / pd, nz = pz / pd, vn = player.mx * nx + player.mz * nz; if (vn < 0) { player.mx -= vn * nx; player.mz -= vn * nz; if (vn < -6.5 && !player.air && !(player.oof > state.t)) { player.oof = state.t + 0.8; nudge(player.mesh, player.h, nx * 4, nz * 4, 0.9); player.kx += nx * 2.2; player.kz += nz * 2.2; sfx.thud(4); } } } }      // ran into a wall
  for (const k of cars) {
    if (k.mode === 'idle') continue;
    const dx = player.x - k.x, dz = player.z - k.z; if (Math.abs(dx) > 5 + k.spec.far || Math.abs(dz) > 5 + k.spec.far || Math.abs(player.y - k.y) > 2.4) continue;
    const fx = Math.sin(k.h), fz = Math.cos(k.h);
    for (const o of k.spec.offs) {
      const qx = player.x - (k.x + fx * o), qz = player.z - (k.z + fz * o), q = Math.hypot(qx, qz) || 0.01, r = k.spec.cr + 0.4;
      if (q >= r) continue;
      player.x += qx / q * (r - q); player.z += qz / q * (r - q);
      if (k.speed > (k.mode === 'chase' ? 13 : 5) && k.hitCD <= 0 && (k.vx * qx + k.vz * qz) > 0) { hurt(k.speed * (k.spec.bike ? 1.2 : 2.4)); k.hitCD = 1; sfx.crash(k.speed); state.shake = Math.min(1, k.speed / 18); if (k.speed > 6.5) { knockPlayer({ x: k.vx * 0.95, y: 1 + k.speed * 0.08, z: k.vz * 0.95 }, { low: k.spec.cab > 0.7 || k.spec.trad || k.spec.bike ? 0.15 : 0.6, spin: Math.random() - 0.5 }); return playerDown(0); } player.kx = k.vx * 0.8; player.kz = k.vz * 0.8; nudge(player.mesh, player.h, k.vx, k.vz, 0.6); }
    }
  }
  for (const d of decks) if (Math.abs(player.y - d.y) < 1.5 && Math.abs(player.x - d.x) < d.hx + 0.5 && Math.abs(player.z - d.z) < d.hz + 0.35) { player.z = Math.max(player.z, d.z - d.hz + 0.28); player.x = clamp(player.x, d.x - d.hx + 0.28, d.x + d.hx - 0.28); if (Math.abs(player.x - d.x) < d.hx - 1.75) player.z = Math.min(player.z, d.z + d.hz - 0.28); }      // the railings
  const g = player.mesh.g, pm = player.mesh; g.position.set(player.x, player.y + (player.yo || 0), player.z); g.rotation.y = player.h; g.rotation.z = 0; void x0; void z0;
  pm.mode = state.dead ? undefined : player.rolling ? 'roll' : player.climbing ? 'climb' : wet && player.y < SEA ? 'swim' : player.air ? 'air' : undefined; pm.idle = ml === 0; pm.vy = player.vy; pm.rolling = player.rolling; pm.yield = !!state.dead; pm.rate = player.climbing ? (run ? 1.7 : 1.1) : ml > 0 ? (run ? 1.1 : 0.75) : 0.4;
  g.rotation.x = wet && player.y < SEA ? 1.3 : 0;
  animPerson(player.mesh, player.phase, player.climbing ? 0.8 : gone > 0.5 ? (gone > 5 || wet ? 0.95 : 0.55) : wet ? 0.25 : 0);
}
const camT = new THREE.Vector3(), tmpC2 = new THREE.Vector3(); let camLow = 0;
/* how wide the view is, top to bottom. On an upright phone the picture is narrow, so it opens up until the streets left and right are in it. */
function viewAngle(extra) {
  const base = 58 + opt.wide * 9; if (camera.aspect >= 1) return base + extra; const side = (base + extra * 0.5) * Math.PI / 180;
  return Math.min(90, 2 * Math.atan(Math.tan(side / 2) / camera.aspect) * 180 / Math.PI);
}
function updateCamera(dt) {
  const c = player.car; mouseIdle += dt;
  if (keys.ArrowLeft && !c || keys.Comma) { camYaw += dt * 2.2; mouseIdle = 0; } if (keys.ArrowRight && !c || keys.Period) { camYaw -= dt * 2.2; mouseIdle = 0; } if (play.dragging()) mouseIdle = 0;
  if (!state.paused && !bm.on) { if (keys.KeyI) play.by(1 + dt * 2.2); if (keys.KeyO) play.by(1 / (1 + dt * 2.2)); } if (play.car !== !!c) { play.car = !!c; play.pointer(); }
  if (c && mouseIdle > 1.2 && c.speed > 1.5) camYaw += wrapA(c.h + (c.vF < -2 ? Math.PI : 0) - camYaw) * Math.min(1, dt * 3.2);
  camLow = lerp(camLow, player.down && !player.mesh.up ? 0.75 : 0, Math.min(1, dt * 4)); camT.set(player.x, player.y + (player.yo || 0) + (c ? Math.max(1.5, (c.spec.high || 0) * 0.62) : 1.55 - camLow), player.z);
  const eyes = play.first && !c && !state.dead && !player.down && state.started; if (play.lock && !c && !eyes && !player.wall && state.started) { camT.x -= Math.cos(camYaw) * 0.45; camT.z += Math.sin(camYaw) * 0.45; }      // locked: the view goes past the shoulder
  const want = (c ? (c.spec.air ? 15 : c.spec.cam || (c.spec.bike ? 6.5 : 8.5)) + c.speed * 0.07 : camera.aspect < 1 ? 5 : 5.6) * (state.started ? Math.max(0.3, play.scale()) : 1); if (!c && !state.hidden && player.mesh.g.visible === eyes) player.mesh.g.visible = !eyes;
  const cp = Math.cos(camPitch), lx = Math.sin(camYaw) * cp, ly = -Math.sin(camPitch), lz = Math.cos(camYaw) * cp;
  let free = want;
  for (let k = 1; k <= 12; k++) {
    const t = want * k / 12, x = camT.x - lx * t, y = camT.y - ly * t, z = camT.z - lz * t; let hit = false;
    for (const b of cells[cellIndex(x, z)]) if (b.h > 2 && !b.prop && y < b.h + 0.4 && x > b.minX - 0.4 && x < b.maxX + 0.4 && z > b.minZ - 0.4 && z < b.maxZ + 0.4) { hit = true; break; }
    if (hit) { free = Math.max(0.8, want * (k - 1) / 12); break; }
  }
  camDist = free < camDist && free < want ? free : lerp(camDist, free, Math.min(1, dt * (Math.abs(free - camDist) > 0.05 ? 7 : 4)));
  camera.position.set(camT.x - lx * camDist, Math.max(0.5, camT.y - ly * camDist), camT.z - lz * camDist);
  if (eyes) { camDist = 0.3; camera.position.set(camT.x + Math.sin(camYaw) * 0.1, camT.y + 0.07, camT.z + Math.cos(camYaw) * 0.1); tmpC2.set(camera.position.x + lx, camera.position.y + ly, camera.position.z + lz); camera.lookAt(tmpC2); } else camera.lookAt(camT); if (state.shake > 0.001) { const k = state.shake * state.shake * opt.shake, t = performance.now() / 1000; camera.rotateZ(Math.sin(t * 47) * 0.022 * k); camera.rotateX(Math.sin(t * 61 + 1) * 0.020 * k); camera.position.y += Math.sin(t * 53 + 2) * 0.07 * k; state.shake = Math.max(0, state.shake - dt * 1.7); }
  const fov = viewAngle(c ? Math.min(22, c.speed * 0.36) : player.down ? 0 : clamp((Math.hypot(player.mx, player.mz) - 5) * 1.6, 0, 7)); if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 4)); camera.updateProjectionMatrix(); }
  aside(); sky.position.copy(camera.position); stars.position.copy(camera.position);
}
function aside() {      // while the settings cover a part of the screen, the player stands in the middle of the rest
  if (!setting) { if (camera.view?.enabled) camera.clearViewOffset(); return; } const r = $('panel').getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, side = r.left > W * 0.2; camera.setViewOffset(W, H, side ? (W - r.left) / 2 : 0, side ? 0 : Math.max(0, H - r.top) / 2, W, H);
}
const cDay = new THREE.Color(0x2f7fd8), cNight = new THREE.Color(0x04071a), cDusk = new THREE.Color(0x35508f), bDay = new THREE.Color(0xb4dcf5), bNight = new THREE.Color(0x10163a), bDusk = new THREE.Color(0xe9a67c);
const sunWhite = new THREE.Color(0xfff6e6), sunWarm = new THREE.Color(0xff9a50), moonCol = new THREE.Color(0x9fb4ff), tmpC = new THREE.Color(), sunDir = new THREE.Vector3(), trueSun = new THREE.Vector3(), moonAt = new THREE.Vector3(); let lastHour = 0, wetK = 0;
let envRT = null, envKey = -99;
const wetMats = [plainMat, ...Object.values(batchMats)].filter((m, i, a) => m && m.roughness !== undefined && a.indexOf(m) === i);
var setting = false;      // the settings page is open: the game stays visible beside it, so that every change can be seen
const SEE = [360, 620, 1e9];
function updateSky(dt) {
  state.time = (state.time + dt * 24 / 720) % 24;                  // one day = 12 minutes
  const ang = (state.time - 6) / 12 * Math.PI, s = Math.sin(ang), U = skyMat.uniforms;
  const dayF = clamp((s + 0.12) / 0.4, 0, 1), duskF = clamp(1 - Math.abs(s) * 3.2, 0, 1), nightF = 1 - dayF; state.nightF = nightF;
  U.top.value.copy(cNight).lerp(cDay, dayF).lerp(cDusk, duskF * 0.55);
  U.bot.value.copy(bNight).lerp(bDay, dayF).lerp(bDusk, duskF * 0.75 * (0.3 + 0.7 * dayF)); U.warm.value = duskF * clamp(dayF * 2.4, 0, 1) * (alam ? 1 - alam.W.cloud * 0.8 : 1); U.cover.value = alam ? alam.W.cloud : 0;
  moonAt.set(-Math.cos(ang) * 0.8, -s, 0.5).normalize(); U.moon.value.copy(moonAt); if (state.time < lastHour) U.phase.value = (U.phase.value + 0.09) % 1; lastHour = state.time;
  scene.fog.color.copy(U.bot.value);
  volcanoMat.color.copy(U.bot.value).lerp(tmpC.set(0x1c2a44), 0.5);
  trueSun.set(Math.cos(ang) * 0.75, s, 0.45).normalize(); U.sunDir.value.copy(trueSun);
  U.sunCol.value.copy(sunWhite).lerp(sunWarm, duskF).multiplyScalar(clamp((s + 0.1) * 5, 0, 1));
  U.time.value += dt; U.night.value = nightF;
  if (s > 0.03) { sunDir.copy(trueSun); sun.color.copy(sunWhite).lerp(sunWarm, duskF); sun.intensity = 3.0 * clamp(s * 4, 0.15, 1); }
  else { sunDir.copy(moonAt); sunDir.y = Math.max(sunDir.y, 0.42); sunDir.normalize(); sun.color.copy(moonCol); sun.intensity = 0.7 * nightF; }
  sun.target.position.set(player.x, 0, player.z); sun.position.copy(sun.target.position).addScaledVector(sunDir, 220);
  hemi.intensity = 0.55 + dayF * 0.25 + (opt.lamps ? 0 : nightF * 0.5); hemi.color.setHex(0x7088d8).lerp(tmpC.set(0xcfe8ff), dayF);
  if (alam) alam.sky(U, hemi, sun, wetMats);
  { const m = clamp((state.time - 4.6) / 0.9, 0, 1) * clamp((8.2 - state.time) / 1.5, 0, 1) * (Math.max(Math.abs(player.x), Math.abs(player.z)) < BOUND ? 0.45 : 0.85) * (alam ? 1 - alam.W.haze : 1) * [0, 0.6, 1][opt.weather]; if (m > 0.01) { const f = scene.fog; f.near = f.near * (1 - m) + 14 * m; f.far = f.far * (1 - m) + 430 * m; f.color.lerp(tmpC.setRGB(0.62, 0.64, 0.68).multiplyScalar(0.15 + 0.85 * dayF), m * 0.4); U.bot.value.copy(f.color); } }      // morning mist
  { const f = scene.fog, c = SEE[opt.view] * (1 + Math.max(0, camera.position.y - 40) / 90); if (f.far > c) { f.far = c; f.near = Math.min(f.near, c * 0.3); } }      // the view distance chosen under Settings
  const lit = clamp(nightF * 1.7 - 0.6 + (alam ? alam.W.rain * 0.3 + alam.W.ash * 0.5 + alam.W.haze * 0.2 : 0), 0, 1); state.lit = lit;
  NY.nyLit.value = lit; NY.nySun.value.copy(sunDir); NY.nySky.value.copy(U.top.value).lerp(U.bot.value, 0.5); NY.nyDay.value = dayF; const rain = alam ? alam.W.rain : 0; wetK = rain > wetK ? Math.min(rain, wetK + dt * 0.1) : Math.max(rain, wetK - dt * 0.008); NY.nyWet.value = wetK; NY.nyRain.value = rain;      // the road stays wet for a while after the shower
  cullTiles(camera.position); signMat.emissiveIntensity = 0.08 + lit * 1.6; tulisan.mat.emissiveIntensity = 0.02 + lit * 0.5; pohon.update(camera.position, dt, alam ? 0.35 + (alam.W.wind || 0) * 0.6 + alam.W.rain * 0.8 : 0.4);
  lampBulbMat.color.setRGB(0.35 + lit * 6, 0.35 + lit * 4.6, 0.35 + lit * 2.4); glowMat.opacity = lit * 0.3;
  headMat.color.setRGB(0.8 + nightF * 5, 0.8 + nightF * 4.6, 0.75 + nightF * 3.4); tailMat.color.setRGB(0.45 + nightF * 4, 0.04, 0.04);
  starMat.opacity = clamp(nightF * 1.4 - 0.4, 0, 1) * (alam ? 1 - alam.W.cloud * 0.95 : 1);
  seaMat.userData.t.value += dt; seaMat.normalMap.offset.x += dt * 0.012; seaMat.normalMap.offset.y += dt * 0.007;
  const c = player.car;
  if (c && nightF > 0.3) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h); headLamp.intensity = 600 * nightF;
    headLamp.position.set(c.x + fx * 1.8, 1.1, c.z + fz * 1.8); headLamp.target.position.set(c.x + fx * 20, 0, c.z + fz * 20);
  } else headLamp.intensity = 0;
  const key = Math.round(state.time * 4) + (alam ? '|' + Math.round(alam.W.cloud * 3) + Math.round(alam.W.haze * 3) + Math.round(alam.W.ash * 2) : '');
  if (key !== envKey) { envKey = key; U.soft.value = 0.5; const rt = pmrem.fromScene(envScene, 0, 1, 6000); U.soft.value = 0; if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; }
}
{ const grown = pohon.carpet((x, z) => { let g = 0; if (z > 1500) { const pv = nuProv(x, z); if (!pv || Math.abs(z - 1500) < 4 || !nuWorld.offRoad(x, z, 2.6) || nuWorld.towns.some(t => dist2(t.x, t.z, x, z) < 12) || nuWorld.sites.some(s => dist2(s.x, s.z, x, z) < s.r + 1)) return 0; g = isLand(x + 2, z) && isLand(x - 2, z) && isLand(x, z + 2) && isLand(x, z - 2) ? 1 : 0; }
  else if (x > RIMBA.x0 && x < RIMBA.x1 && z > RIMBA.z0 && z < RIMBA.z1) g = soilRimba(x, z); else if (x > MUARA.x0 && x < MUARA.x1 && z > MUARA.z0 && z < MUARA.z1) g = soilMuara(x, z); else return 0;
  return g && cells[cellIndex(x, z)].some(b => !b.prop && x > b.minX - 0.3 && x < b.maxX + 0.3 && z > b.minZ - 0.3 && z < b.maxZ + 0.3) ? 0 : g; }); pohon.grown = grown; }
let lightT = 0;
function updateLights(dt) {
  lightT -= dt;
  if (lightT <= 0) {
    lightT = 0.35;
    const near = lampSpots.map(l => [dist2(l[0], l[1], player.x, player.z), l]).sort((a, b) => a[0] - b[0]);
    lampLights.forEach((l, k) => { l.position.set(near[k][1][0], near[k][1].down ? 1.2 : 6.4, near[k][1][1]); });
  }
  for (const c of cars) { const far = c !== player.car && dist2(c.x, c.z, player.x, player.z) > 460; if (far === !!c.g.parent) { if (far) scene.remove(c.g); else scene.add(c.g); } }      // specks in the distance are not worth drawing
  for (const l of lampLights) l.intensity = (state.lit || 0) * 75;
  let cop = null, cd = 120;
  for (const k of cars) if (k.mode === 'chase') { const d = dist2(k.x, k.z, player.x, player.z); if (d < cd) { cd = d; cop = k; } }
  if (cop) { const f = (state.t * 6 | 0) % 2; copLight.color.setHex(f ? 0xff2020 : 0x2040ff); copLight.intensity = 260; copLight.position.set(cop.x, 2.4, cop.z); } else copLight.intensity = 0;
}
/* which sounds belong to this spot, each from 0 to 1. Looked at three times a second */
const hear = { place: { kota: 0, kampung: 0, pasar: 0, pantai: 0, pelabuhan: 0, hutan: 0, sawah: 0, sungai: 0, taman: 0, tinggi: 0, api: 0, massa: 0, seng: 0 }, t: 0, cart: null, ped: null, crowd: null, flood: false, far: 0 }, EAR8 = Array.from({ length: 8 }, (_, k) => [Math.sin(k * 0.785), Math.cos(k * 0.785)]);
function listen() {
  const W = hear.place, x = player.x, z = player.z, up = player.car && player.car.spec.air ? player.car.ay : player.y; for (const k in W) W[k] = 0; let sea = 0;
  for (const [a, b] of EAR8) { if (!isLand(x + a * 16, z + b * 16)) sea++; if (!isLand(x + a * 42, z + b * 42)) sea += 0.6; } W.pantai = clamp(sea / 5, 0, 1); const low = clamp(1 - (up - 14) / 60, 0, 1), life = lifeZone();
  if (isLand(x, z)) {
    if (z > 1500) { const t = nuWorld.towns.reduce((m, t) => Math.min(m, dist2(t.x, t.z, x, z)), 1e9), rice = /^(jawa|bali)$/.test(alam.W.place); W.kampung = clamp(1.4 - t / 60, 0, 1); W[rice ? 'sawah' : 'hutan'] = 1 - W.kampung * 0.7; if (life) W.kota = 0.15; }
    else if (life) { W.kota = 1; W.kampung = kotaAt(x, z, 60) ? 0.25 : 0; W.taman = 0.3; }
    else if (x < -BOUND) { W.hutan = clamp((-BOUND - x) / 60, 0.2, 1); if (x > SAWIT.x0 && x < SAWIT.x1 && z > SAWIT.z0 && z < SAWIT.z1) W.hutan = 0.5; }
    else if (x > BOUND) { W.kampung = 0.7; W.sawah = 0.3; if (dist2(x, z, 790, 100) < 80) { W.pelabuhan = 0.8; W.kampung = 0.3; } }
    else {
      let city = 0, kam = 0, park = 0; for (const [a, b] of [[0, 0], [34, 0], [-34, 0], [0, 34], [0, -34]]) { const px = x + a, pz = z + b; if (Math.abs(px) > H || Math.abs(pz) > H) continue; const t = blocks[cellIndex(px, pz)].type; if (t === 'kampung' || t === 'masjid') kam++; else if (t === 'alun' || t === 'pantai') { park++; city += 0.5; } else city++; if (t === 'pelabuhan') W.pelabuhan = Math.min(1, W.pelabuhan + 0.35); }
      W.kota = city / 5; W.kampung = kam / 5; W.taman = park / 5; if (z > H + 8) W.pelabuhan = Math.max(W.pelabuhan, 0.7); const m = blockAt(6, 3); W.pasar = clamp(1.35 - dist2(x, z, m.cx, m.cz) / 52, 0, 1); W.seng = W.kampung * 0.6;
    }
  }
  const fires = [...rimbaObj.fires.filter(f => f.on), ...rakyat.tyres.filter(t => t.g.visible)]; for (const s of alam.sites) if (s.fires && s.shown) fires.push(...s.fires.filter(f => f.on)); for (const c of cars) if (c.burnT > 0) fires.push(c); let fd = 1e9; for (const f of fires) fd = Math.min(fd, dist2(f.x, f.z, x, z)); W.api = clamp(1.2 - fd / 34, 0, 1);
  if (state.unrest && rakyat.crowd[0].g.visible) { const d = dist2(rakyat.posko.x, rakyat.posko.z, x, z); W.massa = clamp(1.3 - d / 70, 0, 1) * (state.unrest > 1 ? 1 : 0.7); hear.crowd = { x: rakyat.posko.x, z: rakyat.posko.z }; }
  const site = alam.site; hear.flood = !!(site && /banjir|rob/.test(site.type)) || alam.levelAt(x, z) > 0.15; W.sungai = hear.flood ? clamp(alam.levelAt(x, z) * 1.6 + 0.25, 0, 1) : 0; W.tinggi = clamp((up - 22) / 60, 0, 1); for (const k of ['kota', 'kampung', 'hutan', 'sawah', 'pasar', 'pantai', 'pelabuhan', 'taman', 'sungai', 'massa', 'api']) W[k] *= low;
  hear.far = clamp((Math.hypot(x, z) - 700) / 1500, 0, 1) * (life || z > 1500 && W.kampung > 0.4 ? 0.25 : 1);      // the radio masts stand in the towns
  hear.cart = null; let cd = 24; for (const k of keepers) if (k.s) { const d = dist2(k.s.x, k.s.z, x, z); if (d < cd) { cd = d; hear.cart = k.s; } } hear.ped = null; cd = 9; for (const p of peds) if (p.st === 'walk' && p.m.g.visible) { const d = dist2(p.x, p.z, x, z); if (d < cd) { cd = d; hear.ped = { x: p.x, z: p.z, her: isHer(p.m) }; } }
}
const mosque = blockAt(2, 6), nearCars = [];
function audioInfo(dt) {
  const c = player.car, W = alam.W, n = opt.detail > 1 ? 5 : PHONE ? 2 : 3; if ((hear.t -= dt) <= 0) { hear.t = 0.34; listen(); }
  nearCars.length = 0; const cops = [];
  for (const k of cars) {
    if (k.mode === 'idle' || k === c || k.mode === 'wreck' || k.burnT > 0) continue; const dx = k.x - player.x, dz = k.z - player.z, d2 = dx * dx + dz * dz;
    if (k.mode === 'chase' && state.wanted > 0 && d2 < 36100) cops.push([d2, k]);
    if (d2 < 3600 && !k.spec.noEngine && (k.speed > 0.4 || k.mode === 'traffic' || k.mode === 'chase')) { let i = nearCars.length; while (i > 0 && nearCars[i - 1].d2 > d2) i--; if (i < n) { nearCars.splice(i, 0, { d2, c: k }); if (nearCars.length > n) nearCars.pop(); } }
  }
  cops.sort((a, b) => a[0] - b[0]); const ok = c && !state.dead && c.burnT <= 0, thr = ok && (keys.KeyW || keys.ArrowUp || keys.KeyS || keys.ArrowDown || stick.y) ? 1 : 0, fall = player.air && !c ? Math.max(0, -player.vy - 9) / 30 : 0, v = c ? c.speed : 0;
  return { t: state.t, paused: state.paused || !state.started, inCar: !!c, car: c, thr, x: player.x, z: player.z, yaw: camYaw, vx: c ? c.vx : player.mx, vz: c ? c.vz : player.mz, slip: c && !c.spec.boat && !c.spec.air && !(c.airT > 0.05) ? (c.slip || 0) + (keys.Space && c.speed > 6 ? 6 : 0) : 0, soft: c && Math.abs(c.x) > BOUND, stall: !!(c && c.stall > 0),
    horn: !!(c && keys.KeyH && !state.paused && !c.spec.bell && !c.spec.power), cops: cops.slice(0, 2).map(q => q[1]), near: nearCars, rain: W.rain, wet: W.rain > 0.15 ? Math.min(1, W.rain + 0.3) : 0, storm: W.kind === 'badai' ? Math.min(1, W.rain) : 0, wind: clamp((W.wind - 0.3) * 1.3, 0, 1), kind: W.kind, night: state.nightF, time: state.time, place: hear.place,
    roof: !!(state.hidden || c && !c.spec.bike && !c.spec.noEngine && !c.spec.boat), indoor: !!state.hidden, high: player.y > 40, rush: clamp(Math.max((v - 15) / (c && c.spec.bike ? 32 : 55), fall), 0, 1), walk: !c && Math.hypot(player.mx, player.mz) > 1, rich: opt.detail > 1, echo: hear.place.kota * 0.16 + hear.place.kampung * 0.06 + (state.hidden ? 0.2 : 0.02), far: hear.far, flood: hear.flood, cart: hear.cart, ped: hear.ped, crowd: hear.crowd,
    mosque: { x: mosque.cx, z: mosque.cz, d: dist2(mosque.cx, mosque.cz, player.x, player.z) }, wanted: state.wanted, rep: state.rep, event: ramai.ev ? ramai.ev.key : '' };
}
function updateMisc(dt) {
  for (const k of KOTA) k.g.visible = Math.abs(player.x - k.x) < 1700 && Math.abs(player.z - k.z) < 1700;
  for (const t of tokens) {
    if (t.got) continue; t.m.rotation.y += dt * 2.5; t.m.position.y = 1.4 + Math.sin(state.t * 3 + t.x) * 0.2;
    if (dist2(t.x, t.z, player.x, player.z) < 2.4) { t.got = true; t.m.visible = false; state.tokens++; state.cash += 75000; sfx.token(); banner('', `Batik token ${state.tokens}/${tokens.length}  +${rupiah(75000)}`, '#ff9de6', 2); }
  }
  for (const b of booms) if (b.t < 1) { b.t += dt * 1.6; b.m.scale.setScalar(1 + b.t * 9); b.m.material.opacity = Math.max(0, 0.9 * (1 - b.t)); if (b.t >= 1) b.m.visible = false; }
  updatePuffs(dt); updateLights(dt);
  const pulse = 1 + Math.sin(state.t * 4) * 0.08; jobMarker.scale.set(pulse, 1, pulse); objMarker.scale.set(pulse, 1, pulse);
  state.sprayCD -= dt;
  const c = player.car;
  if (c && state.sprayCD <= 0 && WORKSHOPS.some(w => dist2(c.x, c.z, w.x, w.z) < 4) && c.speed < 8 && (state.wanted > 0 || c.hp < c.spec.hp)) {
    if (state.cash >= 200000) {
      state.cash -= 200000; c.hp = c.spec.hp; c.burnT = 0; c.fire.visible = false; state.wanted = 0;
      if (c !== missionCar && !c.spec.livery) setPaint(c, mpick(c.spec.trad ? TRAD_COLS : c.spec.bike ? MOTOR_COLS : CAR_COLS));
      for (const k of cars) if (k.mode === 'chase') toTraffic(k);
      banner('CAT ULANG', 'Repaired and resprayed  -' + rupiah(200000), '#5dff8a', 2.5); sfx.spray(); sfx.cash();
    } else banner('', 'Respray costs ' + rupiah(200000), '#fff', 1.5);
    state.sprayCD = 4;
  }
  if (state.bannerT > 0) { state.bannerT -= dt; if (state.bannerT <= 0) el.banner.style.opacity = 0; }
  if (player.hp <= 0 && !state.dead) die('TEWAS', '#ff4d6d');
  if (!state.dead && player.hp < maxHp()) player.hp = Math.min(maxHp(), player.hp + dt * 1.2 * (1 + 0.3 * skill.sehat) * (cerita.gift.fire ? 2.5 : 1));      // Bara's warm stone heals faster
  if (state.dead) { state.dead.t += dt; if (state.dead.t > 2.4) respawn(); }
}
/* ------------------------------------------------- loose things on the street (src/loose.js) and the jump ramps */
const loose = createLoose({ scene, cars, ground: groundY, boxes: (x, z) => cells[cellIndex(x, z)].filter(b => !b.ramp && x > b.minX - 2 && x < b.maxX + 2 && z > b.minZ - 2 && z < b.maxZ + 2), free: s => looseFree(s), sound: (say, v, x, z) => { const d = dist2(x, z, player.x, player.z); if (d < 45) sfx.knock(say, v * (1 - d / 50)); } });
const kickers = [];
function updateLoose(dt) {
  kickers.length = 0; if (!player.car && !state.hidden && !player.down) kickers.push({ x: player.x, y: player.y, z: player.z, vx: player.mx, vz: player.mz, r: 0.3 });
  for (const p of peds) if (dist2(p.x, p.z, player.x, player.z) < 45) { const f = p.m.fall; if (f) { if (f.awake) kickers.push({ x: f.x, y: f.y - 0.3, z: f.z, vx: (f.p[0].x - f.o[0].x) * 90, vz: (f.p[0].z - f.o[0].z) * 90, r: 0.4 }); } else if (p.st === 'walk') kickers.push({ x: p.x, y: p.y, z: p.z, vx: Math.sin(p.h) * p.sp * 0.5, vz: Math.cos(p.h) * p.sp * 0.5, r: 0.16 }); }
  for (const o of officers) if (o.on && o.st !== 'down') kickers.push({ x: o.x, y: o.y, z: o.z, vx: Math.sin(o.h) * 6, vz: Math.cos(o.h) * 6, r: 0.3 });
  const f = player.mesh.fall; if (f && f.awake) kickers.push({ x: f.x, y: f.y - 0.3, z: f.z, vx: (f.p[0].x - f.o[0].x) * 90, vz: (f.p[0].z - f.o[0].z) * 90, r: 0.4 }); loose.update(dt, kickers);
}
function looseFree(s) {      // nothing built, parked or standing where the scene would appear
  const fx = Math.sin(s.h), fz = Math.cos(s.h), L = s.set === 'roadworks' ? 5.3 : 1.8; for (let k = -L; k <= L + 0.01; k += L / 4) { const x = s.x + fx * k, z = s.z + fz * k; if (!clearOf(x, z, 0.8) || !isLand(x, z, -1)) return false; } return !cars.some(c => c.mode !== 'idle' && (c.mode === 'parked' || c.speed < 1) && Math.abs(c.x - s.x) < 9 && Math.abs(c.z - s.z) < 9 && dist2(c.x, c.z, s.x, s.z) < L + 3);
}
const looseDone = new Set();
function looseSites() {      // the home city at once; every other district when you first get there
  if (!looseDone.has('home')) { looseDone.add('home'); const R = mulberry32(4711), pickS = { ruko: ['warung', 'market', 'store', 'corner', 'chairs'], pasar: ['market', 'market', 'store', 'corner'], kampung: ['warung', 'chairs', 'corner'], pelabuhan: ['store', 'store', 'corner'], pantai: ['chairs', 'warung'] };
    loose.add('roadworks', roadC(4) - 6.75, roadC(4) + P / 2 + 22, 0); loose.add('market', roadC(4) - RW / 2 - 0.5, roadC(4) + P / 2 + 7, Math.PI); loose.add('warung', roadC(4) - RW / 2 - 0.5, roadC(4) + P / 2 - 8, Math.PI);      // around the start first; no two sets within 8 m
    for (const b of blocks) for (let k = 0; k < 4; k++) { if (R() > 0.72) continue; const L = pickS[b.type] || ['corner', 'chairs', 'warung'], set = L[Math.floor(R() * L.length)], f = 14 + R() * (b.x1 - b.x0 - 28), o = 0.45; loose.add(set, ...(k === 0 ? [b.x0 + o, b.z0 + f, Math.PI] : k === 1 ? [b.x1 - o, b.z0 + f, 0] : k === 2 ? [b.x0 + f, b.z0 + o, Math.PI / 2] : [b.x0 + f, b.z1 - o, -Math.PI / 2])); }
    for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) for (const v of [0, 1]) { if (R() > 0.24) continue; const t = roadC(j) + 24 + R() * 26, o = (R() < 0.5 ? 1 : -1) * 6.75; loose.add('roadworks', ...(v ? [roadC(i) + o, t, 0] : [t, roadC(i) + o, Math.PI / 2])); } }
  const z = lifeZone(), id = z && (z.title || 'jkt'); if (!z || looseDone.has(id)) return; looseDone.add(id); const R = mulberry32(id.length * 977 + 5), sets = ['warung', 'market', 'store', 'corner', 'chairs', 'corner'];
  for (const r of z.routes) { if (r.p.length < 2 || r.foot) continue; let run = 20 + R() * 40; for (let i = 0; i < r.p.length - 1; i++) { const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], l = Math.hypot(bx - ax, bz - az); while (run < l) { const f = run / l, dx = (bx - ax) / l, dz = (bz - az) / l, sd = R() < 0.5 ? 1 : -1, o = r.w / 2 + 0.35; loose.add(sets[Math.floor(R() * sets.length)], ax + dx * run + dz * o * sd, az + dz * run - dx * o * sd, Math.atan2(dx, dz)); run += 55 + R() * 60; } run -= l; } }
}
{      // plank ramps on the sand around the city: drive up fast and fly
  const plank = [], R = mulberry32(93), put = (x, z, h) => { const fx = Math.round(Math.sin(h)), fz = Math.round(Math.cos(h)), w = 3.6, l = 6.4, top = 1.25; for (let k = -34; k <= 34; k += 4) if (!clearOf(x + fx * k, z + fz * k, 2.2) || !isLand(x + fx * k, z + fz * k, -2)) return false; ramps.push({ x, z, fx, fz, w, l, top });
    const a = Math.atan2(top, l), n = 9, len = Math.hypot(top, l) / n, add = (bw, bh, bd, u, side, y, col, tilt = -a) => { const g = new THREE.BoxGeometry(bw, bh, bd); g.rotateX(tilt); g.translate(side, y, u); g.rotateY(h); g.translate(x, 0, z); plank.push(colorize(g, C(col))); };
    for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; add(w, 0.06, len * 0.94, (f - 0.5) * l, 0, top * f - 0.02, ['#b0814c', '#a47440', '#bb8f5b'][Math.floor(R() * 3)]); } for (const sd of [-1, 1]) { add(0.1, 0.16, Math.hypot(top, l), 0, sd * (w / 2 - 0.12), top / 2 - 0.13, '#7a5530'); for (const f of [0.45, 0.72, 0.97]) add(0.12, top * f, 0.12, (f - 0.5) * l, sd * (w / 2 - 0.14), top * f / 2 - 0.05, '#7a5530', 0); add(0.06, 0.05, l * 0.98, 0, sd * (w / 2 - 0.05), top / 2 + 0.035, '#d7263d'); }
    const solid = (u, side, d, bw, hh) => { const b = addCollider(x + fx * u + fz * side, z + fz * u - fx * side, fx ? d : bw, fx ? bw : d, hh - 0.15); b.ramp = true; }; solid(l / 2 - 0.1, 0, 0.2, w, top); for (const sd of [-1, 1]) for (const f of [0.55, 0.85]) solid((f - 0.5) * l, sd * (w / 2 - 0.08), l * 0.3, 0.14, top * (f - 0.1)); return true; };
  const E = H + 22; for (const [x, z, h, n] of [[-E, -200, 0, 1], [-E, 120, Math.PI, 1], [E, -190, Math.PI, 1], [E, 150, 0, 1], [-190, -E, Math.PI / 2, 0], [170, -E, -Math.PI / 2, 0], [-150, E, Math.PI / 2, 0], [190, E, Math.PI / 2, 0]]) for (let k = 0; k < 14; k++) { const o = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9; if (n ? put(x, z + o, h) : put(x + o, z, h)) break; }
  if (plank.length) { const m = new THREE.Mesh(mergeGeometries(plank), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); m.castShadow = m.receiveShadow = true; m.name = 'ramps'; scene.add(m); }
}
alam = createAlam({ pohon, THREE, scene, camera, player, state, sfx, puff, banner, hurt, knockPlayer, knockPed, damageCar, peds, cars, cells, cellIndex, USE, seaMat, nAdd, world: nuWorld, nuSites, KOTA, JKT, jZone, kotaAt, isLand, surfaceAt, groundY, calm, skill, small: PHONE, busy: () => !!job.m,
  province: (x, z) => { const p = nuProv(x, z); return p ? NUS[p - 1][0].slice(3) : null; } });
/* animals, fireflies, kites and cooking smoke (src/satwa.js) */
const satwa = createSatwa({ scene, small: PHONE, player, sea: SEA, ground: groundY, clear: (x, z, r) => isLand(x, z) && clearOf(x, z, r) && !kotaAt(x, z)?.wet(x, z), time: () => state.time, wet: () => alam.W.rain, cry: (k, v, x, z) => sfx.satwa(k, v, x === undefined ? null : { x, z }), splash: (x, z, d) => { if (d > 140) return; for (let k = 0; k < 9; k++) puff(x + mr(-0.4, 0.4), 0, z + mr(-0.4, 0.4), mr(-1, 1), mr(1.5, 3.4), mr(-1, 1), mr(0.4, 0.8), 0.12, 0.5, 0.85, 0.92, 0.95, 0.4); if (d < 60) sfx.splash(clamp(1 - d / 60, 0.05, 0.5)); },
  push: (dx, dz, n) => { const c = player.car; if (c) { if (c.spec.air && player.y > 3) return; c.x -= dx * n; c.z -= dz * n; c.v *= 0.86; } else { player.x -= dx * n; player.z -= dz * n; } } });
satwa.asked = () => !!job.m;      // a mission gets its animals whatever the settings say
const udara = createUdara({ scene, small: PHONE, player, ground: groundY, height: () => renderer.domElement.height, puff });
{
  const R = mulberry32(4711), ISLE = {}; for (const [k, l] of Object.entries({ sumatra: 'AC SU SB RI JA SS BE LA BB KR', jawa: 'BT JB JK JT YO JI', kalimantan: 'KB KT KS KI KU', sulawesi: 'SA ST SN SR SG GO', bali: 'BA NB NT', maluku: 'MA MU', papua: 'PA PB PD PE PS PT' })) for (const c of l.split(' ')) ISLE[c] = k;
  const shores = [], straits = [], away = (l, x, z, d) => l.every(p => dist2(p[0], p[1], x, z) > d); for (let t = 0; t < 6000 && (shores.length < 9 || straits.length < 7); t++) { const x = NU.x0 + R() * (NU.x1 - NU.x0), z = NU.z0 + R() * (NU.z1 - NU.z0); if (isLand(x, z)) { if (shores.length < 9 && away(shores, x, z, 220) && !isLand(x + 11, z) !== !isLand(x - 11, z) && isLand(x, z + 4) && isLand(x, z - 4) && clearOf(x, z, 4) && nuWorld.offRoad(x, z, 5)) shores.push([x, z]); } else if (straits.length < 7 && away(straits, x, z, 320) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => !isLand(x + Math.sin(k * 0.785) * 38, z + Math.cos(k * 0.785) * 38))) straits.push([x, z]); }
  const wild = (x, z, r) => clearOf(x, z, r) && (x > -BOUND - 6 || Math.abs(z - RZ) > 9);
  peopleTheWild(satwa, { rnd: R, kampung: kampungSpots, carts: sellers.filter(s => !s.off), alun: [blockAt(4, 4).cx, blockAt(4, 4).cz], edge: BOUND, forest: RIMBA, east: MUARA, nusa: NU, shores, straits, land: isLand, clear: wild, offRoad: nuWorld.offRoad, isle: (x, z) => { const p = nuProv(x, z); return p ? ISLE[NUS[p - 1][0].slice(3)] : null; }, towns: [...KOTA.map(k => ({ key: k.key, x: k.x, z: k.z, h: KH, clear: k.clear, wet: k.wet })), { key: 'jakarta', x: JKT.x, z: JKT.z, h: Math.min(JKT.hx, JKT.hz), clear: (x, z, r) => jSpots.free(x, z, r) }] });
  for (const h of satwa.homes) if (h.k === 'kupu' || h.k === 'orangutan' || h.k === 'rusa') udara.flies.push({ x: h.x, z: h.z });
  for (const [x, z] of [[40, -H - 20], [-160, -H - 20], [220, -H - 20], [blockAt(4, 4).cx - 10, blockAt(4, 4).cz + 16], ...kampungSpots.filter((_, i) => i % 3 === 0), ...KOTA.map(k => [k.x + 12, k.z + 12]), ...shores]) udara.kites.push({ x, z, l: 30 + R() * 16 });
  for (const s of sellers) if (/sate|gorengan|martabak|nasgor|bakso|mieayam|tenda/.test(s.what)) udara.stoves.push({ x: s.x + Math.sin(s.h) * 0.8 + Math.cos(s.h) * (s.what === 'tenda' ? 1.5 : 0.2), y: 1.3, z: s.z + Math.cos(s.h) * 0.8 - Math.sin(s.h) * (s.what === 'tenda' ? 1.5 : 0.2), dark: s.what === 'sate', get off() { return !!(s.off && startPlain.off); } });
}
/* missions: how they are given and shown (src/misi.js), and the ones with their own way of playing (src/cerita.js) */
const taken = [...HEBOH.take], offRoad = (x, z, r) => { if (Math.abs(x) > H + 8 || Math.abs(z) > H + 8) return true; for (let i = 0; i <= N; i++) if (Math.abs(x - roadC(i)) < RW / 2 + r || Math.abs(z - roadC(i)) < RW / 2 + r) return false; return true; };
const openAt = (x, z, r) => isLand(x, z, -r * 0.5) && clearOf(x, z, r) && surfaceAt(x, z, 60) < 0.6 && taken.every(t => dist2(t[0], t[1], x, z) > t[2] + r);
const roam = (r, list, off = 40) => { for (const [x0, z0] of list) for (let q = 0; q < off; q += 2) for (let a = 0; a < 6.28; a += 0.4) { const x = x0 + Math.sin(a) * q, z = z0 + Math.cos(a) * q; if (openAt(x, z, r) && offRoad(x, z, r)) return { x, z }; } return { x: list[0][0], z: list[0][1] }; };
const cerita = (() => {
  const mid = (i, j) => [blockAt(i, j).cx, blockAt(i, j).cz], al = mid(4, 4), R = mulberry32(909), roofs = []; for (let t = 0; t < 4000 && roofs.length < 3; t++) { const x = (R() - 0.5) * 2 * H, z = (R() - 0.5) * 2 * H, y = surfaceAt(x, z, 60); if (y > 5 && y < 13 && [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([a, b]) => Math.abs(surfaceAt(x + a, z + b, 60) - y) < 0.3) && roofs.every(q => dist2(q.x, q.z, x, z) > 150)) roofs.push({ x, z }); }
  const garden = roam(8, [[al[0] - 14, al[1] - 14], [al[0] + 14, al[1] - 14], al, mid(1, 5), mid(7, 7), [-150, -H - 20]], 26); taken.push([garden.x, garden.z, 9]); const m = alam.sites.find(q => q.key === 'merapi'), vs = roam(3, [[m.x + 24, m.z], [m.x, m.z + 24], [m.x - 24, m.z]], 40), give = roam(3, [[vs.x + 9, vs.z + 5]], 20), ring = [46, 62, 78].map((d, k) => { for (let a = 0; a < 12.6; a += 0.3) { const x = vs.x + Math.sin(a + k * 2.1) * d, z = vs.z + Math.cos(a + k * 2.1) * d; if (openAt(x, z, 1.6)) return { x, z }; } return { x: vs.x + 6 + k * 4, z: vs.z }; });
  const bay = [[-70, JETTY + 55], [95, JETTY + 95], [-150, JETTY + 150], [40, JETTY + 190]].map(([x, z]) => ({ x, z })), t0 = blockAt(1, 5), term = { x: t0.cx + 18, z: t0.cz, car: [roadC(2) - RW / 2 + 1.7, t0.cz + 6, Math.PI] };
  return createCerita({ scene, player, state, camera, small: PHONE, sfx, puff, banner, ground: groundY, land: (x, z) => isLand(x, z), clear: openAt, free: (x, z, r) => offRoad(x, z, r - 1) && openAt(x, z, r), take: (x, z, r) => taken.push([x, z, r]), top: (x, z) => isLand(x, z) ? surfaceAt(x, z, 60) : SEA, mesh: (g, moving) => { const q = new THREE.Mesh(g, moving ? movingMat : plainMat); q.castShadow = q.receiveShadow = true; return q; }, makePerson: (...a) => makePerson(...a), anim: animPerson, rupiah, satwa, say: (g, t) => misi.say(g, t), placeCar, hideCar, angkot: makeCar('angkot', 0x2f7fd6, 'mission'), roadC, P, RW, edge: BOUND, USE, sea: SEA, wet: () => alam.W.rain, solid: (x, z, w, d, h) => addCollider(x, z, w, d, h), lamp: (x, z) => lampSpots.push([x, z]),
    spots: { terminal: term, wood: { x: -470, z: RZ - 34 }, beach: { x: 150, z: -H - 14 }, alun: { x: al[0], z: al[1] }, alunSide: { x: al[0] + 21, z: al[1] + 20 }, beach2: { x: -214, z: -H - 22 }, roofs, garden, harbour: { x: blockAt(5, 8).cx, z: blockAt(5, 8).z0 + 3 }, crates: [2, 3, 6, 7].map(i => roam(1.6, [[blockAt(i, 8).cx + (i % 2 ? 20 : -20), blockAt(i, 8).cz + 22]], 30)), pier: { x: 26, z: BOUND - 12 }, bay, volcano: { ...vs, give, hearths: ring, time: ring.map(q => dist2(q.x, q.z, vs.x, vs.z) / 8.6 * 1.45 + 2.5) }, villages: kampungSpots } });
})();
for (const k of cerita.camps) { CAMPS.push(k); k.marker = makeMarker(k.color, 3); k.marker.position.set(k.pos.x, groundY(k.pos.x, k.pos.z), k.pos.z); k.marker.visible = true; }
const campWhere = { kayu: 'Muara Kayu, east', korup: 'Muara Kayu, east', perang: 'Alun-Alun Kirana', suara: 'city centre' }, CHAPTER = { kayu: 'Jaringan Kayu', korup: 'Komisi Antikorupsi', perang: 'Darurat Kirana', suara: 'Suara Rakyat', sumatra: 'Nusantara: Sumatra', jawa: 'Nusantara: Java', kalimantan: 'Nusantara: Kalimantan', sulawesi: 'Nusantara: Sulawesi', papua: 'Nusantara: Papua', bali: 'Nusantara: Bali & Nusa Tenggara', maluku: 'Nusantara: Maluku' };
function chapters() {      // everything the mission book lists
  const zone = lifeZone(), types = jobTypes(zone), now = types[state.jobs % 3], list = [];
  if (job.spot) list.push({ key: 'kerja', name: 'Everyday jobs', giver: now, where: 'the blue light', css: '#35e0ff', pos: job.spot, items: [...types.map(t => ({ title: BOOK.kerja[JOBS[t]][0], now: t === now })), { title: 'AMBULANS' }, { title: 'DAMKAR' }], again: j => { if (types[j]) replay = { key: 'kerja', type: types[j] }; } });
  const row = (key, name, pos, css, stage, n, where, locked) => ({ key, name, giver: key, where, css, pos, locked, items: BOOK[key].map(([title], i) => ({ title, now: !locked && i === stage % n, done: i < stage })), again: i => { replay = { key, i }; } });
  for (const k of CAMPS) if (k.story) list.push(row(k.key, k.name, k.pos, k.css, k.stage, k.n, k.where));
  list.push(row('rimba', 'Jaga Rimba', POST, '#9dff5a', rimba.stage, 7, 'forest post, west'));
  for (const k of CAMPS) if (!k.story) list.push(row(k.key, CHAPTER[k.key] || k.name, k.pos, k.css, k.stage, k.n, campWhere[k.key] || (k.kota ? 'city centre' : 'relief post'), k.lock && k.lock() ? 'after a corruption case' : '')); return list;
}
/* what breaks out in the street by itself (src/ramai.js), and the missions that belong to it (src/heboh.js) */
const sceneMesh = (g, moving) => { const q = new THREE.Mesh(g, moving ? movingMat : plainMat); q.castShadow = q.receiveShadow = true; if (g.userData.text && g.userData.text.length) { const w = tulisan.mesh(g.userData.text); w.castShadow = false; q.add(w); } return q; };
const ramai = (() => {
  const at = (i, j, name) => ({ x: blockAt(i, j).cx, z: blockAt(i, j).cz, name });
  return createRamai({ scene, player, state, cars, peds, keys, sfx, puff, banner, alam, USE, roadC, P, RW, N, small: PHONE, job, level: () => opt.wild, gauge: cerita.gauge, makePerson: (...a) => makePerson(...a), anim: animPerson, ground: groundY, mesh: sceneMesh, makeCar, placeCar, hideCar, spawnOnRoad, spawnRoute, rupiah, zone: lifeZone, spot: spotIn, open: (x, z, r) => openAt(x, z, r) && cars.every(c => c.mode === 'idle' || Math.abs(c.x - x) > 9 || Math.abs(c.z - z) > 9 || dist2(c.x, c.z, x, z) > r + c.spec.cr + (c.spec.far || 0) * 0.5), offRoad, hurt, offence, calm, damageCar, thrownOff,
    tyres: () => state.unrest === 2 ? rakyat.tyres.filter(t => !(t.out > state.t)) : [], quench: t => { t.out = state.t + 240; t.g.visible = false; }, quiet: [at(6, 6, 'The hospital'), at(2, 6, 'The mosque')], busy: () => !!(misi.offer || misi.shown || misi.isOpen() || cerita.photo), startSide: m => { jobMarker.visible = false; sfx.pick(); job.m = m; openJob(m, null); } });
})();
const heboh = createHeboh({ ramai, cerita, HEBOH, scene, player, state, cars, peds, keys, sfx, puff, banner, alam, USE, roadC, P, RW, N, LANE, H, small: PHONE, ground: groundY, mesh: sceneMesh, makePerson: (...a) => makePerson(...a), anim: animPerson, makeCar, placeCar, hideCar, exitCar, rupiah, open: openAt, offRoad, hurt, calm, blockAt, decks, land: (x, z) => isLand(x, z), sea: SEA, knockPlayer, people, job, enterCar, medal: t => misi.medals[t], wild: () => opt.wild > 0, words: t => touch.words(t), look: a => { camYaw = a; mouseIdle = 9; } });
for (const k of heboh.camps) { CAMPS.push(k); k.marker = makeMarker(k.color, 3); k.marker.position.set(k.pos.x, groundY(k.pos.x, k.pos.z), k.pos.z); k.marker.visible = true; }
const inKota = k => (x, z) => Math.abs(x - k.x) < KH && Math.abs(z - k.z) < KH, inJkt = (x, z) => Math.abs(x - JKT.x) < JKT.hx + 6 && Math.abs(z - JKT.z) < JKT.hz + 6;
const misi = createMisi({ scene, player, state, small: PHONE, touch, sfx, rupiah, ground: (x, z) => surfaceAt(x, z, 2.5), clear: (x, z, r) => openAt(x, z, r) && offRoad(x, z, -1), makePerson: (...a) => makePerson(...a), anim: animPerson, me: () => who.kind, chapters, bright: () => 1, go: (pos, name) => { if (state.wanted || state.hunt) { banner('', 'Not while they are after you.', '#ff6b81', 2); return false; } if (job.m) { banner('', 'Finish this mission first.', '#ff6b81', 2); return false; } if (player.car) exitCar(true); return travel(pos, name); },
  target: () => job.m ? jobTarget() : !state.jobs && !rimba.stage && job.spot && !job.wait ? job.spot : null,
  spots: () => { const out = [], add = (key, giver, pos, float) => { if (pos) out.push({ key, giver, pos, float }); }; if (job.m) { const m = job.m; if (m.camp) add(m.camp.key, m.giver, m.camp.pos, m.giver === 'kunang'); else if (m.rimba) add('rimba', 'rimba', POST); return out; } if (job.spot && job.wait <= 0) add('kerja', jobType(), job.spot); add('rimba', 'rimba', POST); for (const k of CAMPS) if (!(k.lock && k.lock())) add(k.key, k.giver || k.key, k.pos, k.key === 'lentera'); return out; },
  nets: [{ key: 'home', inside: (x, z) => (x > RIMBA.x0 - 10 && x < MUARA.x1 + 10 && Math.abs(z) < H + 90) || inJkt(x, z) || (Math.abs(x - BRX) < 24 && z < 0 && z > JKT.z0), links: [[BRX, JKT.z1 + 4, BRX, JKT.z1 - 14]], lines: () => { const L = [], c = Array.from({ length: N + 1 }, (_, i) => roadC(i)); for (const a of c) { L.push(c.map(b => [a, b]), c.map(b => [b, a])); }
      L.push([[H, EZ], [410, EZ], [560, EZ], [792, EZ]], [[560, -226], [560, -150], [560, EZ], [560, 150], [560, 232]], [[560, 150], [792, 150]], [[410, -150], [560, -150], [762, -150]], [[-H, RZ], [ADAT.x, RZ], [-700, RZ], [CAMP.x, RZ], [RIMBA.x0 + 12, RZ]], [[CAMP.x, RZ], [CAMP.x, CAMP.z + 22]], [[ADAT.x, RZ], [ADAT.x, ADAT.z + 26]], [[-700, RZ], [-700, SAWIT.z0 + 4]], [[BRX, -H], [BRX, JKT.z1 + 2]]); return [...L, ...jZone.routes.filter(r => r.drive).map(r => r.p)]; } },
    ...KOTA.map(k => ({ key: k.key, inside: inKota(k), lines: () => k.routes.filter(r => r.drive).map(r => r.p) })), { key: 'nusa', inside: (x, z) => z > 1500, lines: () => nuWorld.roads.map(r => r.p) }] });
function update(dt) {
  state.t += dt;
  updateCars(dt); updatePlayer(dt); updatePeds(dt); updateLoose(dt); updateLamps(dt); updateWanted(dt); updateOfficers(dt); updateJob(dt); updateRimba(dt); updateCamps(dt); updateRakyat(dt); alam.step(dt); updateSignals(); updateKeepers(dt); ramai.update(dt); heboh.update(dt); satwa.update(dt); cerita.goal = job.m && job.m.giver === 'laut' ? jobTarget() : null; cerita.update(dt, state.nightF || 0); misi.update(dt); for (const g of softMarkers) if (g.visible) g.userData.soft(); udara.update(dt, { night: state.nightF || 0, rain: alam.W.rain, hour: state.time, wind: { k: alam.W.wind, dir: alam.W.dir } }); updateMisc(dt);
  state.tick += dt; if (state.tick > 1) { state.tick = 0; housekeeping(); }
}

/* ------------------------------------------------------------------- input */
/* ---------------------------------------------------------------- world map (P) */
const bigMap = document.createElement('canvas'); bigMap.style.cssText = 'position:fixed;inset:0;z-index:25;display:none;cursor:grab'; document.body.appendChild(bigMap);
const bm = { on: false, x: 0, z: 0, zoom: 0.6, sel: 0 };
const CAMP_NAMES = { kayu: 'Buru Kayu', korup: 'Buru Koruptor', perang: 'Darurat Kirana', suara: 'Suara Rakyat', sumatra: 'Sumatra', jawa: 'Jawa', kalimantan: 'Kalimantan', sulawesi: 'Sulawesi', papua: 'Papua', bali: 'Bali & Nusa Tenggara', maluku: 'Maluku' };
function toggleMap(on = !bm.on) { bm.on = on; bigMap.style.display = on ? 'block' : 'none'; if (on) { bm.x = player.x; bm.z = player.z; bm.zoom = player.z > 1500 ? 0.45 : 0.6; drawBigMap(); } }
function zoomMap(f) { bm.zoom = clamp(bm.zoom * f, 0.1, 6); }
function drawBigMap() {
  const W = window.innerWidth, Hh = window.innerHeight; if (bigMap.width !== W || bigMap.height !== Hh) { bigMap.width = W; bigMap.height = Hh; }
  const c = bigMap.getContext('2d'), z = bm.zoom, sx = x => (x - bm.x) * z + W / 2, sy = y => (y - bm.z) * z + Hh / 2;
  c.fillStyle = '#1b6f8a'; c.fillRect(0, 0, W, Hh);
  c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1; const gs = z > 1.5 ? 100 : z > 0.35 ? 500 : 1000; for (let gx = Math.floor((bm.x - W / 2 / z) / gs) * gs; sx(gx) < W; gx += gs) { c.beginPath(); c.moveTo(sx(gx), 0); c.lineTo(sx(gx), Hh); c.stroke(); } for (let gz = Math.floor((bm.z - Hh / 2 / z) / gs) * gs; sy(gz) < Hh; gz += gs) { c.beginPath(); c.moveTo(0, sy(gz)); c.lineTo(W, sy(gz)); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.setLineDash([8, 8]); c.beginPath(); c.arc(sx(WCX), sy(WCZ), WORLD * z, 0, 6.3); c.stroke(); c.setLineDash([]);
  c.imageSmoothingEnabled = z < 2;
  c.drawImage(mapCv, sx(-MBX), sy(-MB), mapCv.width / MS * z, mapCv.height / MS * z);
  c.fillStyle = '#3a3c42'; c.fillRect(sx(BRX - 15), sy(JKT.z1), 30 * z, (-BOUND - JKT.z1) * z);
  c.drawImage(jMap, sx(JKT.x0), sy(JKT.z0), 2 * JKT.hx * z, 2 * JKT.hz * z); c.drawImage(nuMap, sx(NU.x0), sy(NU.z0), NU.W * 2 * z, NU.H * 2 * z);
  for (const k of KOTA) { c.drawImage(k.map, sx(k.x0), sy(k.z0), 2 * KH * z, 2 * KH * z); if (z > 1.2) { c.font = 'bold 11px system-ui,sans-serif'; c.textAlign = 'center'; for (const pl of k.pl) { c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(pl.name, sx(pl.x), sy(pl.z)); c.fillStyle = '#ffe9a8'; c.fillText(pl.name, sx(pl.x), sy(pl.z)); } } }
  const text = (t, x, y, size, col = '#fff', al = 'center') => { c.font = `bold ${size}px system-ui,sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  const big = clamp(13 + z * 10, 13, 26);
  for (const [t, x, y] of [['NUSA KIRANA', 0, -BOUND - 26], ['RIMBA KIRANA', -630, RIMBA.z0 - 22], ['MUARA KAYU', 590, MUARA.z0 - 22], ['JAKARTA PUSAT', JKT.x, JKT.z0 - 30], ['NUSANTARA · INDONESIA', NU.x, NU.z0 - 30], ['Selat Kirana', -600, -700], ['Laut Nusantara', 525, 1700], ...KOTA.map(k => [k.title.toUpperCase(), k.x, k.z0 - 24])]) text(t, sx(x), sy(y), t[0] === t[0].toUpperCase() && t[1] === t[1].toUpperCase() ? big : big * 0.8, t.startsWith('Selat') || t.startsWith('Laut') ? '#9fd3e6' : '#fff');
  if (z > 0.3) for (const k of KOTA) { const h = nuSites[k.hub]; c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.setLineDash([3, 7]); c.beginPath(); c.moveTo(sx(h.x), sy(h.z)); c.lineTo(sx(k.x), sy(k.z1)); c.stroke(); c.setLineDash([]); }
  if (z > 0.3) for (const k in nuSites) if (/^[A-Z]/.test(k)) { const s = nuSites[k]; c.fillStyle = '#fff'; c.beginPath(); c.arc(sx(s.x), sy(s.z), 2.5, 0, 6.3); c.fill(); if (z > 0.55) text(k, sx(s.x) + 6, sy(s.z), 11, '#fff', 'left'); }
  if (z > 0.8) for (const [t, x, y] of [['Alun-Alun', roadC(4) + P / 2, roadC(4) + P / 2], ['Pos Polhut', POST.x, POST.z], ['Kamp Pembalakan', CAMP.x, CAMP.z], ['Kampung Adat', ADAT.x, ADAT.z], ['Kantor Bupati', BUP.x, BUP.z], ['Pengadilan', COURT.x, COURT.z], ['Sawmill', SAW.x, SAW.z], ['Bandara', 196, H + 24], ['Monas', jSpots.monas ? jSpots.monas.x : JKT.x, jSpots.monas ? jSpots.monas.z : JKT.z], ['Istiqlal', jSpots.istiqlal ? jSpots.istiqlal.x : JKT.x, jSpots.istiqlal ? jSpots.istiqlal.z : JKT.z]]) text(t, sx(x), sy(y), 11, '#ffe9a8');
  alam.map(c, sx, sy, z, text);
  const dot = (x, y, col, r, label) => { c.fillStyle = col; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.arc(sx(x), sy(y), r, 0, 6.3); c.fill(); c.stroke(); if (label) text(label, sx(x), sy(y) - r - 9, 12, col); };
  if (z > 0.45) for (const u of USE) if (u.kind === 'rs' || u.kind === 'polisi' || (z > (u.seller ? 2.6 : 1.1) && u.kind === 'warung')) { const rs = u.kind === 'rs', wr = u.kind === 'warung', x = sx(u.x), y = sy(u.z), r = wr ? 4 : 7;
    c.fillStyle = wr ? '#2f7fd6' : rs ? '#ffffff' : '#2f6fe0'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (rs) { c.fillStyle = '#d7263d'; c.fillRect(x - 1.5, y - 5, 3, 10); c.fillRect(x - 5, y - 1.5, 10, 3); }
    if (z > 1.3 && !wr) text(u.name || (rs ? 'Rumah Sakit' : 'Kantor Polisi'), x, y - 15, 11, rs ? '#ffd1d6' : '#bcd6ff'); else if (z > 2 && wr) text('Warung', x, y - 12, 11); }
  for (const w of WORKSHOPS) dot(w.x, w.z, '#5dff8a', 5, z > 0.9 ? 'Bengkel' : ''); dot(POST.x, POST.z, '#9dff5a', 7, 'Jaga Rimba');
  for (const k of CAMPS) if (!(k.lock && k.lock())) dot(k.pos.x, k.pos.z, k.css, 7, k.kota ? (z > 0.5 ? 'Misi ' + k.name : '') : k.story ? k.name : CAMP_NAMES[k.key] || k.key);
  for (const u of USE) if (u.kind === 'gate') dot(u.x, u.z, '#ffffff', 4, z > 1.5 ? 'Gerbang' : '');
  if (!touch.on) { c.fillStyle = 'rgba(8,14,24,.85)'; c.fillRect(10, 10, 262, 52 + TRAVEL.length * 19); text('PERJALANAN · Q / E choose · Enter go', 20, 26, 12, '#ffd23f', 'left'); text(player.car ? 'your ' + player.car.spec.name + ' comes with you' : 'on foot · or bring any vehicle', 20, 44, 11, '#9fd3e6', 'left');
    TRAVEL.forEach(([n], i) => { if (i === bm.sel) { c.fillStyle = 'rgba(255,210,63,.25)'; c.fillRect(14, 55 + i * 19, 254, 19); } text((i < 9 ? (i + 1) + '  ' : '    ') + n, 22, 65 + i * 19, 12.5, i === bm.sel ? '#ffd23f' : '#fff', 'left'); }); }
  for (const k of cars) if (k.mode === 'chase') dot(k.x, k.z, state.hunt ? '#111' : '#ff3344', 4);
  if (job.spot && !job.m) dot(job.spot.x, job.spot.z, '#35e0ff', 7, 'Job'); { const e = job.m ? null : ramai.dot(); if (e) dot(e.x, e.z, '#ffd23f', 8, ramai.ev.name); }
  if (job.m) { const t = jobTarget(); if (t) { c.strokeStyle = '#ffd23f'; c.lineWidth = 2; if (misi.rute.path) { c.lineWidth = 4; c.beginPath(); misi.rute.path.forEach((q, i) => i ? c.lineTo(sx(q[0]), sy(q[1])) : c.moveTo(sx(q[0]), sy(q[1]))); c.stroke(); } else { c.setLineDash([6, 6]); c.beginPath(); c.moveTo(sx(player.x), sy(player.z)); c.lineTo(sx(t.x), sy(t.z)); c.stroke(); c.setLineDash([]); } dot(t.x, t.z, '#ffd23f', 8 + Math.sin(performance.now() / 200) * 2, 'TUJUAN'); } }
  { const h = player.car ? player.car.h : player.h, px = sx(player.x), py = sy(player.z), dx = Math.sin(h), dy = Math.cos(h); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + dx * 13, py + dy * 13); c.lineTo(px - dx * 8 - dy * 8, py - dy * 8 + dx * 8); c.lineTo(px - dx * 8 + dy * 8, py - dy * 8 - dx * 8); c.closePath(); c.fill(); c.stroke(); text('KAMU', px, py + 22, 12); }
  c.fillStyle = 'rgba(8,14,24,.8)'; c.fillRect(0, Hh - 40, W, 40); text(touch.on ? (W > 500 ? 'PETA  ·  drag to move  ·  two fingers to zoom  ·  ' : '') + 'amarah rakyat ' + Math.round(state.anger) + '%' : 'PETA  ·  wheel or + / − zoom  ·  WASD, arrows or mouse to move  ·  Q / E + Enter travel  ·  0 centre on you  ·  P or Esc close        north ↑        ' + Math.round(1000 * z) + ' px = 1 km   ·   amarah rakyat ' + Math.round(state.anger) + '%', W / 2, Hh - 20, 13);
  const pan = 520 / z / 60; if (keys.KeyW || keys.ArrowUp) bm.z -= pan; if (keys.KeyS || keys.ArrowDown) bm.z += pan; if (keys.KeyA || keys.ArrowLeft) bm.x -= pan; if (keys.KeyD || keys.ArrowRight) bm.x += pan; if (keys.Equal || keys.NumpadAdd) zoomMap(1.03); if (keys.Minus || keys.NumpadSubtract) zoomMap(1 / 1.03);
}
function goTravel(i) { if (!TRAVEL[i]) return; const [nm, f] = TRAVEL[i], to = f(); if (travel(to, nm)) { if (to.look !== undefined) { camYaw = to.look; camPitch = 0.1; } toggleMap(false); } }
window.addEventListener('wheel', e => { if (bm.on) zoomMap(e.deltaY < 0 ? 1.18 : 1 / 1.18); else if (state.started && !state.paused && e.deltaY && !skillEl.contains(e.target) && !misi.isOpen()) play.wheel(e.deltaY); }, { passive: true });
window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) e.preventDefault();
  if (e.target && /INPUT|SELECT|BUTTON|TEXTAREA/.test(e.target.tagName)) return;
  if (e.repeat) return;
  keys[e.code] = true;
  if (!state.started || state.paused) return;
  if (e.code === 'KeyP' || e.code === 'Tab' || (bm.on && e.code === 'Escape')) { e.preventDefault(); return toggleMap(); }
  if (bm.on) { if (e.code === 'Digit0') { bm.x = player.x; bm.z = player.z; } const n = TRAVEL.length; if (e.code === 'KeyQ') bm.sel = (bm.sel + n - 1) % n; if (e.code === 'KeyE') bm.sel = (bm.sel + 1) % n; const tv = /^Digit([1-9])$/.exec(e.code), go = tv ? tv[1] - 1 : e.code === 'Enter' || e.code === 'NumpadEnter' ? bm.sel : -1; goTravel(go); return; }
  if (misi.key(e.code)) return; if (e.code === 'KeyE' && (cerita.press() || ramai.press() || heboh.press() || cerita.snap())) return; if (e.code === 'KeyJ') return misi.toggle();
  if (e.code === 'Escape') { if (skillEl.style.display !== 'none') return toggleSkills(false); return setPaused(true); }
  if (e.code === 'KeyV') { play.setLock(!play.lock); banner('', play.lock ? 'Camera locked behind you' : 'Camera free: drag to look around', '#fff', 2); }
  if (e.code === 'KeyC' && !player.car) toggleHide();
  if (e.code === 'KeyF' && state.hidden) return toggleHide();
  if (e.code === 'KeyF' && !state.dead && !player.entering) { if (player.car) exitCar(false); else { const c = nearestCar(); if (c) tryEnter(c); } }
  if (e.code === 'KeyH' && player.car && player.car.spec.bell) sfx.bell();
  if (e.code === 'KeyE') { const g = player.car && USE.find(u => u.kind === 'gate' && dist2(u.x, u.z, player.x, player.z) < 9); if (g) travel(g.to(), g.toName); else if (player.car && player.car.spec.key === 'ambulans' && !job.m) startAmbulance(); else if (player.car && player.car.spec.key === 'damkar' && !job.m) ramai.call(); else if (useTarget()) { state.used = true; interact(); } else if (!player.car && !state.dead && !state.hidden && !player.entering) { const n = nearestCar(); if (n) tryEnter(n); } }
  if (e.code === 'KeyU') toggleSkills();
  if (skillEl.style.display !== 'none' && /^Digit[1-7]$/.test(e.code)) buySkill(SKILLS[+e.code[5] - 1][0]); else if (/^Digit[1-6]$/.test(e.code)) play.slot(e.code[5]);
  if (e.code === 'KeyM') audio.toggleMute();
  if (e.code === 'KeyR') audio.nextStation();
  if (e.code === 'KeyT') audio.toggleBank();
  if (e.code === 'KeyX') { state.autoRun = !state.autoRun; banner('', 'Always run: ' + (state.autoRun ? 'ON' : 'OFF') + (touch.on ? '' : state.autoRun ? ' (hold Shift to walk)' : ' (hold Shift to run)'), '#fff', 2); }
  if (e.code === 'KeyG') quickGraphics();
  if (e.code === 'KeyP') setPaused(true);
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('mousemove', e => {
  if (bm.on) { if (document.pointerLockElement || e.buttons) { bm.x -= e.movementX / bm.zoom; bm.z -= e.movementY / bm.zoom; } return; }
});
startPlain.set = yes => {      // shows or hides the plain city around the start
  for (const { at, runs, was } of startPlain.runs) { at.clearUpdateRanges(); runs.forEach(([a, b], k) => { if (yes) at.array.set(was[k], a * 3); else at.array.fill(0, a * 3, b * 3); at.addUpdateRange(a * 3, (b - a) * 3); }); at.needsUpdate = true; }
  for (const q of startPlain.instances) { const [m, ids] = q; q[2] ||= ids.map(k => { const M = new THREE.Matrix4(); m.getMatrixAt(k, M); return M; }); const none = new THREE.Matrix4().makeScale(0, 0, 0); ids.forEach((k, n) => m.setMatrixAt(k, yes ? q[2][n] : none)); m.instanceMatrix.needsUpdate = true; }
  for (const h of startPlain.plants) h.hide(!yes); startPlain.off = !yes; for (const u of startPlain.sellers) u.off = !yes; for (const b of startPlain.solid) { const c = cells[cellIndex((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2)], i = c.indexOf(b); if (yes && i < 0) c.push(b); else if (!yes && i >= 0) c.splice(i, 1); } for (const q of spots3.values()) if (q.start) dropThings(q);
};
const addSolid = b => { if (b.maxZ < JKT.z1 + 2) return jSpots.add(b); for (const i of new Set([cellIndex(b.minX, b.minZ), cellIndex(b.maxX, b.maxZ), cellIndex(b.minX, b.maxZ), cellIndex(b.maxX, b.minZ)])) cells[i].push(b); return b; };
const dropSolids = () => { jSpots.drop(); for (let i = 0; i < N * N; i++) if (cells[i].some(b => b.jalan)) cells[i] = cells[i].filter(b => !b.jalan); };
/* the places built in full detail: swapped in when the player is near and graphics are balanced or high */
jalan = createJalan({ small: PHONE, scene, camera, renderer, sun, sky, JK, ox: JKT.x, oz: JKT.z, plain: { veteran: jSpots.plain, square: startPlain.set }, city: startPlain, addSolid, dropSolids, lampSpots, note: name => { if (state.started) banner('', name + ': loading the detailed streets…', '#ffe9a8', 4); },
  extras: () => { const U = skyMat.uniforms, h = hemi.intensity, i = sun.intensity, s = trueSun.y, a = (state.time - 6) / 12 * 180; return { time: state.time, lit: state.lit || 0, night: state.nightF || 0, hemi: [hemi.color.r * h, hemi.color.g * h, hemi.color.b * h], top: U.top.value.toArray(), bot: U.bot.value.toArray(), sun: [sun.color.r * i, sun.color.g * i, sun.color.b * i], deg: s > 0.03 / 1.1 && a > 0 && a < 180 ? a : 62.2, actors: [player.mesh.g || player.mesh, ...cars.map(c => c.g), ...peds.map(p => p.m.g), ...officers.map(o => o.m.g)], always: [jSpots.mesh] }; } });
window.addEventListener('resize', () => jalan.size());
vehicles = createVehicles({ sirens: key => key === 'horeg' ? partyMat : [redMat, blueMat], reach, scene, camera, renderer, cars, specs: SPECS, shirt: key => key === 'matic' && Math.random() < 0.5 ? OJOL : mpick(SHIRT) }); const roadGlow = new THREE.Color();
function updateVehicles(dt) { roadGlow.copy(sun.color).multiplyScalar(sun.intensity * Math.max(0, trueSun.y) * 0.03).add(tmpC.copy(hemi.color).multiplyScalar(hemi.intensity * 0.03)); vehicles.update(dt, state.hq ? 2 : state.mid ? 1 : 0, state.nightF || 0, roadGlow); }      // light thrown back by the road
/* the detailed people: what they do, whom they look at, and the player on the motorbike */
const eyeOf = new THREE.Vector3(), rideM = new THREE.Matrix4(); let riding = null;
// where you sit on the open vehicles: seat [up, forward], hands and feet [left, up, forward]
const SADDLE = {
  motor: { side: 0, seat: [0.845, -0.25], hands: [[0.30, 1.035, 0.285], [-0.30, 1.035, 0.285]], feet: [[0.165, 0.315, 0.05], [-0.165, 0.315, 0.05]], lean: 0.12 },
  matic: { side: 0, seat: [0.812, -0.275], hands: [[0.29, 1.01, 0.255], [-0.29, 1.01, 0.255]], feet: [[0.105, 0.345, 0.17], [-0.105, 0.345, 0.14]], lean: 0.08 },
  bentor: { side: 0, seat: [0.845, -0.792], hands: [[0.3, 1.035, -0.257], [-0.3, 1.035, -0.257]], feet: [[0.165, 0.315, -0.492], [-0.165, 0.315, -0.492]], lean: 0.12 },
  delman: { side: -0.24, seat: [1.125, -0.492], hands: [[0.095, 1.22, -0.117], [-0.095, 1.22, -0.117]], feet: [[0.11, 0.77, -0.052], [-0.11, 0.77, -0.072]], lean: 0.05 },
  pedati: { side: 0, seat: [1.115, 0.04], hands: [[0.1, 1.25, 0.39], [-0.13, 1.22, 0.38]], feet: [[0.13, 0.7, 0.44], [-0.13, 0.7, 0.42]], lean: 0.1 },
  onthel: { side: 0, seat: [1.0, -0.325], hands: [[0.262, 1.075, 0.095], [-0.262, 1.075, 0.095]], feet: [[0.147, 0, 0.01], [-0.147, 0, 0.01]], lean: 0.1, pedals: 1 },
  perahu: { side: 0, seat: [0.465, -1.764], hands: [[0.17, 0.62, -1.444], [-0.2, 0.8, -1.984]], feet: [[0.15, 0.06, -1.264], [-0.15, 0.06, -1.244]], lean: 0.08, tiller: 1, twist: [0, -1.8] },
  jalur: { side: 0, seat: [0.4, -10.85], hands: [[0.24, 0.72, -10.38], [-0.24, 0.72, -10.38]], feet: [[0.17, -0.15, -10.42], [-0.17, -0.15, -10.42]], lean: 0.16 },
  becak: { side: 0, seat: [1.085, -0.599], hands: [[0.402, 1.118, -0.309], [-0.402, 1.118, -0.309]], feet: [[0.14, 0, 0.106], [-0.14, 0, 0.106]], lean: 0.14, pedals: 1, pivot: -0.024 } };
function updatePeople(dt) {
  const pm = player.mesh, c = player.car, on = pm.body && c && SADDLE[c.spec.key] && (c.coach && c.rider || c.spec.row) && !state.dead ? c : null;
  if (riding && riding !== on) { pm.g.rotation.set(0, player.h, 0); pm.mode = undefined; if (player.car) pm.g.visible = false; if (player.car === riding && riding.rider) riding.rider.visible = true; }
  if (on) { if (on.rider) on.rider.visible = false; pm.g.visible = true; on.g.updateMatrixWorld(); rideM.copy(on.chassis.matrixWorld); const q = SADDLE[on.spec.key]; pm.g.position.set(q.side, 0, 0).applyMatrix4(rideM); pm.g.quaternion.setFromRotationMatrix(rideM); pm.mode = 'ride'; pm.seat = q.seat; pm.hands = q.hands; pm.twist = q.twist; pm.feet = q.feet; pm.leanF = q.lean + Math.min(0.2, on.speed * 0.006);
    if (q.pedals) q.feet.forEach((f, i) => { const p = on.coach.pedals[i].position; f[1] = p.y + 0.014; f[2] = p.z - 0.07; });      // feet go round with the pedals
    if (q.tiller) { const j = on.coach.joint.motor, h = j.parent.position, a = j.rotation.y, x = -0.175, z = 0.90; q.hands[1] = [x * Math.cos(a) + z * Math.sin(a), 0.81, h.z + z * Math.cos(a) - x * Math.sin(a)]; }      // the right hand stays on the engine's handle
    if (q.pivot !== undefined) { const a = on.coach.front.rotation.y; q.grip ||= q.hands.map(h => [...h]); q.grip.forEach(([x, y, z], i) => { q.hands[i] = [x * Math.cos(a) + (z - q.pivot) * Math.sin(a), y, q.pivot + (z - q.pivot) * Math.cos(a) - x * Math.sin(a)]; }); } } riding = on;
  eyeOf.set(player.x, player.y + 1.6, player.z); let talker = null, td = 5; for (const p of peds) { const m = p.m, d = dist2(p.x, p.z, player.x, player.z), near = d < 7 && !c && p.st === 'walk'; m.talk = p.talk > 0; m.fear = p.flee > 0 && p.st === 'walk'; m.eyes = near && !m.fear ? eyeOf : null; m.face = m.fear ? { wow: 1 } : p.st !== 'walk' ? { sad: 1 } : m.talk ? { smile: 0.5 } : near ? { smile: 0.7 } : null; if (near && d < td) { td = d; talker = p; } }
  for (const o of officers) { o.m.eyes = eyeOf; o.m.mode = o.climb ? 'climb' : undefined; o.m.eyes = o.st === 'down' ? null : eyeOf; } for (const m of [muaraObj.clerk, muaraObj.regent]) if (m) m.eyes = dist2(m.g.position.x, m.g.position.z, player.x, player.z) < 7 ? eyeOf : null;
  pm.eyes = talker ? (pm.see ||= new THREE.Vector3()).set(talker.x, talker.y + 1.55, talker.z) : null; pm.face = state.dead ? null : player.down ? { sad: 0.8 } : state.wanted > 1 ? { wow: 0.35 } : talker && talker.talk > 0 ? { smile: 0.8 } : player.hp < 30 ? { sad: 0.7 } : { smile: 0.12 };
  people.update(dt, state.hq ? 2 : state.mid ? 1 : 0, state.nightF || 0, (x, z, y, hero) => hero ? surfaceAt(x, z, y) : groundY(x, z));
}
/* ------------------------------------------------- graphics: what every switch under Settings really does (the switches themselves: src/grafik.js) */
function applyGraphics(v, was) {
  const now = (...k) => !was || k.some(k => was[k] !== v[k]); state.hq = v.detail === 2; state.mid = v.detail === 1;
  renderer.toneMappingExposure = EXPOSURE * [0.78, 1, 1.3, 1.7][v.bright];
  if (now('relief')) nyata.level(v.relief > 0);
  if (now('scale', 'edge')) { const pr = grafik.ratio(); if (now('edge')) for (const t of [composer.renderTarget1, composer.renderTarget2]) { t.samples = v.edge ? 4 : 0; t.dispose(); } renderer.setPixelRatio(pr); composer.setPixelRatio(pr); renderer.setSize(window.innerWidth, window.innerHeight); composer.setSize(window.innerWidth, window.innerHeight); }
  if (now('shadow')) { const S = sun.shadow, n = [1024, 1024, 2048, 4096][v.shadow], e = sun.userData.reach = [60, 60, 90, 120][v.shadow]; sun.castShadow = v.shadow > 0; if (S.mapSize.x !== n || !v.shadow) { S.mapSize.set(n, n); if (S.map) { S.map.dispose(); S.map = null; } } Object.assign(S.camera, { left: -e, right: e, top: e, bottom: -e }); S.camera.updateProjectionMatrix(); }
  if (now('trees')) pohon.reach(...(PHONE ? [[14, 50], [24, 80], [40, 120]] : [[18, 60], [30, 95], [46, 135]])[v.trees]); if (now('grass')) pohon.growth([0, 0.5, 1][v.grass]);
  alam.show = [0, 0.45, 1][v.weather]; satwa.share = [0, 0.5, 1][v.animals]; if (now('crowd', 'traffic') && was) setCrowd();
  jalan.set(v);
}
function refresh() { updateSky(0); jalan.update(0, opt.street > 0, player.x, player.z); jalan.again(); updateVehicles(1); updatePeople(0); updateSpots(); }      // while the game stands still: make a change visible
function setQuality(q) { grafik.use(q === true ? 'high' : q === 'mid' ? 'mid' : 'fast'); }
const say = t => banner('', t, '#fff', 2.5);
function draw() {
  shareLamps(); if (opt.glow || opt.ao || opt.film || opt.mirror) { if (jalan.render()) return; if (opt.glow) return composer.render(); } else if (jalan.render()) return; renderer.render(scene, camera);
}
/* with shadows off a soft dark spot still holds people and vehicles to the ground */
const spotsMax = 130, groundSpots = (() => { const c = mkCanvas(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(q, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), spotsMax); m.frustumCulled = false; m.visible = false; m.renderOrder = 1; m.name = 'spots'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; })();
const spotM = new THREE.Matrix4(), spotQ = new THREE.Quaternion(), spotP = new THREE.Vector3(), spotS = new THREE.Vector3(), upY = new THREE.Vector3(0, 1, 0);
function updateSpots() {
  const m = groundSpots; m.visible = !opt.shadow && (state.nightF || 0) < 0.97; if (!m.visible) return; let n = 0;
  const put = (x, z, y, h, w, l) => { if (n >= spotsMax || Math.hypot(x - camera.position.x, z - camera.position.z) > 70) return; const g = surfaceAt(x, z, y + 0.5), up = y - g; if (up > 9) return; const k = 1 - Math.max(0, up) / 10; m.setMatrixAt(n++, spotM.compose(spotP.set(x, g + 0.035, z), spotQ.setFromAxisAngle(upY, h), spotS.set(w * k, 1, l * k))); };
  if (!player.car && !state.hidden) put(player.x, player.z, player.y, 0, 1, 1); for (const p of peds) if (p.m.g.visible) put(p.x, p.z, p.y, 0, 1, 1); for (const o of officers) if (o.on) put(o.x, o.z, o.y || 0, 0, 1, 1);
  for (const c of cars) if (c.mode !== 'idle' && !c.spec.boat) put(c.x, c.z, (c.y || 0) + (c.ay || 0), c.h, (c.spec.w || 1.6) * 1.35, (c.spec.l || 3.5) * 1.18); m.count = n; m.instanceMatrix.needsUpdate = true;
}
function setPaused(p) {
  state.paused = p; if (p) pausedAt = performance.now(); el.overlay.style.display = p ? 'flex' : 'none'; $('again').hidden = !state.started; $('reset').textContent = 'Reset character'; $('leave').textContent = 'Leave game';
  if (p && state.started) { users.save(); users.show(); account?.flush(); account?.show(); }
  document.body.classList.toggle('menu', p); showView('home');
  if (p) { el.go.textContent = 'RESUME'; play.offer([]); if (document.pointerLockElement) document.exitPointerLock(); }
}
/* buttons on the screen, for phones */
const touch = createTouch({ stick, zoom: f => play.by(f), pause: () => { if (state.started) setPaused(true); }, settings: () => { if (state.started) setPaused(true); showView('set'); }, places: TRAVEL.map(t => t[0]), travel: goTravel,
  look: (dx, dy) => { camYaw -= dx * 0.0065; camPitch = clamp(camPitch + dy * 0.005, play.first ? -1.2 : -0.25, 1.25); mouseIdle = 0; },
  map: { zoom: zoomMap, close: () => toggleMap(false), me: () => { bm.x = player.x; bm.z = player.z; }, pan: (dx, dy) => { bm.x -= dx / bm.zoom; bm.z -= dy / bm.zoom; } } });
play = createPlay({ canvas: renderer.domElement, keys, touch, playing: () => state.started && !state.paused && !bm.on, driving: () => !!player.car, menu: () => setPaused(true),
  look: (dx, dy) => { const k = document.pointerLockElement ? 0.0026 : 0.0048; camYaw -= dx * k; camPitch = clamp(camPitch + dy * k * 0.8, play.first ? -1.2 : -0.25, 1.25); mouseIdle = 0; },
  press: code => { if (code === 'Escape') return setPaused(true); for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code })); } });
const signAt = new THREE.Vector3(), project = (x, y, z) => signAt.set(x, y, z).project(camera);
let otherHq;      // a phone starts fast and leaves the choice saved by a computer alone
/* Settings > Graphics, kept on this device. Auto starts fast; when the device still cannot keep up, one thing after another is turned down.
   If the detailed street closed the game last time (too little memory), this start is fast. */
{
  const died = gfx.get('nk_street'), gl = renderer.getContext(), dot = new Uint8Array(4); gfx.set('nk_street', null); gatherLamps();
  grafik.mount({ apply: applyGraphics, say, settle: refresh, draw, finish: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot), now: () => performance.now(), pause: () => new Promise(r => setTimeout(r)) }, $); if (died) grafik.calm();
  renderer.domElement.addEventListener('webglcontextlost', () => gfx.set('nk_street', '1')); window.addEventListener('pagehide', () => gfx.set('nk_street', null));      // a normal goodbye; a crash does not say one
}
let nicer = 'mid';      // what G brings; the last richer choice if there was one
function quickGraphics() { const quick = ['auto', 'fast', 'min'].includes(grafik.pick); if (!quick) nicer = grafik.pick; grafik.choose(quick ? nicer : 'auto'); say('Graphics: ' + grafik.name() + ' (press G to switch back)'); }
/* ------------------------------------------------------------ players and saved progress */
let spot = null, played = 0;      // the last safe place to put the player back
function noteSpot() {
  const c = player.car;
  if (c) { if (!c.spec.air && !c.spec.boat && isLand(c.x, c.z)) spot = { pos: [c.x, c.z, c.h], veh: c.spec.key === 'polisi' ? '' : c.spec.key }; }
  else if (!player.climbing && !state.hidden && isLand(player.x, player.z) && player.y < groundY(player.x, player.z) + 0.5) spot = { pos: [player.x, player.z, player.h], veh: '' };
}
function collect() {
  if (!state.started || state.dead) return null;
  noteSpot();
  return { cash: state.cash, who: who.kind, top: who.o.shirt, low: who.o.pants, jobs: state.jobs, rep: state.rep, amb: state.amb, anger: state.anger, tax: state.tax, taxPaid: state.taxPaid, unrest: state.unrest, time: state.time, autoRun: state.autoRun, hq: touch.phone ? otherHq : state.hq || !!state.mid,
    hp: Math.max(1, player.hp), wanted: state.hunt ? 0 : state.wanted, played, tokens: tokens.flatMap((t, i) => t.got ? [i] : []), skill: { ...skill }, rimba: rimba.stage, alam: alam.save(), misi: misi.save(), cerita: cerita.save(), ramai: ramai.save(), camps: Object.fromEntries(CAMPS.map(k => [k.key, k.stage])), ...spot };
}
// scenery left behind by finished patrols and cases
function restoreScenery() {
  const done = (stage, n) => stage ? stage % n || n : 0, R = rimbaObj, M = muaraObj, r = done(rimba.stage, 7), kayu = done(CAMPS[0].stage, CAMPS[0].n), korup = done(CAMPS[1].stage, CAMPS[1].n);
  if (r >= 1) R.fires.forEach(f => { f.on = false; }); if (r >= 2) R.dams.forEach(d => { d.g.visible = true; }); if (r >= 3) R.saws.forEach(o => { o.g.visible = false; });
  if (r >= 5) { R.seals.forEach(o => { o.g.visible = true; }); R.tape.visible = true; } if (r >= 6) { placeOu(YARD.x, YARD.z + 9); R.ou.position.y = 0.2; } if (r >= 7) R.plots.forEach(o => { o.g.visible = true; });
  if (kayu >= 2) M.stacks.forEach(o => { o.g.visible = true; }); if (kayu >= 3) M.sawOn = false; if (korup >= 4) M.seals.forEach(o => { o.g.visible = true; });
}
function applySave(v) {
  const has = k => v[k] !== undefined;
  for (const k of ['cash', 'jobs', 'rep', 'amb', 'anger', 'tax', 'taxPaid', 'unrest', 'time', 'autoRun', 'wanted']) if (has(k)) state[k] = v[k];
  played = v.played || 0; if (has('who') && !picked) setWho(v.who, { shirt: v.top, pants: v.low });
  for (const [k] of SKILLS) if (v.skill && v.skill[k] > 0) skill[k] = Math.min(5, v.skill[k]);
  player.hp = has('hp') ? Math.min(v.hp, maxHp()) : maxHp();
  if (v.tokens) for (const i of v.tokens) if (tokens[i]) { tokens[i].got = true; tokens[i].m.visible = false; }
  state.tokens = tokens.filter(t => t.got).length;
  if (has('rimba')) rimba.stage = v.rimba; alam.load(v.alam); misi.load(v.misi); cerita.load(v.cerita); ramai.load(v.ramai);
  if (v.camps) for (const k of CAMPS) if (Object.prototype.hasOwnProperty.call(v.camps, k.key)) k.stage = v.camps[k.key];
  restoreScenery();
  otherHq = v.hq;
  if (v.pos) {
    const [x, z, h] = v.pos;
    if (isLand(x, z) && surfaceAt(x, z, 0.6) < 0.5) {
      spot = { pos: v.pos, veh: v.veh || '' };
      let px = x, pz = z;
      const ride = v.veh && Object.prototype.hasOwnProperty.call(SPECS, v.veh) && !SPECS[v.veh].air && !SPECS[v.veh].boat && v.veh !== 'polisi';
      if (ride) { addParked(v.veh, x, z, h); for (const side of [1.7, -1.7]) { const ax = x + Math.cos(h) * side, az = z - Math.sin(h) * side; if (isLand(ax, az) && surfaceAt(ax, az, 0.6) < 0.5) { px = ax; pz = az; break; } } }
      player.x = px; player.z = pz; player.y = Math.max(groundY(px, pz), surfaceAt(px, pz, 0.6)); player.h = h; camYaw = h;
    }
  }
}
const describe = v => v.cash === undefined ? 'New game.' : `${rupiah(v.cash)} · ${v.jobs || 0} jobs · ♥ ${v.rep || 0} · ${(v.tokens || []).length}/${tokens.length} tokens · ${Math.floor((v.played || 0) / 60)} min played`;
/* who the player is: chosen on the character page, kept with the player's progress and on this device */
const hexOf = v => Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : undefined;
let who = { kind: 'raka', o: {} }, picked = false;      // picked: chosen just now, before PLAY, so it wins over the one in the save
function setWho(kind, o = {}, keep = true) { if (!Object.prototype.hasOwnProperty.call(KINDS, kind)) return; who = { kind, o: { shirt: hexOf(o.shirt), pants: hexOf(o.pants) } }; people.dress(player.mesh, kind, { ...who.o }); if (keep) gfx.set('nk_who', JSON.stringify(who)); }
try { const w = JSON.parse(gfx.get('nk_who')); if (w) setWho(w.kind, w.o, false); } catch (e) { /* the first character then */ }
const studio = createStudio({ renderer, people, small: PHONE, host: $('vWho'), changed: c => { setWho(c.kind, c.o); if (state.started) users.save(); else picked = true; showView('home'); } }); studio.grab(el.overlay);
const studioBox = () => { const r = $('panel').getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight; return r.left > W * 0.35 ? [0, 0, r.left / W, 1] : [0, 0, 1, Math.max(0.3, r.top / H)]; };      // the part of the screen beside or above the page
if (location.protocol === 'file:') document.querySelector('[data-view=who]').hidden = true;
/* the menu: a main page with one big Play button, and a page each for the player, the radio and the controls */
function showView(name) {
  setting = name === 'set'; document.body.classList.toggle('setting', setting); if (setting) { grafik.tab('gfx'); grafik.show(); }
  if (name === 'set') { $('camLock').textContent = 'Camera locked behind you: ' + (play.lock ? 'ON' : 'OFF'); $('camLock').setAttribute('aria-pressed', play.lock); }
  for (const [k, id] of [['home', 'vHome'], ['player', 'vPlayer'], ['radio', 'vRadio'], ['set', 'vSet'], ['help', 'vHelp'], ['who', 'vWho']]) $(id).hidden = k !== name; document.body.classList.toggle('studio', name === 'who'); if (name === 'who') studio.open(who.kind, who.o); else if (studio.on) studio.close();
  $('back').hidden = name === 'home'; el.overlay.scrollTop = $('panel').scrollTop = 0;
}
const users = createUsers({ collect, apply: applySave, describe, changed: p => { $('hWho').textContent = p ? `${p.name} · ${p.info}` : 'New game'; } });
users.mount($('vPlayer'), null);
const account = createAccount({ users, host: $('vPlayer'), before: $('userPanel'),      // null unless a game server serves the page
  changed: (message, name) => { $('hNote').textContent = message || (name ? `Signed in as ${name}.` : 'Sign in to keep your progress on every device.'); } });
if (account) document.querySelector('[data-view=player]').textContent = 'Sign in / Player';
{ const hot = window.claude && window.claude.hot;      // a new version of the page reloads it: carry the progress across even if storage is off
  try { hot?.snapshot?.(() => { const d = collect(); return d && users.active ? { id: users.active, save: d } : {}; });
    const back = d => { if (d && d.save) users.restore(d); }; if (hot?.ready) hot.ready(back); else back(hot?.data); } catch (e) { /* optional */ } }

function begin() {
  let name = null;
  if (!state.started) { name = users.enter(); if (name === null) { showView('player'); $('uPin').focus(); return; } }      // a PIN is still needed
  document.activeElement?.blur?.();
  audio.init(); audio.resume(); audio.loadLive();
  if (!state.started) { state.started = true; picked = false; newJobSpot(); looseSites(); loose.near(player.x, player.z, opt.things === 2); banner('NUSA KIRANA', `Selamat datang, ${name || 'Pemain'}. Your progress saves by itself.`, '#ffe9a8', 4); play.teach(played < 60); users.save(); }
  setPaused(false);
  play.pointer();
}
el.go.addEventListener('click', begin);
$('back').addEventListener('click', () => showView('home'));
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => showView(b.dataset.view));
window.addEventListener('keydown', e => { if (e.code !== 'Escape' || !state.paused || performance.now() - pausedAt < 250) return; if ($('vHome').hidden) showView('home'); else if (state.started) begin(); });      // Esc opens the menu, and closes it again
/* the two ways out: back to a safe place when stuck, and back to the title. Each asks once more on its own button */
const sure = (id, again, f) => $(id).addEventListener('click', () => { const b = $(id); if (b.textContent !== again) { b.textContent = again; setTimeout(() => { if (b.textContent === again) b.textContent = b.dataset.name; }, 4000); } else f(); });
sure('reset', 'Reset now?', () => { begin(); resetCharacter(); });
sure('leave', 'Save and leave?', async () => { $('leave').textContent = 'Saving…'; users.save(); try { await Promise.race([account?.flush(), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* the copy on this device is safe */ } location.reload(); });
$('camLock').addEventListener('click', () => { play.setLock(!play.lock); camWords(); }); const camWords = () => { $('camLock').textContent = 'Camera locked behind you: ' + (play.lock ? 'ON' : 'OFF'); $('camLock').setAttribute('aria-pressed', play.lock); };
/* Settings > Sound: a slider for each group; letting go plays a sample of it */
for (const [k, name, what, pack, key] of [['semua', 'Everything', 'All sound of the game', 'tanda', 'sukses'], ['efek', 'Effects', 'Engines, horns, steps, crashes, sirens', 'jalan', 'klakson'], ['alam', 'Surroundings', 'City, market, sea, forest, rain, animals around you', 'hewan', 'burung'], ['orang', 'People', 'Street sellers, greetings, shouts', 'orang', 'halo'], ['radio', 'Radio', 'Songs, adverts and news', '', '']]) {
  const l = document.createElement('label'), t = document.createElement('span'), b = document.createElement('b'), i = document.createElement('input'), s = document.createElement('small'), show = () => { b.textContent = Math.round(i.value) + '%'; }; t.textContent = name; s.textContent = what; i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.id = 'vol_' + k; i.value = Math.round(audio.volume[k] * 100); show(); l.append(t, b, s, i); $('sList').appendChild(l);
  i.addEventListener('input', () => { audio.setVolume(k, i.value / 100); show(); }); i.addEventListener('change', () => { audio.init(); audio.resume(); if (pack) audio.sample(pack, key, k); });
}
const rSel = $('radioSel'), rMsg = $('rMsg');
function fillRadio() {
  rSel.textContent = '';
  const grp = (label, items) => { const g = document.createElement('optgroup'); g.label = label; for (const [v, t] of items) { const o = document.createElement('option'); o.value = v; o.textContent = t; g.appendChild(o); } rSel.appendChild(g); };
  grp('Game radio', [...audio.gameNames().map((n, k) => ['g' + k, n]), ['off', 'Radio off']]);
  if (audio.live.list.length) grp('Live streams (real stations)', audio.live.list.map((s, k) => ['l' + k, s.name]));
  rSel.value = audio.current(); rMsg.textContent = audio.live.msg || '';
}
audio.onChange = fillRadio; fillRadio();
rSel.addEventListener('change', () => { audio.init(); audio.resume(); audio.select(rSel.value); });
$('rAdd').addEventListener('click', () => {
  audio.init(); audio.resume();
  if (audio.addCustom($('rName').value, $('rUrl').value)) { $('rName').value = $('rUrl').value = ''; } else rMsg.textContent = 'Enter a stream address that starts with http:// or https://';
});

/* -------------------------------------------------------------------- loop */
let last = performance.now(), hudT = 0, mapT = 0, street = 'idle';
function frame(now) {
  requestAnimationFrame(frame); if (grafik.busy || grafik.late(now)) return;
  const last0 = last, dt = Math.min(0.05, (now - last) / 1000); last = now; grafik.beat(now - last0);
  if (studio.on) { studio.render(dt, studioBox); return; }
  if (bm.on) drawBigMap(); else if (!state.paused) { update(dt); updateSky(dt); jalan.update(dt, opt.street > 0, player.x, player.z); played += dt; noteSpot(); users.tick(dt); } else if (!state.started) { camYaw += dt * 0.08; updateSky(0); jalan.update(dt, opt.street > 0, player.x, player.z); } else if (setting) { updateSky(0); jalan.update(0, opt.street > 0, player.x, player.z); }      // the streets around the start load behind the title already
  updateCamera(dt); if (!state.paused && !bm.on) { play.place(project); play.learn(dt, { x: player.x, z: player.z, yaw: camYaw, zoom: play.zoom, air: player.air, used: !!player.car || !!state.used }); }
  updateVehicles(dt); updatePeople(dt); updateSpots(); alam.draw(state.paused ? 0 : dt);
  hudT += dt; if (hudT > 0.1) { hudT = 0; updateHUD(); }
  audio.update(dt, audioInfo(dt));
  if ((mapT += dt) > 0.03 || dt === 0) { mapT = 0; drawMap(); }      // 30 times a second is plenty for the small map
  draw(); cerita.afterRender(renderer.domElement);
  if (!state.paused && ![jalan.state, vehicles.state, people.state].includes('loading')) grafik.watch(now - last0); if (jalan.state !== street) { street = jalan.state; gfx.set('nk_street', street === 'loading' ? '1' : null); }
}
updateHUD();
requestAnimationFrame(frame);
vehicles.start().then(() => people.start());
window.__game = { audioInfo, listen, hear, stepOn, barang, ramai, heboh, HEBOH, decks, opt, grafik, resting, setCrowd, asking, shining, sun, draw, misi, cerita, BOOK, chapters, addParked, startJob, startCamp, endJob, hud: updateHUD, satwa, udara, sellers, signals, keepers, addThing, spots3, play, resetCharacter, nyata, pohon, alam, nuWorld, nuZone, loose, looseSites, ramps, felled, knockPlayer, knockPed, thrownOff, spill, tip, touch, people, studio, updatePeople, setWho, stick, vehicles, updateVehicles, setPaint, explode, placeCar, registerModel, composer, jalan, camera, cells, cellIndex, groundY, setQuality, look: (y, p) => { camYaw = y; camPitch = p; }, setPaused, account, users, collect, applySave, SITES, WORKSHOPS, muara, startAmbulance, newJobSpot, civicPark, die, officers, lifeZone, lifeKeeping, jZone, KOTA, kotaAt, travel, TRAVEL, bm, toggleMap, zoomMap, drawBigMap, rakyat, updateRakyat, USE, useTarget, interact, copSees, scene, renderer, setHunt, BUP, ADAT, KYARD, NU, nuSites, nuHubs, nuProv, skill, buySkill, toggleSkills, maxHp, wallNear, JKT, jSpots, jLabel, zoneNameAt: zoneName, state, player, cars, peds, job, keys, begin, enterCar, exitCar, nearestCar, crime, update, updateSky, SPRAY, tokens, audio, tryEnter, exportModel, loadModelBuffer, SPECS,
  isLand, surfaceAt, toggleHide, isLand2: isLand, rimba, rimbaObj, startRimba, CAMPS, muaraObj, blackCar, superCar, logTruck, POST, YARD, CAMP, zoneName, downloadModel: key => exportModel(key).then(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'model/gltf-binary' })); a.download = key + '.glb'; a.click(); }) };
