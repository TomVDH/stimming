// ZenaDrone 1000, Wash: the drone cleans an office facade. Link only.
// Wall: layout.js. Moves: pilot.js. Jet: fan.js. Building: facade.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Mesh, Group, SphereGeometry, PlaneGeometry,
  ShaderMaterial, MeshStandardMaterial, BackSide, DirectionalLight, Vector3, PMREMGenerator,
  ACESFilmicToneMapping, PCFSoftShadowMap, WebGLRenderTarget, HalfFloatType, Vector2
} from 'three';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { bloomPass } from '../../../shared/three-post.js';
import { initPage, whenVisible, reduced, stage as mark, pageReady, pixelRatio, onQuality, quality, audioKit } from '../../../shared/stim.js';
import { intro as playIntro } from '../../../shared/intro.js';
import { SKY, skyAt } from '../../../shared/sky.js';
import { airframe } from '../../airframe.js';
import { createRotorSound } from '../../sound.js';
import { WALL, rayToWall, dragToWall } from './layout.js';
import { footprint, fanAngle, easeAngle, substeps } from './fan.js';
import { createInput } from './input.js';
import { createPilot } from './pilot.js';
import { createFacade } from './facade.js';
import { createGrime } from './grime.js';
import { createWater } from './water.js';
import { createPatch } from './patch.js';
import { createJet } from './jet.js';
import { createTether } from './tether.js';
import { createMist } from './mist.js';
import { envCity } from './city.js';

const stageEl = document.getElementById('stage');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const touch = matchMedia('(pointer: coarse)').matches;
const q = new URLSearchParams(location.search);
// Loop state comes first: setup calls wake().
let running = false, visible = true, last = 0, idle = 0, first = true;
playIntro({ ready: pageReady(9000) });
mark('build');

/* ---------- bar ---------- */
const act = { reset() {} };
const help = touch ? [
  ['drag', 'Spray the wall; the drone follows your finger'],
  ['drag', 'Two fingers: move the drone without spraying'],
  ['scroll', 'Closer to the wall or further away']
] : [
  ['drag', 'Spray the wall; the drone follows the pointer'],
  ['right-drag', 'Move the drone without spraying'],
  ['WASD', 'Move along the wall'],
  ['space', 'Spray where the drone is'],
  ['Q', 'Closer to the wall'],
  ['E', 'Further from the wall'],
  ['scroll', 'Closer or further'],
  ['gamepad', 'Left stick moves, right trigger sprays, bumpers set the distance']
];
const ui = initPage({ id: 'drone', home: '../../../index.html', signal: true, bar: {
  actions: [
    // Reset trails a turnaround arrow; the shell draws it in the toy's ink.
    { verb: 'reset', key: 'R', label: 'Reset<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>', onPress: () => act.reset() }
  ],
  keys: touch ? [['drag', 'spray'], ['drag', 'two fingers: move']] : [['drag', 'spray'], ['right-drag', 'move'], ['scroll', 'distance']],
  help,
  quality: true,
  reset: () => act.reset()
} });

/* ---------- renderer ---------- */
const canvas = document.createElement('canvas');
stageEl.prepend(canvas);
let renderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  stageEl.querySelector('.fail').hidden = false;
  ui?.hideControls();
  mark('first-frame');
  throw e;
}
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  const fail = stageEl.querySelector('.fail');
  fail.textContent = 'The graphics context was lost. Reload the page.';
  fail.hidden = false;
  running = false;
});

const scene = new Scene();
const camera = new PerspectiveCamera(50, 1, 0.05, 3000);

/* ---------- sky and sun ---------- */
// A clear late afternoon from the shared sky palette.
const SKYP = skyAt(16.5);
// The sun comes from the left and in front, about 25 degrees up.
// It rakes across the facade for glints.
const sunDir = new Vector3(-0.75, 0.42, 0.52).normalize();
scene.fog = new FogExp2(new Color().fromArray(SKYP.mid), 0.0035);

function skyMesh() {
  return new Mesh(new SphereGeometry(2000, 48, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: {
      uSun: { value: sunDir }, uZen: { value: new Vector3(...SKYP.zen) }, uMid: { value: new Vector3(...SKYP.mid) },
      uBand: { value: new Vector3(...SKYP.band) }, uAnti: { value: new Vector3(...SKYP.anti) },
      uStars: { value: SKYP.stars }
    },
    vertexShader: `varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uSun, uZen, uMid, uBand, uAnti; uniform float uStars; varying vec3 vDir;
      ${SKY}
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = skSky(d, uSun, uZen, uMid, uBand, uAnti, uStars, 0.0);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
}
const sky = skyMesh();
sky.renderOrder = -1;
scene.add(sky);
// The glass reflects the sky and the street, captured from the street's middle.
{
  const pm = new PMREMGenerator(renderer), env = new Scene();
  env.add(skyMesh(), envCity());
  scene.environment = pm.fromScene(env, 0.04, 1, 4000).texture;
  scene.environmentIntensity = 0.8;
  env.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
  pm.dispose();
}
const sun = new DirectionalLight(new Color(1, 0.88, 0.74), 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 90 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);

/* ---------- the place ---------- */
const facade = createFacade(renderer);
scene.add(facade.mesh);
// ?dev&clean starts the wall clean.
const FU = facade.material.userData;
// The detail patch: a 10 m square round the drone with fine maps.
const patch = createPatch();
const grime = createGrime(renderer, { size: touch ? 1024 : 2048, patchSize: touch ? 1024 : 2048, clean: q.has('dev') && q.has('clean') });
FU.uDirt.value = grime.texture;
FU.uDirtHi.value = grime.hi;
// The water maps' sizes follow quality; touch devices get the light ones.
const waterSizes = () => touch ? [512, 512] : quality() === 'high' ? [1024, 2048] : [1024, 1024];
let water = null, waterKey = '';
function makeWater() {
  const [size, patchSize] = waterSizes();
  if (water && waterKey === `${size}/${patchSize}`) return;
  waterKey = `${size}/${patchSize}`;
  water?.dispose();
  water = createWater(renderer, { size, patchSize, dirt: grime.texture, dirtHi: grime.hi, still: reduced() });
  FU.uWater.value = water.texture;
  FU.uWaterHi.value = water.hi;
  if (patchSet) water.setPatch(patch);
}
let patchSet = false;
makeWater();
onQuality(() => { makeWater(); wake(); });
FU.uStill.value = reduced() ? 1 : 0;
/** Keep the patch round the jet; carry both maps over when it moves. */
function follow() {
  if (!patch.follow(pose.x, pose.y + NOZZLE.dy)) return;
  grime.setPatch(patch);
  water.setPatch(patch);
  FU.uPatch.value.fromArray(patch.rect());
  patchSet = true;
}
// Water runs and dries this long after the last spray; then the loop may sleep.
const WATER_S = 25;
// Clocks of capped steps: a hidden tab neither skips drying nor jumps the ripples.
let sinceSpray = 1e9, wclock = 0, jclock = 0;
const ground = new Mesh(new PlaneGeometry(600, 600), new MeshStandardMaterial({ color: 0x8a847c, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
ground.position.set(WALL.w / 2, 0, 0);
ground.receiveShadow = true;
scene.add(ground);

/* ---------- the drone ---------- */
const pilot = createPilot({ still: reduced() });
// The rig takes tilts in world axes; the craft inside faces the wall.
const rig = new Group();
const craft = airframe({ livery: 'indigo', tone: 'b', det: 2, scale: 1.5 });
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
  rig.rotation.set(pose.pitch, 0, pose.roll);
}

function look(dt, t) {
  // Props: as Zena's, a slow spin to the eye, then a blur disc.
  for (const p of U.props) p.rotation.y += p.userData.dir * 9 * Math.PI * 2 * dt;
  U.carbon.opacity = clamp(1.15 - HOVER_RPS / 45, 0.16, 1);
  U.discM.opacity = clamp((HOVER_RPS - 10) / 60, 0, 0.16);
  const sp = U.sprites;
  sp.core.opacity = 0.85; sp.bloom.opacity = 0.12; sp.flare.opacity = 0.1;
  // Front strobes: a double blink every 1.2 s.
  const ph = t % 1.2;
  sp.strobe.opacity = ph < 0.05 || (ph > 0.14 && ph < 0.19) ? 1 : 0;
  sun.position.copy(rig.position).addScaledVector(sunDir, 45);
  sun.target.position.copy(rig.position);
}

/* ---------- the jet and the tether ---------- */
const jet = createJet(scene, {
  sunDir, sunCol: sun.color, sky: new Color(0.62, 0.66, 0.72), fog: new Color().fromArray(SKYP.mid), fogL: 1 / 0.0035, touch
});
const tether = createTether(scene);
const mist = createMist(renderer, scene, { sunDir, sunCol: sun.color, sky: new Color(0.62, 0.66, 0.72), touch });
let misty = false;
const hoseEnd = { x: 0, y: 0, z: 0, vx: 0 };
// The jet's look this frame: null while it is off.
let shot = null;
const shotNozzle = [0, 0, 0], shotHit = [0, 0];
const nozzle = [0, 0, 0], ahead = [0, 0, -1];
let angle = 0, lastUV = null;

/** @returns the stroke this frame, or null */
function spray(dt, on) {
  if (on && !spraying) { pilot.kick(); if (touch) navigator.vibrate?.(8); }
  spraying = on;
  nozzle[0] = pose.x; nozzle[1] = pose.y + NOZZLE.dy; nozzle[2] = pose.z + NOZZLE.dz;
  const hit = on ? rayToWall(nozzle, ahead) : null;
  FU.uJetOn.value = hit ? 1 : 0;
  if (!hit) { lastUV = null; shot = null; return null; }
  const fp = footprint(hit.t), uv = [hit.u, hit.v];
  const from = lastUV || uv;
  // The fan follows the drone's smooth velocity, not the hit's wobble.
  if (pose.speed > 0.05) angle = easeAngle(angle, fanAngle(angle, pose.vx, pose.vy), 1 - Math.exp(-10 * dt));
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
  FU.uJ.value.set(hit.x - cx * fp.half, hit.y - cy * fp.half, hit.x + cx * fp.half, hit.y + cy * fp.half);
  return stroke;
}

// Water reads the dirt before the stamp lifts it; drying mud leaves streaks.
function wash(dt, stroke) {
  sinceSpray = stroke ? 0 : sinceSpray + dt;
  if (sinceSpray > WATER_S) return false;
  wclock += dt;
  FU.uTime.value = wclock;
  water.step(dt, wclock, stroke);
  if (stroke) grime.stamp(stroke, dt);
  grime.deposit(water.hi, water.texture, dt);
  grime.writeBack();
  return true;
}

act.reset = () => { grime.regrow(); water.clear(); mist.clear(); sinceSpray = 1e9; wake(); };

/* ---------- input and sound ---------- */
const input = createInput(canvas, camera, {
  // The jet lands under the pointer: the drone sits a little above it.
  aim: (x, y) => pilot.aim(x, y - NOZZLE.dy),
  nudge: (dx, dy) => pilot.nudge(dx, dy),
  drag: (dx, dy) => {
    const [mx, my] = dragToWall(dx, dy, camera.fov, camera.position.z, canvas.clientHeight || 1);
    pilot.nudge(mx, my);
  },
  dist: dm => pilot.setDist(pilot.dist + dm),
  hold: () => pilot.hold(),
  fling: (vx, vy) => {
    const [mx, my] = dragToWall(vx, vy, camera.fov, camera.position.z, canvas.clientHeight || 1);
    pilot.fling(mx, my);
  },
  wake: () => wake()
});
const kit = audioKit({ gain: 0.6 });
const rotorSound = createRotorSound(kit, U.props.length);
const rps = U.props.map(() => HOVER_RPS);
const proj = new Vector3();
function hear(dt, t) {
  proj.copy(rig.position).project(camera);
  // The rotors work harder as the craft speeds up or brakes.
  rotorSound.update({ rps, load: 1 + Math.min(0.8, Math.hypot(pose.ax, pose.ay) * 0.12), dist: camera.position.distanceTo(rig.position), pan: proj.z < 1 ? proj.x : 0,
    closing: 0, onboard: false, near: clamp(1 - pose.y / 3, 0, 1) }, dt, t);
}

/* ---------- camera ---------- */
// Chase: back and to one side, looking at the wall ahead of the drone.
const CHASE = { side: 2, up: 0.8, back: 6 };
const camPos = new Vector3(), camAim = new Vector3(), want = new Vector3(), wantAim = new Vector3();
function chaseWant() {
  want.set(pose.x + CHASE.side, pose.y + CHASE.up, pose.z + CHASE.back);
  wantAim.set(pose.x, pose.y - 0.3, 0);
}
function snapCam() { chaseWant(); camPos.copy(want); camAim.copy(wantAim); }
// The camera rides a soft spring and leads the drone a little, so moves glide.
const camV = new Vector3(), aimV = new Vector3(), CAM_W = 3.2, LEAD = 0.35;
function springTo(x, xv, goal, dt) {
  // Critically damped: no wobble, no lag at the start.
  const f = CAM_W * CAM_W, d = 2 * CAM_W;
  xv.x += (f * (goal.x - x.x) - d * xv.x) * dt; xv.y += (f * (goal.y - x.y) - d * xv.y) * dt; xv.z += (f * (goal.z - x.z) - d * xv.z) * dt;
  x.addScaledVector(xv, dt);
}
function updateCam(dt) {
  chaseWant();
  want.x += pose.vx * LEAD; want.y += pose.vy * LEAD;
  wantAim.x += pose.vx * LEAD; wantAim.y += pose.vy * LEAD;
  springTo(camPos, camV, want, dt); springTo(camAim, aimV, wantAim, dt);
  camera.position.copy(camPos);
  camera.lookAt(camAim);
  sky.position.copy(camera.position);
}

/* ---------- loop ---------- */
let W = 1, H = 1, dpr = 1;
// Bloom: only the sun's glints in the spray and on wet glass glow.
const composer = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloomPass(THREE, UnrealBloomPass, { strength: 0.35, radius: 0.5, threshold: 1.0, renderer, dirt: 0.4 }));
composer.addPass(new OutputPass());
const buf = new Vector2();
function resize() {
  W = Math.max(1, stageEl.clientWidth); H = Math.max(1, stageEl.clientHeight);
  dpr = pixelRatio(W, H);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(dpr);
  composer.setSize(W, H);
  renderer.getDrawingBufferSize(buf);
  jet.resize(buf.x, buf.y);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  wake();
}
new ResizeObserver(resize).observe(stageEl);
onQuality(resize);

// One loop at a time: a stale frame from before a hide sees an old generation.
let gen = 0, blurred = false;
function frame(now, g) {
  if (!running || g !== gen) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const t = now / 1000;
  const inp = input.read(dt);
  pose = pilot.step(dt, t, spraying);
  place();
  // A press flies dry to its point, then the jet opens.
  follow();
  const wet = wash(dt, spray(dt, inp.spray && (spraying || pilot.near(0.35))));
  look(dt, t);
  updateCam(dt);
  if (!blurred) hear(dt, t);
  // The jet and the hose draw on their own clock of capped steps.
  jclock += dt;
  jet.update(dt, jclock, shot);
  misty = mist.update(dt, shot);
  hoseEnd.x = pose.x; hoseEnd.y = pose.y - 0.25; hoseEnd.z = pose.z; hoseEnd.vx = pose.vx;
  tether.update(dt, hoseEnd);
  composer.render();
  if (first) { first = false; canvas.classList.add('on'); mark('first-frame'); }
  // Asleep: untouched for 30 s, with no dirt growing back.
  const busy = grime.update(dt) || input.busy() || spraying || wet || misty;
  idle = busy ? 0 : idle + dt;
  if (idle > 30) { running = false; rotorSound.stop(); return; }
  requestAnimationFrame(n => frame(n, g));
}
function wake() {
  idle = 0;
  if (running || !visible) return;
  running = true;
  last = performance.now();
  const g = ++gen;
  requestAnimationFrame(n => frame(n, g));
}
function hush() { input.releaseAll(); spray(0, false); rotorSound.stop(); }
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
