// Night catapult, step 1: the blockout.
// The carrier model, a grey jet on the bow catapult, Jet hover's exhaust, a flat sea.
// Ship space: metres, the flight deck at y 0, the bow toward +x, starboard toward +z.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { initPage, whenVisible, pageReady, stage as mark, reduced, onReducedChange } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { detail } from '../../shared/detail.js';
import { createFire } from '../gas.js';
import { makePlumes, makePost } from '../fx.js';
import { curl, loadModel } from '../load.js';
mark('libs');

const ID = 'catapult';
const stage = document.getElementById('stage')!;
const fail = stage.querySelector<HTMLElement>('.fail')!;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
let frozen = reduced();

/* ---------- the ship ---------- */
// The model is 477 units long; the real ship is 342 m.
const MODEL_K = 342 / 477;
// The model's flight deck lies at y 44.5 in its own units.
const MODEL_DECK = 44.5;
// The deck stands about 17.6 m over the sea.
const WATER_Y = -17.6;
// The bow catapult: its track runs along z CAT_Z to the bow edge.
// x0 is the jet's reference point at the start of the stroke.
const CAT = { z: 1.5, x0: 80, bow: 166 };

/* ---------- the camera ---------- */
// The eye stands on the deck aft of abeam, on the island side.
// The shot runs left to right across the frame, toward the bow.
// Dev rows move it; the values do not persist yet.
const CAM = { x: 62, y: 2.2, z: 18, lx: 82, ly: 2.4, lz: 0, fov: 55 };

/* ---------- the engine and the launch ---------- */
// phase: wait on the catapult, then the shot, then the gap before the next jet.
type Phase = 'wait' | 'shot' | 'gap';
const IDLE = 0.35;
const eng = { rpm: IDLE, hand: false, key: false };
const jet = { phase: 'wait' as Phase, x: 0, v: 0, y: 0, pitch: 0, t: 0 };
// The catapult pulls at about 3 g over its stroke.
const CAT_A = 30;
// The jet's nozzles sit 8.4 m aft of its reference point.
const NOZ_DX = -8.4, NOZ_Y = 1.9, NOZ_DZ = 0.62;

/* ---------- the exhaust recipe ---------- */
// Jet hover's flight values (2026-12-06): Tom's jet defaults, a long clean flame.
const tune = {
  xLen: 9, xR: 0.66, xSpread: 0.15, xFeather: 1, xSpeed: 6, xRibW: 0.16, xRibbon: 0.5, xDia: 5, xTurb: 0.5, xBright: 1, exHeat: 1,
  xSoot: 0.25, sDark: 0.4, sLife: 4.2, xSSpeed: 1.45, sGlow: 4.3,
  heatK: 5.65, bendK: 2.75, capK: 20, heatBlur: 0.9, shimSize: 0.1, hSpeed: 1, hFlow: 1, flute: 3.2, fluteW: 1, fluteLen: 0.65,
  gasBlur: 1, gasK: 1, occK: 1, bloom: 1, grain: 1, expo: 1,
};

/* ---------- the page ---------- */
const ui = initPage({ id: ID, bar: {
  actions: [
    { verb: 'launch', label: 'Run up', key: 'Space', hold: true, onDown: () => keyHold(true), onUp: () => keyHold(false) },
  ],
  quality: true,
  reset: () => { nextJet(); touch(); },
  keys: [['hold', 'run up'], ['let go', 'launch']],
  help: [
    ['hold', 'Hold to run the engines up to full afterburner'],
    ['let go', 'Let go at full power and the catapult fires'],
    ['space', 'Hold Space to do the same'],
  ],
  dev: [
    camRow('x', 'Eye along the deck (m)', -60, 160, 0.5),
    camRow('z', 'Eye across the deck (m)', -40, 40, 0.5),
    camRow('y', 'Eye height (m)', 0.5, 60, 0.1),
    camRow('lx', 'Look at, along (m)', 0, 400, 1),
    camRow('ly', 'Look at, height (m)', -20, 40, 0.1),
    camRow('lz', 'Look at, across (m)', -40, 40, 0.5),
    camRow('fov', 'Lens (deg)', 8, 70, 0.5),
  ],
} });
function camRow(id: keyof typeof CAM, label: string, min: number, max: number, step: number) {
  return { id: `cam-${id}`, label, type: 'slider' as const, min, max, step, value: CAM[id], group: 'Camera',
    onInput: (v: number) => { CAM[id] = v; frame3(); touch(); } };
}
const introDone = playIntro({ ready: pageReady() });

/* ---------- three ---------- */
// The renderer's private loop: this page owns every frame.
type Anim = { stop(): void; nodes: { nodeFrame: { update(): void } } };
type Fire = ReturnType<typeof createFire>;
// The JSDoc in gas.js lists Fire's uniforms only, not Jet hover's additions.
// This view types every uniform that the toy sets.
type UN = { value: number };
type U2 = { value: THREE.Vector2 };
type U3 = { value: THREE.Vector3 };
type U4 = { value: THREE.Vector4 };
type UC = { value: THREE.Color };
type GasNum = 'emitTemperature' | 'emitDensity' | 'emitGain' | 'roundFade' | 'buoyancy' | 'weight' | 'freeJet' | 'entrain'
  | 'turbulence' | 'turbFrequency' | 'vorticity' | 'velDamping' | 'skyShadow' | 'sunStep' | 'tMax' | 'intensity' | 'glowSpread'
  | 'glowGain' | 'glowAge' | 'shadowAbsorption' | 'shadowAmbient' | 'asymmetry' | 'heatGain' | 'shimSize' | 'shimSpeed'
  | 'shimFlow' | 'flute' | 'fluteW' | 'fluteLen' | 'dissipation' | 'occFloor' | 'occMin' | 'occGain' | 'tailSoot' | 'jetSpread'
  | 'cooling' | 'coreHeat' | 'coreSoot' | 'time' | 'emitCount';
type GasU = Record<GasNum, UN> & {
  feed: U2; sootWin: U2; sootR: U2;
  jetP: U3[]; jetA: U4[]; jetK: U4[]; origin: U3; wind: U3; lightPos: U3; sunDir: U3; dia: U3;
  startColor: UC; midColor: UC; endColor: UC; ambient: UC; smokeTint: UC; sunAlbedo: UC; sunCol: UC;
};
type Vol = { mesh: THREE.Object3D, heatMesh: THREE.Object3D };
type VolumeFn = (o: { steps: number, lift: number, sceneZ: unknown, flowHaze: boolean }) => Vol;
type Post = ReturnType<typeof makePost>;
type Plume = ReturnType<typeof makePlumes>[number];
let renderer: THREE.WebGPURenderer;
let anim: Anim;
let post: Post;
let gasF: Fire;
let gu: GasU;
let volF: Vol;
// The catapult steam: a second gas, low and long, along the track.
let steam: Fire;
let su: GasU;
let P: Plume[] = [];
let ready = false;
let cssW = 1, cssH = 1;
const scene = new THREE.Scene();
const volScene = new THREE.Scene(), heatScene = new THREE.Scene(), planeScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CAM.fov, 1.6, 0.5, 30000);
const D = detail({ maxDpr: 1.5, budget: 2.2e6, steps: 3, settle: 2, onChange: () => resize(true) });

// The world outside the ship: the sea and the moon.
// It takes the inverse of the ship's motion, so the eye rides the ship.
const world = new THREE.Group();
const jetGrp = new THREE.Group();
const jbd = box(0.3, 4.2, 11, grey(0x4a4d52));
const nozzleLamps: THREE.PointLight[] = [];
const volLamps: THREE.PointLight[] = [];
// The exhaust box: 16 m aft of the nozzles, 5 m tall, its floor on the deck.
const FBOX: [number, number, number] = [16, 5, 6];
const FCENTER: [number, number, number] = [0, FBOX[1] / 2, 0];
// The steam box: from aft of the eye to past the shuttle's run in view.
const SBOX: [number, number, number] = [84, 9, 10];
const S_AFT = 56;
// Steam points: three rows along the slot, every 0.25 m.
const S_STEP = 0.25, S_ROWS = 3;
let steamPts = 0;
// The relative wind over the deck blows from the bow.
const DECK_WIND = -5;

function grey(c: number, rough = 0.8) {
  return new THREE.MeshStandardNodeMaterial({ color: c, roughness: rough, metalness: 0.2 });
}
function box(w: number, h: number, d: number, m: THREE.Material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
}

// A grey stand-in jet: fuselage, wings, two canted fins, two nozzles.
function buildJet() {
  const body = grey(0x5a5f66), dark = grey(0x2a2c30, 0.5);
  const fus = box(16.5, 1.7, 1.9, body); fus.position.set(0, 2.2, 0);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.2, 12), body);
  nose.rotation.z = -Math.PI / 2; nose.position.set(9.8, 2.2, 0);
  const canopy = box(3, 0.7, 1, dark); canopy.position.set(5.5, 3.25, 0);
  const wing = box(5, 0.25, 12.4, body); wing.position.set(-1.5, 2.0, 0);
  const tail = box(2.6, 0.2, 6.4, body); tail.position.set(-6.8, 2.2, 0);
  jetGrp.add(fus, nose, canopy, wing, tail);
  for (const s of [-1, 1]) {
    const fin = box(2.8, 2.6, 0.2, body); fin.position.set(-6.2, 3.9, s * 1.1); fin.rotation.x = s * 0.35;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 1.4, 16, 1, true), dark);
    noz.rotation.z = Math.PI / 2; noz.position.set(NOZ_DX + 0.7, NOZ_Y, s * NOZ_DZ);
    const gear = box(0.3, 1.4, 0.3, dark); gear.position.set(s > 0 ? 6.5 : -1.5, 0.7, s > 0 ? 0 : 2);
    const gear2 = box(0.3, 1.4, 0.3, dark); gear2.position.set(-1.5, 0.7, -2);
    jetGrp.add(fin, noz, gear, gear2);
  }
  jetGrp.position.set(CAT.x0, 0, CAT.z);
  scene.add(jetGrp);
}

// The blast deflector: a grey panel aft of the nozzles, raised at 50 degrees.
function buildDeflector() {
  jbd.position.set(CAT.x0 + NOZ_DX - 7, 1.6, CAT.z);
  jbd.rotation.z = -0.7;
  scene.add(jbd);
}

// A flat sea and a dark sky; the moon gives a cool key from the port bow.
function buildWorld() {
  scene.background = new THREE.Color(0x05070c);
  scene.fog = new THREE.FogExp2(0x070a10, 0.00022);
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(40000, 40000),
    new THREE.MeshStandardNodeMaterial({ color: 0x03060a, roughness: 0.22, metalness: 0 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = WATER_Y;
  world.add(sea);
  const moon = new THREE.DirectionalLight(0x9fb4d8, 0.35);
  moon.position.set(800, 600, -500);
  world.add(moon, moon.target);
  scene.add(world);
  scene.add(new THREE.HemisphereLight(0x1a2436, 0x020304, 0.25));
  // Deck floodlights from the island, warm, aimed at the bow catapults.
  for (const [x, z, tx] of [[62, 30, 80], [110, 30, 135]] as const) {
    const s = new THREE.SpotLight(0xffc88a, 2500, 160, 0.55, 0.7, 2);
    s.position.set(x, 18, z);
    s.target.position.set(tx, 0, CAT.z);
    scene.add(s, s.target);
  }
}

async function setup() {
  if (!navigator.gpu) throw new Error('no WebGPU');
  renderer = new THREE.WebGPURenderer({ antialias: false });
  await renderer.init();
  const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean };
  // WebGPURenderer can fall back to WebGL 2; the gas needs WebGPU.
  if (!backend.isWebGPUBackend) throw new Error('no WebGPU backend');
  anim = (renderer as unknown as { _animation: Anim })._animation;
  anim.stop();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);

  buildWorld();
  buildJet();
  buildDeflector();
  const ship = await loadModel(new URL('./carrier.glb', location.href).href);
  ship.scale.setScalar(MODEL_K);
  ship.position.y = -MODEL_DECK * MODEL_K;
  scene.add(ship);

  // Two drawn plumes, the first exhaust from Jet hover.
  P = makePlumes(2);
  for (const p of P) scene.add(p.mesh);
  post = makePost({ renderer, scene, camera, volScene, heatScene, planeScene });

  // The exhaust: Jet hover's fine gas in flight trim, fed at the nozzles.
  const cell = Math.max(0.08, Math.cbrt(FBOX[0] * FBOX[1] * FBOX[2] / 420000));
  gasF = createFire({ THREE, TSL, curl, renderer, grid: [Math.round(FBOX[0] / cell), Math.round(FBOX[1] / cell), Math.round(FBOX[2] / cell)], size: FBOX, center: FCENTER, pressure: 8, emitMax: 1 });
  gu = gasF.u as unknown as GasU;
  const f = gu;
  f.emitTemperature.value = 0; f.emitDensity.value = 0; f.emitGain.value = 0;
  f.feed.value.set(0, 0);
  f.sootWin.value.set(0.05, 0.9); f.sootR.value.set(0.3, 0.85);
  // The flame fades in a round column, so no box wall shows.
  f.roundFade.value = 1;
  f.buoyancy.value = 0.15; f.weight.value = 0.05;
  f.freeJet.value = 1; f.entrain.value = 0.6;
  f.turbFrequency.value = 10.0;
  f.velDamping.value = 0.25;
  f.skyShadow.value = 1.2;
  f.sunStep.value = 0.3;
  f.tMax.value = 1.2;
  f.glowAge.value = 0.5;
  f.startColor.value.setRGB(1.0, 0.86, 0.62); f.midColor.value.setRGB(1.0, 0.42, 0.1); f.endColor.value.setRGB(0.22, 0.05, 0.05);
  f.ambient.value.setRGB(0.02, 0.026, 0.045);
  f.shadowAbsorption.value = 2.2; f.shadowAmbient.value = 0.15; f.asymmetry.value = 0.35;
  // Park the unused jet slots under the deck.
  for (const i of [2, 3]) { f.jetP[i].value.set(0, -100, 0); f.jetK[i].value.set(0, 0, 0, 0.4); }
  volF = (gasF.volume as unknown as VolumeFn)({ steps: 56, lift: 0, sceneZ: post.sceneZ, flowHaze: true });
  volScene.add(volF.mesh);
  heatScene.add(volF.heatMesh);
  // The volume model runs only with a light in the scene.
  heatScene.add(new THREE.PointLight(0x000000, 0, 1, 2));
  for (let i = 0; i < 2; i++) {
    const l = new THREE.PointLight(0xff7a30, 0, 40, 2); scene.add(l); nozzleLamps.push(l);
    const v = new THREE.PointLight(0xff7a30, 0, 40, 2); volScene.add(v); volLamps.push(v);
  }
  // The steam: the same gas, cold and white, fed from points along the slot.
  // About 285,000 cells of 0.3 m.
  steam = createFire({ THREE, TSL, curl, renderer, grid: [280, 30, 34], size: SBOX, center: [0, SBOX[1] / 2, 0], pressure: 6, emitMax: 1200 });
  su = steam.u as unknown as GasU;
  su.origin.value.set(S_AFT + SBOX[0] / 2, 0, CAT.z);
  for (let i = 0; i < 4; i++) { su.jetP[i].value.set(0, -100, 0); su.jetK[i].value.set(0, 0, 0, 0.4); }
  // Steam does not glow; it only scatters the lamps and the moon.
  su.intensity.value = 0; su.glowGain.value = 0;
  su.emitTemperature.value = 1.2; su.emitDensity.value = 120;
  su.buoyancy.value = 0.8; su.weight.value = 0;
  su.turbulence.value = 5; su.turbFrequency.value = 6; su.vorticity.value = 8;
  // The damping holds the wind's push to about 8 m/s, a cell a step.
  su.velDamping.value = 0.6; su.cooling.value = 0.8; su.dissipation.value = 0.6; su.tMax.value = 2;
  su.smokeTint.value.setRGB(0.86, 0.88, 0.9); su.sunAlbedo.value.setRGB(0.9, 0.9, 0.92);
  // Night sky and deck glow keep the steam pale grey far from the floods.
  su.ambient.value.setRGB(0.3, 0.31, 0.35);
  su.shadowAbsorption.value = 1.6; su.shadowAmbient.value = 0.25; su.asymmetry.value = 0.4; su.skyShadow.value = 1.2;
  su.heatGain.value = 0;
  su.sunDir.value.set(800, 600, -500).normalize(); su.sunCol.value.setRGB(0.3, 0.36, 0.5);
  su.wind.value.set(DECK_WIND, 0, 0);
  const pts: number[] = [];
  for (let x = S_AFT + 0.5; x < S_AFT + SBOX[0] - 0.5; x += S_STEP) for (let r = 0; r < S_ROWS; r++) pts.push(x, 0.15, CAT.z + (r - 1) * 0.18);
  steamPts = steam.setEmitters(pts);
  const sv = (steam.volume as unknown as VolumeFn)({ steps: 80, lift: 0, sceneZ: post.sceneZ, flowHaze: false });
  volScene.add(sv.mesh);
  heatScene.add(sv.heatMesh);
  sv.mesh.position.set(S_AFT + SBOX[0] / 2, SBOX[1] / 2, CAT.z);
  sv.heatMesh.position.copy(sv.mesh.position);
  // The deck floods light the steam in its own scene.
  for (const [x, z] of [[62, 30], [110, 30]]) { const l = new THREE.PointLight(0xffc88a, 900, 120, 2); l.position.set(x, 18, z); volScene.add(l); }
  su.lightPos.value.set(86, 18, 30);
  await gasF.compile();
  await steam.compile();
  return renderer;
}

// Hands the exhaust values to the gas and the post chain.
function applyTune() {
  const U = post.U, f = gu;
  U.heatBlur.value = Math.max(0.5, tune.heatBlur); U.gasBlur.value = tune.gasBlur;
  U.vol.value = 0.32 * tune.gasK; U.occ.value = 0.6 * tune.occK;
  U.bend.value = 45 * tune.bendK; U.bendT.value = 0; U.cap.value = 3 * tune.capK; U.tap.value = 3;
  post.glow.strength.value = 0.55 * tune.bloom;
  f.heatGain.value = 5 * tune.heatK; f.shimSize.value = 0.25 * tune.shimSize; f.shimSpeed.value = -6 * tune.hSpeed;
  f.shimFlow.value = tune.hFlow;
  f.flute.value = tune.flute; f.fluteW.value = 0.2 * tune.fluteW; f.fluteLen.value = tune.fluteLen;
  const sd = Math.min(1, 0.75 * tune.sDark);
  f.smokeTint.value.setRGB(0.9 + (0.05 - 0.9) * sd, 0.86 + (0.045 - 0.86) * sd, 0.8 + (0.04 - 0.8) * sd);
  f.sunAlbedo.value.setRGB(0.85 + (0.22 - 0.85) * sd, 0.82 + (0.2 - 0.82) * sd, 0.78 + (0.18 - 0.78) * sd);
  f.dissipation.value = 1.1 / tune.sLife;
  f.glowGain.value = tune.sGlow;
  f.occFloor.value = 1; f.occMin.value = 0.06; f.occGain.value = 7 * tune.sDark;
  f.tailSoot.value = 0;
  f.jetSpread.value = tune.xSpread;
  f.turbulence.value = 1.5 * tune.xTurb; f.vorticity.value = 4 * tune.xTurb;
  f.glowSpread.value = 5.5 - 2.5 * tune.xFeather;
  f.intensity.value = 31 * tune.xBright;
  // Night: a cool key, a strong pull toward it, the moon lights the smoke.
  U.key.value.setRGB(0.72, 0.84, 1.1);
  U.pull.value = 0.35;
  f.sunDir.value.set(800, 600, -500).normalize();
  f.sunCol.value.setRGB(0.12, 0.15, 0.22);
  renderer.toneMappingExposure = 1.1 * tune.expo;
}

function frame3() {
  if (!ready) return;
  camera.fov = CAM.fov;
  camera.aspect = cssW / cssH;
  camera.updateProjectionMatrix();
}

let W = 0, H = 0;
function resize(force = false) {
  if (!ready) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  const dpr = D.dpr(cssW, cssH);
  const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
  if (!force && w === W && h === H) return;
  W = w; H = h;
  renderer.setPixelRatio(dpr);
  renderer.setSize(cssW, cssH, false);
  post.U.res.value.set(w, h);
  post.U.amp.value = dpr * Math.max(0.6, Math.min(1.4, cssW / 1280));
  post.U.asp.value = cssW / cssH;
  frame3();
  wake();
}

/* ---------- state ---------- */
let clock = 0, lastInput = performance.now(), timeK = 1, flick = 1;
let visible = true, raf = 0, timer = 0, last = 0;
let simAcc = 0;
const SIM_DT = 1 / 60;
let gasClock = 0;
const nz = new THREE.Vector3(), ax = new THREE.Vector3(-1, -0.03, 0).normalize();
const holding = () => eng.hand || eng.key;

function nextJet() {
  jet.phase = 'wait'; jet.x = 0; jet.v = 0; jet.y = 0; jet.pitch = 0; jet.t = 0;
  eng.rpm = IDLE;
}
function release() {
  // Full power on the catapult: the shot fires. Less: the engines run down.
  if (jet.phase === 'wait' && eng.rpm > 0.85) { jet.phase = 'shot'; jet.t = 0; }
}

function step(dt: number) {
  const amb = frozen ? 0 : dt * timeK;
  // The engine spools toward the hand; it runs down slower.
  const tgt = jet.phase === 'wait' ? (holding() ? 1 : IDLE) : jet.phase === 'shot' ? (jet.t < 4 ? 1 : 0.6) : IDLE;
  eng.rpm += (tgt - eng.rpm) * (1 - Math.exp(-dt / (tgt > eng.rpm ? 0.55 : 1.1)));
  // The shot: about 3 g down the track, then the climb out over the sea.
  if (jet.phase === 'shot') {
    jet.t += dt;
    const onCat = CAT.x0 + jet.x < CAT.bow;
    jet.v += (onCat ? CAT_A : 9) * dt;
    jet.x += jet.v * dt;
    if (!onCat) {
      // Off the bow the jet sinks a little, then rotates and climbs.
      const t = jet.t - 2.5;
      jet.pitch = clamp(t * 0.12, 0, 0.16);
      jet.y += (Math.sin(jet.pitch) * jet.v - Math.max(0, 1.5 - t) * 2) * dt;
    }
    if (jet.t > 9) { jet.phase = 'gap'; jet.t = 0; }
  } else if (jet.phase === 'gap') {
    jet.t += dt;
    if (jet.t > 3) nextJet();
  }
  const busy = holding() || jet.phase !== 'wait' || Math.abs(tgt - eng.rpm) > 0.015;
  const tdt = busy ? dt : amb;
  clock += tdt;
  flick = frozen && !busy ? 1 : 0.92 + 0.08 * Math.sin(clock * 37.0) * Math.sin(clock * 23.0 + 1.3) + 0.04 * Math.sin(clock * 61.0);
  pose();
  simAcc = Math.min(simAcc + tdt, SIM_DT * 2);
  while (simAcc >= SIM_DT) {
    gasClock = (gasClock + SIM_DT * 0.55) % 1000;
    gu.time.value = gasClock;
    gasF.step(SIM_DT * tune.xSSpeed);
    su.time.value = gasClock;
    steam.step(SIM_DT);
    simAcc -= SIM_DT;
  }
  return busy;
}

// Places the ship's motion, the jet, its plumes, lamps and gas jets.
function pose() {
  // The ship pitches, rolls and heaves slowly; the world takes the inverse.
  const m = frozen ? 0 : 1, c = clock;
  const pitch = m * (0.012 * Math.sin(c * 0.70) + 0.005 * Math.sin(c * 0.46 + 1));
  const roll = m * 0.009 * Math.sin(c * 0.57 + 0.5);
  const heave = m * 0.6 * Math.sin(c * 0.76);
  world.position.y = -heave;
  world.rotation.set(-roll, 0, -pitch);
  // The jet rides the catapult, then flies.
  jetGrp.position.set(CAT.x0 + jet.x, jet.y, CAT.z);
  jbd.position.set(CAT.x0 + NOZ_DX - 7, 1.6, CAT.z);
  jetGrp.rotation.z = jet.pitch;
  jetGrp.visible = jet.phase !== 'gap';
  jetGrp.updateMatrixWorld(true);
  const thr = eng.rpm * flick;
  // Reheat: 0 at idle, 1 at full power.
  const rh = clamp((eng.rpm - IDLE) / (1 - IDLE), 0, 1);
  const FL = tune.xLen * (0.4 + 0.6 * rh);
  const JSPEED = Math.min(40, 16 * (0.35 + 0.75 * eng.rpm) * tune.xSpeed);
  ax.set(-Math.cos(jet.pitch), -0.03 - Math.sin(jet.pitch), 0).normalize();
  const f = gu;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    nz.set(NOZ_DX, NOZ_Y, s * NOZ_DZ).applyMatrix4(jetGrp.matrixWorld);
    const p = P[i];
    p.U.thr.value = thr; p.U.time.value = clock; p.U.gain.value = tune.xRibbon * (jetGrp.visible ? 1 : 0);
    p.U.fl.value = FL; p.U.r.value = tune.xR; p.U.feather.value = tune.xFeather; p.U.spread.value = 0.11 + tune.xSpread; p.U.wide.value = 4.5 * tune.xRibW;
    p.lay(nz, ax, FL, camera.position);
    // The gas jet feeds only while the nozzle is near its box.
    const near = jet.x < 4 && jetGrp.visible;
    f.jetP[i].value.copy(near ? nz : nz.set(0, -100, 0));
    f.jetA[i].value.set(ax.x, ax.y, ax.z, FL * 0.8);
    f.jetK[i].value.set(JSPEED, near ? (6 + 26 * eng.rpm) * flick : 0, 0, tune.xR);
    nozzleLamps[i].position.copy(nz).addScaledVector(ax, 0.7);
    nozzleLamps[i].intensity = jetGrp.visible ? (3 + 16 * thr) * flick : 0;
    volLamps[i].position.copy(nozzleLamps[i].position);
    volLamps[i].intensity = nozzleLamps[i].intensity * 0.3;
  }
  // The slot leaks a thin steam along the whole track.
  // The shot vents a burst behind the shuttle as it runs.
  const shuttle = CAT.x0 + 6.5 + jet.x;
  const vent = jet.phase === 'shot' ? Math.exp(-jet.t / 2.2) : 0;
  const behind = Math.max(0, Math.floor((Math.min(shuttle, S_AFT + SBOX[0]) - S_AFT - 0.5) / S_STEP) * S_ROWS);
  su.emitCount.value = vent > 0.02 ? Math.min(steamPts, behind) : steamPts;
  su.emitGain.value = vent > 0.02 ? 0.08 + 1.0 * vent : 0.08;
  // The exhaust box lies aft of the nozzles on the catapult start.
  const bx = CAT.x0 + NOZ_DX - FBOX[0] / 2 + 1.5;
  f.origin.value.set(bx, 0, CAT.z);
  volF.mesh.position.set(bx, FCENTER[1], CAT.z);
  volF.heatMesh.position.copy(volF.mesh.position);
  f.lightPos.value.set(CAT.x0 + NOZ_DX - 1, 0.8, CAT.z);
  f.cooling.value = (0.55 + 0.5 * tune.xFeather) * JSPEED / FL;
  f.coreHeat.value = 60 * (0.5 + 0.6 * thr) * tune.exHeat * (0.3 + 0.7 * rh);
  f.coreSoot.value = 2400 * tune.xSoot * (1 + 1.5 * rh);
  f.dia.value.set(12 * tune.xDia * (0.3 + 0.7 * thr), tune.xR * 2.2 * (thr * 0.6 + 0.7), tune.xR);
}

function render() {
  const sway = frozen ? 0 : 1;
  const sh = jet.phase === 'shot' && jet.t < 2.5 ? 0.06 : 0;
  camera.position.set(
    CAM.x + Math.sin(clock * 0.21) * 0.08 * sway + (Math.random() - 0.5) * sh,
    CAM.y + Math.sin(clock * 0.17 + 1) * 0.03 * sway + (Math.random() - 0.5) * sh,
    CAM.z,
  );
  camera.lookAt(CAM.lx, CAM.ly, CAM.lz);
  post.U.time.value = clock;
  post.U.seed.value = frozen ? 0 : Math.floor(clock * 60) % 97;
  post.U.grain.value = frozen ? 0 : tune.grain;
  // With the renderer's loop stopped, each frame ticks the node clock by hand.
  anim.nodes.nodeFrame.update();
  post.pipe.render();
}

/* ---------- frame loop ---------- */
// Lively while the hand acts or the shot runs; the swell drifts at 30 fps.
function frame(now: number) {
  raf = 0;
  const t0 = performance.now();
  if (!visible || !ready) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = Math.max(last, now);
  let again = true, lively = true;
  try {
    const idle = (now - lastInput) / 1000;
    timeK = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 2);
    lively = step(dt);
    render();
    if (lively) D.frame(dt);
    again = lively || (timeK > 0 && !frozen);
  } finally {
    // A thrown error still leaves the loop able to wake.
    if (again) schedule(lively ? 0 : Math.max(0, 31 - (performance.now() - t0)));
  }
}
// One frame at most is pending, so loops never stack.
function schedule(delay: number) {
  if (raf || timer || !visible || !ready) return;
  if (delay > 0) timer = window.setTimeout(() => { timer = 0; raf = requestAnimationFrame(frame); }, delay);
  else raf = requestAnimationFrame(frame);
}
function wake() {
  if (timer) { clearTimeout(timer); timer = 0; }
  if (!raf) last = performance.now();
  schedule(0);
}
function halt() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; }
function touch() { lastInput = performance.now(); timeK = 1; wake(); }

/* ---------- gestures ---------- */
// A press runs the engines up; the release fires the shot at full power.
let pid: number | null = null;
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !ready || (e.target !== renderer.domElement && e.target !== stage)) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  pid = e.pointerId;
  eng.hand = true;
  touch();
});
function end(e: PointerEvent) {
  if (pid === null || e.pointerId !== pid) return;
  pid = null; eng.hand = false;
  release();
  touch();
}
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stage.addEventListener(t, end);
function keyHold(on: boolean) {
  if (!ready || on === eng.key) return;
  eng.key = on;
  if (!on) release();
  touch();
}

/* ---------- life cycle ---------- */
whenVisible(stage, (on: boolean) => {
  visible = on;
  if (on) wake(); else halt();
});
onReducedChange((on: boolean) => { frozen = on; wake(); });
new ResizeObserver(() => resize()).observe(stage);
// ?qa hands the camera and the state to a check script.
if (new URLSearchParams(location.search).has('qa')) Object.assign(globalThis, { __cat: { CAM, CAT, jet, eng, tune, frame3, touch, applyTune: () => applyTune(), steam: () => su, gas: () => gu, post: () => post } });

mark('build');
try {
  const r = await setup();
  ready = true;
  applyTune();
  resize(true);
  // The gas runs two seconds, so the first frame shows the idle exhaust.
  for (let i = 0; i < 120; i++) step(1 / 60);
  await r.compileAsync(scene, camera);
  render();
  r.domElement.classList.add('on');
  mark('first-frame');
  wake();
} catch (err) {
  console.error(err);
  ready = false;
  fail.removeAttribute('hidden');
  ui.hideControls?.();
  mark('first-frame');
}
void introDone;
