// @ts-check
// Sonder probe: a CS2 tower with Sonder's own rooms behind its panes.
// The tower is Smilies' Vancouver Condos Pack; it stays on this machine.
// Bake it first: python sonder/bake/cs2/probe.py
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Color, Vector3, Vector4, Group,
  ACESFilmicToneMapping, PlaneGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial,
  TextureLoader, SRGBColorSpace,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeRoomBook, roomPatch, roomUniforms } from '../shared/megacity/near/rooms.js';
import { makeFolk } from '../shared/megacity/near/folk.js';
import { makeTv } from './tv.js';
import { makeLife } from './life.js';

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

// A run is one row of panes on one floor; the bake splits it into rooms.
// Each run takes one book row, so a room's panes share its owner's light.
// Each pane is one window with its own frame: x across from its left edge, y up, z out.
const book = makeRoomBook(256);
book.tvU.value = tv.texture;
book.folkU.value = folk.texture;
let seed = 7;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const life = makeLife(book, rng, { reduced: () => true });
const glass = new MeshStandardMaterial({ color: 0x5a6470, roughness: 0.3, metalness: 0.1 });
for (const run of T.runs) {
  const n = run.panes.length, slot = book.alloc(n, 1);
  const plan = new Float32Array(run.plan.flat());
  const shell = book.setPlan(slot, plan);
  life.add(slot, undefined, (f, c) => run.plan[c][3], (f, c) => Math.floor(run.plan[c][2] / 32));
  run.panes.forEach((pi, c) => {
    const p = T.panes[pi];
    const turn = ((Math.round(p.r / (Math.PI / 2)) % 4) + 4) % 4;
    const mat = glass.clone();
    // The shader keeps a 0.32 m slab band above the pane; the floor height makes room for it.
    roomPatch(mat, roomUniforms(book, U.uRoomT, new Vector4(slot.x0 + c, slot.y0, 1, 1), new Vector4(p.w, p.w, p.h + 0.32, 0), U.uSheen, turn, new Vector3(shell.x + c * 2, shell.y, slot.x0)), S.lite);
    const m = new Mesh(new PlaneGeometry(p.w, p.h).translate(p.w / 2, p.h / 2, 0), mat);
    m.position.fromArray(p.o);
    m.rotation.y = p.r;
    tower.add(m);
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
Object.assign(globalThis, { __probe: { camera, controls, view, life, book } });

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
