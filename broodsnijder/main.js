// Broodsnijmachine: lay a loaf in, pull the lever, bag the slices.
// three.js 0.170: lit enamel and steel, a loaf built as slices, crumbs.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { initPage, whenVisible, pageReady, stage as mark, pixelRatio, onQuality, linFit, reduced, onReducedChange } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { makeLoaf, SLICES, T, LOAF_H } from './loaf.js';
mark('libs');

const ID = 'broodsnijder';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const qs = new URLSearchParams(location.search);
const lin = (L, C, h) => linFit(L, C, h);
const col = (L, C, h) => new THREE.Color().setRGB(...linFit(L, C, h));
const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = v => v * v * (3 - 2 * v);
const io = v => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const out = v => 1 - Math.pow(1 - v, 3);
const inn = v => v * v * v;

/* ---------- layout ---------- */
// The top of the body: the cradle, the chute and the bag shelf.
const TOP = 0.262;
const REST = new THREE.Vector3(-0.05, 0, 0.98);
// The loaf centre travels this far through the blades.
const Z0 = -0.22, TRAVEL = 0.44;
const BAG_X = -0.98, BAG_Z = 0.25;
const LEVER = { rest: -0.6, full: 1.25, len: 0.52 };
const CAM = { az: 30, el: 22, dist: 3.9, fov: 30 };

/* ---------- state ---------- */
// mode: rest, placing, loaded, cut, fanned, bagging.
const S = { mode: 'rest', a: 0, p: 0, fan: 0, pinch: 0, clip: 0, bagX: 0, bagY: 0, buzz: 0, phase: 0, auto: false, loafOn: 1 };
let frozen = reduced();
let epoch = 0;

/* ---------- bar ---------- */
const ui = initPage({ id: ID, silent: true, bar: {
  actions: [{ verb: 'next', label: 'Next', key: 'Space', onPress: () => next() }],
  quality: true,
  reset: () => reset(),
  dev: [
    { id: 'az', label: 'Camera turn', type: 'slider', min: -80, max: 80, step: 1, value: CAM.az, group: 'Camera', onInput: v => { CAM.az = v; aim(); } },
    { id: 'el', label: 'Camera height', type: 'slider', min: 2, max: 70, step: 1, value: CAM.el, onInput: v => { CAM.el = v; aim(); } },
    { id: 'dist', label: 'Camera distance', type: 'slider', min: 1.5, max: 8, step: 0.05, value: CAM.dist, onInput: v => { CAM.dist = v; aim(); } },
    { id: 'fov', label: 'Lens', type: 'slider', min: 15, max: 60, step: 1, value: CAM.fov, onInput: v => { CAM.fov = v; aim(); } },
  ],
  keys: [['drag', 'loaf in'], ['pull', 'slice'], ['tap', 'bag'], ['space', 'next']],
  help: [
    ['drag', 'Drag the loaf into the cradle behind the blades'],
    ['pull', 'Drag the lever down; the cut follows your hand'],
    ['tap', 'Tap the slices to push them into the bag'],
    ['space', 'Space does the next step'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });

/* ---------- three ---------- */
let renderer = null, scene = null, camera = null;
let loaf = null, bankA = null, bankB = null, pusher = null, lever = null, knobHit = null;
let bag = null, bagGeo = null, clip = null, crumbs = null;
const target = new THREE.Vector3(-0.42, 0.3, 0.12);

function part(geo, mat, x, y, z, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

function build() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); halt(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => wake());

  scene = new THREE.Scene();
  const ground = col(0.15, 0.015, 60);
  scene.background = ground;
  scene.fog = new THREE.Fog(ground, 4.5, 9);
  // A plain room gives the steel something to mirror.
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pm.dispose();
  camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 30);

  // One warm shop lamp from the upper right, and a dim cool fill.
  const key = new THREE.DirectionalLight(col(0.93, 0.07, 75), 3.1);
  key.position.set(1.5, 3.8, 2.9);
  key.target.position.set(-0.4, 0.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 9 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  scene.add(key, key.target, new THREE.HemisphereLight(col(0.75, 0.04, 250), col(0.3, 0.03, 60), 0.5));

  const enamel = new THREE.MeshStandardMaterial({ color: col(0.86, 0.035, 92), roughness: 0.32, metalness: 0.02 });
  const steel = new THREE.MeshStandardMaterial({ color: col(0.78, 0.008, 250), roughness: 0.28, metalness: 0.95 });
  const blade = new THREE.MeshStandardMaterial({ color: col(0.86, 0.006, 250), roughness: 0.16, metalness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: col(0.22, 0.01, 260), roughness: 0.5, metalness: 0.3 });
  const knobMat = new THREE.MeshStandardMaterial({ color: col(0.42, 0.16, 27), roughness: 0.18 });
  const wood = new THREE.MeshStandardMaterial({ color: col(0.3, 0.035, 62), roughness: 0.7 });

  const counter = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), wood);
  counter.rotation.x = -Math.PI / 2;
  counter.receiveShadow = true;
  scene.add(counter);

  const m = new THREE.Group();
  scene.add(m);
  // The body, on four dark feet.
  part(new RoundedBoxGeometry(1.06, 0.2, 1.0, 4, 0.04), enamel, 0, 0.15, 0, m);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(new THREE.CylinderGeometry(0.04, 0.045, 0.06, 16), dark, sx * 0.42, 0.03, sz * 0.4, m);
  // The steel deck: the cradle behind the blades, the chute in front.
  part(new THREE.BoxGeometry(0.98, 0.012, 0.94), steel, 0, TOP - 0.006, 0, m);
  for (const sx of [-1, 1]) part(new THREE.BoxGeometry(0.014, 0.1, 0.44), steel, sx * 0.345, TOP + 0.05, -0.25, m);
  part(new THREE.BoxGeometry(0.98, 0.03, 0.012), steel, 0, TOP + 0.012, 0.47, m);
  // The blade frame: two posts and a top bar.
  for (const sx of [-1, 1]) part(new RoundedBoxGeometry(0.07, 0.62, 0.1, 3, 0.02), enamel, sx * 0.43, TOP + 0.31, 0, m);
  part(new RoundedBoxGeometry(0.93, 0.08, 0.11, 3, 0.02), enamel, 0, TOP + 0.62, 0, m);
  // Two blade banks that move against each other.
  bankA = new THREE.Group(); bankB = new THREE.Group();
  m.add(bankA, bankB);
  const bladeGeo = new THREE.BoxGeometry(0.004, 0.6, 0.022);
  for (let i = 0; i < SLICES - 1; i++) part(bladeGeo, blade, (i - (SLICES - 2) / 2) * T, TOP + 0.3, 0, i % 2 ? bankA : bankB);
  // The pusher: a comb, so its fingers pass between the blades.
  pusher = new THREE.Group();
  m.add(pusher);
  part(new THREE.BoxGeometry(0.62, 0.17, 0.02), enamel, 0, TOP + 0.095, -0.11, pusher);
  const finger = new THREE.BoxGeometry(T - 0.012, 0.15, 0.1);
  for (let i = 0; i < SLICES; i++) part(finger, steel, (i - (SLICES - 1) / 2) * T, TOP + 0.09, -0.05, pusher);
  // The lever: a steel arm on a boss, with a red knob.
  const boss = part(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 24), dark, 0.55, 0.2, -0.1, m);
  boss.rotation.z = Math.PI / 2;
  lever = new THREE.Group();
  lever.position.set(0.6, 0.2, -0.1);
  m.add(lever);
  part(new THREE.CylinderGeometry(0.014, 0.018, LEVER.len, 12), steel, 0, LEVER.len / 2, 0, lever);
  part(new THREE.SphereGeometry(0.055, 24, 16), knobMat, 0, LEVER.len, 0, lever);
  // A wide unseen ball makes the knob easy to grab.
  knobHit = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  knobHit.position.y = LEVER.len - 0.03;
  lever.add(knobHit);
  // The bag shelf, on a bracket at the left.
  part(new THREE.BoxGeometry(1.02, 0.012, 0.44), steel, -1.02, TOP - 0.006, BAG_Z, m);
  part(new THREE.BoxGeometry(1.02, 0.03, 0.012), steel, -1.02, TOP + 0.012, BAG_Z + 0.22, m);
  part(new THREE.BoxGeometry(0.05, 0.05, 0.4), enamel, -1.2, TOP - 0.04, BAG_Z, m);
  part(new THREE.CylinderGeometry(0.022, 0.022, TOP - 0.04, 12), enamel, -1.2, (TOP - 0.04) / 2, BAG_Z, m);
  part(new THREE.CylinderGeometry(0.09, 0.1, 0.02, 20), dark, -1.2, 0.01, BAG_Z, m);

  loaf = makeLoaf(lin);
  scene.add(loaf.group);

  // The paper bag: three rings of four corners, open at +x.
  bagGeo = new THREE.BufferGeometry();
  bagGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
  const idx = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
    const a = r * 4 + k, b = r * 4 + (k + 1) % 4;
    idx.push(a, b, b + 4, a, b + 4, a + 4);
  }
  idx.push(0, 2, 1, 0, 3, 2);
  bagGeo.setIndex(idx);
  // Kraft paper outside; the inside is in shade.
  const paper = new THREE.MeshStandardMaterial({ color: col(0.7, 0.085, 72), roughness: 0.95, side: THREE.BackSide, flatShading: true });
  const inside = new THREE.MeshStandardMaterial({ color: col(0.42, 0.06, 68), roughness: 1, side: THREE.FrontSide, flatShading: true });
  bag = new THREE.Group();
  const bagMesh = new THREE.Mesh(bagGeo, paper), bagIn = new THREE.Mesh(bagGeo, inside);
  bagMesh.castShadow = bagMesh.receiveShadow = bagIn.receiveShadow = true;
  bag.add(bagMesh, bagIn);
  clip = part(new RoundedBoxGeometry(0.014, 0.075, 0.085, 2, 0.006), new THREE.MeshStandardMaterial({ color: col(0.62, 0.13, 245), roughness: 0.35 }), 0.485, 0.105, 0, bag);
  scene.add(bag);
  shapeBag();

  // Crumbs: one instanced mesh of small chips.
  const N = 180;
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), N);
  im.castShadow = true;
  im.frustumCulled = false;
  crumbs = { im, n: N, head: 0, air: 0, sweep: 1, p: new Float32Array(N * 3), v: new Float32Array(N * 3), s: new Float32Array(N), on: new Uint8Array(N), spin: new Float32Array(N) };
  const pale = col(0.9, 0.05, 86), brown = col(0.55, 0.12, 60), c = new THREE.Color();
  for (let i = 0; i < N; i++) im.setColorAt(i, c.copy(pale).lerp(brown, Math.random() < 0.3 ? 1 : Math.random() * 0.25));
  scene.add(im);
  writeCrumbs();
}

// The mouth folds down as the bag closes.
function shapeBag() {
  const pos = bagGeo.attributes.position, k = S.pinch;
  // The top is narrower than the base, as a filled bag sits.
  const ring = (r, x, hz, h) => {
    pos.setXYZ(r * 4, x, 0.002, hz);
    pos.setXYZ(r * 4 + 1, x, 0.002, -hz);
    pos.setXYZ(r * 4 + 2, x, h, -hz * 0.9);
    pos.setXYZ(r * 4 + 3, x, h, hz * 0.9);
  };
  ring(0, -0.43, 0.178, 0.275);
  ring(1, 0.33, 0.178 - 0.01 * k, 0.275 - 0.012 * k);
  ring(2, 0.5, 0.178 - 0.12 * k, 0.275 - 0.16 * k);
  pos.needsUpdate = true;
  bagGeo.computeVertexNormals();
  bagGeo.computeBoundingSphere();
}

/* ---------- camera ---------- */
let W = 1, H = 1;
function aim() {
  if (!camera) return;
  // A narrow stage pulls the camera back so the bag shelf stays in view.
  const fit = Math.max(1, 1.5 / camera.aspect);
  const az = CAM.az * Math.PI / 180, el = CAM.el * Math.PI / 180, d = CAM.dist * fit;
  camera.fov = CAM.fov;
  camera.position.set(target.x + d * Math.sin(az) * Math.cos(el), target.y + d * Math.sin(el), target.z + d * Math.cos(az) * Math.cos(el));
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  wake();
}
function resize() {
  if (!renderer) return;
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(W, H));
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  aim();
}

/* ---------- tweens ---------- */
const tweens = [];
// A tween runs on the frame clock, so a hidden page holds it.
function tween(dur, fn, ease = io) {
  return new Promise(done => { tweens.push({ t: 0, dur, fn, ease, done }); wake(); });
}
function dropTweens() {
  const old = tweens.splice(0);
  old.forEach(t => t.done());
}

/* ---------- crumbs ---------- */
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
function writeCrumbs() {
  const c = crumbs;
  for (let i = 0; i < c.n; i++) {
    const s = c.on[i] ? c.s[i] * c.sweep : 0;
    E.set(c.spin[i], c.spin[i] * 1.7, 0);
    M4.compose(V.set(c.p[i * 3], c.p[i * 3 + 1], c.p[i * 3 + 2]), Q.setFromEuler(E), SC.set(s, s * 0.6, s));
    c.im.setMatrixAt(i, M4);
  }
  c.im.instanceMatrix.needsUpdate = true;
}
function spawnCrumb() {
  const c = crumbs, i = c.head;
  c.head = (c.head + 1) % c.n;
  if (c.on[i] === 1) c.air--;
  c.on[i] = 1; c.air++;
  c.s[i] = 0.0035 + Math.random() * 0.006;
  c.spin[i] = Math.random() * 6;
  c.p.set([(Math.random() - 0.5) * SLICES * T, TOP + 0.02 + Math.random() * LOAF_H * 0.9, 0.01 + Math.random() * 0.02], i * 3);
  c.v.set([(Math.random() - 0.5) * 0.25, 0.2 + Math.random() * 0.5, 0.15 + Math.random() * 0.55], i * 3);
}
function stepCrumbs(dt) {
  const c = crumbs;
  if (!c.air) return;
  for (let i = 0; i < c.n; i++) {
    if (c.on[i] !== 1) continue;
    const k = i * 3;
    c.v[k + 1] -= 6.5 * dt;
    c.p[k] += c.v[k] * dt; c.p[k + 1] += c.v[k + 1] * dt; c.p[k + 2] += c.v[k + 2] * dt;
    c.spin[i] += dt * 9;
    // A crumb lands on the chute, or on the counter past its lip.
    const floor = (Math.abs(c.p[k]) < 0.49 && c.p[k + 2] < 0.46 ? TOP : 0) + c.s[i] * 0.5;
    if (c.p[k + 1] <= floor) { c.p[k + 1] = floor; c.on[i] = 2; c.air--; }
  }
}
function clearCrumbs() { crumbs.on.fill(0); crumbs.air = 0; crumbs.sweep = 1; }

/* ---------- pose ---------- */
function place() {
  lever.rotation.x = LEVER.rest + (LEVER.full - LEVER.rest) * S.a;
  pusher.position.z = Z0 - 0.14 + TRAVEL * S.a;
  const amp = (frozen ? 0.003 : 0.016) * S.buzz, y = Math.sin(S.phase) * amp;
  bankA.position.y = y; bankB.position.y = -y;
  const g = loaf.group;
  if (S.mode === 'loaded') g.position.set(0, TOP + Math.abs(y) * 0.12, Z0 + TRAVEL * S.p);
  g.visible = S.loafOn > 0;
  // The fan runs along the row: each slice tips after the one before.
  for (let i = 0; i < SLICES; i++) {
    const s = loaf.slices[i], f = smooth(clamp01(S.fan * 1.7 - (1 - i / (SLICES - 1)) * 0.7));
    // The tops tip away from the lever, so the cut faces show.
    const lean = 0.66 * f;
    s.position.x = s.userData.x0 * (1 + 0.18 * f) + 0.13 * f;
    s.position.y = T * 0.5 * Math.sin(lean);
    s.rotation.z = lean;
  }
  bag.position.set(BAG_X + S.bagX, TOP + S.bagY, BAG_Z);
  clip.scale.setScalar(Math.max(0.0001, S.clip));
  clip.visible = S.clip > 0.001;
}

/* ---------- steps ---------- */
function step(dt) {
  let lively = false;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i];
    t.t += dt / t.dur;
    t.fn(t.ease(clamp01(t.t)));
    if (t.t >= 1) { tweens.splice(i, 1); t.done(); }
    lively = true;
  }
  // A free lever springs back up.
  const a0 = step.a ?? S.a;
  if (!grab.lever && !S.auto && S.a > 0) {
    S.a += (0 - S.a) * Math.min(1, dt * 7);
    if (S.a < 0.002) S.a = 0;
    lively = true;
  }
  const v = dt > 0 ? (S.a - a0) / dt : 0;
  step.a = S.a;
  if (S.mode === 'loaded' && S.a > S.p) {
    const dp = S.a - S.p;
    S.p = S.a;
    // The loaf meets the blades for this part of the travel.
    if (S.p > 0.19 && S.p < 0.86) {
      step.owed = (step.owed || 0) + dp * (frozen ? 70 : 230);
      while (step.owed >= 1) { spawnCrumb(); step.owed--; }
    }
    // The loaf is clear of the blades here; the last part runs alone.
    if (S.p >= 0.9) fanOut();
  }
  const inLoaf = S.mode === 'loaded' && S.p > 0.19 && S.p < 0.86;
  const want = v > 0.02 ? Math.min(1, v * 1.4) * (inLoaf ? 1 : 0.4) : 0;
  S.buzz += (want - S.buzz) * Math.min(1, dt * (want > S.buzz ? 30 : 7));
  if (S.buzz < 0.004) S.buzz = 0;
  S.phase += dt * Math.PI * 2 * (frozen ? 6 : 13);
  stepCrumbs(dt);
  writeCrumbs();
  return lively || S.buzz > 0 || crumbs.air > 0 || !!grab.kind;
}

async function fanOut() {
  const ep = epoch;
  S.mode = 'cut';
  const g = loaf.group, z0 = g.position.z;
  g.position.set(0, TOP, z0);
  const z1 = Z0 + TRAVEL + 0.04;
  await tween(frozen ? 0.9 : 1.15, k => { S.fan = k; g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
  if (ep !== epoch) return;
  S.p = 1;
  S.mode = 'fanned';
  hover();
}

async function bagIt() {
  if (S.mode !== 'fanned') return;
  const ep = epoch;
  S.mode = 'bagging';
  hover();
  const g = loaf.group, from = g.position.clone();
  await tween(0.35, k => { S.fan = 1 - k; });
  if (ep !== epoch) return;
  await tween(0.8, k => { g.position.x = from.x + (BAG_X - 0.06 - from.x) * k; g.position.z = from.z + (BAG_Z - from.z) * k; });
  if (ep !== epoch) return;
  await tween(0.32, k => { S.pinch = k; shapeBag(); }, out);
  if (ep !== epoch) return;
  // The clip snaps on with a small overshoot; reduced motion drops it.
  await tween(0.22, k => { S.clip = frozen ? k : k * (1 + 0.35 * Math.sin(k * Math.PI)); }, out);
  if (ep !== epoch) return;
  // The closed bag hides the loaf.
  S.loafOn = 0;
  await tween(0.25, () => {});
  if (ep !== epoch) return;
  // The bag lifts off the shelf and leaves, as if carried.
  await tween(0.8, k => { S.bagY = 0.9 * k * k; S.bagX = -2.4 * k * k * k; crumbs.sweep = 1 - k; }, v => v);
  if (ep !== epoch) return;
  S.pinch = 0; S.clip = 0; S.p = 0; S.bagX = 0;
  clearCrumbs();
  shapeBag();
  // A new bag drops onto the shelf, then a fresh loaf slides in.
  await tween(0.5, k => { S.bagY = 1.6 * (1 - k); }, out);
  if (ep !== epoch) return;
  S.loafOn = 1;
  await tween(0.7, k => { g.position.set(REST.x + 3 * (1 - k), 0, REST.z); }, out);
  if (ep !== epoch) return;
  S.mode = 'rest';
  hover();
}

// The loaf hops from where it is into the cradle.
async function layIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group, from = g.position.clone(), to = new THREE.Vector3(0, TOP, Z0);
  // The hop clears the blade frame.
  const lift = Math.max(0, 1.05 - Math.max(from.y, to.y));
  await tween(frozen ? 0.6 : 0.5, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * lift * (from.z > 0 ? 1 : 0.2); });
  if (ep !== epoch) return;
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
async function goHome() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group, from = g.position.clone();
  await tween(0.4, k => { g.position.lerpVectors(from, REST, k); }, out);
  if (ep !== epoch) return;
  S.mode = 'rest';
  hover();
}
async function autoPull() {
  if (S.auto) return;
  const ep = epoch;
  S.auto = true;
  const a0 = S.a;
  await tween(1.5 * (1 - a0) + 0.1, k => { S.a = a0 + (1 - a0) * k; });
  if (ep === epoch) await tween(0.2, () => {});
  S.auto = false;
  wake();
}
// Space: the next step of the loop.
function next() {
  if (!started) return;
  if (S.mode === 'rest') layIn();
  else if (S.mode === 'loaded') autoPull();
  else if (S.mode === 'fanned') bagIt();
  wake();
}
function reset() {
  epoch++;
  dropTweens();
  endGrab();
  Object.assign(S, { mode: 'rest', a: 0, p: 0, fan: 0, pinch: 0, clip: 0, bagX: 0, bagY: 0, buzz: 0, auto: false, loafOn: 1 });
  step.a = 0;
  clearCrumbs();
  shapeBag();
  loaf.group.position.copy(REST);
  hover();
  wake();
}

/* ---------- pointer ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3();
// grab.kind: loaf, lever or tap.
const grab = { kind: '', lever: false, id: -1, x: 0, y: 0, moved: false, off: new THREE.Vector3(), t0: 0, a0: 0 };
const SLOP = 8;
function cast(e) {
  const r = stage.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function pick(e) {
  cast(e);
  if (ray.intersectObject(knobHit, false).length) return 'lever';
  if (S.loafOn && ray.intersectObject(loaf.group, true).length) return S.mode === 'rest' ? 'loaf' : S.mode === 'fanned' ? 'tap' : '';
  return '';
}
let lastMove = null;
function hover(e = lastMove) {
  if (!camera || !e || grab.kind) return;
  const k = pick(e);
  stage.classList.toggle('grab', k === 'loaf' || k === 'lever');
  stage.classList.toggle('tap', k === 'tap');
}
// The knob's arc on screen, as points; the pointer finds its nearest place.
const arc = [];
function readArc() {
  const r = stage.getBoundingClientRect(), p = new THREE.Vector3();
  lever.parent.updateMatrixWorld(true);
  arc.length = 0;
  for (let i = 0; i <= 24; i++) {
    const th = LEVER.rest + (LEVER.full - LEVER.rest) * (i / 24);
    p.set(0, Math.cos(th) * LEVER.len, Math.sin(th) * LEVER.len).add(lever.position).project(camera);
    arc.push([(p.x + 1) / 2 * r.width, (1 - p.y) / 2 * r.height]);
  }
}
function arcAt(e) {
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = 0, bd = Infinity;
  for (let i = 0; i < 24; i++) {
    const [ax, ay] = arc[i], [bx, by] = arc[i + 1], dx = bx - ax, dy = by - ay;
    const u = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    const d = (x - ax - dx * u) ** 2 + (y - ay - dy * u) ** 2;
    if (d < bd) { bd = d; best = (i + u) / 24; }
  }
  return best;
}
function endGrab() {
  grab.kind = ''; grab.lever = false; grab.id = -1;
  stage.classList.remove('drag');
}
stage.addEventListener('pointerdown', e => {
  if (!started || grab.kind || e.button > 0) return;
  if (e.target !== renderer.domElement) return;
  const k = pick(e);
  if (!k) return;
  grab.kind = k; grab.id = e.pointerId; grab.x = e.clientX; grab.y = e.clientY; grab.moved = false;
  renderer.domElement.setPointerCapture(e.pointerId);
  if (k === 'lever') {
    grab.lever = true;
    readArc();
    grab.t0 = arcAt(e); grab.a0 = S.a;
    stage.classList.add('drag');
  } else if (k === 'loaf') {
    // The loaf moves on a plane that faces the camera.
    const at = ray.intersectObject(loaf.group, true)[0].point;
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V).clone(), at);
    grab.off.copy(loaf.group.position).sub(at);
  }
  wake();
});
stage.addEventListener('pointermove', e => {
  lastMove = e;
  if (!grab.kind) { if (started && e.pointerType === 'mouse') hover(e); return; }
  if (e.pointerId !== grab.id) return;
  if (!grab.moved && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < SLOP && grab.kind !== 'lever') return;
  grab.moved = true;
  if (grab.kind === 'lever') {
    if (!S.auto) S.a = clamp01(grab.a0 + arcAt(e) - grab.t0);
  } else if (grab.kind === 'loaf') {
    stage.classList.add('drag');
    cast(e);
    if (ray.ray.intersectPlane(plane, hit)) {
      loaf.group.position.copy(hit).add(grab.off);
      loaf.group.position.y = Math.max(0, loaf.group.position.y);
    }
  }
  wake();
});
// The loaf drops in when it is let go near the cradle, on screen.
function nearCradle() {
  const a = V.set(0, TOP + 0.12, Z0).project(camera).clone();
  const b = hit.copy(loaf.group.position).setY(loaf.group.position.y + 0.12).project(camera);
  return Math.hypot((a.x - b.x) * W, (a.y - b.y) * H) / 2 < Math.max(70, Math.min(W, H) * 0.2);
}
function release(e, cancel) {
  if (!grab.kind || (e && e.pointerId !== grab.id)) return;
  const k = grab.kind, moved = grab.moved;
  endGrab();
  if (k === 'loaf' && S.mode === 'rest') {
    if (!cancel && moved && nearCradle()) layIn();
    else if (moved) goHome();
  } else if (k === 'tap' && !cancel && !moved) bagIt();
  if (e) hover(e);
  wake();
}
stage.addEventListener('pointerup', e => release(e, false));
stage.addEventListener('pointercancel', e => release(e, true));
stage.addEventListener('lostpointercapture', e => release(e, true));

/* ---------- frame loop ---------- */
let raf = 0, last = 0, visible = true, started = false;
function render() { renderer.render(scene, camera); }
function frame(now) {
  raf = 0;
  if (!visible || !renderer) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  let again = false;
  try {
    again = step(dt);
    place();
    render();
  } finally {
    // The loop stops when nothing moves.
    if (again) raf = requestAnimationFrame(frame);
  }
}
function wake() {
  if (raf || !visible || !renderer || !started) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { release(null, true); halt(); }
});
onReducedChange(on => { frozen = on; wake(); });
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
// ?qa: run(sec) steps the toy by hand, for a pane that throttles frames.
const run = sec => { for (let i = 0; i < sec * 60; i++) step(1 / 60); place(); render(); };
if (qs.has('qa')) globalThis.__slicer = { S, next, reset, run, get started() { return started; }, get raf() { return raf; }, get tweens() { return tweens.length; }, cam: () => camera, loaf: () => loaf, lever: () => lever };

mark('build');
try {
  build();
  loaf.group.position.copy(REST);
  resize();
  place();
  render();
  await renderer.compileAsync(scene, camera);
  render();
  renderer.domElement.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  wake();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
