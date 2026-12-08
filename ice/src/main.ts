import { initPage, whenVisible, pixelRatio, onQuality, quality, reduced, onReducedChange, linFit, audioKit, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import '../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const stage = document.getElementById('stage')!;
const clamp: (x: number, a?: number, b?: number) => number = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const col = (L: number, C: number, h: number) => new THREE.Color().setRGB(...linFit(L, C, h) as [number, number, number], THREE.LinearSRGBColorSpace);

/* ---------- the tray ---------- */
// Units: one cube edge. The table is y = 0.
// Cells sit P apart; walls are T thick and H tall.
const P = 1.22, WALL = 0.11, H = 0.95, BASE = 0.14, CUBE = 0.96;
// The tray twists about its long axis at this height.
const PIVOT = 0.45;
// The twist follows the pointer through a spring, to 40 degrees each way.
const MAXT = 40 * Math.PI / 180, OMEGA = 18, ZETA = 0.7;
const twist = { T: 0, v: 0, target: 0 };

playIntro({ ready: pageReady(9000) });
mark('build');

/* ---------- bar ---------- */
// The handlers bind once the scene exists.
const act = { dump() {}, refill() {}, reset() {} };
const ui = initPage({ id: 'ice', bar: {
  choice: { label: 'Ice', value: 'cloudy', options: [
    { value: 'cloudy', label: 'Cloudy', key: '1' },
    { value: 'clear', label: 'Clear', key: '2' },
    { value: 'juice', label: 'Juice', key: '3' },
  ], onPick: v => { setIce(v); live(); } },
  actions: [
    { verb: 'dump', key: 'D', onPress: () => act.dump() },
    { verb: 'refill', key: 'R', onPress: () => act.refill() },
  ],
  settings: [
    { type: 'choice', id: 'cubes', label: 'Cubes', value: '12', persist: true,
      options: [{ value: '12', label: '12' }, { value: '16', label: '16' }, { value: '24', label: '24' }], onPick: v => { cubeCount = +v; frameShot(); build(); placeCubes(); draw(); live(); } },
    { type: 'choice', id: 'table', label: 'Table', value: 'wet', persist: true,
      options: [{ value: 'wet', label: 'Wet' }, { value: 'dry', label: 'Dry' }], onPick: v => { setTable(v); live(); } },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['drag', 'twist the tray'], ['click', 'knock the tray'], ['d', 'dump the cubes'], ['r', 'refill the tray']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Twist the tray'], ['drag', 'Move a cube'], ['click', 'Knock the tray'], ['click', 'Flick a cube'],
    ['1 2 3', 'Change the ice'], ['D', 'Dump the cubes'], ['R', 'Refill the tray']],
} });
let cubeCount = +(ui.setting('cubes')?.value ?? 12);

/* ---------- renderer ---------- */
let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
  ui.hideControls?.();
  mark('first-frame');
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const canvas = renderer.domElement;
stage.prepend(canvas);

const BG = col(0.08, 0.008, 250);
const scene = new THREE.Scene();
scene.background = BG;
scene.fog = new THREE.Fog(BG, 16, 34);
// Faint room reflections give the ice its glints.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
// The performance ladder's rung; slow frames raise it, never lower it.
let rung = 0;

/* ---------- lights ---------- */
// One cool key from the upper back rims the cubes and casts the shadows.
const key = new THREE.SpotLight(col(0.92, 0.03, 235), 900, 40, 0.3, 1, 2);
// High enough that its glare on the table lands behind the tray.
key.position.set(-1.5, 14, -8);
key.target.position.set(0, 0, 0.6);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
// A faint warm fill from the front keeps the tray's face readable.
const fill = new THREE.DirectionalLight(col(0.85, 0.04, 70), 0.35);
fill.position.set(4, 3, 8);
// A low cool rim from the back right lights the far edges of the ice.
const rim = new THREE.DirectionalLight(col(0.9, 0.04, 225), 1.6);
rim.position.set(4, 2.5, -7);
scene.add(key, key.target, fill, rim);

/* ---------- table ---------- */
const tableMat = new THREE.MeshStandardMaterial({ color: col(0.12, 0.008, 250), roughness: 0.38, metalness: 0 });
const table = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), tableMat);
table.rotation.x = -Math.PI / 2;
table.receiveShadow = true;
scene.add(table);
// The wet table mirrors the tray and the cubes: dim copies flipped under it, added after the table.
// They draw before the real ones, so the real tray and cubes cover them.
const mirror = new THREE.Group();
mirror.scale.y = -1;
scene.add(mirror);
// A ghost fades with depth below the table, as a wet reflection does, and keeps a rim.
const ghostMat: (c: THREE.Color, k: number) => THREE.ShaderMaterial = (c, k) => new THREE.ShaderMaterial({
  uniforms: { uCol: { value: c.clone().multiplyScalar(k) } },
  vertexShader: /* glsl */`
    varying float vF;
    varying vec3 vN, vV;
    void main() {
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = modelMatrix * instanceMatrix;
      #endif
      vec4 wp = m * vec4(position, 1.0);
      vF = exp(wp.y * 1.4);
      vN = normalize(mat3(m) * normal);
      vV = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uCol;
    varying float vF;
    varying vec3 vN, vV;
    void main() {
      float rim = pow(1.0 - abs(dot(normalize(vN), vV)), 2.0);
      gl_FragColor = vec4(uCol * vF * (0.35 + rim), 1.0);
    }`,
  depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
});
let tableKind = 'wet';
function setTable(v: string) {
  tableKind = v;
  tableMat.roughness = v === 'dry' ? 0.8 : 0.38;
  // The ladder's second rung drops the mirror, whatever the table.
  mirror.visible = v !== 'dry' && rung < 2;
}

/* ---------- ice ---------- */
// Transmission ice. A short march through each cube draws what lies inside:
// the cloudy core, bubble trails, the clear-ice air band and a crack sheet.
// core: core strength. tint: core colour. bubbles: trail strength. band: clear ice's bottom air.
// glint: caustic strength on the table.
const ICE = {
  cloudy: { color: col(0.99, 0.005, 230), att: col(0.95, 0.03, 220), dist: 1.6, rough: 0.1, core: 1, tint: col(0.84, 0.015, 230), bubbles: 1, band: 0, glint: 0.3 },
  clear: { color: col(0.99, 0.005, 220), att: col(0.96, 0.02, 210), dist: 5, rough: 0.02, core: 0, tint: col(0.95, 0.015, 230), bubbles: 0.25, band: 0.7, glint: 0.65 },
  juice: { color: col(0.95, 0.07, 62), att: col(0.74, 0.15, 52), dist: 1.6, rough: 0.06, core: 0.85, tint: col(0.66, 0.16, 45), bubbles: 0.5, band: 0, glint: 0.45 },
};
let iceKind = ICE.cloudy;
const iceU = {
  uTime: { value: 0 }, uCore: { value: 1 }, uTint: { value: new THREE.Color() },
  uBubbles: { value: 1 }, uBand: { value: 0 }, uFlash: { value: 1 },
};
const iceMat = new THREE.MeshPhysicalMaterial({ ior: 1.31, thickness: 1.2, metalness: 0, specularIntensity: 1, envMapIntensity: 2.2, transmission: 1 });
iceMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, iceU);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec4 aIce;
      attribute vec4 aCrack;
      varying vec3 vLoc, vCamLoc;
      varying vec4 vIce, vCrack;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      // The march runs in the cube's own space, so the camera moves into it.
      mat4 toWorld = modelMatrix;
      #ifdef USE_INSTANCING
        toWorld = modelMatrix * instanceMatrix;
      #endif
      vLoc = position;
      vCamLoc = (inverse(toWorld) * vec4(cameraPosition, 1.0)).xyz;
      vIce = aIce;
      vCrack = aCrack;`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uTime, uCore, uBubbles, uBand, uFlash;
      uniform vec3 uTint;
      varying vec3 vLoc, vCamLoc;
      varying vec4 vIce, vCrack;
      float iceHash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      float iceNoise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n = dot(i, vec3(1.0, 57.0, 113.0));
        return mix(mix(mix(iceHash(n), iceHash(n + 1.0), f.x), mix(iceHash(n + 57.0), iceHash(n + 58.0), f.x), f.y),
                   mix(mix(iceHash(n + 113.0), iceHash(n + 114.0), f.x), mix(iceHash(n + 170.0), iceHash(n + 171.0), f.x), f.y), f.z);
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      // Ten steps from the surface to the far side of the cube.
      vec3 rd = normalize(vLoc - vCamLoc);
      vec3 tq = (sign(rd) * ${(CUBE / 2).toFixed(3)} - vLoc) / rd;
      float tEx = max(0.0, min(min(tq.x, tq.y), tq.z));
      float stepL = tEx / 10.0, dens = 0.0, sheet = 0.0, sd = vIce.x;
      for (int i = 0; i < 10; i++) {
        vec3 p = vLoc + rd * stepL * (float(i) + 0.5);
        float nz = iceNoise(p * 7.0 + sd * 13.0);
        // Water freezes from the outside in and pushes its air to the middle.
        // The core is a soft column with fine streaks, not a ball.
        float streak = iceNoise(p * vec3(14.0, 4.0, 14.0) + sd * 7.0);
        dens += smoothstep(0.34, 0.0, length(p * vec3(1.0, 0.75, 1.0)) + (nz - 0.5) * 0.12 + (streak - 0.5) * 0.18) * uCore;
        // Ice frozen from one side leaves its air in a band at the bottom.
        dens += uBand * smoothstep(-0.34, -0.44, p.y) * (0.4 + 0.6 * nz);
        for (int k = 0; k < 4; k++) {
          float fk = float(k);
          vec2 c = vec2(iceHash(sd + fk) - 0.5, iceHash(sd + fk + 7.1) - 0.5) * 0.55;
          vec3 a = vec3(c.x, 0.38, c.y), ba = vec3(c.x * 0.3, 0.02, c.y * 0.3) - a, pa = p - a;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
          dens += uBubbles * smoothstep(0.016, 0.004, length(pa - ba * h)) * 3.0;
        }
      }
      // The crack is one plane: find where the view ray meets it inside the cube.
      if (vCrack.w > -5.0) {
        float dn = dot(rd, vCrack.xyz);
        float tc = (vCrack.w - dot(vLoc, vCrack.xyz)) / (abs(dn) > 1e-3 ? dn : 1e-3);
        if (tc > 0.0 && tc < tEx) {
          vec3 pc = vLoc + rd * tc;
          // A sheet seen edge-on looks brighter; its edge frays with noise.
          float fray = smoothstep(0.35, 0.6, iceNoise(pc * 9.0 + sd));
          sheet = clamp(0.25 / max(abs(dn), 0.25), 0.0, 1.0) * (0.4 + 0.6 * fray);
        }
      }
      float cloud = 1.0 - exp(-dens * stepL * 6.0);
      float sheetA = sheet;
      // A crack flashes once, then stays as a faint white sheet.
      float flash = vIce.z > -5.0 ? exp(-max(uTime - vIce.z, 0.0) * 10.0) * uFlash : 0.0;
      // Fresh cubes carry frost on the top face.
      float frost = 0.55 * vIce.y * smoothstep(0.42, 0.47, vLoc.y) * (0.5 + 0.5 * iceNoise(vLoc * 40.0));
      float iceCloud = clamp(cloud + sheetA * 0.6 + frost, 0.0, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, uTint, cloud);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), clamp(sheetA * 0.7 + frost, 0.0, 1.0));
      vec3 iceGlow = uTint * cloud * 0.05 + vec3(0.85, 0.93, 1.0) * sheetA * (0.04 + 5.0 * flash);`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.75, clamp(frost + cloud * 0.4, 0.0, 1.0));`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += iceGlow;`)
    .replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment
      .replace('material.transmissionAlpha = 1.0;', `material.transmissionAlpha = 1.0;
      // Cloud, frost and cracks scatter light instead of passing it.
      material.transmission *= 1.0 - iceCloud * 0.9;`));
};
type IceKind = keyof typeof ICE;
function setIce(v: string) {
  const k = iceKind = ICE[v as IceKind] || ICE.cloudy;
  iceMat.color.copy(k.color);
  iceMat.attenuationColor.copy(k.att);
  iceMat.attenuationDistance = k.dist;
  iceMat.roughness = k.rough;
  iceU.uCore.value = k.core;
  iceU.uTint.value.copy(k.tint);
  iceU.uBubbles.value = k.bubbles;
  iceU.uBand.value = k.band;
}
setIce(ui.choice?.value ?? 'cloudy');
setTable(ui.setting('table')?.value ?? 'wet');
// Per-cube look: x seed, y frost, z crack time; and the crack plane (normal, offset).
const MAXCUBES = 32;
const cubeGeo = new RoundedBoxGeometry(CUBE, CUBE, CUBE, 3, 0.12);
const aIce = new THREE.InstancedBufferAttribute(new Float32Array(MAXCUBES * 4), 4);
const aCrack = new THREE.InstancedBufferAttribute(new Float32Array(MAXCUBES * 4), 4);
aIce.setUsage(THREE.DynamicDrawUsage);
aCrack.setUsage(THREE.DynamicDrawUsage);
cubeGeo.setAttribute('aIce', aIce);
cubeGeo.setAttribute('aCrack', aCrack);
let cubes: THREE.InstancedMesh = null!;

/* ---------- tray mesh ---------- */
// One merged mesh of boxes; long parts carry segments, so the twist bends them.
// A smoky indigo polymer, so the ice is the brightest thing on the table.
const trayMat = new THREE.MeshPhysicalMaterial({ color: col(0.24, 0.06, 268), roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 });
// The tray hangs from a hinge on its front long edge, so Dump can flip it.
const trayGroup = new THREE.Group(), trayFlip = new THREE.Group(), trayInner = new THREE.Group();
trayGroup.add(trayFlip);
trayFlip.add(trayInner);
scene.add(trayGroup);
let trayMesh: THREE.Mesh = null!, trayGhost: THREE.Mesh = null!, basePos: ArrayLike<number> = null!, baseNrm: ArrayLike<number> = null!, L = 1, W = 1, rows = 2, cols = 6;
function box(w: number, h: number, d: number, x: number, y: number, z: number, segX = 1) {
  const g = new THREE.BoxGeometry(w, h, d, segX, 1, 1);
  g.translate(x, y, z);
  return g;
}
function buildTray() {
  L = cols * P + WALL;
  W = rows * P + WALL;
  const seg = cols * 8, parts = [];
  parts.push(box(L, BASE, W, 0, BASE / 2, 0, seg));
  for (const s of [-1, 1]) parts.push(box(L, H, WALL, 0, H / 2, s * (W - WALL) / 2, seg));
  for (const s of [-1, 1]) parts.push(box(WALL, H, W, s * (L - WALL) / 2, H / 2, 0));
  for (let r = 1; r < rows; r++) parts.push(box(L - 2 * WALL, H * 0.92, WALL, 0, H * 0.46, -W / 2 + WALL / 2 + r * P, seg));
  for (let c = 1; c < cols; c++) parts.push(box(WALL, H * 0.92, W - 2 * WALL, -L / 2 + WALL / 2 + c * P, H * 0.46, 0));
  const geo = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  if (trayMesh) { trayInner.remove(trayMesh); trayMesh.geometry.dispose(); }
  trayMesh = new THREE.Mesh(geo, trayMat);
  trayMesh.castShadow = trayMesh.receiveShadow = true;
  // The real tray draws after its mirror copy, so it covers it.
  trayMesh.renderOrder = 2;
  trayMesh.frustumCulled = false;
  trayInner.add(trayMesh);
  if (trayGhost) mirror.remove(trayGhost);
  trayGhost = new THREE.Mesh(geo, ghostMat(col(0.5, 0.06, 268), 0.06));
  trayGhost.matrixAutoUpdate = false;
  trayGhost.frustumCulled = false;
  trayGhost.renderOrder = 1;
  mirror.add(trayGhost);
  trayFlip.position.z = W / 2;
  trayInner.position.z = -W / 2;
  basePos = geo.attributes.position.array.slice();
  baseNrm = geo.attributes.normal.array.slice();
}
// Rotate every vertex about the long axis by its own angle.
function bendTray() {
  const pos = trayMesh.geometry.attributes.position, nrm = trayMesh.geometry.attributes.normal;
  const pa = pos.array, na = nrm.array;
  for (let i = 0; i < pa.length; i += 3) {
    const x = basePos[i], th = twist.T * x / L, c = Math.cos(th), s = Math.sin(th);
    const y = basePos[i + 1] - PIVOT, z = basePos[i + 2];
    pa[i] = x;
    pa[i + 1] = y * c - z * s + PIVOT;
    pa[i + 2] = y * s + z * c;
    const ny = baseNrm[i + 1], nz = baseNrm[i + 2];
    na[i] = baseNrm[i];
    na[i + 1] = ny * c - nz * s;
    na[i + 2] = ny * s + nz * c;
  }
  pos.needsUpdate = nrm.needsUpdate = true;
}

/* ---------- cubes ---------- */
// A cube either rides its cell or lies loose as a rigid body.
interface Look {
  seed: number;
  frostAt: number;
  crack: { n: THREE.Vector3; off: number; at: number } | null;
}
interface Cell {
  r: number;
  x: number;
  z: number;
  yaw: number;
  full: boolean;
  bond: number;
  over: number;
  cracked: boolean;
  peak: number;
  popAt: number;
  grow: number;
  look: Look;
}
interface Body {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  v: THREE.Vector3;
  w: THREE.Vector3;
  still: number;
  asleep: boolean;
  held: boolean;
  scale: number;
  look: Look;
}
let cells: Cell[] = [], bodies: Body[] = [];
const UP = THREE.Object3D.DEFAULT_UP, X = new THREE.Vector3(1, 0, 0);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
// Seeded random keeps the first frame the same on every load.
let seed = 4111;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Each cell's bond breaks when its strain passes it for 80 ms.
function layoutCells() {
  cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Each cube sits a hair off square, as frozen water does.
      cells.push({ r, x: (c - (cols - 1) / 2) * P, z: (r - (rows - 1) / 2) * P, yaw: (rnd() - 0.5) * 0.06, full: true, bond: 0.55 + 0.35 * rnd(), over: 0, cracked: false, peak: 0, popAt: 0, grow: 1, look: newLook() });
    }
  }
}
// A fresh cube: its own seed, frost from now, no crack.
function newLook() { return { seed: rnd() * 100, frostAt: time, crack: null }; }
function makeBody(p: THREE.Vector3, q: THREE.Quaternion, v = new THREE.Vector3(), w = new THREE.Vector3(), look: Look = newLook()) {
  return { p, q, v, w, still: 0, asleep: false, held: false, scale: 1, look };
}
// The first frame: two cubes already out, lying on the table by the tray.
function firstLoose() {
  bodies = [];
  const out = [Math.min(cells.length - 1, cols + 2), Math.min(cells.length - 1, cols + 4)];
  out.forEach((ci, i) => {
    cells[ci].full = false;
    const p = narrow ? new THREE.Vector3(-0.9 + i * 1.7, CUBE / 2, L / 2 + 1.4 + i * 0.4) : new THREE.Vector3(1.2 + i * 1.6, CUBE / 2, W / 2 + 1.3 + i * 0.3);
    const b = makeBody(p, new THREE.Quaternion().setFromAxisAngle(UP, 0.4 + i * 0.9));
    // These have sat out a while: their frost is gone.
    b.look.frostAt = -100;
    b.asleep = true;
    bodies.push(b);
  });
}
function buildCubes() {
  if (cubes) { scene.remove(cubes); mirror.remove(cubeGhost); }
  cubes = new THREE.InstancedMesh(cubeGeo, iceMat, cells.length);
  cubes.castShadow = true;
  cubes.frustumCulled = false;
  cubes.renderOrder = 2;
  scene.add(cubes);
  // The mirror copy shares the cubes' matrices.
  cubeGhost = new THREE.InstancedMesh(cubeGeo, ghostMat(col(0.9, 0.02, 225), 0.12), cells.length);
  cubeGhost.instanceMatrix = cubes.instanceMatrix;
  cubeGhost.frustumCulled = false;
  cubeGhost.renderOrder = 1;
  mirror.add(cubeGhost);
}
let cubeGhost: THREE.InstancedMesh = null!;
// Frost fades over about 6 s once a cube is out.
function writeLook(n: number, look: Look, inTray: boolean) {
  const frost = inTray ? 1 : Math.exp(-Math.max(0, time - look.frostAt) / 6);
  const c = look.crack;
  aIce.setXYZW(n, look.seed, frost, c ? c.at : -9, 0);
  if (c) aCrack.setXYZW(n, c.n.x, c.n.y, c.n.z, c.off);
  else aCrack.setXYZW(n, 0, 1, 0, -9);
}
// A cell's pose in the world: the tray's twist at its x, then the tray's own frame.
function cellMatrix(c: Cell, out: THREE.Matrix4) {
  const th = twist.T * c.x / L, co = Math.cos(th), si = Math.sin(th);
  const y = BASE + CUBE / 2 - PIVOT;
  V.set(c.x, y * co - c.z * si + PIVOT, y * si + c.z * co);
  Q.setFromAxisAngle(X, th).multiply(Q2.setFromAxisAngle(UP, c.yaw));
  S.setScalar(c.grow);
  return out.compose(V, Q, S).premultiply(trayInner.matrixWorld);
}
function placeCubes() {
  trayGroup.updateMatrixWorld();
  let n = 0;
  for (const c of cells) {
    if (!c.full || c.grow <= 0.001) continue;
    writeLook(n, c.look, true);
    cubes.setMatrixAt(n++, cellMatrix(c, M));
  }
  for (const b of bodies) {
    if (b.scale <= 0.001) continue;
    writeLook(n, b.look, false);
    cubes.setMatrixAt(n++, M.compose(b.p, b.q, S.setScalar(b.scale)));
  }
  cubes.count = cubeGhost.count = n;
  cubes.instanceMatrix.needsUpdate = true;
  aIce.needsUpdate = aCrack.needsUpdate = true;
  trayGhost.matrix.copy(trayInner.matrixWorld);
  caustics(n);
}

/* ---------- rigid bodies ---------- */
// Units are cube edges. Gravity is slowed from true scale, so a fall reads.
// Corners meet the table; cubes meet each other as spheres.
const HALF = CUBE / 2, INERT = CUBE * CUBE / 6, GRAV = 28, REST = 0.25, FRIC = 0.35, BALL = 0.53, VMAX = 20;
const CORNERS: THREE.Vector3[] = [];
for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) CORNERS.push(new THREE.Vector3(sx, sy, sz).multiplyScalar(HALF - 0.06));
const tR = new THREE.Vector3(), tC = new THREE.Vector3(), tX = new THREE.Vector3(), tT = new THREE.Vector3(), tL = new THREE.Vector3();
const trayInv = new THREE.Matrix4();
// The table holds cubes in a box the camera can see.
const BOUNDS = { wide: [-6.8, 6.8, -4, 4.8], narrow: [-2.5, 2.5, -6, 6.6] };
// On the tray's footprint the floor is its rim; a cube there slides off the nearest long side.
function floorUnder(b: Body) {
  if (dump.t > 0) return 0;
  tL.copy(b.p).applyMatrix4(trayInv);
  // A cube still rising out of its cell is not on the rim yet.
  if (b.p.y > H + 0.2 && Math.abs(tL.x) < L / 2 + 0.2 && Math.abs(tL.z) < W / 2 + 0.2) return H + 0.06;
  return 0;
}
function slideOff(b: Body, h: number) {
  tL.copy(b.p).applyMatrix4(trayInv);
  if (Math.abs(tL.x) >= L / 2 + 0.2 || Math.abs(tL.z) >= W / 2 + 0.2) return;
  tT.set(0, 0, Math.sign(tL.z) || 1).transformDirection(trayInner.matrixWorld);
  // Stronger than table friction, so a cube on the rim always slides off.
  b.v.addScaledVector(tT, 16 * h);
}
function stepBody(b: Body, h: number) {
  if (b.asleep || b.scale < 1) return;
  if (!b.held) b.v.y -= GRAV * h;
  b.v.clampLength(0, VMAX);
  b.p.addScaledVector(b.v, h);
  // Orientation follows the spin: dq = 0.5 w q h.
  Q.set(b.w.x * h * 0.5, b.w.y * h * 0.5, b.w.z * h * 0.5, 0).multiply(b.q);
  b.q.set(b.q.x + Q.x, b.q.y + Q.y, b.q.z + Q.z, b.q.w + Q.w).normalize();
  const floor = floorUnder(b);
  let deep = 0, hit = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const c of CORNERS) {
      tR.copy(c).applyQuaternion(b.q);
      const y = b.p.y + tR.y - floor;
      if (y >= 0) continue;
      deep = Math.max(deep, -y);
      hit = true;
      tC.crossVectors(b.w, tR).add(b.v);
      const vn = tC.y;
      if (vn >= 0) continue;
      // A hard landing knocks; table and tray rim sound the same here.
      if (vn < -1.5 && pass === 0) sfx('knock', b.p, Math.min(1, -vn / 8));
      // r x n with n = up is (-r.z, 0, r.x).
      tX.set(-tR.z, 0, tR.x);
      const jn = -(1 + (vn < -1 ? REST : 0)) * vn / (1 + tX.lengthSq() / INERT);
      b.v.y += jn;
      b.w.addScaledVector(tX, jn / INERT);
      // Friction opposes the sliding of this corner, up to FRIC times the push.
      tC.crossVectors(b.w, tR).add(b.v);
      tT.set(tC.x, 0, tC.z);
      const vt = tT.length();
      if (vt < 1e-5) continue;
      tT.divideScalar(vt);
      tX.crossVectors(tR, tT);
      const jt = Math.min(vt / (1 + tX.lengthSq() / INERT), FRIC * jn);
      b.v.addScaledVector(tT, -jt);
      b.w.addScaledVector(tX, -jt / INERT);
    }
  }
  if (deep > 0) b.p.y += deep;
  if (floor > 0) slideOff(b, h);
  // Skidding cubes feed the slide hiss.
  if (hit) slideSum += Math.hypot(b.v.x, b.v.z) * h;
  // Air and contact take a little spin away each step.
  b.w.multiplyScalar(hit ? 0.992 : 0.998);
  // A slow cube on the table settles fast, so contact jitter cannot keep it awake.
  if (hit && b.v.lengthSq() < 0.05 && b.w.lengthSq() < 0.2) { b.v.multiplyScalar(0.9); b.w.multiplyScalar(0.85); }
  if (reduced()) b.w.set(0, 0, 0);
  // A tall stage is narrow: its side bounds barely grow, or cubes leave the frame.
  const fx = narrow ? Math.min(fit, 1.15) : fit;
  const [x0, x1, z0, z1] = BOUNDS[narrow ? 'narrow' : 'wide'].map((b, i) => b * (i < 2 ? fx : fit));
  if (b.p.x < x0 || b.p.x > x1) { b.p.x = clamp(b.p.x, x0, x1); b.v.x *= -0.3; }
  if (b.p.z < z0 || b.p.z > z1) { b.p.z = clamp(b.p.z, z0, z1); b.v.z *= -0.3; }
  // A cube sleeps after 0.4 s nearly still.
  b.still = b.v.lengthSq() < 0.02 && b.w.lengthSq() < 0.05 && !b.held ? b.still + h : 0;
  if (b.still > 0.3) { b.asleep = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); }
}
// Cubes push apart as spheres and trade speed along the line between them.
function collide() {
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (a.asleep && b.asleep) continue;
      tX.subVectors(b.p, a.p);
      const d = tX.length();
      if (d >= 2 * BALL || d < 1e-6) continue;
      tX.divideScalar(d);
      const over = 2 * BALL - d;
      a.asleep = b.asleep = false;
      a.p.addScaledVector(tX, -over / 2);
      b.p.addScaledVector(tX, over / 2);
      const rel = tT.subVectors(b.v, a.v).dot(tX);
      if (rel >= 0) continue;
      if (rel < -0.8) sfx('clink', tL.addVectors(a.p, b.p).multiplyScalar(0.5), Math.min(1, -rel / 8));
      const j2 = -(1.4 * rel) / 2;
      a.v.addScaledVector(tX, -j2);
      b.v.addScaledVector(tX, j2);
    }
  }
}

/* ---------- crack flashes ---------- */
// A crack lights the cube from inside for a quarter second.
const FLASHES = 32;
const fGeo = new THREE.BufferGeometry();
const fPos = new Float32Array(FLASHES * 3), fBorn = new Float32Array(FLASHES).fill(-9);
fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
fGeo.setAttribute('aBorn', new THREE.BufferAttribute(fBorn, 1));
const flashMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
  vertexShader: /* glsl */`
    attribute float aBorn;
    uniform float uTime, uPx;
    varying float vA;
    void main() {
      float age = uTime - aBorn;
      vA = age < 0.0 ? 0.0 : exp(-age * 14.0);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uPx * (0.6 + 0.6 * vA) / -mv.z;
    }`,
  fragmentShader: /* glsl */`
    varying float vA;
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      // A thin bright sheet, wider than tall, inside a soft glow.
      float sheet = exp(-d.y * d.y * 400.0) * exp(-d.x * d.x * 18.0);
      float glow = exp(-dot(d, d) * 20.0) * 0.35;
      gl_FragColor = vec4(vec3(0.85, 0.93, 1.0) * (sheet * 3.0 + glow) * vA, 1.0);
    }`,
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
});
const flashes = new THREE.Points(fGeo, flashMat);
flashes.frustumCulled = false;
flashes.renderOrder = 3;
scene.add(flashes);
let fHead = 0, flashEnd = 0;
function flashAt(p: THREE.Vector3) {
  fPos.set([p.x, p.y, p.z], fHead * 3);
  fBorn[fHead] = time;
  fHead = (fHead + 1) % FLASHES;
  fGeo.attributes.position.needsUpdate = fGeo.attributes.aBorn.needsUpdate = true;
  flashEnd = time + 0.4;
}

/* ---------- caustics ---------- */
// Each loose cube focuses the key light into a rippling bright patch on the table.
// The patch falls on the cube's far side from the light and turns with the cube.
const causU = { uTime: { value: 0 }, uTint: { value: new THREE.Color() } };
const causGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const aCaus = new THREE.InstancedBufferAttribute(new Float32Array(MAXCUBES * 2), 2);
aCaus.setUsage(THREE.DynamicDrawUsage);
causGeo.setAttribute('aCaus', aCaus);
const causMat = new THREE.ShaderMaterial({
  uniforms: causU,
  vertexShader: /* glsl */`
    attribute vec2 aCaus;
    varying vec2 vUv;
    varying vec2 vC;
    void main() {
      vUv = uv;
      vC = aCaus;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uTint;
    varying vec2 vUv;
    varying vec2 vC;
    float h2(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n2(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      // Stretched along the light, with bright folded lines inside a soft ring.
      vec2 q = (vUv - 0.5) * 2.0;
      float n = n2(q * 3.0 + vC.x);
      float r = length(q * vec2(1.0, 1.5));
      float ring = exp(-pow((r - 0.42 - 0.14 * n) * 5.0, 2.0));
      float folds = pow(abs(sin(q.x * 6.0 + q.y * 2.0 + n * 5.0)), 16.0) * smoothstep(0.85, 0.2, r);
      float core = exp(-r * r * 5.0) * 0.3;
      float a = (ring * 0.55 + folds * 0.5 + core) * smoothstep(1.0, 0.7, r) * vC.y;
      gl_FragColor = vec4(uTint * a, 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const causMesh = new THREE.InstancedMesh(causGeo, causMat, MAXCUBES);
causMesh.frustumCulled = false;
causMesh.renderOrder = 3;
causMesh.count = 0;
scene.add(causMesh);
const KEYXZ = new THREE.Vector2(-1.5, -8);
const eul = new THREE.Euler();
function caustics(n: number): void;
function caustics() {
  let n = 0;
  causU.uTint.value.copy(iceKind.color).multiplyScalar(1.4);
  for (const b of bodies) {
    if (b.scale <= 0.001) continue;
    // Only a cube near the table throws a patch.
    const amt = iceKind.glint * clamp((1.6 - b.p.y) / 1.1) * b.scale;
    if (amt <= 0.01) continue;
    const away = new THREE.Vector2(b.p.x - KEYXZ.x, b.p.z - KEYXZ.y).normalize().multiplyScalar(0.85);
    eul.setFromQuaternion(b.q, 'YXZ');
    V.set(b.p.x + away.x, 0.012, b.p.z + away.y);
    Q.setFromAxisAngle(UP, Math.atan2(away.x, away.y) + eul.y * 0.5);
    causMesh.setMatrixAt(n, M.compose(V, Q, S.set(1.3, 1, 1.8)));
    aCaus.setXY(n, b.look.seed + eul.y * 2.0, amt);
    n++;
  }
  causMesh.count = n;
  causMesh.instanceMatrix.needsUpdate = aCaus.needsUpdate = true;
}

/* ---------- K2: bloom ---------- */
// Bloom on a float target; only bright sources cross the threshold.
// Copied from Spark wheel, which lifted it from Fireworks.
function makeBloom(strength: number, radius: number, threshold: number) {
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  const full = bloom.setSize.bind(bloom);
  // Full size on High, 0.7 on Standard, half on the ladder's rung 2.
  bloom.setSize = (w, h) => { const m = rung >= 2 ? 0.5 : quality() === 'high' ? 1 : 0.7; full(Math.max(1, w * m), Math.max(1, h * m)); };
  // The stock blur has sigma equal to its radius: a near box, so bright stars bloom square.
  // A sigma of radius / 2.5 gives each layer a round falloff.
  for (const m of bloom.separableBlurMaterials) {
    // r187 types defines as unknown; UnrealBloomPass sets KERNEL_RADIUS to a number.
    const r = Number(m.defines.KERNEL_RADIUS), sg = r / 2.5;
    m.uniforms.gaussianCoefficients.value = Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (sg * sg)));
  }
  // Bilinear upsampling of the small mips draws square feathers.
  // A cubic B-spline read of each mip keeps the glow round.
  const cm = bloom.compositeMaterial;
  cm.fragmentShader = cm.fragmentShader
    .replace('void main() {', /* glsl */`vec4 bsw(float v) {
      vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n;
      float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x;
      return vec4(x, y, z, 6.0 - x - y - z) / 6.0;
    }
    vec4 bic(sampler2D t, vec2 uv) {
      vec2 ts = vec2(textureSize(t, 0)), p = uv * ts - 0.5, fp = fract(p);
      p -= fp;
      vec4 xc = bsw(fp.x), yc = bsw(fp.y);
      vec4 c = p.xxyy + vec2(-0.5, 1.5).xyxy, w = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
      vec4 o = (c + vec4(xc.yw, yc.yw) / w) / ts.xxyy;
      float sx = w.x / (w.x + w.y), sy = w.z / (w.z + w.w);
      return mix(mix(texture2D(t, o.yw), texture2D(t, o.xw), sx), mix(texture2D(t, o.yz), texture2D(t, o.xz), sx), sy);
    }
    void main() {`)
    .replace(/texture2D\(blurTexture([1-5]), vUv\)/g, 'bic(blurTexture$1, vUv)');
  cm.needsUpdate = true;
  return bloom;
}
/* ---------- end K2 ---------- */

/* ---------- K2: grade ---------- */
// Linear grade before tone mapping: haze lift, vignette, fixed grain.
function makeGrade({ tint, vig, vigIn, grain }: { tint: [number, number, number]; vig: number; vigIn: number; grain: number }) {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTint: { value: new THREE.Vector3(...tint) },
      uVig: { value: vig },
      uVigIn: { value: vigIn },
      uGrain: { value: grain },
    },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform vec3 uTint;
    uniform float uVig, uVigIn, uGrain;
    varying vec2 vUv;
    // An integer hash per pixel; float hashes draw faint stripes here.
    float h(vec2 p) {
      uvec2 q = uvec2(p);
      uint n = (q.x * 1597334677u) ^ (q.y * 3812015801u);
      n *= 1597334677u; n ^= n >> 16; n *= 2246822519u; n ^= n >> 13;
      return float(n) / 4294967295.0;
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb + uTint;
      vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
      c *= 1.0 - uVig * smoothstep(uVigIn, 1.1, length(q));
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= 1.0 + (h(gl_FragCoord.xy) - 0.5) * uGrain * (0.6 + 0.4 * smoothstep(0.0, 0.3, lum)) * 2.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
  });
}
/* ---------- end K2 ---------- */

/* ---------- post chain ---------- */
const POST: { bloom: [number, number, number]; tint: [number, number, number]; vig: number; vigIn: number; grain: number } = { bloom: [0.55, 0.4, 0.92], tint: [0.0008, 0.0009, 0.0013], vig: 0.5, vigIn: 0.35, grain: 0.03 };
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = makeBloom(...POST.bloom);
composer.addPass(bloomPass);
const grade = makeGrade(POST);
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ---------- layout ---------- */
// Wide stages lay the tray across; tall ones turn it to run up the screen.
const SHAPES: Record<'wide' | 'narrow', Record<number, [number, number]>> = { wide: { 12: [2, 6], 16: [2, 8], 24: [3, 8] }, narrow: { 12: [3, 4], 16: [4, 4], 24: [4, 6] } };
let size = { w: 1, h: 1, dpr: 1 }, narrow = false, fit = 1;
function frameShot() {
  const asp = size.w / size.h;
  camera.aspect = asp;
  narrow = asp < 0.9;
  // A bigger tray pulls the camera back; the table's bounds grow with it.
  const [r, c] = SHAPES[narrow ? 'narrow' : 'wide'][cubeCount] || [2, 6];
  fit = narrow ? Math.max(1, c / 4, r / 3) : Math.max(1, c / 6, r / 2.4);
  const look = narrow ? new THREE.Vector3(0.2, 0, 1.2) : new THREE.Vector3(0, 0.35, 0.6);
  const from = narrow ? new THREE.Vector3(0, 17, 14) : new THREE.Vector3(0, 5.4, 12.5);
  camera.fov = narrow ? 34 : 28;
  camera.position.copy(from.sub(look).multiplyScalar(fit).add(look));
  camera.lookAt(look);
  camera.updateProjectionMatrix();
  trayGroup.rotation.y = narrow ? Math.PI / 2 - 0.22 : 0.18;
  // Seen from above, the top faces catch the key square on; it is softer there.
  key.intensity = narrow ? 520 : 900;
  // The key's cone widens with the tray, so no cube sits in the dark.
  key.angle = Math.min(0.6, 0.3 * fit);
  // The fog keeps its distance from the camera as it pulls back.
  (scene.fog as THREE.Fog).near = 16 * fit;
  (scene.fog as THREE.Fog).far = 34 * fit;
}
// Build or rebuild the tray and its cubes for this shape and count.
let shapeKey = '';
function build(force = false) {
  const [r, c] = SHAPES[narrow ? 'narrow' : 'wide'][cubeCount] || [2, 6];
  const k = `${r}x${c}`;
  if (!force && k === shapeKey) return;
  shapeKey = k;
  rows = r; cols = c;
  seed = 4111;
  buildTray();
  layoutCells();
  firstLoose();
  buildCubes();
  bendTray();
  placeCubes();
}
function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // Rung 1 of the ladder drops the pixel ratio; rung 2 shrinks the bloom.
  size = { w, h, dpr: pixelRatio(w, h, { maxDpr: 2, budget: 2e6, low: rung >= 1 }) };
  frameShot();
  build();
  // A flash is about one and a half cube edges across.
  flashMat.uniforms.uPx.value = (h * size.dpr) / (2 * Math.tan(camera.fov * Math.PI / 360)) * 1.5;
  renderer.setPixelRatio(size.dpr);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  grade.uniforms.uRes.value.set(w * size.dpr, h * size.dpr);
}

/* ---------- render ---------- */
function draw() {
  flashMat.uniforms.uTime.value = time;
  iceU.uTime.value = causU.uTime.value = time;
  iceU.uFlash.value = reduced() ? 0 : 1;
  composer.render();
}

/* ---------- bonds and pops ---------- */
// Strain grows with the twist and toward the ends of the tray.
// A cracked cube pops once the twist has eased to 70 % of its peak since the crack.
function bonds(dt: number) {
  for (const c of cells) {
    if (!c.full) continue;
    if (!c.cracked) {
      const strain = (Math.abs(twist.T) / MAXT) * (0.75 + 0.5 * Math.abs(c.x) / (L / 2));
      // Strain tires the bond, so a held or repeated twist frees even a stubborn cube.
      if (strain > 0.6 * c.bond) c.bond -= dt * 0.25 * strain;
      c.over = strain > c.bond ? c.over + dt : 0;
      if (c.over > 0.08) {
        c.cracked = true;
        c.peak = Math.abs(twist.T);
        // One fracture plane through the cube, at a random tilt.
        const nrm = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
        c.look.crack = { n: nrm, off: (rnd() - 0.5) * 0.3, at: time };
        cellMatrix(c, M).decompose(V, Q, S);
        sfx('crack', V, 1);
        if (!reduced()) {
          cellMatrix(c, M).decompose(V, Q, S);
          flashAt(V);
        }
      }
    } else if ((c.peak = Math.max(c.peak, Math.abs(twist.T))) && Math.abs(twist.T) < 0.7 * c.peak) {
      if (!c.popAt) c.popAt = time + 0.04 + 0.12 * rnd();
      else if (time >= c.popAt) pop(c);
    }
  }
}
// The cell wall throws the cube up and out over the nearest long side.
function pop(c: Cell) {
  cellMatrix(c, M).decompose(V, Q, S);
  sfx('pop', V, 1);
  c.full = false;
  const side = rows === 1 ? 1 : c.r < (rows - 1) / 2 ? -1 : c.r > (rows - 1) / 2 ? 1 : (rnd() < 0.5 ? -1 : 1);
  const out = new THREE.Vector3(0, 0, side).transformDirection(trayInner.matrixWorld).multiplyScalar(3 + 1.5 * rnd());
  const v = out.add(new THREE.Vector3((rnd() - 0.5) * 1.2, 5 + 2 * rnd(), 0));
  const w = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(reduced() ? 0 : 9);
  c.look.frostAt = time;
  bodies.push(makeBody(V.clone(), Q.clone(), v, w, c.look));
}

/* ---------- dump and refill ---------- */
// Dump flips the tray over its front edge, lets the cubes fall, and sets it back.
// Refill melts the loose cubes away, then the cells fill.
const dump = { t: 0 }, refill = { t: 0 };
const DUMP_UP = 0.45, DUMP_HOLD = 0.25, DUMP_DOWN = 0.6, FLIP = 2.3;
const ease: (x: number) => number = x => x * x * (3 - 2 * x);
function dumpStep(dt: number) {
  if (dump.t <= 0) return;
  dump.t += dt;
  const t = dump.t;
  const prev = trayFlip.rotation.x;
  trayFlip.rotation.x = t < DUMP_UP ? FLIP * ease(t / DUMP_UP) : t < DUMP_UP + DUMP_HOLD ? FLIP : FLIP * (1 - ease(Math.min(1, (t - DUMP_UP - DUMP_HOLD) / DUMP_DOWN)));
  // Past vertical, every cube in a cell falls out with the tray's swing.
  if (trayFlip.rotation.x > 1.5 && cells.some(c => c.full)) {
    trayGroup.updateMatrixWorld();
    const spin = (trayFlip.rotation.x - prev) / Math.max(dt, 1e-3);
    const axis = new THREE.Vector3(1, 0, 0).transformDirection(trayGroup.matrixWorld);
    const hinge = new THREE.Vector3().setFromMatrixPosition(trayFlip.matrixWorld);
    for (const c of cells) {
      if (!c.full) continue;
      cellMatrix(c, M).decompose(V, Q, S);
      // The swing throws each cube; a little scatter breaks up the grid.
      const v = new THREE.Vector3().crossVectors(axis, V.clone().sub(hinge)).multiplyScalar(spin * 0.6)
        .add(new THREE.Vector3((rnd() - 0.5) * 3, rnd() * 1.5, (rnd() - 0.5) * 2));
      c.full = false;
      c.look.frostAt = time;
      bodies.push(makeBody(V.clone(), Q.clone(), v, new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(reduced() ? 0 : 6), c.look));
    }
  }
  if (t >= DUMP_UP + DUMP_HOLD + DUMP_DOWN) { dump.t = 0; trayFlip.rotation.x = 0; }
}
function refillStep(dt: number) {
  if (refill.t <= 0) return;
  refill.t += dt;
  const t = refill.t;
  for (const b of bodies) b.scale = Math.max(0, 1 - t / 0.6);
  if (t >= 0.6 && bodies.length) {
    bodies = [];
    for (const c of cells) if (!c.full) { c.full = true; c.cracked = false; c.over = 0; c.popAt = 0; c.grow = 0; c.bond = 0.55 + 0.35 * rnd(); c.look = newLook(); }
  }
  if (t >= 0.6) for (const c of cells) c.grow = Math.min(1, Math.max(c.grow, (t - 0.6) / 0.4));
  if (t >= 1.0) { refill.t = 0; cells.forEach(c => { c.grow = 1; }); }
}

/* ---------- frame loop ---------- */
// Lively while the tray or a cube moves; asleep when all rest.
let raf = 0, last = 0, visible = !document.hidden, dragging = false, time = 0;
const live = () => wake();
function wake() {
  if (!raf && visible && ready) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
const moving = () => Math.abs(twist.T - twist.target) > 1e-4 || Math.abs(twist.v) > 1e-3;
const lively = () => dragging || moving() || dump.t > 0 || refill.t > 0 || time < flashEnd
  || bodies.some(b => !b.asleep) || cells.some(c => c.cracked && c.full);
function frame(now: number) {
  raf = 0;
  let again = true;
  try {
    const raw = (now - last) / 1000;
    if (raw < 0.1) watchdog(raw);
    const dt = Math.min(0.05, raw);
    last = now;
    time += dt;
    // Springs and bodies run in small fixed steps, stable at any frame rate.
    const n = Math.ceil(dt / (1 / 240));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      const a = -OMEGA * OMEGA * (twist.T - twist.target) - 2 * ZETA * OMEGA * twist.v;
      twist.v += a * h;
      twist.T += twist.v * h;
    }
    if (!moving() && !dragging) { twist.T = twist.target; twist.v = 0; }
    dumpStep(dt);
    refillStep(dt);
    bendTray();
    trayGroup.updateMatrixWorld();
    trayInv.copy(trayInner.matrixWorld).invert();
    bonds(dt);
    const m = Math.ceil(dt / (1 / 120));
    slideSum = 0;
    for (let i = 0; i < m; i++) {
      for (const b of bodies) stepBody(b, dt / m);
      collide();
    }
    audioStep(dt);
    placeCubes();
    draw();
    again = lively();
  } finally {
    if (again && visible) raf = requestAnimationFrame(frame);
    else kit.rest(() => !raf);
  }
}

/* ---------- performance ladder ---------- */
// After 4 s of frames, an average above 1/38 s for 2 s steps down one rung.
// Rungs: pixel ratio down; then half-size bloom and transmission, and no mirror; then smaller shadows and no caustics.
let runFor = 0, slowFor = 0, avgDt = 1 / 60;
function watchdog(raw: number) {
  runFor += raw;
  avgDt += (raw - avgDt) * 0.1;
  if (runFor < 4 || rung >= 3) return;
  slowFor = avgDt > 1 / 38 ? slowFor + raw : 0;
  if (slowFor < 2) return;
  rung++;
  slowFor = 0;
  runFor = 2;
  avgDt = 1 / 60;
  applyRung();
  resize();
}
function applyRung() {
  (renderer as THREE.WebGLRenderer & { transmissionResolutionScale: number }).transmissionResolutionScale = rung >= 2 ? 0.5 : 1;
  setTable(tableKind);
  const sm = rung >= 3 ? 512 : 1024;
  if (key.shadow.mapSize.x !== sm) {
    key.shadow.mapSize.set(sm, sm);
    key.shadow.map?.dispose();
    key.shadow.map = null;
  }
  causMesh.visible = rung < 3;
}

/* ---------- sound ---------- */
// Every voice is synthesized on the kit: noise bursts and short decaying sines.
const kit = audioKit();
const jit: (x: number) => number = x => 1 + (Math.random() * 2 - 1) * x;
const tP = new THREE.Vector3();
// Each sound pans with its source on the screen.
const panAt: (p: THREE.Vector3) => number = p => clamp(tP.copy(p).project(camera).x * 0.85, -1, 1);
const nextAt = { crack: 0, pop: 0, clink: 0, knock: 0 };
const GAP = { crack: 1 / 20, pop: 1 / 25, clink: 1 / 35, knock: 1 / 30 };
let slideSum = 0, bed: ReturnType<typeof bedChain> | null = null;
function burst(ac: AudioContext, at: number, { f, q = 1.5, dur, level, pan = 0, type = 'bandpass' }: { f: number; q?: number; dur: number; level: number; pan?: number; type?: BiquadFilterType }) {
  const src = ac.createBufferSource();
  src.buffer = kit.noise as AudioBuffer;
  const flt = ac.createBiquadFilter();
  flt.type = type;
  flt.frequency.value = f * jit(0.12);
  flt.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level * jit(0.2), at + 0.001);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  const pn = ac.createStereoPanner();
  pn.pan.value = pan;
  src.connect(flt).connect(g).connect(pn).connect(kit.out as GainNode);
  src.start(at, Math.random() * ((kit.noise as AudioBuffer).duration - dur - 0.02), dur + 0.02);
}
function blip(ac: AudioContext, at: number, { f, dur, level, pan = 0 }: { f: number; dur: number; level: number; pan?: number }) {
  const o = ac.createOscillator();
  o.frequency.value = f * jit(0.05);
  const g = ac.createGain();
  g.gain.setValueAtTime(level * jit(0.2), at);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  const pn = ac.createStereoPanner();
  pn.pan.value = pan;
  o.connect(g).connect(pn).connect(kit.out as GainNode);
  o.start(at);
  o.stop(at + dur + 0.02);
}
// One voice per event; each kind keeps its own rate cap.
type SoundKind = keyof typeof nextAt;
function sfx(kind: SoundKind, p: THREE.Vector3, k: number) {
  const ac = kit.live();
  if (!ac || !kit.noise) return;
  const at = ac.currentTime + 0.01;
  if (at < nextAt[kind]) return;
  nextAt[kind] = at + GAP[kind] * jit(0.3);
  const pan = panAt(p);
  if (kind === 'crack') {
    // A sharp snap, then the high ring of stressed ice.
    burst(ac, at, { f: 2500, type: 'highpass', q: 0.7, dur: 0.012, level: 0.55, pan });
    blip(ac, at + 0.002, { f: 3000 + 3000 * Math.random(), dur: 0.09, level: 0.09, pan });
  } else if (kind === 'pop') {
    // A soft, hollow tock as the cube leaves its cell.
    blip(ac, at, { f: 380 + 140 * Math.random(), dur: 0.06, level: 0.28, pan });
    burst(ac, at, { f: 900, q: 2, dur: 0.025, level: 0.18, pan });
  } else if (kind === 'clink') {
    // Ice on ice: two inharmonic partials.
    const f = 2200 + 1600 * Math.random();
    blip(ac, at, { f, dur: 0.12, level: 0.16 * k, pan });
    blip(ac, at, { f: f * 2.76, dur: 0.06, level: 0.07 * k, pan });
  } else if (kind === 'knock') {
    // A dull knock on the table.
    blip(ac, at, { f: 150 + 60 * Math.random(), dur: 0.07, level: 0.3 * k, pan });
    burst(ac, at, { f: 800, type: 'lowpass', q: 0.7, dur: 0.03, level: 0.2 * k, pan });
  }
}
// Two looped beds: the tray's creak and the cubes' slide hiss.
function bedChain(ac: AudioContext) {
  const loopNoise = () => { const s = ac.createBufferSource(); s.buffer = kit.noise as AudioBuffer; s.loop = true; s.start(); return s; };
  const creakF = ac.createBiquadFilter();
  creakF.type = 'bandpass';
  creakF.frequency.value = 900;
  creakF.Q.value = 9;
  const creak = ac.createGain();
  creak.gain.value = 0;
  loopNoise().connect(creakF).connect(creak).connect(kit.out as GainNode);
  const hissF = ac.createBiquadFilter();
  hissF.type = 'highpass';
  hissF.frequency.value = 3000;
  const hiss = ac.createGain();
  hiss.gain.value = 0;
  loopNoise().connect(hissF).connect(hiss).connect(kit.out as GainNode);
  return { creak, creakF, hiss };
}
let wander = 0;
function audioStep(dt: number) {
  const ac = kit.live();
  if (!ac || !kit.noise) return;
  bed ||= bedChain(ac);
  const now = ac.currentTime;
  // The creak follows how fast the tray twists; its pitch wanders slowly.
  wander += dt * (0.7 + Math.random());
  bed.creak.gain.setTargetAtTime(0.35 * clamp(Math.abs(twist.v) / 3), now, 0.04);
  bed.creakF.frequency.setTargetAtTime(700 + 350 * Math.sin(wander) + 150 * clamp(Math.abs(twist.T) / MAXT), now, 0.08);
  bed.hiss.gain.setTargetAtTime(0.06 * clamp(slideSum / Math.max(dt, 1e-3) / 20), now, 0.05);
}
// Refill: running water, then a sparse tinkle as the frost creeps in.
function pour() {
  const ac = kit.live();
  if (!ac || !kit.noise) return;
  const at = ac.currentTime + 0.01;
  burst(ac, at, { f: 1200, type: 'lowpass', q: 0.5, dur: 0.8, level: 0.25 });
  for (let i = 0; i < 7; i++) blip(ac, at + 0.6 + i * 0.07 + 0.05 * Math.random(), { f: 4000 + 3000 * Math.random(), dur: 0.05, level: 0.04, pan: Math.random() * 1.2 - 0.6 });
}

/* ---------- pointer ---------- */
// A press becomes a drag after 8 px, or a hold after 260 ms.
// A press on a loose cube grabs it; anywhere else, a sideways drag twists the tray.
// A tap on a cube flicks it; a tap elsewhere knocks the tray.
// A sideways drag of 30 % of the stage gives the full twist.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), grabPlane = new THREE.Plane(UP, -HALF), hitP = new THREE.Vector3();
let ptr: { id: number; x0: number; y0: number; mode: string; cube: Body | null } | null = null, holdTo = 0;
function aim(e: PointerEvent) {
  const r = stage.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
// The nearest loose cube under the pointer, by its bounding sphere.
function pick() {
  let best = null, bt = Infinity;
  for (const b of bodies) {
    if (b.scale < 1) continue;
    tX.subVectors(b.p, ray.ray.origin);
    const t = tX.dot(ray.ray.direction), d2 = tX.lengthSq() - t * t;
    if (d2 < 0.6 * 0.6 && t < bt) { bt = t; best = b; }
  }
  return best;
}
function down(e: PointerEvent) {
  if (ptr || e.button > 0) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  aim(e);
  const cube = dump.t > 0 || refill.t > 0 ? null : pick();
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, mode: 'press', cube };
  if (cube) { cube.held = true; cube.asleep = false; }
  holdTo = setTimeout(() => { if (ptr?.mode === 'press') ptr.mode = 'hold'; }, 260);
  dragging = true;
  live();
}
function move(e: PointerEvent) {
  if (!ptr || e.pointerId !== ptr.id) return;
  if (ptr.mode !== 'drag' && Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) > 8) {
    clearTimeout(holdTo);
    ptr.mode = 'drag';
  }
  if (ptr.mode === 'drag') {
    if (ptr.cube) {
      // The cube chases the pointer across the table; its speed is the flick.
      aim(e);
      if (ray.ray.intersectPlane(grabPlane, hitP)) {
        const b = ptr.cube;
        b.v.set((hitP.x - b.p.x) * 14, b.v.y, (hitP.z - b.p.z) * 14).clampLength(0, VMAX);
      }
    } else if (dump.t <= 0) twist.target = clamp((e.clientX - ptr.x0) / (size.w * 0.3), -1, 1) * MAXT;
  }
  live();
}
function up(e?: PointerEvent) {
  if (!ptr || (e && e.pointerId !== ptr.id)) return;
  clearTimeout(holdTo);
  const tap = ptr.mode === 'press' && e?.type === 'pointerup';
  const b = ptr.cube;
  ptr = null;
  dragging = false;
  if (b) {
    b.held = false;
    // A tap flicks the cube away from the camera's side of it, with a spin.
    if (tap) {
      tX.subVectors(b.p, camera.position).setY(0).normalize();
      b.v.addScaledVector(tX, 4).setY(2);
      if (!reduced()) b.w.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(10);
    }
  } else {
    // The tray springs back flat.
    twist.target = 0;
    if (tap) knock();
  }
  live();
}
// A knock sets the tray rocking about its long axis.
function knock(k = 1) {
  twist.v += (rnd() < 0.5 ? -1 : 1) * 2.2 * k;
  live();
}
act.dump = () => {
  if (dump.t > 0 || refill.t > 0) return;
  twist.target = twist.T = twist.v = 0;
  if (reduced()) {
    // Reduced motion: the cubes appear on the table, no flip.
    trayGroup.updateMatrixWorld();
    for (const c of cells) {
      if (!c.full) continue;
      cellMatrix(c, M).decompose(V, Q, S);
      c.full = false;
      c.look.frostAt = time;
      const b = makeBody(V.clone().add(new THREE.Vector3(0, 0, W).transformDirection(trayGroup.matrixWorld).multiplyScalar(W)), Q.clone(), undefined, undefined, c.look);
      bodies.push(b);
    }
  } else dump.t = 1e-4;
  // Cubes in front of the tray slide clear of its swing.
  trayGroup.updateMatrixWorld();
  const fwd = new THREE.Vector3(0, 0, 1).transformDirection(trayGroup.matrixWorld);
  bodies.forEach(b => { b.asleep = false; b.v.addScaledVector(fwd, 3); });
  live();
};
act.refill = () => {
  if (dump.t > 0 || refill.t > 0) return;
  refill.t = reduced() ? 0.999 : 1e-4;
  pour();
  live();
};
act.reset = () => { twist.T = twist.v = twist.target = 0; dump.t = refill.t = 0; trayFlip.rotation.x = 0; build(true); draw(); live(); };

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
let ready = false;
resize();
renderer.compileAsync(scene, camera).then(() => {
  draw();
  canvas.classList.add('on');
  ready = true;
  mark('first-frame');
}, () => { canvas.classList.add('on'); ready = true; mark('first-frame'); });

canvas.addEventListener('pointerdown', down);
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('lostpointercapture', up);

new ResizeObserver(() => { resize(); if (ready) draw(); }).observe(stage);
onQuality(() => { rung = 0; runFor = slowFor = 0; applyRung(); resize(); if (ready) draw(); });
onReducedChange(() => { if (ready) draw(); });
// A hidden tab stops the loop.
whenVisible(stage, v => {
  visible = v;
  if (!v) { cancelAnimationFrame(raf); raf = 0; kit.rest(() => true); return; }
  wake();
});
