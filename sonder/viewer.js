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
import { makeLife } from './life.js';
import { dressTower } from './field.js';

const $ = id => /** @type {any} */ (document.getElementById(id));
const canvas = $('c');
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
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
const S = { kind: 'point', seed: 11, share: 0, wire: false, lit: false, spin: false };

for (const k of Object.keys(VAN_TOWERS)) $('kind').add(new Option(k, k));

function build() {
  holder.clear();
  trash.forEach(o => o.dispose?.());
  trash = [];
  book?.texture.dispose();
  book = makeRoomBook(256);
  // A fixed seed: the same rooms each time, so a change shows plainly.
  let a = 7;
  const rng = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  life = makeLife(book, rng, { reduced: () => true });
  tower = makeVanTower(keep, S.kind, S.seed);
  slot = dressTower(tower, U, keep, book, life);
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
function view(kind) {
  const h = tower.height;
  const at = {
    front: [[0, h * 0.5, h * 1.6], [0, h * 0.5, 0]],
    corner: [[h * 1.1, h * 0.55, h * 1.1], [0, h * 0.5, 0]],
    close: [[6, h * 0.45, 26], [0, h * 0.45, 0]],
    top: [[h * 0.4, h * 1.4, h * 0.5], [0, h, 0]],
  }[kind];
  camera.position.fromArray(at[0]);
  controls.target.fromArray(at[1]);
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
for (const v of ['front', 'corner', 'close', 'top']) $(v).addEventListener('click', () => view(v));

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
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - t0) / 1000, 0.1);
  t0 = now;
  U.uRoomT.value += dt;
  if (S.spin) holder.rotation.y += dt * 0.2;
  controls.update();
  renderer.render(scene, camera);
});
