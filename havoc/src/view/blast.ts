// Blast visuals: an exposure flash, a shock ring on the ground and a dust skirt.
// The view only reads the bus; it never changes the sim.
import * as THREE from 'three/webgpu';
import { texture, positionGeometry, vec2, vec3, uniform, mx_noise_float, positionWorld, float } from 'three/tsl';
import { CH, SHAPE } from '../sim/hazards.ts';
import { HALF } from '../sim/grid.ts';
import { TICK } from '../sim/clock.ts';
import { heightAt } from '../sim/terrain.ts';
import { depthAt, surfaceAt } from '../sim/water.ts';
import { uSimTime } from './simtime.ts';
import { NO_AO_LAYER } from './pipeline.ts';
import toy from './fxstyles/toy.ts';
import { getStyle, knobUniforms, slotFor, getShipped } from './fxstyles/index.ts';
import { fxLook as L, LOOK_DEFAULTS, envAt, envelope } from './fxlook.ts';
import type { TerrainView } from './terrain.ts';
import type { WaterView } from './water.ts';
import type { GroundView } from './groundtex.ts';
import type { Pipeline } from './pipeline.ts';
import type { BurstRecord, ParticleView, Pool } from './particles.ts';
import type { BurstOpts, FxStyle, RingShading, PoolUniforms } from './fxstyles/types.ts';
import type { FxPlayer } from './fxplayer.ts';
import type { World } from '../sim/world.ts';
import type { UniformNode } from 'three/webgpu';
import { setEmissive } from './internals.ts';
import type { F, UF } from './tsl.ts';

interface BlastOpts {
  terrainView: TerrainView;
  water?: WaterView | null;
  ground: GroundView;
  pipeline: Pipeline;
  camera?: THREE.PerspectiveCamera | null;
  shake?: (amount: number) => void;
  particles?: ParticleView | null;
  light: THREE.PointLight;
  carriers?: THREE.PointLight[];
  now?: () => number;
  style?: FxStyle;
  player?: FxPlayer | null;
}

// A live burst with its age and how hot it still is.
interface HotBurst extends BurstRecord {
  age: number;
  heat: number;
}
interface FireState {
  pool: Pool | undefined;
  heat: number;
  live: HotBurst[];
}

// One shock ring and its skirt; id -1 is free.
interface RingSlot {
  id: number;
  uC: UniformNode<'vec2', THREE.Vector2>;
  uR: UF;
  uA: UF;
  uH: UF;
  ring: THREE.Mesh<THREE.BufferGeometry>;
  skirt: THREE.Mesh<THREE.BufferGeometry>;
  mats: THREE.Material[];
  geos: THREE.BufferGeometry[];
}
// One hot spot that a carrier light can take.
interface Spot {
  x: number;
  y: number;
  z: number;
  w: number;
  heat: number;
  r: number;
}

const SLOTS = 4;
// The look rig holds the blast light, wash, ring and ember values.
// Blast light intensity is peak candela per square metre of blast radius.

// One blast light lives for the whole session.
// The light set keys every material; a new light id recompiles them all.
export function createBlastLight() {
  return new THREE.PointLight(LOOK_DEFAULTS.flashColour, 0, 0, 2);
}

// Fire light carriers: a fixed set made once at load, at intensity 0.
// The bench makes them; the toy has none.
export const CARRIERS = 6;
export function createFireCarriers() {
  return Array.from({ length: CARRIERS }, () => new THREE.PointLight('#FF8A2A', 0, 0, 2));
}

// Mean height gain of a puff after `a` seconds, from its pool values.
// Lift pulls toward lift / drag; drag damps the launch speed.
function rise(pu: PoolUniforms, a: number) {
  const d = Math.max(0.05, pu.drag.value), lift = pu.lift.value - 9.81 * pu.gravity.value;
  const v0 = ((pu.speedLo.value + pu.speedHi.value) / 2) * ((pu.upLo.value + pu.upHi.value) / 2);
  return (lift / d) * a + ((v0 - lift / d) * (1 - Math.exp(-d * a))) / d;
}

// A small hash in 0..1, so carrier offsets stay put for a burst.
const jitter = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
// A smooth flicker in -1..1 from three unrelated sines.
const wobble = (t: number) => (Math.sin(t * 13.1) + Math.sin(t * 23.7 + 1.3) * 0.6 + Math.sin(t * 41.3 + 2.1) * 0.3) / 1.9;

export function createBlastView(scene: THREE.Object3D, world: World, { terrainView, water = null, ground, pipeline, camera = null, shake, particles, light, carriers = [], now = () => world.time, style = getStyle('toy'), player = null }: BlastOpts) {
  const ndc = new THREE.Vector3(), src = new THREE.Vector3();
  const recipe = style.blast ?? toy.blast;
  const burst = (name: string, o: BurstOpts) => particles?.burst(name, o);
  const heightNode = texture(terrainView.heightTexture());
  // The ring rides whichever is higher: land or water surface.
  const uvAt = (x: F, z: F) => vec2(x.add(HALF).div(2 * HALF), z.add(HALF).div(2 * HALF));
  const groundY = (x: F, z: F) => (water ? heightNode.sample(uvAt(x, z)).x.max(water.texNode.sample(uvAt(x, z)).x) : heightNode.sample(uvAt(x, z)).x);
  const group = new THREE.Group();
  const slots: RingSlot[] = [];
  let lit: { x: number; y: number; z: number; r: number } | null = null;
  // The ring's inner edge; a new value swaps the ring geometry.
  // The CPU computes the span, as the old constant did.
  let inner = L.ringWidth.value;
  const uInner = uniform(inner), uSpan = uniform(1 - inner);
  const ringGeometry = (k: number) => { const g = new THREE.RingGeometry(k, 1, 192, 4); g.rotateX(-Math.PI / 2); return g; };
  for (let k = 0; k < SLOTS; k++) {
    const uC = uniform(new THREE.Vector2()), uR = uniform(1), uA = uniform(0), uH = uniform(8);

    // Ring: a wide, soft band of dust that hugs the ground at the shock front.
    const ringGeo = ringGeometry(inner);
    const p = positionGeometry;
    const rx = uC.x.add(p.x.mul(uR)), rz = uC.y.add(p.z.mul(uR));
    const ringMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    ringMat.positionNode = vec3(rx, groundY(rx, rz).add(1.2), rz);
    const band = p.xz.length().sub(uInner).div(uSpan);
    const breakup = mx_noise_float(vec3(positionWorld.x.mul(0.05), 0, positionWorld.z.mul(0.05))).mul(0.4).add(0.7);
    const ring = new THREE.Mesh(ringGeo, ringMat);

    // Skirt: an open band of dust that rises behind the front.
    const skirtGeo = new THREE.CylinderGeometry(1, 1, 1, 192, 1, true);
    skirtGeo.translate(0, 0.5, 0);
    const sx = uC.x.add(p.x.mul(uR).mul(0.97)), sz = uC.y.add(p.z.mul(uR).mul(0.97));
    const skirtMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    skirtMat.positionNode = vec3(sx, groundY(sx, sz).add(p.y.mul(uH)), sz);
    const puff = mx_noise_float(vec3(positionWorld.x.mul(0.08), positionWorld.y.mul(0.12).sub(uSimTime.mul(0.8)), positionWorld.z.mul(0.08))).mul(0.5).add(0.5);
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    // The style shades the ring and the skirt.
    // Toy shades any part the style leaves out.
    const nodes = { band, breakup, puff, uA, uR, uH, p, styleKnobs: knobUniforms(style) };
    const own: RingShading = style.ring?.(nodes) ?? {};
    const base = own.ring && own.skirt ? own : toy.ring(nodes);
    Object.assign(ringMat, base.ring, own.ring);
    Object.assign(skirtMat, base.skirt, own.skirt);

    for (const m of [ring, skirt]) { m.frustumCulled = false; m.visible = false; m.layers.set(NO_AO_LAYER); group.add(m); }
    slots.push({ id: -1, uC, uR, uA, uH, ring, skirt, mats: [ringMat, skirtMat], geos: [ringGeo, skirtGeo] });
  }
  // Ground glow: a warm additive disc under the fire, hidden at 0.
  const uGlowC = uniform(new THREE.Vector2()), uGlowR = uniform(1), uGlowK = uniform(0);
  const glowGeo = new THREE.CircleGeometry(1, 64);
  glowGeo.rotateX(-Math.PI / 2);
  const gp = positionGeometry;
  const gx = uGlowC.x.add(gp.x.mul(uGlowR)), gz = uGlowC.y.add(gp.z.mul(uGlowR));
  const glowMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  glowMat.positionNode = vec3(gx, groundY(gx, gz).add(0.8), gz);
  const fall = float(1).sub(gp.xz.length()).clamp().pow(2);
  glowMat.colorNode = L.fireColour.mul(fall).mul(uGlowK);
  setEmissive(glowMat, L.fireColour.mul(fall).mul(uGlowK));
  const glowDisc = new THREE.Mesh(glowGeo, glowMat);
  glowDisc.frustumCulled = false;
  glowDisc.visible = false;
  glowDisc.layers.set(NO_AO_LAYER);
  glowDisc.renderOrder = 5;
  group.add(glowDisc);
  scene.add(group);

  // Live fire bursts: heat follows the blobs' own hot glow.
  // It uses the pool's hot time and heat, as the shader does.
  const sstep = (e0: number, e1: number, x: number) => { const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0 || 1e-6))); return u * u * (3 - 2 * u); };
  const fireState = (t: number): FireState => {
    const pool: Pool | undefined = particles?.pools?.fire;
    const live: HotBurst[] = [];
    if (!pool) return { pool, heat: 0, live };
    let sum = 0, hot = 0;
    for (const b of pool.batchList()) {
      const pu = pool.pu, age = t - b.t0;
      const k = age / Math.max(0.05, (pu.lifeLo.value + pu.lifeHi.value) / 2);
      const heat = sstep(pu.hotTime.value, pu.hotIn.value, k) * pu.heat.value;
      if (heat <= 0 || age > b.end - 0.25 - b.t0) continue;
      sum += b.count;
      hot += b.count * heat;
      live.push({ ...b, age, heat });
    }
    return { pool, heat: sum ? hot / sum : 0, live };
  };
  // Carriers go to the hottest spots in the live fire bursts.
  const spot = new THREE.Color(), cool = new THREE.Color();
  const placeCarriers = (fire: FireState | null, t: number, fe = 1) => {
    if (!carriers.length) return;
    const pool = fire?.pool;
    if (!(L.fireLights.value > 0) || !fire || !pool || !fire.live.length) { for (const c of carriers) c.intensity = 0; return; }
    const pu = pool.pu;
    const spots: Spot[] = [];
    for (const b of fire.live) {
      for (let k = 0; k < carriers.length; k++) {
        const s = b.t0 * 7.3 + k * 1.7;
        const a = jitter(s) * Math.PI * 2, d = Math.sqrt(jitter(s + 0.5)) * b.radius;
        spots.push({ x: b.x + Math.cos(a) * d, y: b.y + rise(pu, b.age) * (0.6 + 0.6 * jitter(s + 0.9)), z: b.z + Math.sin(a) * d, w: b.heat * b.count * (0.6 + 0.4 * jitter(s + 0.3)), heat: b.heat, r: b.radius });
      }
    }
    spots.sort((p, q) => q.w - p.w);
    carriers.forEach((c, i) => {
      const p = spots[i];
      if (!p) { c.intensity = 0; return; }
      c.position.set(p.x, p.y, p.z);
      // Young fire runs hot; old fire cools toward the end colour.
      cool.copy(pu.b.value);
      spot.copy(P_HOT(pu)).lerp(cool, 1 - p.heat);
      c.color.copy(spot);
      c.intensity = ((L.fireLightIntensity.value * p.heat * (1 + 0.5 * L.fireFlicker.value * wobble(t * 1.7 + i))) / carriers.length) * fe;
      c.distance = 4 * p.r + 30;
    });
  };
  // The hot colour, or the start colour for a pool with no hot term.
  const P_HOT = (pu: PoolUniforms) => (pu.hot.value.r + pu.hot.value.g + pu.hot.value.b > 0 ? pu.hot.value : pu.a.value);

  // Events can land after a render in the same tick, so identity tracks them.
  const seen = new WeakSet();
  let flashAt = -1e9, emberAt = -1e9, last: { x: number; z: number; r: number; y: number } | null = null, lastTrickle = -1;
  return {
    group,
    // The effect player, for the bench to fire a named effect.
    player,
    sync() {
      heightNode.value = terrainView.heightTexture();
      // New blasts start the flash, the embers and the camera shake.
      for (const e of world.events) {
        // Debris that hits water throws a small spray.
        if (e.type === 'debris.splash' && !seen.has(e)) {
          seen.add(e);
          if (world.tick - e.tick < 15) {
            const y = surfaceAt(world.fluid, e.x, e.z);
            // An fx.json splash effect replaces or adds to the spray.
            const slot = player && slotFor(style, getShipped(), 'splash');
            if (slot?.mode !== 'replace') particles?.burst('spray', { x: e.x, y: y + 0.2, z: e.z, n: 40 * Math.min(3, e.a + 0.5), radius: 0.8 + e.a, power: 0.3 });
            if (slot) player.play(slot.effect, { x: e.x, y, z: e.z });
          }
          continue;
        }
        if (e.type !== 'blast' || seen.has(e)) continue;
        seen.add(e);
        // The blast tick, not the render, starts the flash.
        flashAt = emberAt = e.tick * TICK;
        // The light hangs over the blast; a bigger blast lights a wider area.
        const gy = Math.max(heightAt(world.terrain, e.x, e.z), depthAt(world.fluid, e.x, e.z) > 0.4 ? surfaceAt(world.fluid, e.x, e.z) : -1e9);
        lit = { x: e.x, y: gy + 0.3 * e.a, z: e.z, r: e.a };
        // A blast seen late, after a jump in time, does not shake or spray.
        if (world.tick - e.tick >= 15) continue;
        shake?.(L.shakeAmount.value);
        const r = e.a, wet = depthAt(world.fluid, e.x, e.z) > 0.4;
        const y = heightAt(world.terrain, e.x, e.z);
        // Embers trickle off a land scar only.
        last = wet ? null : { x: e.x, z: e.z, r, y };
        // A meteor impact pushes its own event on the same tick.
        const impact = world.events.some((x) => x.type === 'meteor.impact' && x.tick === e.tick && x.x === e.x && x.z === e.z);
        const fx = getShipped();
        const slot = player && ((impact && slotFor(style, fx, 'impact')) || slotFor(style, fx, wet ? 'water' : 'blast'));
        if (slot?.mode !== 'replace') recipe({ x: e.x, y, z: e.z, r, wet, surfaceY: surfaceAt(world.fluid, e.x, e.z) }, burst, toy);
        if (slot) player.play(slot.effect, { x: e.x, y: wet ? surfaceAt(world.fluid, e.x, e.z) : y, z: e.z });
      }
      // Embers keep lifting off the scar while it cools.
      if (last && ground.uEmber.value > 0.12 && world.time > lastTrickle + 0.1) {
        lastTrickle = world.time;
        particles?.burst('embers', { x: last.x, y: last.y + 0.5, z: last.z, n: Math.round(L.trickleAmount.value * ground.uEmber.value), radius: last.r * 0.8, power: 0.5 });
      }
      // Delayed and repeated effect rows fire once their time comes.
      player?.step();
      const t = now();
      // The impact wash: a quick flash, then a softer afterglow.
      // Bigger blasts wash harder; an impact off screen still lifts the frame a little.
      const wAge = Math.max(0, t - flashAt);
      // Style post nodes read the seconds since the last impact.
      pipeline.u.impactAge.value = Math.min(1e3, wAge);
      if (lit && camera) {
        ndc.set(lit.x, lit.y, lit.z).project(camera);
        const off = Math.max(0, Math.abs(ndc.x) - 1, Math.abs(ndc.y) - 1);
        const seen = ndc.z > 1 ? 0 : Math.max(0, 1 - off * 1.5);
        const k = Math.min(2, Math.max(0.5, lit.r / 60));
        const share = L.offscreenShare.value;
        pipeline.wash.pos.value.set(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
        // The lens flare reads the impact's depth and the light's colour.
        src.set(lit.x, lit.y, lit.z).applyMatrix4(camera.matrixWorldInverse);
        // The fireball itself never hides its own flare.
        // Only cover more than half a blast radius nearer counts.
        pipeline.wash.srcZ.value = src.z + 0.5 * lit.r;
        pipeline.wash.colour.value.copy(light.color);
        // Each element runs on its own envelope of the impact clock.
        pipeline.wash.wash.value = k * (share + (1 - share) * seen) * envAt(wAge, envelope('wash')) * L.washStrength.value;
        pipeline.wash.glow.value = k * seen * envAt(wAge, envelope('glow')) * L.glowStrength.value;
        // The flare streak and ghosts scale like the glow, on their own curves.
        pipeline.wash.streak.value = k * seen * envAt(wAge, envelope('streak')) * L.glowStrength.value;
        pipeline.wash.ghost.value = k * seen * envAt(wAge, envelope('ghost')) * L.glowStrength.value;
        // Bloom haze: a bloom boost over the base, 0 unless switched on.
        pipeline.u.haze.value = k * L.hazeStrength.value * envAt(wAge, envelope('haze'));
      } else { pipeline.wash.wash.value = 0; pipeline.wash.glow.value = 0; pipeline.wash.streak.value = 0; pipeline.wash.ghost.value = 0; pipeline.u.haze.value = 0; }
      pipeline.u.flash.value = 0;
      // A white flash, then a fading orange fire glow.
      // Fire flicker shakes the afterglow with the fire's live heat.
      const fire = lit ? fireState(t) : null;
      const age = Math.max(0, t - flashAt);
      // The fire light envelope gates flicker, ground glow and carriers.
      const fe = envAt(age, envelope('fireLight'));
      const flick = fire && L.fireFlicker.value > 0 ? 1 + L.fireFlicker.value * fire.heat * wobble(t) * fe : 1;
      const glow = envAt(age, envelope('blastLight'), flick);
      if (lit && glow > 0.003) {
        // Follow lifts the light with the newest fireball.
        const newest = fire?.live[fire.live.length - 1];
        const lift = L.fireFollow.value > 0 && fire?.pool && newest ? L.fireFollow.value * rise(fire.pool.pu, newest.age) : 0;
        light.position.set(lit.x, lit.y + lift, lit.z);
        light.intensity = L.blastIntensity.value * lit.r * lit.r * glow;
        // The light ends a few blast radii out, so it pools around the blast.
        light.distance = L.reach.value * lit.r;
        light.color.lerpColors(L.fireColour.value, L.flashColour.value, Math.exp(-age / L.colourFade.value));
      } else { light.intensity = 0; }
      // The ground glow fades with the fire's heat.
      const gk = fire && lit ? L.groundGlow.value * fire.heat * fe : 0;
      glowDisc.visible = gk > 0.002;
      if (glowDisc.visible && lit) {
        uGlowC.value.set(lit.x, lit.z);
        uGlowR.value = L.groundGlowRadius.value * lit.r;
        uGlowK.value = gk * (1 + 0.3 * L.fireFlicker.value * wobble(t * 1.3));
      }
      placeCarriers(lit ? fire : null, t, fe);
      if (!(glow > 0.003)) lit = null;
      ground.uEmber.value = Math.exp(-Math.max(0, t - emberAt) / L.emberDecay.value);
      // A new inner edge swaps the ring geometry; the material stays.
      if (L.ringWidth.value !== inner) {
        inner = L.ringWidth.value;
        uInner.value = inner;
        uSpan.value = 1 - inner;
        for (const sl of slots) {
          sl.ring.geometry.dispose();
          sl.ring.geometry = sl.geos[0] = ringGeometry(inner);
        }
      }

      const rings = world.bus.emitters.filter((e) => e.ch === CH.BLAST && e.shape === SHAPE.RING);
      for (const s of slots) {
        const e = rings.find((x) => x.id === s.id) ?? null;
        if (!e) s.id = -1;
      }
      for (const e of rings) {
        if (slots.some((s) => s.id === e.id)) continue;
        const free = slots.find((s) => s.id === -1);
        if (free) free.id = e.id;
      }
      for (const s of slots) {
        const e = rings.find((x) => x.id === s.id);
        s.ring.visible = s.skirt.visible = Boolean(e);
        if (!e) continue;
        const life = 1 - (world.bus.tick - e.t0) / Math.max(1, e.t1 - e.t0);
        s.uC.value.set(e.x, e.z);
        // The front moves on between ticks, so it glides at any frame rate.
        s.uR.value = Math.max(1, e.rNow + e.speed * Math.max(0, now() - world.time));
        s.uA.value = Math.max(0, life);
        s.uH.value = L.skirtBase.value + L.skirtGrow.value * e.rNow * life;
      }
    },
    // Reset rewinds sim time, so the flash, embers and rings clear.
    reset() {
      player?.reset();
      flashAt = emberAt = -1e9;
      lit = last = null;
      lastTrickle = -1;
      light.intensity = 0;
      glowDisc.visible = false;
      uGlowK.value = 0;
      for (const c of carriers) c.intensity = 0;
      ground.uEmber.value = 0;
      for (const s of slots) {
        s.id = -1;
        s.uA.value = 0;
        s.ring.visible = s.skirt.visible = false;
      }
      pipeline.u.flash.value = 0;
      pipeline.u.impactAge.value = 1e3;
      pipeline.wash.wash.value = 0;
      pipeline.wash.glow.value = 0;
      pipeline.wash.streak.value = 0;
      pipeline.wash.ghost.value = 0;
      pipeline.u.haze.value = 0;
    },
    dispose() {
      scene.remove(group);
      light.intensity = 0;
      for (const c of carriers) c.intensity = 0;
      glowGeo.dispose();
      glowMat.dispose();
      for (const s of slots) { s.mats.forEach((m) => m.dispose()); s.geos.forEach((g) => g.dispose()); }
      pipeline.u.flash.value = 0;
      pipeline.u.impactAge.value = 1e3;
      pipeline.wash.wash.value = 0;
      pipeline.wash.glow.value = 0;
      pipeline.wash.streak.value = 0;
      pipeline.wash.ghost.value = 0;
      pipeline.u.haze.value = 0;
    },
  };
}

export type BlastView = ReturnType<typeof createBlastView>;
