import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { color, float, uniform, screenUV } from 'three/tsl';
import { createFxContext, createParticleView } from '../../../emmerich/src/view/particles.js';
import { createMeteorView } from '../../../emmerich/src/view/meteor.js';
import { createBlastView } from '../../../emmerich/src/view/blast.js';
import { makeFxViews } from '../../../emmerich/src/view/fxviews.js';
import { createPipeline } from '../../../emmerich/src/view/pipeline.js';
import { uSunDir, uDaylight } from '../../../emmerich/src/view/sky.js';
import { knobs } from '../../../emmerich/src/view/knobs.js';
import toy, { PRESETS } from '../../../emmerich/src/view/fxstyles/toy.js';
import { knobUniforms } from '../../../emmerich/src/view/fxstyles/index.js';
import { FINE, HALF } from '../../../emmerich/src/sim/grid.js';
import { METEOR } from '../../../emmerich/src/sim/meteor.js';

const CTX_KEYS = ['pos', 'vel', 'life', 'draw', 'uTime', 'uDt', 'k', 'alive', 'knobs', 'styleKnobs', 'sun', 'fxLight', 'toy'];
const heightTexture = () => new THREE.DataTexture(new Float32Array(4), 2, 2, THREE.RedFormat, THREE.FloatType);

// Records compute calls; the views never read anything back.
const fakeRenderer = () => {
  const calls = [];
  return { calls, compute: (node, n) => calls.push([node, n]), computeAsync: async () => {}, getDrawingBufferSize: (v) => v.set(960, 540) };
};

const lump = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicNodeMaterial());

test('fx context: white sun and a dark light by default', () => {
  const { ctx, sync } = createFxContext();
  sync();
  assert.deepEqual(ctx.sun.color.value.toArray(), [1, 1, 1]);
  assert.deepEqual(ctx.fxLight.color.value.toArray(), [0, 0, 0]);
  assert.equal(ctx.sun.dir, uSunDir);
  assert.equal(ctx.sun.daylight, uDaylight);
  assert.equal(ctx.knobs, knobs);
  assert.equal(ctx.knobs.fxTier.value, 2);
  assert.equal(ctx.toy, toy);
  assert.deepEqual(ctx.styleKnobs, {});
});

test('fx context syncs the sun and the blast light', () => {
  const sky = { sun: { color: new THREE.Color(1, 0.5, 0.25), intensity: 2 } };
  const fxLight = new THREE.PointLight(new THREE.Color(1, 0, 0), 10);
  fxLight.position.set(3, 4, 5);
  const { ctx, sync } = createFxContext({ sky, fxLight });
  sync();
  assert.deepEqual(ctx.sun.color.value.toArray(), [2, 1, 0.5]);
  assert.deepEqual(ctx.fxLight.color.value.toArray(), [10, 0, 0]);
  assert.deepEqual(ctx.fxLight.pos.value.toArray(), [3, 4, 5]);
});

test('toy particle view keeps one object per pool and no hold copies', () => {
  const scene = new THREE.Scene();
  // Code pools only: a style with its own empty shipped config.
  const view = createParticleView(scene, { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture }, style: { ...toy, shipped: {} } });
  assert.deepEqual(Object.keys(view.pools), Object.keys(PRESETS));
  assert.deepEqual(scene.children.map((o) => o.name), Object.keys(PRESETS).map((n) => `particles:${n}`));
  for (const [name, pool] of Object.entries(view.pools)) {
    assert.equal(pool.copy, null, name);
    assert.equal(pool.mesh.count, 0, name);
    assert.equal(pool.mesh.visible, true, name);
  }
  // Toy keeps its own draw settings.
  assert.equal(view.pools.sparks.mesh.renderOrder, 6);
  assert.equal(view.pools.smoke.mesh.castShadow, true);
  view.dispose();
  assert.equal(scene.children.length, 0);
});

test('warm compiles every pool kernel and dispatches none', async () => {
  const renderer = fakeRenderer(), compiled = [];
  renderer.compileComputeAsync = async (nodes) => { compiled.push(...nodes); };
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer, terrainView: { heightTexture }, style: { ...toy, shipped: {} } });
  await view.warm();
  const want = Object.values(view.pools).flatMap((p) => [p.spawn, p.update]);
  assert.equal(compiled.length, want.length);
  assert.ok(want.every((k) => compiled.includes(k)));
  assert.equal(renderer.calls.length, 0);
  view.dispose();
});

test('a style look gets the full ctx; the pool owns every object', () => {
  const seen = {};
  const style = {
    id: 't',
    name: 'T',
    hold: 12,
    presets: { dome: { ...PRESETS.fire, cap: 8, life: [5, 6] } },
    look(name, P, ctx) { seen[name] = ctx; return [lump(), lump()]; },
  };
  const scene = new THREE.Scene(), renderer = fakeRenderer(), world = { time: 0 };
  const view = createParticleView(scene, world, { renderer, terrainView: { heightTexture }, style });
  assert.deepEqual(Object.keys(view.pools).at(-1), 'dome');
  const ctx = seen.dome, pool = view.pools.dome;
  for (const key of CTX_KEYS) assert.ok(key in ctx, key);
  // Held copies feed the draw buffers.
  assert.equal(ctx.draw.pos, pool.buffers.heldPos);
  assert.equal(ctx.draw.life, pool.buffers.heldLife);
  assert.notEqual(ctx.draw.pos, ctx.pos);
  assert.equal(ctx.uTime, view.ctx.uTime);
  assert.equal(scene.children.length, 2 * Object.keys(view.pools).length);
  assert.deepEqual(pool.objects.map((o) => [o.name, o.count, o.frustumCulled]), [['particles:dome', 0, false], ['particles:dome:1', 0, false]]);

  // A waking pool copies at once.
  view.burst('dome', { x: 0, y: 0, z: 0, n: 4 });
  view.sync();
  const copies = () => renderer.calls.filter(([node]) => node === pool.copy).length;
  assert.equal(copies(), 1);
  assert.deepEqual(pool.objects.map((o) => o.count), [4, 4]);

  // One second of steps copies at 12 per second.
  world.time = 1;
  view.sync();
  const updates = () => renderer.calls.filter(([node]) => node === pool.update).length;
  assert.ok(updates() >= 30, `updates ${updates()}`);
  assert.ok(copies() - 1 >= 11 && copies() - 1 <= 12, `copies ${copies() - 1}`);

  // Step reads hold each time; hold 0 copies every step.
  style.hold = 0;
  const [u0, c0] = [updates(), copies()];
  world.time = 2;
  view.sync();
  assert.ok(updates() > u0);
  assert.equal(copies() - c0, updates() - u0);

  const disposed = [];
  for (const o of pool.objects) o.material.addEventListener('dispose', () => disposed.push(o.name));
  view.dispose();
  assert.equal(scene.children.length, 0);
  assert.deepEqual(disposed, ['particles:dome', 'particles:dome:1']);
});

test('off-screen culling reads the style presets, so added pools work', () => {
  const style = { id: 't', name: 'T', presets: { dome: { ...PRESETS.fire, cap: 8, life: [0.3, 0.4] } } };
  // The default camera looks down -z from the origin.
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 1e5);
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture }, camera, style });
  view.burst('dome', { x: 0, y: 0, z: 5000, n: 4 });
  view.burst('dome', { x: 0, y: 0, z: -500, n: 4 });
  view.sync();
  const s = view.stats();
  assert.equal(s.bursts, 2);
  // The short-lived burst behind the camera is skipped.
  assert.equal(s.skipped, 1);
  assert.equal(s.live.dome, 4);
  view.dispose();
});

test('dispose frees a shared geometry and material once, never the sprite geometry', () => {
  const geo = new THREE.BoxGeometry(), mat = new THREE.MeshBasicNodeMaterial();
  const sprite = new THREE.Sprite(new THREE.SpriteNodeMaterial());
  const freed = [];
  for (const [x, label] of [[geo, 'geo'], [mat, 'mat'], [sprite.geometry, 'sprite geo'], [sprite.material, 'sprite mat']]) x.addEventListener('dispose', () => freed.push(label));
  // A fill and an outline hull share one geometry and one material.
  const style = { id: 't', name: 'T', look: (name) => (name === 'smoke' ? [new THREE.Mesh(geo, mat), new THREE.Mesh(geo, mat), sprite] : lump()) };
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer: fakeRenderer(), terrainView: { heightTexture }, style });
  view.dispose();
  assert.deepEqual(freed.sort(), ['geo', 'mat', 'sprite mat']);
});

test('the meteor view draws the style head and trail', () => {
  const states = [], segs = [];
  let headCtx = null, disposed = false;
  const style = {
    id: 't',
    name: 'T',
    meteor(ctx) { headCtx = ctx; return { parts: [new THREE.Object3D()], update: (s) => states.push({ ...s, dir: s.dir.clone() }), dispose: () => { disposed = true; } }; },
    trail: (seg, burst, base) => segs.push({ seg, base }),
  };
  const world = { meteors: [{ id: 1, done: false, t0: 0, from: { x: 0, y: 2000, z: 0 }, x: 300, z: 400 }], terrain: { h: new Float32Array(FINE.n * FINE.n) } };
  let t = 0;
  const particles = { ctx: { sun: {} }, burst() {} };
  const light = new THREE.PointLight();
  const view = createMeteorView(new THREE.Scene(), world, { particles, light, style, now: () => t });
  // The head shares the particle inputs and reads its own style's knobs.
  assert.equal(headCtx.sun, particles.ctx.sun);
  assert.equal(headCtx.styleKnobs, knobUniforms(style));
  view.sync();
  assert.equal(states[0].k, 0.25);
  assert.equal(states[0].t, 0);
  assert.ok(Math.abs(states[0].dir.length() - 1) < 1e-9);
  assert.ok(states[0].dir.y < 0);
  t = 1;
  view.sync();
  const { seg, base } = segs[0];
  assert.equal(base, toy);
  assert.deepEqual(Object.keys(seg), ['x', 'y', 'z', 'to', 'len', 'k', 'r', 'left']);
  // A rock without a strike radius draws at the medium size.
  assert.equal(seg.r, 100);
  // One second into the default approach, the rest of it is left.
  assert.ok(Math.abs(seg.left - (METEOR.approach - 1)) < 1e-9, `left ${seg.left}`);
  assert.equal(states[0].r, 100);
  assert.ok(seg.len > 0.5 && seg.k > 0.25);
  view.dispose();
  assert.equal(disposed, true);
  assert.equal(light.intensity, 0);
});

test('a meteor view without particles builds its own ctx', () => {
  let headCtx = null;
  const style = { id: 't', name: 'T', meteor(ctx) { headCtx = ctx; return { parts: [], update() {}, dispose() {} }; } };
  createMeteorView(new THREE.Scene(), { meteors: [] }, { light: new THREE.PointLight(), style });
  // Ruling R20 names the meteor ctx.
  assert.deepEqual(Object.keys(headCtx), ['styleKnobs', 'knobs', 'sun', 'fxLight', 'uTime']);
  assert.equal(headCtx.knobs, knobs);
});

test('the blast view fires the style recipe and fills the ring from Toy', () => {
  const events = [], opacity = float(1);
  let nodeKeys = null;
  const style = {
    id: 't',
    name: 'T',
    blast: (e, burst, base) => events.push({ e, base }),
    ring(nodes) { nodeKeys = Object.keys(nodes); return { ring: { colorNode: color('#000000'), opacityNode: opacity } }; },
  };
  const fluid = { spec: { n: 2, cell: 2 * HALF }, d: new Float32Array(4), bed: new Float32Array(4) };
  const world = { events: [], tick: 0, time: 0, terrain: { h: new Float32Array(FINE.n * FINE.n) }, fluid, bus: { emitters: [], tick: 0 } };
  const pipeline = { u: { flash: uniform(0), impactAge: uniform(1e3), haze: uniform(0) }, wash: { pos: uniform(new THREE.Vector2()), wash: uniform(0), glow: uniform(0), streak: uniform(0), ghost: uniform(0), srcZ: uniform(0), colour: uniform(new THREE.Color()) } };
  let t = 0;
  const view = createBlastView(new THREE.Scene(), world, { terrainView: { heightTexture }, ground: { uEmber: uniform(0) }, pipeline, particles: { burst() {} }, light: new THREE.PointLight(), style, now: () => t });
  assert.deepEqual(nodeKeys, ['band', 'breakup', 'puff', 'uA', 'uR', 'uH', 'p', 'styleKnobs']);
  const [ring, skirt] = view.group.children;
  assert.equal(ring.material.opacityNode, opacity);
  // The style left the skirt out, so Toy shades it.
  assert.equal(skirt.material.colorNode.isNode, true);
  assert.equal(skirt.material.opacityNode.isNode, true);

  view.sync();
  assert.equal(pipeline.u.impactAge.value, 1e3);
  world.events.push({ type: 'blast', tick: 0, x: 10, z: 20, a: 60 });
  t = 0.5;
  view.sync();
  assert.deepEqual(events[0].e, { x: 10, y: 0, z: 20, r: 60, wet: false, surfaceY: 0 });
  assert.equal(events[0].base, toy);
  assert.equal(pipeline.u.impactAge.value, 0.5);

  // Deep water makes a wet blast at the surface.
  fluid.d.fill(5);
  world.events.push({ type: 'blast', tick: 0, x: 10, z: 20, a: 60 });
  view.sync();
  assert.equal(events[1].e.wet, true);
  assert.equal(events[1].e.surfaceY, 5);
  view.dispose();
  assert.equal(pipeline.u.impactAge.value, 1e3);
});

// A world every FX view reads, with nothing happening yet.
const fxWorld = () => ({
  time: 0,
  tick: 0,
  events: [],
  meteors: [],
  terrain: { h: new Float32Array(FINE.n * FINE.n) },
  fluid: { spec: { n: 2, cell: 2 * HALF }, d: new Float32Array(4), bed: new Float32Array(4) },
  bus: { emitters: [], tick: 0 },
});

// The pipeline builds without a GPU.
const makePipeline = () => createPipeline({ toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }, new THREE.Scene(), new THREE.PerspectiveCamera());

// Node types in first-visit order: the shape of a node graph.
function shape(node) {
  const seen = new Set(), out = [];
  const walk = (n) => {
    if (seen.has(n)) return;
    seen.add(n);
    out.push(n.type);
    for (const child of n.getChildren()) walk(child);
  };
  walk(node);
  return out;
}

test('makeFxViews builds the three views with the style', () => {
  const looked = [], posts = [];
  let headCtx = null, ringNodes = null;
  const post = (c, nodes) => { posts.push(nodes); return c.oneMinus(); };
  const style = {
    id: 't',
    name: 'T',
    knobs: [{ key: 'grit', label: 'Grit', min: 0, max: 1, step: 0.1, value: 0.5 }],
    look(name, P, ctx) { looked.push(name); return toy.look(name, P, ctx); },
    meteor(ctx) { headCtx = ctx; return toy.meteor(ctx); },
    ring(nodes) { ringNodes = nodes; return {}; },
    post,
  };
  const scene = new THREE.Scene(), world = fxWorld(), pipeline = makePipeline();
  const sky = { sun: { color: new THREE.Color(1, 0.5, 0.25), intensity: 2 } };
  const lights = { blast: new THREE.PointLight(), meteor: new THREE.PointLight() };
  const fx = makeFxViews(scene, { world, renderer: fakeRenderer(), terrainView: { heightTexture }, ground: { uEmber: uniform(0) }, pipeline, shake() {}, sky, lights, now: () => world.time, style });
  assert.deepEqual(Object.keys(fx), ['particles', 'blast', 'meteor']);
  assert.deepEqual(looked, Object.keys(PRESETS));

  // Every view reads the one knob set of the style.
  const styleKnobs = knobUniforms(style);
  assert.equal(fx.particles.ctx.styleKnobs, styleKnobs);
  assert.equal(headCtx.styleKnobs, styleKnobs);
  assert.equal(ringNodes.styleKnobs, styleKnobs);
  for (const key of ['knobs', 'sun', 'fxLight', 'uTime']) assert.equal(headCtx[key], fx.particles.ctx[key], key);

  // Each build makes two outputs.
  // The post node gets the style knobs.
  assert.equal(posts.length, 2);
  assert.equal(posts[0].uv, screenUV);
  assert.equal(posts[0].impactAge, pipeline.u.impactAge);
  assert.equal(posts[0].impactPos, pipeline.wash.pos);
  assert.equal(posts[0].styleKnobs, styleKnobs);

  // A blast lights the blast light.
  // The particles read it as fxLight.
  world.events.push({ type: 'blast', tick: 0, x: 10, z: 20, a: 60 });
  world.meteors.push({ id: 1, done: false, t0: 0, from: { x: 0, y: 2000, z: 0 }, x: 300, z: 400 });
  fx.blast.sync();
  fx.particles.sync();
  fx.meteor.sync();
  assert.ok(lights.blast.intensity > 0);
  assert.ok(lights.meteor.intensity > 0);
  const lit = lights.blast.color.clone().multiplyScalar(lights.blast.intensity);
  assert.deepEqual(fx.particles.ctx.fxLight.color.value.toArray(), lit.toArray());
  assert.deepEqual(fx.particles.ctx.fxLight.pos.value.toArray(), lights.blast.position.toArray());
  assert.deepEqual(fx.particles.ctx.sun.color.value.toArray(), [2, 1, 0.5]);

  for (const v of Object.values(fx)) v.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(lights.blast.intensity, 0);
  assert.equal(lights.meteor.intensity, 0);
});

test('makeFxViews defaults to Toy, which keeps the plain chain', () => {
  const pipeline = makePipeline();
  const plain = pipeline.outputNode;
  const calls = [];
  const setPost = pipeline.setPost;
  pipeline.setPost = (...args) => { calls.push(args); setPost(...args); };
  const fx = makeFxViews(new THREE.Scene(), { world: fxWorld(), renderer: fakeRenderer(), terrainView: { heightTexture }, ground: { uEmber: uniform(0) }, pipeline, lights: { blast: new THREE.PointLight(), meteor: new THREE.PointLight() } });
  assert.deepEqual(calls, [[null, knobUniforms(toy)]]);
  assert.equal(pipeline.outputNode, plain);
  for (const v of Object.values(fx)) v.dispose();
});

test('setPost keeps the chain when fn is null', () => {
  const plain = shape(makePipeline().outputNode);
  const pipeline = makePipeline();
  const first = pipeline.outputNode;
  pipeline.setPost(null);
  assert.equal(pipeline.outputNode, first);
  pipeline.setPost((c) => c.oneMinus());
  assert.notDeepEqual(shape(pipeline.outputNode), plain);
  pipeline.setPost(null);
  assert.notEqual(pipeline.outputNode, first);
  assert.deepEqual(shape(pipeline.outputNode), plain);
  // The flat output gets the plain chain too.
  pipeline.setDof(false);
  const flat = makePipeline();
  flat.setDof(false);
  assert.deepEqual(shape(pipeline.outputNode), shape(flat.outputNode));
});

test('setPost rebuilds once per new fn; setTier keeps it', () => {
  const pipeline = makePipeline();
  const styleKnobs = { grit: uniform(0.5) };
  let calls = 0;
  const invert = (c) => { calls++; return c.oneMinus(); };
  pipeline.setPost(invert, styleKnobs);
  // One build makes the tilt and the flat output.
  assert.equal(calls, 2);
  const built = pipeline.outputNode;
  pipeline.setPost(invert, styleKnobs);
  assert.equal(calls, 2);
  assert.equal(pipeline.outputNode, built);
  // A tier change rebuilds with the stored post.
  pipeline.setTier('low');
  assert.equal(calls, 4);
  pipeline.setTier('high');
  assert.equal(calls, 6);
  // The same fn with another style's knobs rebuilds too.
  pipeline.setPost(invert, { grit: uniform(0.2) });
  assert.equal(calls, 8);
  pipeline.setPost(null);
  pipeline.setTier('low');
  assert.equal(calls, 8);
});

test('particle view reset clears queued and live bursts', () => {
  const renderer = fakeRenderer();
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer, terrainView: { heightTexture }, now: () => 0 });
  view.pools.smoke.queue(renderer, { x: 0, y: 0, z: 0, n: 10 }, 0);
  assert.ok(view.pools.smoke.live > 0);
  assert.ok(view.pools.smoke.mesh.count > 0);
  view.burst('fire', { x: 0, y: 0, z: 0, n: 10 });
  view.reset();
  assert.equal(view.pools.smoke.live, 0);
  assert.equal(view.pools.smoke.mesh.count, 0);
  assert.equal(view.pools.smoke.mesh.visible, false);
  const before = view.stats().bursts;
  view.sync();
  assert.equal(view.stats().bursts, before);
  view.dispose();
});

test('blast view reset clears the flash, the wash and the rings', () => {
  const fluid = { spec: { n: 2, cell: 2 * HALF }, d: new Float32Array(4), bed: new Float32Array(4) };
  const world = { events: [], tick: 0, time: 0, terrain: { h: new Float32Array(FINE.n * FINE.n) }, fluid, bus: { emitters: [], tick: 0 } };
  const pipeline = { u: { flash: uniform(0), impactAge: uniform(1e3), haze: uniform(0) }, wash: { pos: uniform(new THREE.Vector2()), wash: uniform(0), glow: uniform(0), streak: uniform(0), ghost: uniform(0), srcZ: uniform(0), colour: uniform(new THREE.Color()) } };
  const ground = { uEmber: uniform(0) }, light = new THREE.PointLight();
  let t = 0;
  const view = createBlastView(new THREE.Scene(), world, { terrainView: { heightTexture }, ground, pipeline, particles: { burst() {} }, light, now: () => t });
  world.events.push({ type: 'blast', tick: 0, x: 10, z: 20, a: 60 });
  t = 0.2;
  view.sync();
  assert.ok(light.intensity > 0);
  assert.ok(ground.uEmber.value > 0);
  view.reset();
  assert.equal(light.intensity, 0);
  assert.equal(ground.uEmber.value, 0);
  assert.equal(pipeline.u.impactAge.value, 1e3);
  assert.equal(pipeline.wash.wash.value, 0);
  assert.ok(view.group.children.every((m) => !m.visible));
  // Rewound sim time must not revive the old flash.
  t = 0.1;
  world.events.length = 0;
  view.sync();
  assert.equal(light.intensity, 0);
  assert.equal(pipeline.u.impactAge.value, 1e3);
  view.dispose();
});

test('every live rock gets a head, each on its own approach time', () => {
  const made = [];
  const style = {
    id: 't', name: 'T',
    meteor() { const h = { parts: [new THREE.Object3D()], states: [], disposed: false, update(s) { h.states.push(s.k); }, dispose() { h.disposed = true; } }; made.push(h); return h; },
    trail() {},
  };
  const rock = (id, ticks) => ({ id, done: false, t0: 0, t1: ticks, from: { x: 0, y: 2000, z: 0 }, x: 100 * id, z: 0 });
  const world = { meteors: [rock(1, 108), rock(2, 54), rock(3, 216)], terrain: { h: new Float32Array(FINE.n * FINE.n) } };
  let t = 0;
  const light = new THREE.PointLight();
  const view = createMeteorView(new THREE.Scene(), world, { particles: { ctx: { sun: {} }, burst() {} }, light, style, now: () => t });
  t = 1.8;
  view.sync();
  assert.equal(view.heads, 3);
  assert.equal(made.length, 3);
  // Rock 2 lands at 1.8 s, rock 1 halfway, rock 3 a quarter of the way.
  const k = (s) => 0.25 + 0.75 * Math.pow(s, 1.4);
  assert.equal(made[0].states.at(-1), k(0.5));
  assert.equal(made[1].states.at(-1), k(1));
  assert.equal(made[2].states.at(-1), k(0.25));
  // The light rides the rock nearest its impact.
  assert.equal(light.position.x, 200);
  world.meteors[1].done = true;
  world.meteors[2].done = true;
  view.sync();
  assert.equal(view.heads, 1);
  // The first head stays for the next rock; extra heads are disposed.
  assert.equal(made[2].disposed, true);
  view.reset();
  assert.equal(view.heads, 0);
  view.dispose();
});
