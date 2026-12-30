// The world's views: made together, freed together.
import * as THREE from 'three/webgpu';
import { buildWorld } from '../sim/world.ts';
import { setScale } from '../sim/clock.ts';
import { qualityFor } from '../engine/quality.ts';
import { createAircraftView } from '../view/aircraft.ts';
import { createToyImpacts } from '../view/aqua/toyimpacts.ts';
import { createCropView } from '../view/crop.ts';
import { createCropsView } from '../view/crops.ts';
import { createDebrisView } from '../view/debris.ts';
import { getStyle } from '../view/fxstyles/index.ts';
import { makeFxViews } from '../view/fxviews.ts';
import { createGroundView } from '../view/groundtex.ts';
import { warnOnce, freeBuffer, isMesh, isSprite } from '../view/internals.ts';
import { createLifeView } from '../view/life.ts';
import { createNightLightView } from '../view/nightlight.ts';
import { createProjectileView } from '../view/projectiles.ts';
import { createPropsView } from '../view/props.ts';
import { createRoadView } from '../view/roads.ts';
import { createSlabView } from '../view/slab.ts';
import { createStructureView } from '../view/structures.ts';
import { createTerrainView } from '../view/terrain.ts';
import { createVegetationView } from '../view/vegetation.ts';
import { createWaterView } from '../view/water.ts';
import { createYardView } from '../view/yards.ts';
import type { SeaUniforms } from '../view/aqua/sea.ts';
import type { View } from '../view/view.ts';
import type { WaterView } from '../view/water.ts';
import type { App, ViewOpts } from './state.ts';

// The private render objects of three that a rebuild must free.
interface RenderObject {
  object: THREE.Object3D;
  geometry: THREE.BufferGeometry;
  attributes?: Iterable<THREE.BufferAttribute | THREE.InterleavedBufferAttribute> | null;
}
type WithObjects = { _objects?: { _renderObjects?: Iterable<RenderObject> } };

const materialsOf = (o: THREE.Mesh | THREE.Sprite): THREE.Material[] => [o.material].flat();

// Frees the meshes of a part-built group, sparing anything the keep group shares.
// Sprites share one three geometry, so they are skipped.
export function disposeMeshes(app: App, group: THREE.Object3D, keepGroup: THREE.Object3D) {
  const used = new Set<object>();
  keepGroup.traverse((o) => {
    if (!isMesh(o) && !isSprite(o)) return;
    used.add(o.geometry);
    for (const m of materialsOf(o)) used.add(m);
  });
  group.traverse((o) => {
    if (!isMesh(o)) return;
    if (!used.has(o.geometry)) o.geometry.dispose();
    for (const m of materialsOf(o)) if (!used.has(m)) m.dispose();
  });
  disposeViews(app, [], group);
}

export function disposeViews(app: App, views: View[], group: THREE.Object3D | undefined) {
  // three r186: node-built instance buffers outlive the geometry dispose.
  // They go first; the geometry dispose forgets them.
  // Only instanced meshes own theirs; other node buffers may be shared.
  const objs = new Set<THREE.Object3D>(), R = app.renderer;
  // The typings hide this private field.
  const drawn = (R as unknown as WithObjects)._objects?._renderObjects;
  group?.traverse((o) => { if ('isInstancedMesh' in o) objs.add(o); });
  if (objs.size && !drawn) warnOnce('three internals moved: renderer._objects is gone; instance buffers wait for GC.');
  for (const ro of [...(drawn ?? [])]) {
    if (!objs.has(ro.object)) continue;
    const own = new Set<unknown>(Object.values(ro.geometry.attributes));
    for (const b of ro.attributes ?? []) if (!own.has(b) && b !== ro.geometry.index) freeBuffer(R, b);
  }
  for (const v of views) v.dispose();
  // Three frees a render object only on a dispose event.
  // Plain meshes never send one, so each object sends it here.
  group?.traverse((o) => (o as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }));
  group?.removeFromParent();
}

export function makeWorld(app: App, seed: string) {
  disposeViews(app, app.views, app.worldGroup);
  app.views = [];
  app.seed = seed;
  app.world = buildWorld(seed, { fluidCell: app.look.fluidCell });
}

// An Aqua water carries its uniforms from the start.
const hasSea = (w: WaterView): w is WaterView & { seaUniforms: SeaUniforms } => Boolean(w.seaUniforms);

export function makeViews(app: App, { keepCam = false }: ViewOpts = {}) {
  // Each world draws into its own group under the clipping root.
  const scene = new THREE.Group();
  scene.name = 'world';
  app.root.add(scene);
  app.worldGroup = scene;
  const ground = createGroundView(app.world);
  const night = createNightLightView(app.world, { sky: app.sky });
  const opts = { renderer: app.renderer, camera: app.camera, tier: app.tier, tierOf: () => app.pipeline.tier, sky: app.sky, ground, night,
    waterMode: app.waterActive, look: () => app.aqua, lookVersion: () => app.aquaVersion, seaState: app.look.seaState };
  const waterView = createWaterView(scene, app.world, opts);
  const terrainView = createTerrainView(scene, app.world, opts);
  app.terrainView = terrainView;
  app.waterView = waterView;
  setScale(app.world.clock, app.speed);
  const structures = createStructureView(scene, app.world, { ...opts, water: waterView });
  const props = createPropsView(scene, app.world, opts);
  const yards = createYardView(scene, app.world, opts);
  const trees = createVegetationView(scene, app.world);
  const crops = createCropsView(scene, app.world, { ...opts, terrainView, camera: app.camera, getFocus: () => app.rig.target() });
  const { particles, blast, meteor } = makeFxViews(scene, { world: app.world, renderer: app.renderer, terrainView, water: waterView, ground, pipeline: app.pipeline, camera: app.camera, shake: (a) => { if (!app.still()) app.rig.shake(a); }, sky: app.sky, lights: app.lights, now: () => app.renderTime ?? app.world.time, style: getStyle(app.look.fxStyle ?? 'toy') });
  const life = createLifeView(scene, app.world);
  app.particles = particles;
  app.views = [ground, night, createSlabView(scene, app.world), terrainView, waterView, createRoadView(scene, app.world, opts), structures, props, yards, trees, crops, blast, particles, createDebrisView(scene, app.world), life, meteor,
    createProjectileView(scene, app.world, { camera: app.camera, particles, now: () => app.renderTime ?? app.world.time }),
    createAircraftView(scene, app.world, { camera: app.camera, now: () => app.renderTime ?? app.world.time })];
  // The Aqua sea rings and foams where hits land in water.
  // It binds its ripple field now, before the compile.
  if (hasSea(waterView)) app.views.push(createToyImpacts(scene, app.world, { renderer: app.renderer, camera: app.camera, water: waterView, particles, now: () => app.renderTime ?? app.world.time }));
  app.calls.structures = structures.drawCalls();
  app.calls.props = props.drawCalls();
  app.calls.yards = yards.drawCalls();
  app.calls.trees = trees.drawCalls();
  app.calls.life = life.drawCalls();
  // View layers the hooks can hide one at a time.
  app.layers = { life, crops: { group: crops.mesh }, structures, water: waterView };
  // Crop walls stay outside the clipping group, so the planes never cut them.
  app.crop = createCropView(app.scene, app.world, { root: app.root, water: waterView });
  app.views.push(app.crop);
  if (!keepCam) app.setCam('home');
  applyCasters(app);
  // New walls follow the Edge setting.
  app.setEdge(app.look.edge);
  app.ui?.onWorld();
}

// Shadow casters per quality tier: small things, and the terrain itself.
export function applyCasters(app: App) {
  const q = qualityFor('toy', app.pipeline.tier);
  app.worldGroup?.traverse((o) => {
    if (o.userData.caster === 'small') o.castShadow = Boolean(q.smallShadows);
    else if (o.userData.caster === 'terrain') o.castShadow = Boolean(q.terrainShadows);
  });
  app.sky.dirtyShadow();
}

// Shows hidden and empty objects for a moment, so their shaders compile during loading
// rather than on the first explosion. Returns the undo.
export function revealAll(root: THREE.Object3D) {
  const undo: (() => void)[] = [];
  root.traverse((o) => {
    if (!o.visible) { o.visible = true; undo.push(() => { o.visible = false; }); }
    if ((isMesh(o) || isSprite(o)) && o.count === 0) { o.count = 1; undo.push(() => { o.count = 0; }); }
  });
  return () => { for (const f of undo) f(); };
}
