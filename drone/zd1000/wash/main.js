// ZenaDrone 1000, Wash: the drone cleans an office facade. Link only.
// Wall: layout.js. Moves: pilot.js. Jet: fan.js. Building: facade.js.
// WebGPU only (three 0.186.1, TSL), as Jet hover: the jet's mist is the shared volume fluid.
import * as THREE from 'three/webgpu';
import { pass, normalize, positionLocal, fog, rangeFogFactor, color as tslColor, densityFogFactor, screenUV, perspectiveDepthToViewZ, cameraNear, cameraFar, vec4, vec3, vec2, float, mix, smoothstep, fract, uv } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { gaussianBlur } from 'three/addons/tsl/display/GaussianBlurNode.js';
import { initPage, whenVisible, reduced, stage as mark, pixelRatio, onQuality, quality, audioKit } from '../../../shared/stim.js';
import { skyAt } from '../../../shared/sky.js';
import { skyNode } from './sky.js';
import { airframe } from '../../airframe.js';
import { createRotorSound } from '../../sound.js';
import { createSpraySound } from './spray-sound.js';
import { WALL, SIDE, rayToWall, dragToWall, aimDir, deadZone, heavyStep } from './layout.js';
import { footprint, fanAngle, easeAngle, substeps } from './fan.js';
import { createInput } from './input.js';
import { createPilot } from './pilot.js';
import { createFacade } from './facade.js';
import { createEgg } from './egg.js';
import { createPatch } from './patch.js';
import { createGrime } from './grime.js';
import { createWater } from './water.js';
import { createTether } from './tether.js';
import { createJet } from './jet.js';
import { createMist } from './mist.js';
import { envCity, canyon } from './city.js';
import { followRing, startRing, ringBase, ringOld } from './ring.js';
import { createProgress } from './progress.js';
import { BAYS, ALL } from './panes.js';
import { createRooms } from './interior.js';
import { createCityEnv } from './env.js';

const stageEl = document.getElementById('stage');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const touch = matchMedia('(pointer: coarse)').matches;
const q = new URLSearchParams(location.search);
// Loop state comes first: setup calls wake().
let running = false, visible = true, last = 0, idle = 0, first = true;
mark('build');

/* ---------- bar ---------- */
const act = { reset() {}, pick() {}, view() {} };
const tips = ['Pencil', 'Fan', 'Wide', 'Turbo'];
const help = touch ? [
  ['hold', 'Spray where your finger is; the drone follows it'],
  ['drag', 'Two fingers: move the drone without spraying'],
  ['pinch', 'Move closer to the wall or further away'],
  ['View', 'Cycle Chase, Nozzle and Survey'],
  ['Nozzle', 'Pick a point, fan, wide sweep or rotating jet']
] : [
  ['left hold', 'Spray where the pointer is; the drone follows it'],
  ['right hold', 'Fly to the pointer without spraying'],
  ['WASD', 'Move along the wall'],
  ['space', 'Spray where the drone is'],
  ['Shift', 'Hold position while aiming the jet'],
  ['1–4', 'Pick Pencil, Fan, Wide or Turbo'],
  ['V', 'Cycle Chase, Nozzle and Survey'],
  ['Home', 'Return to Chase view'],
  ['Q', 'Closer to the wall'],
  ['E', 'Further from the wall'],
  ['scroll', 'Closer or further'],
  ['gamepad', 'Left stick moves, right trigger sprays, bumpers set the distance']
];
// A shared link shows no site notice on phones.
try { sessionStorage.setItem('stimming.mobile.continue', '1'); } catch {}
const ui = initPage({ id: 'drone', home: location.href, signal: true, bar: {
  choice: {
    label: 'Nozzle', value: 'fan', display: 'segments',
    options: tips.map((label, i) => ({ label, value: label.toLowerCase(), key: String(i + 1) })),
    onPick: value => act.pick(value)
  },
  actions: [
    { verb: 'view', rail: 'View', label: 'Chase', key: 'V', onPress: () => act.view() },
    { verb: 'home', key: 'Home', onPress: () => act.view(0) },
    // Reset trails a turnaround arrow; the shell draws it in the toy's ink.
    { verb: 'reset', key: 'R', label: 'Reset<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>', onPress: () => act.reset() }
  ],
  keys: touch ? [['hold', 'spray'], ['drag', 'two fingers: move']] : [['left', 'spray'], ['right', 'fly'], ['scroll', 'distance']],
  help,
  quality: true,
  reset: () => act.reset()
} });
ui.action('home').hidden = true;
// The page keeps its own drop icon; the shared shell draws a site mark.
const icon = /** @type {HTMLLinkElement | null} */ (document.getElementById('wash-icon'));
if (icon) {
  const own = icon.dataset.own ?? icon.href, keep = () => { if (icon.href !== own) { icon.type = 'image/svg+xml'; icon.href = own; } };
  new MutationObserver(keep).observe(icon, { attributes: true, attributeFilter: ['href'] });
  keep();
}

/* ---------- renderer ---------- */
const {
  WebGPURenderer, Scene, PerspectiveCamera, Color, Mesh, Group, SphereGeometry, PlaneGeometry,
  MeshBasicNodeMaterial, MeshStandardNodeMaterial, BackSide, DirectionalLight, Vector3, PMREMGenerator,
  ACESFilmicToneMapping, PCFShadowMap, RenderPipeline
} = THREE;
const canvas = document.createElement('canvas');
stageEl.prepend(canvas);
let renderer;
try {
  renderer = new WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  await renderer.init();
  // WebGPURenderer can fall back to WebGL 2; this toy does not.
  if (!renderer.backend.isWebGPUBackend) throw new Error('no WebGPU backend');
} catch (e) {
  const fail = stageEl.querySelector('.fail');
  fail.textContent = 'This toy needs WebGPU. Try a recent Chrome, Edge, Arc or Safari.';
  fail.hidden = false;
  ui?.hideControls();
  mark('first-frame');
  throw e;
}
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.onDeviceLost = () => {
  const fail = stageEl.querySelector('.fail');
  fail.textContent = 'The graphics device was lost. Reload the page.';
  fail.hidden = false;
  running = false;
};

const scene = new Scene();
const camera = new PerspectiveCamera(50, 1, 0.05, 3000);

/* ---------- sky and sun ---------- */
const SKYP = skyAt(17.45);
// The facade faces west. Keep the shared sun's elevation.
const sunDir = new Vector3().fromArray(SKYP.sun).applyAxisAngle(new Vector3(0, 1, 0), 3.34);
scene.fogNode = fog(tslColor(new Color().fromArray(SKYP.mid)), densityFogFactor(0.0035));

const skyCol = skyNode(SKYP, sunDir), skyDisc = skyNode(SKYP, sunDir, { disc: true });
function skyMesh(col = skyCol) {
  const m = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  m.colorNode = col(normalize(positionLocal));
  return new Mesh(new SphereGeometry(2000, 48, 24), m);
}
const sky = skyMesh();
sky.renderOrder = -1;
scene.add(sky);
// The glass reflects the sky and the street, captured from the street's middle.
let skyEnv = null;
{
  const pm = new PMREMGenerator(renderer), env = new Scene();
  env.add(skyMesh(), envCity());
  scene.environment = pm.fromScene(env, 0.04, 1, 4000).texture;
  scene.environmentIntensity = 0.8;
  env.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
  // The street's own glass mirrors the open sky, as real towers do.
  const open = new Scene().add(skyMesh(skyDisc));
  skyEnv = pm.fromScene(open, 0.02, 1, 4000).texture;
  open.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  pm.dispose();
}
const sun = new DirectionalLight(new Color(1, 0.61, 0.29), 4.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 90 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);

/* ---------- the place ---------- */
// The offices behind the glass: Sonder's rooms, baked after the first frame.
const rooms = createRooms();
// The street in a cube, drawn once: every pane mirrors it.
const cityEnv = createCityEnv(renderer, {
  size: touch ? 512 : 1024,
  objects: [Object.assign(skyMesh(skyDisc), { renderOrder: -1 }), canyon(true, MeshStandardNodeMaterial)],
  environment: skyEnv, envK: 1, fogNode: scene.fogNode,
  sun: { dir: sunDir, color: sun.color, intensity: sun.intensity }
});
// One face hides near the start; ?dev&egg puts one behind every pane.
const egg = createEgg({ near: WALL.h / 2, every: q.has('dev') && q.has('egg') });
const facade = createFacade(renderer, { rooms: rooms.rooms, mirror: !touch, env: cityEnv, egg: egg.over });
scene.add(facade.mesh);
const city = canyon(true, MeshStandardNodeMaterial);
scene.add(city);
// ?dev hands the scene to the console.
if (q.has('dev')) Object.assign(window, { wash: { scene, renderer, camera, get patch() { return patch; }, facade, rooms, city, get water() { return water; }, get grime() { return grime; } } });
// ?dev&clean starts the wall clean.
const FU = facade.U;
// The detail patch: a 10 m square round the drone with fine maps.
const patch = createPatch();
// The full maps hold eight floors round the drone's start.
startRing(WALL.h / 2);
const grime = createGrime(renderer, { size: touch ? 1024 : 2048, patchSize: touch ? 1024 : 2048, clean: q.has('dev') && q.has('clean') });
FU.clean.value = q.has('dev') && q.has('clean') ? 1 : 0;
FU.dirt.value = grime.texture;
FU.dirtHi.value = grime.hi;
const progress = createProgress(renderer, grime.texture, chime);
FU.done.value = progress.done;
const readout = stageEl.querySelector('.wash-floor');
const floorName = readout.querySelector('#floor-name'), floorCount = readout.querySelector('#floor-count');
const strip = readout.querySelector('.wash-panes');
const panes = Array.from({ length: BAYS }, () => strip.appendChild(document.createElement('i')));
let shownFloor, shownBay, shownMask;
function showFloor() {
  const x = shot ? shot.hit[0] : pose.x;
  const y = shot ? shot.hit[1] : pose.y + NOZZLE.dy;
  const floor = Math.floor(y / WALL.floor);
  const bay = clamp(Math.floor(x / WALL.bay), 0, BAYS - 1);
  const mask = FU.clean.value ? ALL : progress.mask(floor);
  if (shownFloor === floor && shownMask === mask && shownBay === bay) return;
  let count = 0;
  panes.forEach((pane, i) => {
    const clean = !!(mask & (1 << i));
    if (clean) count++;
    pane.classList.toggle('clean', clean);
    pane.classList.toggle('here', i === bay);
  });
  if (floor !== shownFloor) floorName.textContent = `Floor ${floor < 0 ? 'B' + -floor : floor + 1}`;
  if (mask !== shownMask) floorCount.textContent = mask === ALL ? 'Clean' : `${count} / ${BAYS}`;
  shownFloor = floor;
  shownMask = mask;
  shownBay = bay;
  readout.hidden = false;
}
// The water maps' sizes follow quality; touch devices get the light ones.
const waterSizes = () => touch ? [512, 512] : quality() === 'high' ? [1024, 2048] : [1024, 1024];
let water = null, waterKey = '';
function makeWater() {
  const [size, patchSize] = waterSizes();
  if (water && waterKey === `${size}/${patchSize}`) return;
  waterKey = `${size}/${patchSize}`;
  water?.dispose();
  water = createWater(renderer, { size, patchSize, dirt: grime.texture, dirtHi: grime.hi, still: reduced() });
  FU.water.value = water.texture;
  FU.waterHi.value = water.hi;
  if (patchSet) water.setPatch(patch);
}
let patchSet = false;
makeWater();
onQuality(() => { makeWater(); wake(); });
FU.still.value = reduced() ? 1 : 0;
/** Keep the patch round the jet; carry both maps over when it moves. */
function follow() {
  // The ring steps a floor as the drone climbs; freed rows take a fresh floor.
  if (followRing(pose.y)) { grime.renew(); water.renew(); progress.renew(ringOld.value, ringBase.value); }
  if (!patch.follow(pose.x, pose.y + NOZZLE.dy)) return;
  grime.setPatch(patch);
  water.setPatch(patch);
  FU.patch.value.fromArray(patch.rect());
  patchSet = true;
}
// Water runs and dries this long after the last spray; then the loop may sleep.
const WATER_S = 25;
// Clocks of capped steps: a hidden tab neither skips drying nor jumps the ripples.
let sinceSpray = 1e9, wclock = 0, jclock = 0;

/* ---------- the drone ---------- */
const pilot = createPilot({ still: reduced() });
// The rig takes tilts in world axes; the craft inside faces the wall.
const rig = new Group();
const craft = airframe({ livery: 'indigo', tone: 'b', det: 2, scale: 1.5 });
// Wash's own finish on the shared airframe: deep clear-coated paint, coated carbon booms.
craft.traverse(o => {
  const m = o.material;
  if (!m?.isMeshPhysicalMaterial) return;
  if (m.metalness === 0.33) Object.assign(m, { metalness: 0.12, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0, specularIntensity: 0.7, envMapIntensity: 1.2 });
  else if (m.metalness === 0.36) Object.assign(m, { metalness: 0.25, roughness: 0.38, clearcoat: 0.85, clearcoatRoughness: 0.12, sheen: 0, envMapIntensity: 1.1 });
});
// Nose at +x; a quarter turn points it at -z, the wall.
craft.rotation.y = Math.PI / 2;
rig.add(craft);
scene.add(rig);
const U = craft.userData;
const HOVER_RPS = 70;
let spraying = false, pose = pilot.step(0, 0, false);
// The nozzle hangs under the craft, ahead toward the wall.
const NOZZLE = { dy: -0.3, dz: -0.45 };

function place() {
  rig.position.set(pose.x, pose.y, pose.z);
  // Roll banks into side moves; pitch nods on climbs.
  // The jet's swing pushes back: the craft leans a little against it.
  const kick = spraying ? 1 : 0;
  rig.rotation.set(pose.pitch - jetAim.vy * 0.006 * kick, 0, pose.roll + jetAim.vx * 0.009 * kick);
}

function look(dt, t) {
  // Props: as Zena's, a slow spin to the eye, then a blur disc.
  for (const p of U.props) p.rotation.y += p.userData.dir * 9 * Math.PI * 2 * dt;
  U.carbon.opacity = clamp(1.15 - HOVER_RPS / 45, 0.16, 1);
  U.discM.opacity = clamp((HOVER_RPS - 10) / 60, 0, 0.16);
  const sp = U.sprites;
  // A tight light at each motor; the wide halo stays faint by day.
  sp.core.opacity = 0.7; sp.bloom.opacity = 0.04; sp.flare.opacity = 0.05;
  // Front strobes: a double blink every 1.2 s.
  const ph = t % 1.2;
  sp.strobe.opacity = ph < 0.05 || (ph > 0.14 && ph < 0.19) ? 1 : 0;
  sun.position.copy(rig.position).addScaledVector(sunDir, 45);
  sun.target.position.copy(rig.position);
}

/* ---------- the jet and the tether ---------- */
// Layer 1 holds what moves: the drone, the jet and the hose. The glass's planar mirror draws only it.
const beforeJet = new Set(scene.children);
const jet = createJet(scene, { renderer, sunDir, sunCol: sun.color, sky: new Color(0.62, 0.66, 0.72), touch });
// The mist draws in a scene of its own, at half size, as in Jet hover.
const mistScene = new Scene();
// The volume model runs only with a light in its scene; this one gives none.
mistScene.add(new THREE.PointLight(0x000000, 0, 1, 2));
const scenePass = pass(scene, camera);
const sceneDepth = scenePass.getTextureNode('depth');
// The mist hides behind the wall and the drone by the scene's depth.
const sceneZ = () => perspectiveDepthToViewZ(sceneDepth.sample(screenUV).x, cameraNear, cameraFar);
// The jet can wash while the mist kernels compile.
let mist = null;
createMist(renderer, mistScene, { sunDir, sunCol: sun.color, sky: new Color(0.62, 0.66, 0.72), touch, sceneZ })
  .then(volume => { mist = volume; })
  .catch(error => console.warn('Wash: mist unavailable', error));
// A pale yellow rubber hose, lightly coated, with a darker reinforcing spiral.
const hoseM = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.4, sheenRoughness: 0.5 });
const turn = fract(uv().y.mul(3).add(uv().x));
const stripe = smoothstep(0, 0.03, turn).mul(float(1).sub(smoothstep(0.07, 0.1, turn)));
hoseM.colorNode = mix(vec3(0.95, 0.74, 0.22), vec3(0.55, 0.4, 0.1), stripe);
hoseM.sheenColor.set(0xfff2c0);
const tether = createTether(scene, hoseM);
const hoseEnd = { x: 0, y: 0, z: 0, vx: 0 };
// The hose plugs into a fitting under the belly; the fitting rides the rig.
const FIT = new Vector3(0, -0.24, 0.12), fitW = new Vector3();
const fitting = new Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 12), new MeshStandardNodeMaterial({ color: 0x2b2f36, roughness: 0.4, metalness: 0.7 }));
fitting.position.copy(FIT).add(new Vector3(0, 0.06, 0));
fitting.castShadow = true;
rig.add(fitting);
// The lance: a short gimballed wand under the nose; it swings with the jet.
const lanceM = new MeshStandardNodeMaterial({ color: 0x2b2f36, roughness: 0.35, metalness: 0.8 });
const lance = new Group();
lance.position.set(0, NOZZLE.dy, NOZZLE.dz + 0.22);
const wand = new Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.24, 10), lanceM);
wand.rotation.x = Math.PI / 2;
wand.position.z = 0.12;
const tip = new Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.05, 10), new MeshStandardNodeMaterial({ color: 0xb08a3a, roughness: 0.3, metalness: 1 }));
tip.rotation.x = Math.PI / 2;
tip.position.z = 0.25;
const ball = new Mesh(new SphereGeometry(0.035, 12, 8), lanceM);
lance.add(wand, tip, ball);
for (const m of [wand, tip, ball]) m.castShadow = true;
rig.add(lance);
// The lance's smoothed aim, world space; it points along +z of the gimbal.
const lanceDir = new Vector3(0, 0, -1), lanceTo = new Vector3(), lanceAt = new Vector3();
function aimLance(dt) {
  const d = spraying ? dir : hoverDir;
  lanceTo.set(d[0], d[1], d[2]);
  lanceDir.lerp(lanceTo, 1 - Math.exp(-(spraying ? 40 : 10) * dt)).normalize();
  lance.getWorldPosition(lanceAt);
  lance.lookAt(lanceAt.add(lanceDir));
}
rig.traverse(o => o.layers.enable(1));
for (const o of scene.children) if (!beforeJet.has(o)) o.traverse(c => c.layers.enable(1));
facade.refl?.reflector.getVirtualCamera(camera).layers.set(1);
// The jet's look this frame: null while it is off.
let shot = null;
const shotNozzle = [0, 0, 0], shotHit = [0, 0];
const nozzle = [0, 0, 0], ahead = [0, 0, -1];
let angle = 0, lastUV = null;
let turnPhase = 0;
act.pick = () => { lastUV = null; turnPhase = 0; wake(); };
// The nozzle swings this far off straight, in radians, toward the pointer.
const CONE = 0.6;
// The wall point the jet aims at this frame, or null for straight ahead.
let target = null, hoverAt = null;
const dir = [0, 0, -1], hoverDir = [0, 0, -1];
// The jet's aim on the wall: heavy, it trails the pointer and swings past a little.
const jetAim = { x: WALL.w / 2, y: WALL.h / 2, vx: 0, vy: 0 };
const jetGoal = [0, 0];
// The jet's hit last frame, for the fan's line across its travel.
const prevHit = [NaN, NaN];

/** @returns the stroke this frame, or null */
function spray(dt, on) {
  if (on && !spraying) { pilot.kick(); if (touch) navigator.vibrate?.(8); }
  spraying = on;
  nozzle[0] = pose.x; nozzle[1] = pose.y + NOZZLE.dy; nozzle[2] = pose.z + NOZZLE.dz;
  // With no pointer, the aim swings back to straight ahead.
  jetGoal[0] = target ? target[0] : nozzle[0];
  jetGoal[1] = target ? target[1] : nozzle[1];
  heavyStep(jetAim, jetGoal, dt);
  jetGoal[0] = jetAim.x; jetGoal[1] = jetAim.y;
  const tip = ui.choice.value;
  if (on && tip === 'turbo') {
    turnPhase += dt * 16;
    jetGoal[0] += Math.cos(turnPhase) * nozzle[2] * 0.085;
    jetGoal[1] += Math.sin(turnPhase) * nozzle[2] * 0.085;
  }
  const d = aimDir(nozzle, jetGoal, CONE);
  dir[0] = d[0]; dir[1] = d[1]; dir[2] = d[2];
  const hit = on ? rayToWall(nozzle, dir) : null;
  FU.jetOn.value = hit ? 1 : 0;
  // Dry, the ring shows where the jet would land: under the mouse, or ahead.
  const hd = hoverAt ? aimDir(nozzle, hoverAt, CONE) : ahead;
  hoverDir[0] = hd[0]; hoverDir[1] = hd[1]; hoverDir[2] = hd[2];
  const dry = hit || rayToWall(nozzle, hoverDir), aim = FU.aim.value;
  const show = hit || !dry ? 0 : hoverAt ? 1 : clamp(1 - pose.speed / 2, 0.25, 1);
  if (dry) aim.set(dry.x, dry.y, aim.z + (show - aim.z) * (1 - Math.exp(-8 * dt)));
  if (!hit) { lastUV = null; shot = null; prevHit[0] = NaN; return null; }
  const fp = footprint(hit.t, tip), uv = [hit.u, hit.v];
  const from = lastUV || uv;
  // The fan lies across the hit's travel; a slow ease hides the pointer's wobble.
  const hvx = (hit.x - prevHit[0]) / Math.max(dt, 1e-3), hvy = (hit.y - prevHit[1]) / Math.max(dt, 1e-3);
  if (Math.hypot(hvx, hvy) > 0.08) angle = easeAngle(angle, fanAngle(angle, hvx, hvy), 1 - Math.exp(-8 * dt));
  prevHit[0] = hit.x; prevHit[1] = hit.y;
  // The stroke goes to the maps in patch UV.
  const pts = substeps(from, uv, fp.sig / WALL.w).map(([u, v]) => patch.toUV(u * WALL.w, v * WALL.h));
  const stroke = { pts, angle, fp };
  lastUV = uv;
  // Grime under the jet sends muddy rivulets down; about 0.6 dirt is assumed.
  if (Math.random() < dt * (5 + 12 * 0.6)) water.rivulets.spawn(hit.x + (Math.random() - 0.5) * fp.half, hit.y - 2 * fp.sig, 0.6);
  const cx = Math.cos(angle), cy = Math.sin(angle);
  shotNozzle[0] = nozzle[0]; shotNozzle[1] = nozzle[1]; shotNozzle[2] = nozzle[2];
  shotHit[0] = hit.x; shotHit[1] = hit.y;
  shot = { nozzle: shotNozzle, hit: shotHit, angle, half: fp.half };
  FU.J.value.set(hit.x - cx * fp.half, hit.y - cy * fp.half, hit.x + cx * fp.half, hit.y + cy * fp.half);
  return stroke;
}

// Water reads the dirt before the stamp lifts it; drying mud leaves streaks.
function wash(dt, stroke) {
  sinceSpray = stroke ? 0 : sinceSpray + dt;
  if (sinceSpray > WATER_S) return false;
  wclock += dt;
  FU.time.value = wclock;
  water.step(dt, wclock, stroke);
  if (stroke) grime.stamp(stroke, dt);
  grime.deposit(water.hi, water.texture, dt);
  grime.writeBack();
  if (sinceSpray < 1 && !FU.clean.value && !grime.regrowing) progress.check(wclock, ringBase.value);
  return true;
}

act.reset = () => {
  act.view(0);
  ui.choice.set('fan', true);
  progress.reset(); grime.regrow(); water.clear(); jet.clear(); mist?.clear();
  sinceSpray = 1e9;
  wake();
};

/* ---------- input and sound ---------- */
const input = createInput(canvas, camera, {
  nudge: (dx, dy) => pilot.nudge(dx, dy),
  drag: (dx, dy) => {
    const [mx, my] = dragToWall(dx, dy, camera.fov, camera.position.z, canvas.clientHeight || 1);
    pilot.nudge(mx, my);
  },
  dist: dm => pilot.setDist(pilot.dist + dm),
  wake: () => wake()
});
const kit = audioKit({ gain: 0.6 });
function chime(floor, complete) {
  if (blurred || document.hidden) return;
  const ac = kit.live();
  if (!ac) return;
  const notes = [523.25, 587.33, 659.25, 783.99, 880];
  const hz = notes[((floor % notes.length) + notes.length) % notes.length];
  const t = ac.currentTime;
  for (const ratio of complete ? [1, 1.25, 1.5, 2.01] : [1, 2.01]) {
    const bell = ac.createOscillator(), gain = ac.createGain();
    bell.frequency.value = hz * ratio;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.09 / (ratio * ratio), t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75 / ratio);
    bell.connect(gain).connect(kit.out);
    bell.start(t);
    bell.stop(t + 0.76 / ratio);
  }
}
const rotorSound = createRotorSound(kit, U.props.length);
const spraySound = createSpraySound(kit);
const rps = U.props.map(() => HOVER_RPS);
const proj = new Vector3();
function hear(dt, t) {
  proj.copy(rig.position).project(camera);
  // The rotors work harder as the craft speeds up or brakes.
  rotorSound.update({ rps, load: 1 + Math.min(0.8, Math.hypot(pose.ax, pose.ay) * 0.12), dist: camera.position.distanceTo(rig.position), pan: proj.z < 1 ? proj.x : 0,
    closing: 0, onboard: false, near: clamp(1 - pose.y / 3, 0, 1) }, dt, t);
  if (shot) proj.set(shot.hit[0], shot.hit[1], 0).project(camera);
  spraySound.update(spraying, shot, ui.choice.value, proj.x * 0.8);
}

/* ---------- camera ---------- */
// Chase: back and to one side, looking at the wall ahead of the drone.
// The view is oblique: glass mirrors most at an angle, and the rooms show their depth.
const views = [
  { name: 'Chase', side: 3.6, up: 0.5, back: 6.2 },
  { name: 'Nozzle', side: 0, up: 0.03, back: -0.54 },
  { name: 'Survey', side: -2, up: 2.8, back: 14 }
];
let view = 0;
// The frame holds still while the drone works near its middle, so the pointer's spot holds still.
// Past this many metres off centre, the frame pans after the drone.
const ZONE = { x: 2.6, y: 1.4 };
const frameC = { x: 0, y: 0 };
const camPos = new Vector3(), camAim = new Vector3(), want = new Vector3(), wantAim = new Vector3();
function chaseWant() {
  const { side, up, back } = views[view];
  if (view === 1) {
    want.set(pose.x, pose.y + up, pose.z + back);
    wantAim.set(pose.x, pose.y + NOZZLE.dy, 0);
    return;
  }
  frameC.x = deadZone(frameC.x, pose.x, ZONE.x);
  frameC.y = deadZone(frameC.y, pose.y, ZONE.y);
  want.set(frameC.x + side, frameC.y + up, pose.z + back);
  wantAim.set(frameC.x, frameC.y - 0.3, 0);
}
function snapCam() { frameC.x = pose.x; frameC.y = pose.y; chaseWant(); camPos.copy(want); camAim.copy(wantAim); }
// The camera rides a soft spring, so its pans glide.
const camV = new Vector3(), aimV = new Vector3(), CAM_W = 2.4;
act.view = (next = (view + 1) % views.length) => {
  view = next;
  ui.action('view').label = views[view].name;
  // Cut between views so the lens never crosses the airframe.
  camV.setScalar(0);
  aimV.setScalar(0);
  snapCam();
  updateCam(0);
  lastUV = null;
  wake();
};
function springTo(x, xv, goal, dt) {
  // Critically damped: no wobble, no lag at the start.
  const f = CAM_W * CAM_W, d = 2 * CAM_W;
  xv.x += (f * (goal.x - x.x) - d * xv.x) * dt; xv.y += (f * (goal.y - x.y) - d * xv.y) * dt; xv.z += (f * (goal.z - x.z) - d * xv.z) * dt;
  x.addScaledVector(xv, dt);
}
// The view never runs off the tower's sides: the frame's corners stay on the glass.
const corner = new Vector3();
function keepOnWall() {
  camera.updateMatrixWorld();
  let lo = Infinity, hi = -Infinity;
  for (const [nx, ny] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    corner.set(nx, ny, 0.5).unproject(camera).sub(camera.position);
    if (corner.z >= -1e-6) continue;
    const x = camera.position.x - corner.x * camera.position.z / corner.z;
    lo = Math.min(lo, x); hi = Math.max(hi, x);
  }
  if (!(hi > lo)) return;
  const a = -SIDE, b = WALL.w + SIDE;
  const dx = hi - lo > b - a ? (a + b) / 2 - (lo + hi) / 2 : lo < a ? a - lo : hi > b ? b - hi : 0;
  if (!dx) return;
  camPos.x += dx; camAim.x += dx;
  camera.position.copy(camPos);
  camera.lookAt(camAim);
  camera.updateMatrixWorld();
}
function updateCam(dt) {
  chaseWant();
  if (view === 1) {
    camPos.copy(want);
    camAim.copy(wantAim);
  } else {
    springTo(camPos, camV, want, dt); springTo(camAim, aimV, wantAim, dt);
  }
  camera.position.copy(camPos);
  camera.lookAt(camAim);
  keepOnWall();
  sky.position.copy(camera.position);
  // The tower and the city step a floor at a time with the camera.
  facade.follow(camera.position.y);
  city.position.y = Math.round(camera.position.y / WALL.floor) * WALL.floor;
}

/* ---------- loop ---------- */
let W = 1, H = 1, dpr = 1;
// Bloom: only the sun's glints in the spray and on wet glass glow.
const pipe = new RenderPipeline(renderer);
const sceneCol = scenePass.getTextureNode('output');
const mistPass = pass(mistScene, camera);
mistPass.setResolutionScale(0.5);
// The blur hides the march's per-pixel dither.
const mistCol = gaussianBlur(mistPass, 1, 3).getTextureNode();
// The mist lifts the scene behind it toward white.
const lit = vec4(sceneCol.rgb.add(mistCol.rgb.mul(5)), 1);
// The grade: a touch more colour, and a soft vignette that holds the eye on the drone.
const glow = lit.add(bloom(lit, 0.35, 0.5, 1.0));
const luma = glow.rgb.dot(vec3(0.2126, 0.7152, 0.0722));
const vig = float(1).sub(smoothstep(0.45, 1.05, screenUV.sub(0.5).mul(vec2(1.25, 1)).length().mul(1.5)).mul(0.32));
pipe.outputNode = vec4(mix(vec3(luma), glow.rgb, 1.12).max(0).mul(vig), 1);
function resize() {
  W = Math.max(1, stageEl.clientWidth); H = Math.max(1, stageEl.clientHeight);
  dpr = pixelRatio(W, H);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  wake();
}
new ResizeObserver(resize).observe(stageEl);
onQuality(resize);

// One loop at a time: a stale frame from before a hide sees an old generation.
let gen = 0, blurred = false, locked = false;
function frame(now, g) {
  if (!running || g !== gen) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const t = now / 1000;
  const inp = input.read(dt);
  if (inp.precision && !locked) {
    pilot.hold();
    pilot.aim(pose.x, pose.y);
  }
  locked = inp.precision;
  // A held pointer steers: the drone glides to face its spot, the nozzle swings to it now.
  target = inp.at;
  hoverAt = inp.hover;
  // In Nozzle view the lance aims independently of the craft.
  if (target && !inp.precision && !(view === 1 && inp.spray))
    pilot.aim(target[0], target[1] - NOZZLE.dy);
  pose = pilot.step(dt, t, spraying);
  place();
  // A press flies dry to its point, then the jet opens.
  follow();
  const wet = wash(dt, spray(dt, inp.spray));
  showFloor();
  egg.update(dt, inp.watching ? target || hoverAt : null, pose, shot, FU.still.value, idle);
  look(dt, t);
  aimLance(dt);
  updateCam(dt);
  if (!blurred) hear(dt, t);
  // The jet and the hose draw on their own clock of capped steps.
  jclock += dt;
  const flying = jet.update(dt, jclock, shot);
  const misty = mist?.update(dt, shot);
  rig.updateMatrixWorld();
  fitW.copy(FIT).applyMatrix4(rig.matrixWorld);
  hoseEnd.x = fitW.x; hoseEnd.y = fitW.y; hoseEnd.z = fitW.z; hoseEnd.vx = pose.vx;
  tether.update(dt, hoseEnd);
  pipe.render();
  if (first) { first = false; canvas.classList.add('on'); mark('first-frame'); setTimeout(bakeRooms, 300); }
  // Asleep: untouched for 30 s, with no dirt growing back.
  const busy = grime.update(dt) || input.busy() || spraying || wet || flying || misty;
  idle = busy ? 0 : idle + dt;
  if (idle > 30) { running = false; rotorSound.stop(); return; }
  requestAnimationFrame(n => frame(n, g));
}
// The rooms bake once with WebGL, then fade in behind the glass.
async function bakeRooms() {
  try {
    const { bakeOffices } = await import('./bake-rooms.js');
    rooms.set(await bakeOffices({ count: 8, size: touch ? 384 : 768 }));
    const t0 = performance.now();
    const fade = () => {
      rooms.level.value = Math.min(1, (performance.now() - t0) / 1200) * ROOM_LIGHT;
      wake();
      if (rooms.level.value < ROOM_LIGHT) requestAnimationFrame(fade);
    };
    fade();
  } catch (e) { console.warn('wash: rooms did not bake', e); }
}
// The rooms' light against the day outside.
const ROOM_LIGHT = 1.45;
function wake() {
  idle = 0;
  if (running || !visible) return;
  running = true;
  last = performance.now();
  const g = ++gen;
  requestAnimationFrame(n => frame(n, g));
}
function hush() { input.releaseAll(); spray(0, false); spraySound.stop(); rotorSound.stop(); }
whenVisible(stageEl, v => {
  visible = v;
  if (v) wake();
  else { running = false; hush(); }
});
// A blurred window stops the jet and the sound; the loop sleeps as usual.
addEventListener('blur', () => { blurred = true; hush(); });
addEventListener('focus', () => { blurred = false; wake(); });
place();
snapCam();
resize();
wake();
