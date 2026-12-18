// @ts-check
// Sonder probe: a CS2 tower with Sonder's own rooms behind its panes.
// The tower is Smilies' Vancouver Condos Pack; it stays on this machine.
// Bake it first: python sonder/bake/cs2/probe.py
import { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Color, Vector3, ACESFilmicToneMapping } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { makeFolk } from '../shared/megacity/near/folk.js';
import { makeTv } from './tv.js';
import { makeLife } from './life.js';
import { loadBuild, makeBuildTower } from './van-build-tower.js';

const $ = id => /** @type {any} */ (document.getElementById(id));
const canvas = $('c');
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
const folk = makeFolk(renderer);
const tv = makeTv('../shared/loops/');
tv.play(true);
const scene = new Scene();
scene.background = new Color(0x0b0e14);
const camera = new PerspectiveCamera(30, 1, 0.5, 4000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
const hemi = new HemisphereLight(0x8090b0, 0x302418, 1.4);
const moon = new DirectionalLight(0xb8c8ff, 0.4);
moon.position.set(300, 400, 200);
scene.add(hemi, moon);
const U = { uRoomT: { value: 0 }, uSheen: { value: new Color(0.05, 0.06, 0.09) } };
const S = { share: 0.3, lite: new URLSearchParams(location.search).has('lite') };

const model = await loadBuild();
if (!model) {
  $('info').textContent = 'No baked tower.\nRun: python sonder/bake/cs2/probe.py';
  throw new Error('probe: no bake');
}
const { T } = model;
const book = makeRoomBook(256);
book.tvU.value = tv.texture;
book.folkU.value = folk.texture;
let seed = 7;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const life = makeLife(book, rng, { reduced: () => true });
const t = makeBuildTower(o => o, U, book, life, model, { color: 0x5a6470, roughness: 0.3, metalness: 0.1 });
if (S.lite) for (const f of t.faces) f.mesh.material = f.lite;
scene.add(t.group);
const { flats } = t;
function settle() {
  life.night(S.share);
  life.busy(1);
  for (let k = 0; k < 400; k++) life.tick(0.5);
  book.flush(renderer);
}
settle();
$('share').addEventListener('input', e => { S.share = +e.target.value; $('shareV').textContent = e.target.value; settle(); });

const H = t.top;
const views = {
  whole: [[0.8, 0.35, 1], H * 1.6, [0, H * 0.5, 0]],
  close: [[0.6, 0.05, 1], 22, [0, H * 0.62, 0]],
  street: [[0.4, -0.15, 1], 30, [0, 8, 0]],
};
function view(k) {
  const [dir, dist, at] = views[k];
  controls.target.fromArray(at);
  camera.position.fromArray(dir).normalize().multiplyScalar(dist).add(controls.target);
}
for (const k of Object.keys(views)) $(k).addEventListener('click', () => view(k));
$('info').textContent = `${T.model}\n${T.panes.length} panes, ${H.toFixed(0)} m\n${T.source}`;

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
view('close');
Object.assign(globalThis, { __probe: { camera, controls, view, life, book, renderer, flats, scene } });

let t0 = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - t0) / 1000, 0.1);
  t0 = now;
  U.uRoomT.value += dt;
  life.tick(dt);
  book.flush(renderer);
  tv.draw(now);
  controls.update();
  renderer.render(scene, camera);
});
