// Toy style: today's look, and the default FX style.
import * as THREE from 'three/webgpu';
import { float, vec3, uv, mix, color, smoothstep, max, exp, mx_noise_float, positionLocal, uniform, dot, normalWorldGeometry } from 'three/tsl';
import { knobs } from '../knobs.ts';
import { toyMaterial } from '../materials.ts';
import { NO_AO_LAYER } from '../pipeline.ts';
import { fxLook as Lk } from '../fxlook.ts';
import { setEmissive } from '../internals.ts';
import { rgb } from '../tsl.ts';
import type { Buf, F, UF, V3 } from '../tsl.ts';
import type { BlastAt, Burst, FxStyle, HeadState, LookContext, Preset, RingNodes, TrailSegment, Tuned } from './types.ts';

// Each preset: pool size, life (s), speed (m/s), upward share, forces, size (m), colour ramp.
// Sprites glow (sparks, embers); puffs are lit, solid 3D lumps (fire, smoke, dust).
export const PRESETS: Record<string, Preset> = {
  sparks: { look: 'sprite', cap: 12288, life: [1.2, 3.2], speed: [26, 70], up: [0.45, 1], gravity: 1, drag: 0.45, lift: 0, curl: 0, size: [0.5, 1.1], grow: -0.6, bounce: 0.35, a: '#FFD27A', b: '#FF3A08', glow: 4, windK: 0.1 },
  embers: { look: 'sprite', cap: 8192, life: [2.5, 6], speed: [1, 5], up: [0.7, 1], gravity: 0, drag: 1.4, lift: 2.2, curl: 3, size: [0.25, 0.55], grow: 0, bounce: 0, a: '#FFC060', b: '#FF3A08', glow: 3 },
  fire: { look: 'puff', cap: 1024, life: [1.4, 3.2], speed: [6, 18], up: [0.55, 1], gravity: 0, drag: 1.2, lift: 9, curl: 3, size: [6, 11], grow: 1.2, bounce: 0, a: '#FFE08A', b: '#4E4743', hot: '#FF8A2A', glow: 6, windK: 0.4 },
  smoke: { look: 'puff', cap: 1536, life: [8, 16], speed: [2, 6], up: [0.85, 1], gravity: 0, drag: 0.5, lift: 5.5, curl: 2.4, size: [7, 12], grow: 1.6, bounce: 0, a: '#5E5752', b: '#B9B2A8', glow: 0, windK: 0.6 },
  // Water impacts: a white plume that falls back, and droplet spray. Both sink at the surface.
  plume: { look: 'puff', cap: 1024, life: [2.2, 4.4], speed: [18, 44], up: [0.82, 1], gravity: 0.55, drag: 0.7, lift: 0, curl: 1.2, size: [5, 9], grow: 0.9, bounce: 0, a: '#F7FBFB', b: '#D8E4E7', glow: 0, sink: true, windK: 0.3 },
  spray: { look: 'sprite', cap: 8192, life: [1.2, 2.6], speed: [14, 48], up: [0.55, 1], gravity: 1, drag: 0.35, lift: 0, curl: 0, size: [0.4, 0.9], grow: 0.3, bounce: 0, a: '#FFFFFF', b: '#BFE4EA', glow: 0.25, sink: true, windK: 0.3 },
  // Trails: one thick smoke trail that holds until the impact, and a long fire tail behind the rock.
  // trail puffs use the trail look; fade is the smoke's shrink time in seconds at the end of life.
  // The trail recipe adds the time left to impact to each smoke life; life here is the breakup after it.
  trailSmoke: { look: 'puff', trail: true, detail: 1, cap: 4096, life: [0.8, 3.6], speed: [0.5, 2.5], up: [0.2, 1], gravity: 0, drag: 1.2, lift: 1, curl: 2.2, size: [10, 16], grow: 1.6, bounce: 0, a: '#57504A', b: '#CFC8BE', glow: 0, fade: 1.2 },
  trailFire: { look: 'puff', trail: true, cap: 3072, life: [0.6, 1.4], speed: [1, 4], up: [0.3, 1], gravity: 0, drag: 3, lift: 2, curl: 2, size: [10, 18], grow: 0.8, bounce: 0, a: '#FFF1C2', b: '#6E625A', hot: '#FF8A2A', glow: 8 },
  // Glow halo: big soft additive sprites round the fireball.
  // Amount 0 keeps it off in Toy; the bench raises it.
  glow: { look: 'sprite', amount: 0, cap: 512, life: [0.6, 1.2], speed: [2, 8], up: [0.3, 1], gravity: 0, drag: 2, lift: 1.5, curl: 0, size: [14, 26], grow: 0.6, bounce: 0, a: '#FFB347', b: '#8A1A05', glow: 3 },
  dust: { look: 'puff', detail: 1, cap: 1536, life: [3, 7], speed: [25, 70], up: [0.02, 0.18], gravity: 0, drag: 1.3, lift: 0.4, curl: 1.4, size: [4, 8], grow: 1.4, bounce: 0, a: '#E2CFAE', b: '#C9B99E', glow: 0 },
};

interface HeadUniforms {
  k: UF;
  dir: THREE.UniformNode<'vec3', THREE.Vector3>;
  seed: UF;
}

// Tunable values: the live pool uniforms, else the preset as constants.
function tune(P: Preset, ctx: LookContext): Tuned {
  if (ctx.pu) return ctx.pu;
  const hotTime = P.hotTime ?? 0.5, cover = P.heatCover ?? 0;
  return {
    grow: float(P.grow), a: color(P.a), b: color(P.b), hot: color(P.hot ?? '#000000'), glow: float(P.glow ?? 0),
    heat: float(P.heat ?? 1), coreLight: float(P.coreLight ?? 0), wobble: float(P.wobble ?? 0.24), churn: float(P.churn ?? 0.3),
    hotTime: float(hotTime), hotIn: float(hotTime * 0.1), heatEdge: float(0.62 - 0.62 * cover),
  };
}

// Glowing camera-facing sprites for sparks and embers.
function spriteMesh(P: Preset, pos: Buf<'vec3'>, life: Buf<'vec4'>, pu: Tuned) {
  const mat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const L = life.toAttribute();
  const k = L.x.div(max(L.y, 1e-3)).clamp();
  const alive = L.x.lessThan(L.y).select(float(1), float(0));
  mat.positionNode = pos.toAttribute();
  mat.scaleNode = L.w.mul(float(1).add(k.mul(pu.grow)).max(0.05)).mul(alive).mul(knobs.fxSize);
  const d = uv().sub(0.5).length().mul(2);
  const opacity = float(1).sub(d).clamp().pow(2.2).mul(smoothstep(0, 0.08, k)).mul(float(1).sub(k).pow(1.4));
  const tint = mix(pu.a, pu.b, k);
  mat.colorNode = tint;
  mat.opacityNode = opacity;
  setEmissive(mat, tint.mul(opacity).mul(pu.glow).mul(knobs.fxGlow));
  const sprite = new THREE.Sprite(mat);
  sprite.count = P.cap;
  sprite.frustumCulled = false;
  sprite.renderOrder = 6;
  sprite.layers.set(NO_AO_LAYER);
  return sprite;
}

// Lit, solid puffs: one lumpy sphere per particle, in the scene's toy light.
// They pop in, billow and shrink away; they never fade, so they stay solid.
function puffMesh(P: Preset, pos: Buf<'vec3'>, life: Buf<'vec4'>, uTime: F, pu: Tuned) {
  const mat = toyMaterial({ roughness: 1, aoAttr: false });
  const L = life.toAttribute();
  const k = L.x.div(max(L.y, 1e-3)).clamp();
  const alive = L.x.lessThan(L.y).select(float(1), float(0));
  const radius = L.w.mul(0.5).mul(float(1).add(k.mul(pu.grow))).mul(smoothstep(0, 0.07, k)).mul(smoothstep(1, 0.7, k)).mul(alive).mul(knobs.fxSize);
  // Noise on the sphere gives cauliflower lumps that churn slowly.
  const lump = mx_noise_float(positionLocal.mul(1.7).add(vec3(L.z.mul(17), uTime.mul(pu.churn), L.z.mul(5)))).mul(pu.wobble).add(1);
  mat.positionNode = positionLocal.mul(lump).mul(radius).add(pos.toAttribute());
  const tint = mix(pu.a, pu.b, smoothstep(0, 0.6, k));
  mat.colorNode = tint;
  // Fire glows hot first, then cools into smoke.
  // Only a preset with a hot colour builds the hot term.
  // Core light adds the blob's own colour, so its shadow side glows too.
  if (P.hot) mat.emissiveNode = pu.hot.mul(smoothstep(pu.hotTime, pu.hotIn, k)).mul(pu.glow).mul(knobs.fxGlow).mul(lump.sub(pu.heatEdge).mul(2.5).clamp()).mul(pu.heat).add(tint.mul(pu.coreLight).mul(smoothstep(pu.hotTime, pu.hotIn, k)));
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, P.detail ?? 2), mat);
  mesh.count = P.cap;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Fire tail colours: white-yellow when fresh, the pool's hot orange, then deep red.
const FIRE_WHITE = color('#FFF4C8'), FIRE_RED = color('#8A1606');
// Warm light the fire tail throws on fresh smoke.
const SMOKE_WARM = color('#FF9A4A');

// Meteor trail puffs: lit lumps like puffMesh, with their own shape over time.
// Smoke lives until the impact, so it takes its shape from its age in seconds.
// Fire takes its shape from its share of life and cools from white through orange to red.
function trailMesh(P: Preset, pos: Buf<'vec3'>, life: Buf<'vec4'>, uTime: F, pu: Tuned, daylight: V3) {
  const mat = toyMaterial({ roughness: 1, aoAttr: false });
  const L = life.toAttribute();
  const age = L.x, k = L.x.div(max(L.y, 1e-3)).clamp();
  const alive = L.x.lessThan(L.y).select(float(1), float(0));
  const lump = mx_noise_float(positionLocal.mul(1.7).add(vec3(L.z.mul(17), uTime.mul(pu.churn), L.z.mul(5)))).mul(pu.wobble).add(1);
  let shape, tint;
  if (P.hot) {
    shape = float(1).add(k.mul(pu.grow)).mul(smoothstep(0, 0.07, k)).mul(smoothstep(1, 0.7, k));
    // c runs 0 to 1 over the fire's cooling; Cooling makes it redden sooner.
    const c = k.mul(Lk.tailCooling).clamp();
    const ramp = mix(mix(FIRE_WHITE, pu.hot, smoothstep(0.02, 0.2, c)), FIRE_RED, smoothstep(0.25, 0.6, c));
    // The glow dims as the fire reddens, so the red end reads as embers, not pink.
    const heat = float(1).sub(smoothstep(0.25, 0.75, c));
    tint = mix(pu.a, pu.b, smoothstep(0.15, 0.6, c));
    // Crests glow brightest, as on the blast fire; Heat cover spreads it.
    mat.emissiveNode = ramp.mul(heat).mul(pu.glow).mul(pu.heat).mul(Lk.tailFireHeat).mul(knobs.fxGlow).mul(lump.sub(pu.heatEdge).mul(2.5).clamp())
      .add(tint.mul(pu.coreLight).mul(heat));
  } else {
    // Smoke swells behind the rock and shrinks away over its last `fade` seconds.
    shape = float(1).add(pu.grow.mul(float(1).sub(exp(age.div(-1.5))))).mul(smoothstep(0, 0.05, age)).mul(smoothstep(0, P.fade ?? 1, L.y.sub(age)));
    tint = mix(pu.a, pu.b, smoothstep(0, 2.5, age));
    // Fresh smoke takes the fire's warm light; older smoke keeps the night ambient, never black.
    const warm = exp(age.div(-0.4)).mul(Lk.tailFireHeat).mul(0.6);
    mat.emissiveNode = SMOKE_WARM.mul(warm).mul(knobs.fxGlow).add(tint.mul(float(1).sub(daylight).mul(0.22)));
  }
  const radius = L.w.mul(0.5).mul(shape).mul(alive).mul(knobs.fxSize);
  mat.positionNode = positionLocal.mul(lump).mul(radius).add(pos.toAttribute());
  mat.colorNode = tint;
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, P.detail ?? 2), mat);
  mesh.count = P.cap;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Trail spacing in metres of travel: puffs follow the path, not the frame rate.
// Smoke lays a puff every 1.5 m, well under the puff radius, so the trail never breaks in flight.
const SMOKE_EVERY = 1.5, FIRE_EVERY = 2;
// The medium rock radius in metres; the tiers scale it.
const ROCK = 8;

// Puff presets draw lit lumps; every other preset draws glowing sprites.
// Trail presets draw the trail look.
function look(name: string, P: Preset, ctx: LookContext) {
  const pu = tune(P, ctx);
  if (P.trail) return trailMesh(P, ctx.draw.pos, ctx.draw.life, ctx.uTime, pu, ctx.sun ? rgb(ctx.sun.daylight) : vec3(1, 1, 1));
  return P.look === 'puff' ? puffMesh(P, ctx.draw.pos, ctx.draw.life, ctx.uTime, pu) : spriteMesh(P, ctx.draw.pos, ctx.draw.life, pu);
}

// A seeded value in 0..1 for three integers.
export function hash3(a: number, b: number, c: number) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x632be5ab, 0x165667b1) ^ Math.imul((c | 0) + 0x5bd1e995, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Rock size for a strike radius r: the medium tier (r 100) is 1.
// Heavy rocks scale with r; small rocks shrink more slowly, so they stay visible.
export const rockScale = (r = 100) => (r >= 100 ? r / 100 : 0.25 + 0.0075 * r);

// The rock radius in metres, with the look rig's Rock size.
const rockRadius = (r: number | undefined) => ROCK * rockScale(r) * Lk.rockSize.value;

// A low-poly rock: an icosahedron with seeded corner jitter and a stretch.
// Shared corners take the same jitter, so the faces stay closed.
function rockGeometry(seed: number) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  geo.deleteAttribute('uv');
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const j = 1 + (hash3(Math.round(x * 1e3), Math.round(y * 1e3) + seed * 7919, Math.round(z * 1e3)) - 0.5) * 0.5;
    p.setXYZ(i, x * j * 1.25, y * j * 0.85, z * j);
  }
  geo.computeVertexNormals();
  return geo;
}

// Basalt and charcoal facets; the leading face and the cracks glow.
// u.dir is the fall direction in world space; u.k is the heat, 0.25 to 1.
// Plain PBR, not the toy wrap light: the meteor light sits inside the rock.
// Wrap and rim would let that light through the shell and bleach it.
function rockMaterial(u: HeadUniforms) {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0, flatShading: true });
  const tone = mx_noise_float(positionLocal.mul(1.7).add(u.seed)).mul(0.5).add(0.5);
  mat.colorNode = Lk.rockColour.mul(mix(float(0.55), float(1.3), tone));
  // lead is 1 on faces that point along the fall and -1 on the trailing side.
  const lead = dot(normalWorldGeometry, u.dir);
  const face = smoothstep(0.15, 0.9, lead);
  // The front of the leading face burns white.
  const hot = mix(Lk.heatColour, vec3(1, 0.93, 0.8), smoothstep(0.85, 1, lead).mul(u.k).mul(0.6));
  // Cracks are thin noise ridges; Cracks widens them and spreads them back from the hot side.
  const ridge = float(1).sub(mx_noise_float(positionLocal.mul(2.4).add(u.seed.mul(3.1))).abs());
  const width = Lk.rockCracks.mul(0.1).add(0.025);
  const line = smoothstep(float(1).sub(width), float(1).sub(width.mul(0.25)), ridge);
  const reach = Lk.rockCracks.mul(1.3);
  const crack = line.mul(smoothstep(float(0.4).sub(reach), float(0.8).sub(reach), lead)).mul(Lk.rockCracks.mul(10).clamp());
  mat.emissiveNode = hot.mul(face.add(crack.mul(1.6))).mul(u.k.mul(u.k)).mul(Lk.rockHeat).mul(knobs.fxGlow);
  return mat;
}

// A soft, faint heat glow round the rock, so it reads at night.
function glowMaterial(u: HeadUniforms) {
  const mat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const d = uv().sub(0.5).length().mul(2);
  const soft = float(1).sub(d).clamp().pow(2.6).mul(u.k).mul(Lk.rockGlow).mul(0.45);
  mat.colorNode = Lk.heatColour;
  mat.opacityNode = soft;
  setEmissive(mat, Lk.heatColour.mul(soft).mul(knobs.fxGlow));
  return mat;
}

// Each head gets the next seed, so rocks differ in shape.
let rocksMade = 0;

// The meteor head: a tumbling low-poly rock that burns on its leading face.
function meteor() {
  const seed = rocksMade++;
  const u = { k: uniform(0.25), dir: uniform(new THREE.Vector3(0, -1, 0)), seed: uniform((seed % 97) * 3.17) };
  const geo = rockGeometry(seed);
  const rockMat = rockMaterial(u), glowMat = glowMaterial(u);
  const rock = new THREE.Mesh(geo, rockMat);
  rock.castShadow = true;
  const glow = new THREE.Sprite(glowMat);
  for (const m of [rock, glow]) { m.layers.set(NO_AO_LAYER); m.frustumCulled = false; }
  // Each rock turns about its own axes at its own rates.
  const spin = [0.5 + hash3(seed, 1, 0), 0.7 + hash3(seed, 2, 0), 0.3 + hash3(seed, 3, 0) * 0.5];
  const turn = [hash3(seed, 4, 0) * 6.28, hash3(seed, 5, 0) * 6.28, hash3(seed, 6, 0) * 6.28];
  let last: number | null = null;
  return {
    parts: [rock, glow],
    // Heat k, 0.25 to 1, heats the face; r, the strike radius, sizes the rock.
    update({ k, t, dir, r }: HeadState) {
      const R = rockRadius(r);
      rock.scale.setScalar(R);
      glow.scale.setScalar(R * 4.5);
      u.k.value = k;
      if (dir) {
        if (dir instanceof THREE.Vector3) u.dir.value.copy(dir); else u.dir.value.fromArray(dir);
        u.dir.value.normalize();
      }
      // The tumble adds up per frame, so a Tumble change never jumps the rock.
      const dt = last === null || t < last ? 0 : Math.min(0.25, t - last);
      last = t;
      for (let i = 0; i < 3; i++) turn[i] += dt * spin[i] * Lk.rockTumble.value;
      rock.rotation.set(turn[0], turn[1], turn[2]);
    },
    dispose() { geo.dispose(); rockMat.dispose(); glowMat.dispose(); },
  };
}

// Trail bursts along one segment of the fall.
// In flight the smoke is one thick, unbroken trail: each puff lives until the impact.
// After the impact each puff lives on for its preset life, so the trail breaks up and fades.
// The long fire tail cools from white through orange to red into the smoke.
// left is the time to impact in seconds; r is the strike radius, which sizes the rock.
function trail(seg: TrailSegment, burst: Burst) {
  const { x, y, z, to, len, k, r, left = 0 } = seg;
  const s = rockScale(r) * Lk.rockSize.value;
  const path = { x, y, z, to };
  // The tail card scales the smoke count, the fire count, width and length.
  const nSmoke = Math.ceil((len / SMOKE_EVERY) * Lk.tailSmokeAmount.value);
  if (nSmoke > 0) burst('trailSmoke', { ...path, n: nSmoke, radius: ROCK * s * 0.5, power: 0.3, scale: s * (0.55 + 0.45 * k), lifeAdd: Math.max(0, left) });
  const w = Lk.tailFireWidth.value, nFire = Math.round((len / FIRE_EVERY) * (0.45 + k) * Lk.tailFireAmount.value);
  if (Lk.tailFireAmount.value > 0) burst('trailFire', { ...path, n: Math.max(2, nFire), radius: (1.5 + 3 * k) * s * w, power: 0.5, scale: (0.75 + 0.9 * k) * s * w, lifeMul: Lk.tailFireLength.value });
  // Glowing embers shed off the head and drift up behind it.
  burst('embers', { ...path, n: Math.round(6 + 16 * k), radius: (2 + 4 * k) * s, power: 0.3 });
  burst('sparks', { x: to[0], y: to[1], z: to[2], n: Math.round(12 + 30 * k), radius: 3 * s, power: 0.35 });
}

// Blast bursts: a fireball on land, a white column over water.
function blast(e: BlastAt, burst: Burst) {
  const { r } = e;
  // Bigger blasts throw more; a meteor is about 1.5 test blasts.
  const k = Math.min(3, Math.max(0.6, r / 60));
  if (e.wet) {
    // Over water the charge goes off at the surface, at most a little under it.
    const y = e.surfaceY - Math.random() * 1.2;
    // Bigger strikes throw a taller column and, past 75 m, an outward crown.
    const kk = Math.max(1, r / 60), lift = Math.min(1.9, 0.8 + 0.45 * kk);
    burst('plume', { x: e.x, y, z: e.z, n: 320 * k * kk, radius: r * 0.18, power: lift, scale: kk });
    burst('spray', { x: e.x, y: y + 0.5, z: e.z, n: 3200 * k, radius: r * 0.3, power: lift });
    burst('plume', { x: e.x, y, z: e.z, n: 160 * k, radius: r * 0.6, power: 0.35, scale: kk });
    if (r >= 75) {
      burst('plume', { x: e.x, y, z: e.z, n: 280 * kk, radius: r * 0.45, power: 0.9 * kk, up: [0.35, 0.6], scale: 1.2 * kk });
      burst('spray', { x: e.x, y: y + 0.5, z: e.z, n: 2600 * kk, radius: r * 0.5, power: 1.2 * kk, up: [0.3, 0.7] });
    }
    return;
  }
  const { y } = e;
  burst('sparks', { x: e.x, y: y + 2, z: e.z, n: 2600 * k, radius: 6 * k, power: 1 });
  burst('embers', { x: e.x, y: y + 1, z: e.z, n: 1500 * k, radius: r * 0.6, power: 1 });
  burst('dust', { x: e.x, y: y + 2, z: e.z, n: 420 * k, radius: 10 * k, power: 1 });
  burst('fire', { x: e.x, y: y + 3, z: e.z, n: 150 * k, radius: r * 0.2, power: 1 });
  burst('glow', { x: e.x, y: y + 6, z: e.z, n: 24 * k, radius: r * 0.15, power: 1 });
  burst('smoke', { x: e.x, y: y + 4, z: e.z, n: 260 * k, radius: r * 0.25, power: 1 });
}

// Shading for the ring and skirt that the blast view builds.
function ring({ band, breakup, puff, uA, p }: RingNodes) {
  return {
    // The leading edge is crisp; the band fades out behind it.
    ring: { colorNode: Lk.ringColour, opacityNode: uA.mul(band.smoothstep(0, 0.8)).mul(band.smoothstep(1, 0.9)).mul(breakup).mul(Lk.ringOpacity) },
    skirt: { colorNode: Lk.skirtColour, opacityNode: uA.mul(float(1).sub(p.y)).mul(puff).mul(Lk.skirtOpacity) },
  };
}

export default { id: 'toy', name: 'Toy', ready: true, look, meteor, blast, trail, ring } satisfies FxStyle;
