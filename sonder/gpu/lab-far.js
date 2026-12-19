// @ts-check
// Sonder lab: the figures, string lights and surface grain in TSL; the far tower joins later.
// Query: ?view=figures|grain|lights, ?gl or ?gpu, ?kind=<tower kind>, ?seed=<n>, ?t=<seconds>.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { startRenderer } from '../../shared/backend.js';
import { makeVanTower, vanTowerFar, VAN_TOWERS, VAN_PAINT, FLOOR_H } from '../../shared/megacity/vancouver.js';
import { makeFolkGpu } from '../../shared/megacity/near/folk-tsl.js';
import { makeSurface } from './surface.js';
import { makeFolk } from './folk.js';
import { makeFar } from './far.js';
import { makeFarField } from './farfield.js';
import { makeRoomBook, glassU } from '../../shared/megacity/near/rooms.js';
import { makeLife } from '../life.js';

const q = new URLSearchParams(location.search), say = /** @type {HTMLElement} */ (document.getElementById('say'));
const view = q.get('view') ?? 'figures', kind = q.get('kind') ?? Object.keys(VAN_TOWERS)[0], seed = Number(q.get('seed') ?? 3);
const U = { uRoomT: TSL.uniform(Number(q.get('t') ?? 3)), uFogC: TSL.uniform(new THREE.Vector3()), uAmb: TSL.uniform(new THREE.Vector3()), uSheen: TSL.uniform(new THREE.Color()), uCam: TSL.uniform(new THREE.Vector3()), uHazeD: TSL.uniform(0.0013), uHazeH: TSL.uniform(180) };
const keep = o => o;
const rand = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** @type {(() => void)[]} */
const hooks = [];
try {
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { antialias: true, canvas: document.getElementById('c') });
  const canvas = renderer.domElement;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.5, 4000);
  scene.background = new THREE.Color(0x05070b);
  const sun = new THREE.DirectionalLight(0xb8c8ff, 1.5);
  sun.position.set(30, 80, 40);
  scene.add(new THREE.HemisphereLight(0x8aa0d0, 0x101010, 1.2), sun);
  if (view === 'field') {
    // The whole far field from the hero's place, looking down the city.
    const book = makeRoomBook(1024), life = makeLife(book, rand(7), { reduced: () => true });
    const field = makeFarField(THREE, TSL, U, { book, life, glassU, tier: q.get('tier') ?? 'high' });
    scene.add(field.object);
    life.night(0.6, 0);
    for (let i = 0; i < 300; i++) life.tick(0.5);
    book.flush();
    U.uFogC.value.set(0.02, 0.03, 0.05);
    U.uAmb.value.set(0.35, 0.4, 0.55);
    U.uSheen.value.setRGB(0.05, 0.08, 0.14);
    scene.fog = new THREE.FogExp2(0x05070b, 0.0004);
    camera.far = 12000;
    camera.position.set(0, 42, -60);
    camera.lookAt(0, 80, -1000);
    hooks.push(() => { field.update(); U.uCam.value.copy(camera.position); });
    Object.assign(globalThis, { __lab: { renderer, scene, camera, field, book, life } });
  } else if (view === 'far') {
    // Three far towers at 120, 260 and 450 m, each with its own slice of the book.
    const book = makeRoomBook(1024), life = makeLife(book, rand(7), { reduced: () => true });
    const model = vanTowerFar(keep, kind, 1);
    const far = makeFar(THREE, TSL, U, { book, paint: { ...VAN_PAINT, span: VAN_PAINT.spandrel }, glassU });
    const geo = new THREE.BufferGeometry();
    geo.index = model.geometry.index;
    for (const k of Object.keys(model.geometry.attributes)) geo.setAttribute(k, model.geometry.attributes[k]);
    const at = [[-60, -120], [30, -260], [-140, -450]], slots = new Float32Array(at.length * 4), shapes = new Float32Array(at.length * 3);
    const mesh = new THREE.InstancedMesh(geo, far.material, at.length);
    at.forEach(([x, z], j) => {
      const slot = book.alloc(model.cols, model.floors);
      life.add(slot, () => true);
      mesh.setMatrixAt(j, new THREE.Matrix4().makeTranslation(x, 0, z));
      slots.set([slot.x0, slot.y0, slot.cols, slot.floors], j * 4);
      shapes.set([j === 1 ? 4 : 0, model.podiumH, j * 0.4], j * 3);
    });
    geo.setAttribute('aSlot', new THREE.InstancedBufferAttribute(slots, 4));
    geo.setAttribute('aShape', new THREE.InstancedBufferAttribute(shapes, 3));
    mesh.frustumCulled = false;
    scene.add(mesh);
    life.night(0.6, 0);
    // The night fills the windows over some seconds of ticks.
    for (let i = 0; i < 300; i++) life.tick(0.5);
    book.flush();
    U.uFogC.value.set(0.02, 0.03, 0.05);
    U.uAmb.value.set(0.35, 0.4, 0.55);
    U.uSheen.value.setRGB(0.05, 0.08, 0.14);
    camera.position.set(0, 60, 40);
    camera.lookAt(-30, 70, -260);
    camera.far = 4000;
    hooks.push(() => { far.update(); U.uCam.value.copy(camera.position); });
    Object.assign(globalThis, { __lab: { renderer, scene, camera, far, mesh, book, life } });
  } else {
    const tower = makeVanTower(keep, kind, seed);
    scene.add(tower.group);
    const surface = makeSurface(THREE, TSL, U, { floorH: FLOOR_H });
    const folkU = { value: null };
    const folk = makeFolk(THREE, TSL, U, { folkU });
    // The grain is the look under trial in the grain view; the others keep the plain grey.
    if (view === 'grain' && !q.has('plain')) surface.dressTower(tower.group, tower.podiumH ?? 0);
    folk.dress(tower.group);
    const figures = makeFolkGpu(THREE, TSL, renderer);
    folkU.value = figures.texture;
    await figures.start(Number(q.get('t') ?? 3));
    folk.update();
    hooks.push(() => folk.update());
    Object.assign(globalThis, { __lab: { renderer, scene, camera, tower, folk, surface } });
    // Looks at the middle of the figures, from outside the tower.
    const mesh = tower.group.getObjectByName('folk') ?? tower.group.getObjectByName('halos');
    mesh?.geometry.computeBoundingSphere();
    const c = mesh ? mesh.geometry.boundingSphere.center.clone() : new THREE.Vector3(0, 40, 0);
    const out = new THREE.Vector3(c.x, 0, c.z).normalize();
    if (!out.lengthSq()) out.set(0, 0, 1);
    const d = Number(q.get('d') ?? (view === 'lights' ? 22 : view === 'grain' ? 7 : 9));
    camera.position.copy(c).addScaledVector(out, d).add(new THREE.Vector3(0, 1, 0));
    camera.lookAt(c);
  }
  const size = () => { renderer.setSize(innerWidth, innerHeight * 0.8, false); camera.aspect = innerWidth / (innerHeight * 0.8); camera.updateProjectionMatrix(); };
  size();
  addEventListener('resize', size);
  await renderer.compileAsync(scene, camera);
  let n = 0;
  renderer.setAnimationLoop(() => { U.uRoomT.value = Number(q.get('t') ?? 3) + n++ / 60; for (const h of hooks) h(); renderer.render(scene, camera); });
  say.textContent = `${backend}  view ${view}  kind ${kind}`;
} catch (e) {
  say.textContent = String(e?.stack ?? e);
  throw e;
}
