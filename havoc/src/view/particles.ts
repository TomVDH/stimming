// GPU particles: one pool per preset, spawned in bursts and moved by compute.
// Particles are look only; the sim never reads them.
import * as THREE from 'three/webgpu';
import {
  Fn, If, uniform, float, vec2, vec3, vec4, uint, ivec2, hash, instancedArray, instanceIndex, textureLoad,
  mix, exp, sqrt, cos, sin, max, min,
} from 'three/tsl';
import { curlNoise } from 'three/addons/tsl/math/curlNoise.js';
import { HALF, FINE } from '../sim/grid.ts';
import { TICK } from '../sim/clock.ts';
import { knobs } from './knobs.ts';
import { uSunDir, uDaylight } from './sky.ts';
import toy, { PRESETS } from './fxstyles/toy.ts';
import { freeBuffer, isMesh, isSprite } from './internals.ts';
import { getStyle, resolvePresets, knobUniforms, STYLES } from './fxstyles/index.ts';
import type { BlobShape, PoolColour, PoolNumber, BurstOpts, FxContext, FxStyle, PoolUniforms, Preset } from './fxstyles/types.ts';
import type { Sky } from './sky.ts';
import { isColour } from './tsl.ts';
import type { Dial, F, Tex, UF } from './tsl.ts';
import type { TerrainView } from './terrain.ts';
import type { WaterView } from './water.ts';
import type { World } from '../sim/world.ts';

interface ContextOpts {
  style?: FxStyle;
  sky?: Sky | null;
  fxLight?: THREE.PointLight | null;
  uTime?: UF;
  uDt?: UF;
}

interface ParticleOpts {
  renderer: THREE.WebGPURenderer;
  terrainView: TerrainView;
  water?: WaterView | null;
  camera?: THREE.PerspectiveCamera | null;
  now?: () => number;
  style?: FxStyle;
  sky?: Sky | null;
  fxLight?: THREE.PointLight | null;
}

// A live burst: its size, birth, end and place.
export interface BurstRecord {
  count: number;
  end: number;
  t0: number;
  x: number;
  y: number;
  z: number;
  radius: number;
}

// A shell spawn: the share of the radius for a uniform draw u in 0..1.
// Points spread evenly over the ring from inner to 1; inner 0 is a disc.
// The spawn kernel computes the same: sqrt(u * (1 - inner^2) + inner^2).
export function annulus(u: number, inner: number) {
  const k2 = inner * inner;
  return Math.sqrt(u * (1 - k2) + k2);
}

export { PRESETS };

// Toy is the fallback, so its look always exists.
const toyLook = toy.look;
// The typings leave the backend's own flag out.
const isWebGL = (r: THREE.WebGPURenderer) => (r.backend as { isWebGLBackend?: boolean } | undefined)?.isWebGLBackend === true;

// WGSL has min for uint; the typings list it for floats only.
type U32 = THREE.Node<'uint'>;
const umin = (a: U32, b: U32) => min(a as unknown as F, b as unknown as F) as unknown as U32;

const G = 9.81;
const SPAWN_MAX = 4096;

// Inputs that every style builder shares.
// Sync refreshes them each frame.
export function createFxContext({ style = getStyle('toy'), sky = null, fxLight = null, uTime = uniform(0), uDt = uniform(0) }: ContextOpts = {}): { ctx: FxContext; sync(): void } {
  // Without a sky, the sun is white.
  // Without a light, the FX light is off.
  const sun = { dir: uSunDir, daylight: uDaylight, color: uniform(new THREE.Color(1, 1, 1)) };
  const light = { pos: uniform(new THREE.Vector3()), color: uniform(new THREE.Color(0, 0, 0)) };
  // Wind over x and z in metres per second; windOn gates the pull, so wind 0 changes nothing.
  // Each context owns its wind, so two particle views never share one.
  const uWind = uniform(new THREE.Vector3()), uWindOn = uniform(0);
  return {
    ctx: { uTime, uDt, uWind, uWindOn, knobs, styleKnobs: knobUniforms(style), sun, fxLight: light, toy },
    sync() {
      if (sky) sun.color.value.copy(sky.sun.color).multiplyScalar(sky.sun.intensity);
      if (!fxLight) return;
      light.pos.value.copy(fxLight.position);
      light.color.value.copy(fxLight.color).multiplyScalar(fxLight.intensity);
    },
  };
}

// Live pool values: kernels and looks read these uniforms.
// Fields that are [min, max] in a preset split into Lo and Hi.
const PAIRS = { life: ['lifeLo', 'lifeHi'], speed: ['speedLo', 'speedHi'], up: ['upLo', 'upHi'], size: ['sizeLo', 'sizeHi'] } as const;
const SCALARS = ['gravity', 'drag', 'lift', 'curl', 'grow', 'bounce', 'glow', 'windK'] as const;
// Puff shape and fire blob fields, with the values Toy used as constants.
// heat scales the hot glow; heatCover spreads it from crests to the whole blob.
// hotTime is the life share a blob stays hot; coreLight lights it from inside.
// wobble is the lump height; churn is the lump noise speed.
export const BLOB: BlobShape = { heat: 1, heatCover: 0, hotTime: 0.5, coreLight: 0, wobble: 0.24, churn: 0.3 };
const COLOURS: readonly PoolColour[] = ['a', 'b', 'hot'];
const BLOB_KEYS = Object.keys(BLOB) as (keyof BlobShape)[];
export const POOL_FIELDS: readonly (PoolNumber | PoolColour)[] = ['amount', ...Object.values(PAIRS).flat(), ...SCALARS, ...BLOB_KEYS, ...COLOURS];

// Derived values the CPU folds, as the old constants did.
// The hot glow starts at the crest edge; it fades in over a tenth of hotTime.
const derive = (pu: PoolUniforms) => {
  pu.heatEdge.value = 0.62 - 0.62 * pu.heatCover.value;
  pu.hotIn.value = pu.hotTime.value * 0.1;
};

export function poolUniforms(P: Preset): PoolUniforms {
  const pu: Record<string, Dial> = { amount: uniform(P.amount ?? 1) };
  for (const k of ['life', 'speed', 'up', 'size'] as const) { const [lo, hi] = PAIRS[k]; pu[lo] = uniform(P[k][0]); pu[hi] = uniform(P[k][1]); }
  for (const k of SCALARS) pu[k] = uniform(P[k] ?? 0);
  for (const k of BLOB_KEYS) pu[k] = uniform(P[k] ?? BLOB[k]);
  pu.heatEdge = uniform(0);
  pu.hotIn = uniform(0);
  // A pool without a hot colour keeps black; its look has no hot term.
  for (const k of COLOURS) pu[k] = uniform(new THREE.Color(P[k] ?? '#000000'));
  // The loops above fill every field.
  const all = pu as PoolUniforms;
  derive(all);
  return all;
}

const hex = (c: THREE.Color) => `#${c.getHexString().toUpperCase()}`;

// WebGL 2 runs a kernel as transform feedback: thread i may write only slot i.
// There every kernel runs over the whole pool and picks its slots by a test.
function createPool(scene: THREE.Object3D, name: string, P: Preset, heightTex: THREE.Texture, water: WaterView | null, shared: FxContext, style: FxStyle, bySlot = false) {
  const { uDt, uTime, uWind, uWindOn } = shared;
  const cap = P.cap;
  const pu = poolUniforms(P), dials: Record<string, Dial | undefined> = pu;
  // The CPU folds lift and gravity into one uniform, as the old constant did.
  const uAccY = uniform(P.lift - G * P.gravity);
  const pos = instancedArray(cap, 'vec3');
  const vel = instancedArray(cap, 'vec3');
  // age, life, seed, base size; life 0 marks a dead slot.
  const life = instancedArray(cap, 'vec4');
  // The update kernel builds its height lookup; sync swaps its texture.
  let height: Tex | null = null, surf: Tex | null = null;

  const uStart = uniform(0, 'uint'), uCount = uniform(0, 'uint'), uSeed = uniform(0);
  // First slot of the live window; the update runs from here.
  const uOff = uniform(0, 'uint');
  const uCenter = uniform(new THREE.Vector3()), uRadius = uniform(1), uPower = uniform(1);
  // Shell rows leave the inner share of the radius empty; the CPU squares it.
  const uInner2 = uniform(0);
  // Per burst: a segment end to spread along, a size scale, and a launch-angle range.
  const uTo = uniform(new THREE.Vector3()), uLine = uniform(0), uScale = uniform(1), uUpLo = uniform(P.up[0]), uUpHi = uniform(P.up[1]);
  // Per burst: a life multiplier and extra seconds; 1 and 0 keep the preset life exactly.
  const uLifeMul = uniform(1), uLifeAdd = uniform(0);

  // Kernels carry no count: r187 refuses a dispatch size on compute(count).
  const spawn = Fn(() => {
    // n counts within the burst; i is the slot in the ring.
    const n = bySlot ? instanceIndex.add(uint(cap)).sub(uStart).mod(uint(cap)) : instanceIndex;
    If(n.lessThan(uCount), () => {
      const i = bySlot ? instanceIndex : uStart.add(instanceIndex).mod(uint(cap));
      const s = uSeed.add(float(n).mul(1.618));
      const r = (k: number) => hash(s.add(k * 17.31));
      const ang = r(1).mul(Math.PI * 2);
      const dir = vec2(cos(ang), sin(ang));
      // With inner 0 this is sqrt(u) exactly, as before.
      const disc = sqrt(r(2).mul(float(1).sub(uInner2)).add(uInner2)).mul(uRadius);
      const base = mix(uCenter, uTo, r(9).mul(uLine));
      pos.element(i).assign(base.add(vec3(dir.x.mul(disc), r(3).mul(uRadius).mul(0.3), dir.y.mul(disc))));
      const up = mix(uUpLo, uUpHi, r(4));
      const speed = mix(pu.speedLo, pu.speedHi, r(5)).mul(uPower);
      vel.element(i).assign(vec3(dir.x.mul(float(1).sub(up)), up, dir.y.mul(float(1).sub(up))).normalize().mul(speed));
      life.element(i).assign(vec4(0, mix(pu.lifeLo, pu.lifeHi, r(6)).mul(uLifeMul).add(uLifeAdd), r(7), mix(pu.sizeLo, pu.sizeHi, r(8)).mul(uScale)));
    });
  })().computeKernel().setName(`spawn ${name}`);

  const update = Fn(() => {
    const idx = bySlot ? instanceIndex : umin(uOff.add(instanceIndex), uint(cap - 1));
    const L = life.element(idx);
    If(L.x.lessThan(L.y), () => {
      const p = pos.element(idx), v = vel.element(idx);
      L.x.addAssign(uDt);
      const acc = vec3(0, uAccY, 0).toVar();
      // A uniform branch skips the curl noise while curl is 0.
      If(pu.curl.greaterThan(0), () => { acc.addAssign(curlNoise(p.mul(0.035).add(vec3(0, uTime.mul(0.15), L.z.mul(7)))).mul(pu.curl)); });
      v.addAssign(acc.mul(uDt));
      v.mulAssign(exp(uDt.mul(pu.drag.negate())));
      // Wind pulls the horizontal speed toward the wind at the pool's own rate.
      // A uniform branch skips it while no wind is set, so the look stays identical.
      If(uWindOn.greaterThan(0), () => {
        const k = float(1).sub(exp(uDt.mul(pu.windK.negate())));
        v.x.addAssign(uWind.x.sub(v.x).mul(k));
        v.z.addAssign(uWind.z.sub(v.z).mul(k));
      });
      p.addAssign(v.mul(uDt));
      // The ground is the terrain height texture, one texel per FINE cell.
      const t = p.xz.add(HALF).div(2 * HALF).mul(FINE.n).clamp(0, FINE.n - 1);
      height = textureLoad(heightTex, ivec2(t));
      let floor: F = height.x.add(0.15);
      if (P.sink && water) {
        // Water drops vanish into the surface they fall back to.
        const tw = p.xz.add(HALF).div(2 * HALF).mul(water.n).clamp(0, water.n - 1);
        surf = textureLoad(water.texNode.value, ivec2(tw));
        If(p.y.lessThan(surf.x).and(v.y.lessThan(0)).and(L.x.greaterThan(0.3)), () => { L.x.assign(L.y); });
        floor = max(floor, surf.x.sub(4));
      }
      If(p.y.lessThan(floor), () => {
        p.y.assign(floor);
        v.y.assign(v.y.abs().mul(pu.bounce));
        v.x.mulAssign(0.6);
        v.z.mulAssign(0.6);
      });
    });
  })().computeKernel().setName(`update ${name}`);

  // A style with a hold draws from copies at the hold rate.
  const held = 'hold' in style ? { pos: instancedArray(cap, 'vec3'), life: instancedArray(cap, 'vec4') } : null;
  const draw = held ?? { pos, life };
  const copy = held && Fn(() => {
    const idx = bySlot ? instanceIndex : umin(uOff.add(instanceIndex), uint(cap - 1));
    held.pos.element(idx).assign(pos.element(idx));
    held.life.element(idx).assign(life.element(idx));
  })().computeKernel().setName(`hold ${name}`);
  // k and alive read the drawn copy, as the look does.
  const L = draw.life.toAttribute();
  const k = L.x.div(max(L.y, 1e-3)).clamp();
  const alive = L.x.lessThan(L.y).select(float(1), float(0));
  // A new pool draws with its `from` pool's builder, under that pool's name.
  const [fromStyle, fromPool] = String(P.from ?? '').split(':');
  const builder = STYLES.find((s) => s.id === fromStyle)?.look ?? style.look ?? toyLook;
  const look = builder(fromPool || name, P, { ...shared, pos, vel, life, draw, k, alive, pu });
  // The pool owns count, visibility and disposal of every drawn object.
  const objs = [look].flat();
  objs.forEach((o, i) => {
    o.name = i ? `particles:${name}:${i}` : `particles:${name}`;
    o.frustumCulled = false;
    scene.add(o);
  });
  const draws = (count: number, visible = true) => { for (const o of objs) { o.count = count; o.visible = visible; } };

  // Only slots below the high-water mark draw or update; an idle pool does neither.
  // Idle pools stay visible until their first rest, so the load warm-up compiles them.
  // After that an empty pool is hidden and skips every pass.
  let cursor = 0, seed = 0, high = 0, liveUntil = -Infinity, idle = true, heldAge = 0;
  // Bursts in spawn order: first slot, count, and the time the last one dies.
  const batches: [number, number, number, number, { x: number; y: number; z: number; radius: number }][] = [];
  draws(0);
  return {
    // Steps live slots only; once every particle has died the pool rests.
    step(renderer: THREE.WebGPURenderer, now: number) {
      if (idle) return;
      if (now > liveUntil) { idle = true; high = 0; cursor = 0; batches.length = 0; draws(0, false); return; }
      while (batches.length && batches[0][2] < now) batches.shift();
      // Live bursts that do not wrap the ring form one window; the rest run in full.
      const a = batches[0], b = batches[batches.length - 1];
      const flat = !bySlot && Boolean(a) && a[0] <= b[0] && b[0] + b[1] <= cap;
      uOff.value = flat ? a[0] : 0;
      const n = Math.max(1, flat ? b[0] + b[1] - a[0] : high);
      renderer.compute(update, n);
      if (!copy) return;
      // Copies refresh once per 1 / hold s of particle time.
      // Hold 0 copies every step.
      const every = style.hold ? 1 / style.hold : 0;
      heldAge += uDt.value;
      if (heldAge < every) return;
      heldAge = every ? heldAge % every : 0;
      renderer.compute(copy, n);
    },
    get live() { return idle ? 0 : batches.reduce((n, x) => n + x[1], 0); },
    // Live bursts, oldest first, as plain records.
    batchList() { return idle ? [] : batches.map(([, count, end, t0, at]) => ({ count, end, t0, ...at })); },
    // Compiles the kernels during loading, without a dispatch.
    // Async pipelines compile on Dawn workers; the GPU main thread keeps presenting.
    async warm(renderer: THREE.WebGPURenderer) {
      await renderer.compileComputeAsync(copy ? [spawn, update, copy] : [spawn, update]);
    },
    // For debugging and tests: the raw GPU buffers.
    buffers: { pos, vel, life, heldPos: held?.pos ?? null, heldLife: held?.life ?? null },
    pu,
    // Sets one live value; colours take a hex string.
    set(field: string, value: number | string) {
      const u = dials[field];
      if (!u) throw new Error(`unknown pool field "${field}"`);
      if (isColour(u)) u.value.set(value);
      else u.value = Number(value);
      if (field === 'lift' || field === 'gravity') uAccY.value = pu.lift.value - G * pu.gravity.value;
      if (field === 'heatCover' || field === 'hotTime') derive(pu);
    },
    // Plain numbers and hex strings; hot is null when the look has no hot term.
    values() {
      const out: Record<string, number | string | null> = {};
      for (const k of POOL_FIELDS) { const u: Dial = pu[k]; out[k] = isColour(u) ? hex(u.value) : u.value; }
      if (!P.hot) out.hot = null;
      return out;
    },
    setHeight(tex: THREE.Texture, waterTex: THREE.Texture | undefined) { if (height) height.value = tex; if (surf && waterTex) surf.value = waterTex; },
    spawn,
    update,
    copy,
    mesh: objs[0],
    objects: objs,
    // Writes up to SPAWN_MAX new particles into the ring after the last ones.
    queue(renderer: THREE.WebGPURenderer, { x, y, z, n, radius = 4, inner = 0, power = 1, to = null, scale = 1, up = [pu.upLo.value, pu.upHi.value], lifeMul = 1, lifeAdd = 0 }: BurstOpts, now: number) {
      // Smoke and dust density sets how many puffs a burst makes.
      const dense = (P.sink ? knobs.spray.value : 1) * (P.look === 'puff' && !P.sink ? knobs.fxSmoke.value : 1);
      const count = Math.min(Math.round(n * knobs.fxAmount.value * dense * pu.amount.value), SPAWN_MAX, cap);
      // A pool at amount 0 skips the burst.
      if (count <= 0) return;
      uStart.value = cursor;
      uCount.value = count;
      uSeed.value = (seed = (seed + 97.13) % 1000);
      uCenter.value.set(x, y, z);
      uRadius.value = radius;
      uInner2.value = Math.min(1, Math.max(0, inner)) ** 2;
      uPower.value = power;
      uLine.value = to ? 1 : 0;
      if (to) uTo.value.set(to[0], to[1], to[2]);
      uScale.value = scale;
      uUpLo.value = up[0];
      uUpHi.value = up[1];
      uLifeMul.value = lifeMul;
      uLifeAdd.value = lifeAdd;
      // A number here is a thread count; three sizes the workgroups.
      renderer.compute(spawn, bySlot ? cap : Math.max(1, count));
      // A waking pool copies at once, so stale copies never draw.
      if (copy && idle) {
        uOff.value = cursor;
        heldAge = 0;
        renderer.compute(copy, bySlot ? cap : Math.max(1, count));
      }
      const end = now + pu.lifeHi.value * lifeMul + lifeAdd + 0.25;
      // Birth time and centre let views estimate where the heat is.
      batches.push([cursor, count, end, now, { x, y, z, radius }]);
      high = cursor + count >= cap ? cap : Math.max(high, cursor + count);
      cursor = (cursor + count) % cap;
      liveUntil = Math.max(liveUntil, end);
      idle = false;
      draws(high);
    },
    // Reset rewinds sim time, so every time-keyed burst record clears.
    // Old slots stay on the GPU but never draw; new bursts overwrite them.
    reset() {
      idle = true;
      high = 0;
      cursor = 0;
      // The seed restarts too, so a replay spawns the same particles.
      seed = 0;
      heldAge = 0;
      liveUntil = -Infinity;
      batches.length = 0;
      draws(0, false);
    },
    // Each shared geometry or material frees once.
    // All sprites share one three.js geometry, so a pool never disposes it.
    // r186 keeps the freed buffer of an interleaved geometry and draws with it.
    // three r186 frees storage buffers only through a private store.
    dispose(renderer: THREE.WebGPURenderer | null = null) {
      for (const k of [spawn, update, copy]) k?.dispose();
      for (const b of [pos, vel, life, held?.pos, held?.life]) if (b && renderer) freeBuffer(renderer, b.value);
      const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), keep = new Set<THREE.BufferGeometry>();
      for (const o of objs) {
        scene.remove(o);
        o.traverse((m) => {
          if (!isMesh(m) && !isSprite(m)) return;
          for (const mat of [m.material].flat()) mats.add(mat);
          (isSprite(m) ? keep : geos).add(m.geometry);
        });
      }
      for (const x of mats) x.dispose();
      for (const x of geos) if (!keep.has(x)) x.dispose();
    },
  };
}

// Bursts smaller than this many pixels per metre spawn fewer particles.
const PPM_FULL = 0.6;
// Off-screen bursts that die sooner than this, in seconds, are skipped.
const SHORT_LIFE = 6;

export function createParticleView(scene: THREE.Object3D, world: World, { renderer, terrainView, water = null, camera = null, now = () => world.time, style = getStyle('toy'), sky = null, fxLight = null }: ParticleOpts) {
  const presets = resolvePresets(style);
  const frustum = new THREE.Frustum(), viewProj = new THREE.Matrix4(), sphere = new THREE.Sphere(), probe = new THREE.Vector2();
  // Frame governor: slow frames scale spawns down, fast frames bring them back.
  let ema = 16, lastWall = performance.now(), gov = 1;
  const stats = { bursts: 0, skipped: 0, scale: 1 };
  // Returns the share of a burst to spawn: 0 skips it.
  const share = (name: string, o: BurstOpts) => {
    let k = knobs.fxBudget.value * gov;
    if (camera) {
      sphere.center.set(o.x, o.y, o.z);
      sphere.radius = Math.max(40, (o.radius ?? 4) * 4);
      if (o.to) {
        sphere.center.set((o.x + o.to[0]) / 2, (o.y + o.to[1]) / 2, (o.z + o.to[2]) / 2);
        sphere.radius += Math.hypot(o.to[0] - o.x, o.to[1] - o.y, o.to[2] - o.z) / 2;
      }
      const seen = frustum.intersectsSphere(sphere);
      if (!seen && pools[name].pu.lifeHi.value < SHORT_LIFE) return 0;
      const d = Math.max(1, camera.position.distanceTo(sphere.center));
      renderer.getDrawingBufferSize(probe);
      const ppm = probe.y / (2 * d * Math.tan((camera.fov * Math.PI) / 360));
      k *= (seen ? 1 : 0.4) * Math.min(1, Math.max(0.35, ppm / PPM_FULL));
    }
    return k;
  };
  const shared = createFxContext({ style, sky, fxLight });
  const { uDt, uTime, uWind, uWindOn } = shared.ctx;
  const pools = Object.fromEntries(Object.entries(presets).map(([name, P]) => [name, createPool(scene, name, P, terrainView.heightTexture(), water, shared.ctx, style, isWebGL(renderer))]));
  let lastTime = now(), acc = 0;
  const pending: [string, BurstOpts][] = [];
  return {
    pools,
    // The meteor head reads these shared style inputs too.
    ctx: shared.ctx,
    // Bursts wait for the next sync, so a burst during a tick still renders.
    burst(name: string, opts: BurstOpts) { if (pools[name]) pending.push([name, opts]); },
    async warm() { for (const p of Object.values(pools)) await p.warm(renderer); },
    // Live particle counts per pool, and the culling tally.
    // Live pool values: the next burst and every live particle use them.
    setPool(name: string, field: string, value: number | string) { pools[name]?.set(field, value); },
    // Wind over x and z in metres per second; 0 and 0 switch the pull off.
    setWind(x: number, z: number) { uWind.value.set(x, 0, z); uWindOn.value = x || z ? 1 : 0; },
    // This view's wind as its kernels read it.
    get wind() { return { x: uWind.value.x, z: uWind.value.z, on: uWindOn.value }; },
    poolValues(name: string) { return pools[name]?.values() ?? null; },
    stats() { return { ...stats, gov, live: Object.fromEntries(Object.entries(pools).map(([k, p]) => [k, p.live])) }; },
    sync() {
      const t = now();
      const dt = Math.min(3, Math.max(0, t - lastTime));
      lastTime = t;
      const rate = knobs.fxRate.value;
      let steps: number;
      if (rate > 0) {
        // A fixed rate steps in whole slices and carries the rest.
        acc += dt;
        steps = Math.min(90, Math.floor(acc / (1 / rate)));
        acc = steps === 90 ? 0 : acc - steps / rate;
        uDt.value = 1 / rate;
      } else {
        // Max rate steps once a frame; a jump in time splits into short steps.
        steps = dt > 0 ? Math.min(90, Math.ceil(dt / (TICK / 2) - 1e-6)) : 0;
        uDt.value = steps ? dt / steps : 0;
      }
      uTime.value = t;
      shared.sync();
      for (const p of Object.values(pools)) p.setHeight(terrainView.heightTexture(), water?.texNode.value);
      const wall = performance.now(), gap = wall - lastWall;
      lastWall = wall;
      // Gaps over 50 ms are hitches, hidden tabs or hook steps, not a frame rate.
      if (gap < 50) ema += (gap - ema) * 0.1;
      gov = ema > 30 ? 0.35 : ema > 22 ? Math.min(gov, 0.6) : Math.min(1, gov + 0.02);
      if (camera && pending.length) {
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      }
      for (const [name, opts] of pending.splice(0)) {
        const k = share(name, opts);
        stats.bursts++;
        stats.scale = k;
        if (k <= 0) { stats.skipped++; continue; }
        pools[name].queue(renderer, { ...opts, n: Math.max(1, Math.round(opts.n * k)) }, t);
      }
      for (let k = 0; k < steps; k++) for (const p of Object.values(pools)) p.step(renderer, t);
    },
    // Reset restores the calm world in place; queued bursts belong to the old run.
    reset() {
      pending.length = 0;
      lastTime = now();
      acc = 0;
      // The frame governor restarts at full spawn, so replays match.
      ema = 16;
      gov = 1;
      lastWall = performance.now();
      for (const p of Object.values(pools)) p.reset();
    },
    dispose() { for (const p of Object.values(pools)) p.dispose(renderer); },
  };
}

export type Pool = ReturnType<typeof createPool>;
export type ParticleView = ReturnType<typeof createParticleView>;
