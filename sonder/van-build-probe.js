// @ts-check
// Sonder probe: a CS2 tower with Sonder's own rooms behind its panes.
// The tower is Smilies' Vancouver Condos Pack; it stays on this machine.
// Bake it first: python sonder/bake/cs2/probe.py
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Color, Vector3, Vector4, Group,
  ACESFilmicToneMapping, PlaneGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial,
  TextureLoader, SRGBColorSpace, DoubleSide, BoxGeometry, InstancedMesh, Matrix4,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeRoomBook, roomPatch, roomUniforms } from '../shared/megacity/near/rooms.js';
import { makeFolk } from '../shared/megacity/near/folk.js';
import { makeTv } from './tv.js';
import { makeLife } from './life.js';
import { planTower, slidersOf, BASE, FLOOR, FLOORS } from './van-build-plan.js';

const DATA = './bake/raw/cs2/';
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

const res = await fetch(DATA + 'tower.json');
if (!res.ok) {
  $('info').textContent = 'No baked tower.\nRun: python sonder/bake/cs2/probe.py';
  throw new Error('probe: no bake');
}
const T = await res.json();
const tower = new Group();
scene.add(tower);

// The body keeps its own texture; the glass part stays clear.
const tex = await new TextureLoader().loadAsync(DATA + 'body.jpg').catch(() => null);
if (tex) { tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8; }
const solid = new MeshStandardMaterial({ map: tex, roughness: 0.85 });
const clear = new MeshStandardMaterial({ color: 0x9fb6c8, roughness: 0.1, transparent: true, opacity: 0.25, depthWrite: false });
const part = (m, mat) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(m.pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(m.uv, 2));
  g.setIndex(m.idx);
  g.computeVertexNormals();
  return new Mesh(g, mat);
};
for (const m of T.body) tower.add(part(m, solid));
for (const m of T.glass) tower.add(part(m, clear));

// The flats: each window column is one mesh over all its floors.
// The street and the roof floor keep the rooms that the bake chained.
const book = makeRoomBook(256);
book.tvU.value = tv.texture;
book.folkU.value = folk.texture;
let seed = 7;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const life = makeLife(book, rng, { reduced: () => true });
const glass = new MeshStandardMaterial({ color: 0x5a6470, roughness: 0.3, metalness: 0.1 });
const flats = planTower(T.panes), P = flats.plan, N = flats.cols;
const slot = book.alloc(N, FLOORS), shell = book.setPlan(slot, P);
life.add(slot, (f, c) => P[(f * N + c) * 4 + 3] >= 0, (f, c) => Math.max(P[(f * N + c) * 4 + 3], 0) % 1024, (f, c) => Math.floor(Math.max(P[(f * N + c) * 4 + 2], 0) % 256 / 32));
book.furnish(slot, P);
for (const c of flats.columns) {
  const pos = [], uv = [], nor = [], idx = [];
  for (const q of c.quads) {
    const i = pos.length / 3, [n0, n1] = c.offs, len = Math.hypot(c.span, n1 - n0);
    // A pane on the curve stands a little off the room's straight front.
    pos.push(0, q.y, n0, c.span, q.y, n1, c.span, q.y + q.h, n1, 0, q.y + q.h, n0);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let k = 0; k < 4; k++) nor.push((n0 - n1) / len, 0, c.span / len);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const mat = glass.clone();
  roomPatch(mat, roomUniforms(book, U.uRoomT, new Vector4(slot.x0 + c.col0, slot.y0, 1, FLOORS), new Vector4(c.span, c.span, FLOOR, 0), U.uSheen, c.turn, new Vector3(shell.x + c.col0 * 2, shell.y, slot.x0)), S.lite);
  const m = new Mesh(g, mat);
  m.position.set(c.x, BASE, c.z);
  m.rotation.y = c.turn * Math.PI / 2;
  tower.add(m);
}
const quadOf = (p, mat) => {
  const m = new Mesh(new PlaneGeometry(p.w, p.h).translate(p.w / 2, p.h / 2, 0), mat);
  m.position.fromArray(p.o);
  m.rotation.y = p.r;
  tower.add(m);
};
const frosted = new MeshStandardMaterial({ color: 0x3a444c, roughness: 0.9, side: DoubleSide });
for (const i of flats.screens) quadOf(T.panes[i], frosted);
// Sliding balcony doors: one leaf stands proud of the glass and runs over the fixed one.
const bars = [], leaves = [];
for (const { pane: p, f, id, out, leaf: [u0, u1] } of slidersOf(T.panes)) {
  const at = new Matrix4().makeRotationY(p.r).setPosition(p.o[0], p.o[1], p.o[2]);
  const bar = (list, a, b, y0, y1, n0, n1) => list.push(at.clone().multiply(new Matrix4().makeTranslation((a + b) / 2, (y0 + y1) / 2, out * (n0 + n1) / 2)).multiply(new Matrix4().makeScale(b - a, y1 - y0, n1 - n0)));
  const top = Math.min(p.h - 0.02, 2.12), w = u1 - u0, way = u0 < 0.5 ? 1 : -1, h = Math.abs(Math.sin(f * 127.1 + id * 311.7) * 43758.5453) % 1;
  // A quarter stand open, a fifth are ajar.
  const slid = h < 0.25 ? w * (0.55 + h) : h < 0.45 ? 0.14 : 0, a = u0 + way * slid, b = u1 + way * slid;
  // The head and the track run the full width.
  bar(bars, 0, p.w, top, top + 0.09, 0.03, 0.14);
  bar(bars, 0, p.w, 0, 0.05, 0.03, 0.17);
  bar(bars, a, a + 0.08, 0.05, top, 0.08, 0.13);
  bar(bars, b - 0.08, b, 0.05, top, 0.08, 0.13);
  bar(bars, a, b, top - 0.08, top, 0.08, 0.13);
  bar(bars, a, b, 0.05, 0.2, 0.08, 0.13);
  // The pull handle is on the stile that leads.
  const grip = way > 0 ? a + 0.04 : b - 0.04;
  bar(bars, grip - 0.015, grip + 0.015, 0.85, 1.25, 0.13, 0.18);
  bar(leaves, a + 0.08, b - 0.08, 0.2, top - 0.08, 0.1, 0.11);
}
const metal = new MeshStandardMaterial({ color: 0xb4bcc4, roughness: 0.45, metalness: 0.2 });
const film = new MeshStandardMaterial({ color: 0x8fa6b8, roughness: 0.1, transparent: true, opacity: 0.12, depthWrite: false });
for (const [list, mat] of /** @type {[Matrix4[], any][]} */ ([[bars, metal], [leaves, film]])) {
  const m = new InstancedMesh(new BoxGeometry(1, 1, 1), mat, list.length);
  list.forEach((x, i) => m.setMatrixAt(i, x));
  m.computeBoundingSphere();
  tower.add(m);
}
const rest = new Set(flats.rest);
for (const run of T.runs) {
  if (!run.panes.some(i => rest.has(i))) continue;
  const n = run.panes.length, slot = book.alloc(n, 1), shell = book.setPlan(slot, new Float32Array(run.plan.flat()));
  life.add(slot, undefined, (f, c) => run.plan[c][3], (f, c) => Math.floor(run.plan[c][2] / 32));
  run.panes.forEach((pi, c) => {
    if (!rest.has(pi)) return;
    const p = T.panes[pi], mat = glass.clone();
    // The shader keeps a 0.32 m slab band over the pane.
    roomPatch(mat, roomUniforms(book, U.uRoomT, new Vector4(slot.x0 + c, slot.y0, 1, 1), new Vector4(p.w, p.w, p.h + 0.32, 0), U.uSheen, ((Math.round(p.r / (Math.PI / 2)) % 4) + 4) % 4, new Vector3(shell.x + c * 2, shell.y, slot.x0)), S.lite);
    quadOf(p, mat);
  });
}
function settle() {
  life.night(S.share);
  life.busy(1);
  for (let k = 0; k < 400; k++) life.tick(0.5);
  book.flush(renderer);
}
settle();
$('share').addEventListener('input', e => { S.share = +e.target.value; $('shareV').textContent = e.target.value; settle(); });

const box = { min: new Vector3(Infinity, Infinity, Infinity), max: new Vector3(-Infinity, -Infinity, -Infinity) };
for (const m of T.body) for (let i = 0; i < m.pos.length; i += 3) {
  const v = new Vector3(m.pos[i], m.pos[i + 1], m.pos[i + 2]);
  box.min.min(v); box.max.max(v);
}
const H = box.max.y;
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
