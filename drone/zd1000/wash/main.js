// ZenaDrone 1000, Wash: the drone cleans an office facade. Link only.
// Wall: layout.js. Moves: pilot.js. Jet: fan.js. Building: facade.js.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Mesh, Group, SphereGeometry, PlaneGeometry,
  ShaderMaterial, MeshStandardMaterial, BackSide, DirectionalLight, Vector3, PMREMGenerator,
  ACESFilmicToneMapping, PCFSoftShadowMap
} from 'three';
import { initPage, whenVisible, reduced, stage as mark, pageReady, pixelRatio, onQuality } from '../../../shared/stim.js';
import { intro as playIntro } from '../../../shared/intro.js';
import { SKY, skyAt } from '../../../shared/sky.js';
import { airframe } from '../../airframe.js';
import { WALL } from './layout.js';
import { createPilot } from './pilot.js';
import { createFacade } from './facade.js';
import { createGrime } from './grime.js';

const stageEl = document.getElementById('stage');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const touch = matchMedia('(pointer: coarse)').matches;
const q = new URLSearchParams(location.search);
// Loop state comes first: setup calls wake().
let running = false, visible = true, last = 0, idle = 0, first = true;
playIntro({ ready: pageReady(9000) });
mark('build');

/* ---------- bar ---------- */
const ui = initPage({ id: 'drone', home: '../../../index.html', signal: true, bar: {
  keys: touch ? [['drag', 'spray']] : [['drag', 'spray'], ['right-drag', 'move'], ['scroll', 'distance']],
  help: [['drag', 'Spray the wall; the drone follows']],
  quality: true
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
// Reflections in the glass come from the sky itself.
{
  const pm = new PMREMGenerator(renderer), env = new Scene();
  env.add(skyMesh());
  scene.environment = pm.fromScene(env, 0.04, 1, 4000).texture;
  scene.environmentIntensity = 0.8;
  env.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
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
const grime = createGrime(renderer, { clean: q.has('dev') && q.has('clean') });
facade.material.userData.uDirt.value = grime.texture;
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

/* ---------- camera ---------- */
// Chase: back and to one side, looking at the wall ahead of the drone.
const CHASE = { side: 2, up: 0.8, back: 6, lag: 3 };
const camPos = new Vector3(), camAim = new Vector3(), want = new Vector3(), wantAim = new Vector3();
function chaseWant() {
  want.set(pose.x + CHASE.side, pose.y + CHASE.up, pose.z + CHASE.back);
  wantAim.set(pose.x, pose.y - 0.3, 0);
}
function snapCam() { chaseWant(); camPos.copy(want); camAim.copy(wantAim); }
function updateCam(dt) {
  chaseWant();
  const k = 1 - Math.exp(-CHASE.lag * dt);
  camPos.lerp(want, k); camAim.lerp(wantAim, k);
  camera.position.copy(camPos);
  camera.lookAt(camAim);
  sky.position.copy(camera.position);
}

/* ---------- loop ---------- */
let W = 1, H = 1, dpr = 1;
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

function frame(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  pose = pilot.step(dt, t, spraying);
  place();
  look(dt, t);
  updateCam(dt);
  renderer.render(scene, camera);
  if (first) { first = false; canvas.classList.add('on'); mark('first-frame'); }
  // Asleep: untouched for 30 s, with no dirt growing back.
  idle = grime.update(dt) ? 0 : idle + dt;
  if (idle > 30) { running = false; return; }
  requestAnimationFrame(frame);
}
function wake() {
  idle = 0;
  if (running || !visible) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}
whenVisible(stageEl, v => {
  visible = v;
  if (v) wake();
  else running = false;
});
place();
snapCam();
resize();
wake();
