// @ts-check
// Sonder: one tower model on a turntable, to perfect it.
// It uses the same tower, rooms and life as the toy.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Color, Vector3, Group,
  ACESFilmicToneMapping, PlaneGeometry, Mesh, MeshStandardMaterial,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeVanTower, VAN_TOWERS } from '../shared/megacity/vancouver.js';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { makeFolk } from '../shared/megacity/near/folk.js';
import { makeTv } from './tv.js';

const tv = makeTv('../shared/loops/');
tv.play(true);
import { makeLife } from './life.js';
import { bayShape } from './van-bay-shape.js';
import { loadBuild, makeBuildTower } from './van-build-tower.js';
import { dressTower } from './field.js';

const $ = id => /** @type {any} */ (document.getElementById(id));
const canvas = $('c');
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
const folk = makeFolk(renderer);
const scene = new Scene();
scene.background = new Color(0x0b0e14);
const camera = new PerspectiveCamera(30, 1, 1, 4000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
const hemi = new HemisphereLight(0x8090b0, 0x302418, 1.4);
const moon = new DirectionalLight(0xb8c8ff, 0.4);
moon.position.set(300, 400, 200);
scene.add(hemi, moon);
const ground = new Mesh(new PlaneGeometry(400, 400), new MeshStandardMaterial({ color: 0x15181d, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const U = {
  uRoomT: { value: 0 }, uSheen: { value: new Color(0.05, 0.06, 0.09) },
};
const holder = new Group();
scene.add(holder);
let trash = [], book = null, life = null, tower = null, slot = null;
const keep = o => { trash.push(o); return o; };
const S = { floors: 30, kind: 'bay-facet', seed: 11, share: 0, wire: false, lit: false, spin: false };

// Our own tower's three fronts, newest first, then the five older kinds.
const BAYS = { 'bay-facet': ['facet', 'Vancouver combo MOD'], 'bay-sweep': ['sweep', 'ours: sweeping glass'], 'bay-turn': ['turn', 'ours: flat, turn, flat'], 'bay-steps': ['steps', 'ours: stepped, first version'] };
for (const [k, [, label]] of Object.entries(BAYS)) $('kind').add(new Option(label, k));
// The borrowed model shows only on a machine that has its data.
const MODEL = await loadBuild();
if (MODEL) $('kind').add(new Option('Vancouver model (borrowed)', 'model'));
for (const k of Object.keys(VAN_TOWERS)) $('kind').add(new Option(`${k} (older)`, k));
// `?kind=` opens one of them.
const asked = new URLSearchParams(location.search).get('kind');
if (asked && (BAYS[asked] || VAN_TOWERS[asked] || (asked === 'model' && MODEL))) S.kind = asked;
$('kind').value = S.kind;

function build() {
  holder.clear();
  trash.forEach(o => o.dispose?.());
  trash = [];
  book?.texture.dispose();
  book = makeRoomBook(512);
  book.tvU.value = tv.texture;
  book.folkU.value = folk.texture;
  // A fixed seed: the same rooms each time, so a change shows plainly.
  let a = 7;
  const rng = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  life = makeLife(book, rng, { reduced: () => true });
  tower = BAYS[S.kind] ? makeVanTower(keep, 'bay', S.seed, { shape: bayShape({ front: BAYS[S.kind][0], floors: S.floors }) }) : makeVanTower(keep, S.kind, S.seed);
  if (S.kind === 'model') { tower = makeBuildTower(keep, U, book, life, MODEL); Object.assign(tower, { floors: tower.slot.floors, cols: tower.slot.cols }); }
  slot = tower.slot ?? dressTower(tower, U, keep, book, life);
  holder.add(tower.group);
  applyShare();
  setWire();
  const bal = tower.balconies.length;
  $('info').textContent = `${S.kind}  ${tower.floors} floors  ${tower.cols} cols\nheight ${tower.height.toFixed(1)} m  top ${tower.top.toFixed(1)} m\nfaces ${tower.faces.length}  balconies ${bal}`;
}
// Night 0 is dusk, 1 is 3 a.m.; the life settles to that night's share.
function applyShare() {
  life.night(S.share);
  life.busy(1);
  for (let k = 0; k < 400; k++) life.tick(0.5);
  // All lit: one tap lights each dark window.
  if (S.lit) for (const f of tower.faces) for (let fl = 0; fl < f.floors; fl++) for (let c = 0; c < f.cols.length; c++) {
    if (life.state(slot, fl, f.col0 + c) === 'dark') life.tap(slot, fl, f.col0 + c);
  }
  life.tick(5);
  book.flush(renderer);
}
function setWire() {
  tower.group.traverse(o => { if (o.material) o.material.wireframe = S.wire; });
}
// Each view frames a span in metres, whatever the window's shape.
function view(kind) {
  const h = tower.height, k = Math.tan(camera.fov * Math.PI / 360);
  const fit = span => (span / 2) / k / Math.min(1, camera.aspect);
  const at = {
    front: [[0, 0.5, 1], h * 1.15, [0, h * 0.5, 0]],
    corner: [[0.7, 0.35, 0.7], h * 1.15, [0, h * 0.5, 0]],
    close: [[0.75, 0.2, 0.65], 18, [8, h * 0.6, 8]],
    top: [[0.5, 0.9, 0.6], 40, [0, h, 0]],
    street: [[0.25, 0.12, 1], 26, [0, 4, 16]],
    service: [[-0.35, 0.12, -1], 24, [-8, 3, -18]],
  }[kind];
  const [dir, span, target] = at;
  controls.target.fromArray(target);
  camera.position.fromArray(dir).normalize().multiplyScalar(fit(span)).add(controls.target);
}
const bind = (id, key, num = true) => $(id).addEventListener('input', e => {
  S[key] = num ? +e.target.value : e.target.value;
  const out = $(`${id}V`);
  if (out) out.textContent = e.target.value;
  if (key === 'share') { S.lit = false; $('lit').setAttribute('aria-pressed', 'false'); build(); }
  else if (key === 'amb') { hemi.intensity = 1.4 * S.amb; moon.intensity = 0.4 * S.amb; }
  else build();
});
bind('kind', 'kind', false);
bind('seed', 'seed');
bind('floors', 'floors');
bind('share', 'share');
bind('amb', 'amb');
const toggle = (id, key, then) => $(id).addEventListener('click', e => {
  S[key] = !S[key];
  e.target.setAttribute('aria-pressed', String(S[key]));
  then();
});
toggle('wire', 'wire', setWire);
toggle('lit', 'lit', build);
toggle('spin', 'spin', () => {});
for (const v of ['front', 'corner', 'close', 'top', 'street', 'service']) $(v).addEventListener('click', () => view(v));

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
build();
view('corner');

let t0 = performance.now();
if (new URLSearchParams(location.search).has('qa')) Object.assign(globalThis, { __viewer: { camera, controls, view, S, build, scene, get book() { return book; }, get slot() { return slot; }, get renderer() { return renderer; } } });
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - t0) / 1000, 0.1);
  t0 = now;
  U.uRoomT.value += dt;
  tv.draw(now);
  if (S.spin) holder.rotation.y += dt * 0.2;
  controls.update();
  renderer.render(scene, camera);
});
