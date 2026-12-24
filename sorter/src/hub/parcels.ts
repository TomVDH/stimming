// Every box and carrier, placed by the vertex shader: the CPU sends one clock.
// The paths repeat flow.ts; change both together.
import { BufferAttribute, Color, CylinderGeometry, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, type BufferGeometry, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mats } from '../hall/surfaces.ts';
import { BOX } from '../hall/parts.ts';
import { setLong } from './cages.ts';
import { setVans } from './vans.ts';
import {
  AHEAD, ARC, CARRIERS, CARRY, CHUTE, CHUTES, CROSS, DOCK_X, FEED, INCLINE, INDUCT, INDUCT_LEN, INDUCT_Z, LAP, LOOP, LOOPS,
  PERIOD, PITCH, SCAN_BACK, SLIDE, SLIDE_SPEED, STRAIGHT, TAKE, TAKE_HIDE, TURNS, doorZ, parcel, type Parcel,
} from './flow.ts';
import { CARTONS, boxOf, routeOf } from './goods.ts';
import { bagShape, boxSkin, boxTag, cartonShape } from './labels.ts';

export const clock = { uRun: { value: 0 } };
export function setRun(run: number) {
  clock.uRun.value = ((run % PERIOD) + PERIOD) % PERIOD;
  setLong(run);
  setVans(run);
}

const n = (v: number) => v.toFixed(4);
const LOOP_GLSL = /* glsl */`
uniform float uRun;
vec3 pAt;
mat2 pTurn;
// The point d metres round a loop with its middle at cx.
vec3 loopAt(float cx, float d, out float yaw) {
  float S = ${n(STRAIGHT)}, R = ${n(LOOP.r)}, A = ${n(ARC)};
  d = mod(d, ${n(LAP)});
  yaw = 0.0;
  if (d < S) return vec3(cx + R, ${n(LOOP.y)}, ${n(LOOP.near)} - d);
  d -= S;
  if (d < A) { yaw = d / R; return vec3(cx + R * cos(yaw), ${n(LOOP.y)}, ${n(LOOP.far)} - R * sin(yaw)); }
  d -= A;
  if (d < S) return vec3(cx - R, ${n(LOOP.y)}, ${n(LOOP.far)} + d);
  yaw = (d - S) / R;
  return vec3(cx - R * cos(yaw), ${n(LOOP.y)}, ${n(LOOP.near)} + R * sin(yaw));
}
mat2 turnBy(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
`;
const PARCEL_GLSL = /* glsl */`
attribute vec4 aRide;
attribute vec4 aFeed;
attribute float aOut;
varying float vScan;
// The scan plane of this box, while it rides the supply belt.
float pScan;
void parcelPath() {
  pScan = 1e4;
  float Y = ${n(LOOP.y)}, yaw = 0.0;
  float cx = aRide.x, ride = aRide.z, merge = aRide.w;
  float dA = ${n(LOOP.near)} - merge, sx = cx + ${n(LOOP.r + INDUCT.off)};
  float t = mod(uRun - aRide.y + ${n(AHEAD)}, ${n(PERIOD)}) - ${n(AHEAD)};
  bool shown = true;
  if (t < 0.0) {
    float b = -t;
    float supply = aFeed.z - (merge + ${n(INDUCT_Z)});
    float transfer = sx - aFeed.x;
    float incline = length(vec2(${n(INCLINE)}, Y - aFeed.y));
    float collector = aFeed.z - ${n(INCLINE)} - aFeed.w;
    float boom = aFeed.x - ${n(DOCK_X)};
    if (b < ${n(INDUCT_LEN)}) {
      float k = b / ${n(INDUCT_LEN)};
      pAt = vec3(sx - ${n(INDUCT.off)} * (1.0 - k), Y, merge + ${n(INDUCT_Z)} * k);
      yaw = ${n(INDUCT.lean)} * min(1.0, b);
    } else if ((b -= ${n(INDUCT_LEN)}) < supply) { pAt = vec3(sx, Y, merge + ${n(INDUCT_Z)} + b); pScan = aFeed.z - ${n(SCAN_BACK)}; }
    else if ((b -= supply) < transfer) pAt = vec3(sx - b, Y, aFeed.z);
    else if ((b -= transfer) < incline) { float k = b / incline; pAt = vec3(aFeed.x, Y - (Y - aFeed.y) * k, aFeed.z - ${n(INCLINE)} * k); }
    else if ((b -= incline) < collector) pAt = vec3(aFeed.x, aFeed.y, aFeed.z - ${n(INCLINE)} - b);
    else if ((b -= collector) < boom) pAt = vec3(aFeed.x - b, aFeed.y, aFeed.w);
    else shown = false;
  } else if (t <= ride) {
    pAt = loopAt(cx, dA + t, yaw);
  } else {
    float u = t - ride, dk = dA + ride, none, side = sign(aOut);
    float along = dk < ${n(STRAIGHT)} ? -1.0 : 1.0;
    vec3 c = loopAt(cx, dk, none);
    float k = min(1.0, u / ${n(CROSS)});
    pAt = vec3(c.x + side * ${n(CHUTE.edge)} * k, Y, c.z + along * ${n(CARRY)} * (1.0 - (1.0 - k) * (1.0 - k)));
    if (u > ${n(CROSS)}) {
      float f = min(1.0, (u - ${n(CROSS)}) * ${n(SLIDE_SPEED / SLIDE)});
      pAt.x = c.x + side * (${n(CHUTE.edge)} + ${n(CHUTE.run)} * f);
      pAt.y = Y - ${n(LOOP.y - CHUTE.low)} * f;
      float w = u - ${n(CROSS + SLIDE / SLIDE_SPEED)};
      if (abs(aOut) > 1.5) {
        // A drop chute: fall to the belt, then ride it.
        float g = clamp(w / ${n(TAKE.fall)}, 0.0, 1.0);
        pAt.x += side * ${n(TAKE.off)} * (1.0 - (1.0 - g) * (1.0 - g));
        pAt.y -= ${n(CHUTE.low - TAKE.y)} * g * g;
        pAt.z += along * max(0.0, w - ${n(TAKE.fall)});
        if (along * (pAt.z - ${n(TAKE_HIDE)}) > 0.0) shown = false;
      } else if (w > 0.0) shown = false;
    }
  }
  yaw += vTag.w * 0.5 - 0.25;
  pAt.y += vHalf.y;
  // A box off its belt has no side.
  if (aOut == 0.0) shown = false;
  if (!shown) pAt.y = -100.0;
  pTurn = turnBy(yaw);
}
`;
const CARRIER_GLSL = /* glsl */`
attribute vec2 aCar;
void parcelPath() {
  float yaw;
  pAt = loopAt(aCar.x, aCar.y + uRun, yaw);
  pTurn = turnBy(yaw);
}
`;

// Moves each copy along its path, in a standard material.
// scan adds the tunnel's light and its red line to a box.
export function onPath(mat: MeshStandardMaterial, glsl: string, key: string, scan = false) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, clock);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${LOOP_GLSL}${glsl}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nparcelPath();\nobjectNormal.xz = pTurn * objectNormal.xz;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.xz = pTurn * transformed.xz;\ntransformed += pAt;${scan ? '\nvScan = transformed.z - pScan;' : ''}`);
    if (!scan) return;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vScan;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float scanLit = 1.0 - smoothstep(0.3, 1.1, abs(vScan));
float scanLine = 1.0 - smoothstep(0.012, 0.03, abs(vScan));
totalEmissiveRadiance += diffuseColor.rgb * scanLit * 0.7 + vec3(1.0, 0.07, 0.04) * scanLine * 1.6;`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

// One carrier: a chassis, a cross belt over two rollers, and two cheeks.
// The belt top is at zero; the colours ride on the vertices.
function carrierShape(): BufferGeometry {
  const c = new Color();
  const tint = (g: BufferGeometry, hex: number) => {
    const n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    c.setHex(hex);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new BufferAttribute(a, 3));
    return g;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number) => tint(BOX.clone().scale(w, h, d).translate(x, y, z), hex);
  const roller = (x: number) => tint(new CylinderGeometry(0.045, 0.045, 0.74, 8).rotateX(Math.PI / 2).translate(x, -0.045, 0), 0x9aa2ad);
  return mergeGeometries([
    box(0.94, 0.07, 0.46, 0, -0.14, 0, 0x1d1f23),
    box(0.8, 0.05, 0.74, 0, -0.025, 0, 0x3a3d43),
    roller(-0.4), roller(0.4),
    box(0.92, 0.09, 0.035, 0, -0.03, -0.39, 0xb4bac2), box(0.92, 0.09, 0.035, 0, -0.03, 0.39, 0xb4bac2),
    // A yellow link joins a carrier to the next.
    box(0.1, 0.04, 0.3, 0, -0.14, 0.5, 0xd8ae22),
  ]);
}

// Each box's place in its list of sides, and its side.
const sides = new Map<string, { list: { of: InstancedBufferAttribute | null }, i: number, out: number }>();
const nameOf = (p: Parcel) => `${p.l},${p.line},${p.start}`;
/** Takes one box off the chain, or puts it back. */
export function showParcel(p: Parcel, on: boolean) {
  const { list, i, out } = sides.get(nameOf(p))!, a = list.of!;
  a.setX(i, on ? out : 0);
  a.addUpdateRange(i, 1);
  a.needsUpdate = true;
}

export function buildParcels(scene: Scene) {
  // Cartons in one mesh, mailers in the other.
  const sets = [0, 1].map(() => ({ ride: [] as number[], feed: [] as number[], out: [] as number[], tag: [] as number[], list: { of: null as InstancedBufferAttribute | null } }));
  LOOPS.forEach((cx, l) => {
    for (let c = 0; c < CARRIERS; c++) for (let turn = 0; turn < TURNS; turn++) {
      const p = parcel(l, c, turn), f = FEED[l], { kind, seed } = boxOf(l, c, turn);
      if (p.chute < 0) continue;
      const { ride, feed, out, tag, list } = sets[kind < CARTONS ? 0 : 1], chute = CHUTES[l][p.chute];
      ride.push(cx, ((p.start % PERIOD) + PERIOD) % PERIOD, p.ride, LOOP.near - INDUCT.d[p.line]);
      feed.push(f.x, f.y, f.turn, doorZ(p.door));
      // Two marks a drop chute.
      sides.set(nameOf(p), { list, i: out.length, out: chute.out * (chute.drop ? 2 : 1) });
      out.push(chute.out * (chute.drop ? 2 : 1));
      tag.push(...boxTag(routeOf(p), kind, seed));
    }
  });
  sets.forEach(({ ride, feed, out, tag, list }, bag) => {
    const geo = bag ? bagShape() : cartonShape();
    geo.setAttribute('aRide', new InstancedBufferAttribute(new Float32Array(ride), 4));
    geo.setAttribute('aFeed', new InstancedBufferAttribute(new Float32Array(feed), 4));
    geo.setAttribute('aOut', list.of = new InstancedBufferAttribute(new Float32Array(out), 1));
    geo.setAttribute('aBox', new InstancedBufferAttribute(new Float32Array(tag), 2));
    const skin = new MeshStandardMaterial({ map: bag ? null : mats.card.map });
    const boxes = new InstancedMesh(geo, boxSkin(onPath(skin, PARCEL_GLSL, 'hub-parcel', true), bag > 0), out.length);
    boxes.frustumCulled = false;
    boxes.receiveShadow = true;
    scene.add(boxes);
  });

  const car: number[] = [];
  for (const cx of LOOPS) for (let c = 0; c < CARRIERS; c++) car.push(cx, c * PITCH);
  const deck = carrierShape();
  deck.setAttribute('aCar', new InstancedBufferAttribute(new Float32Array(car), 2));
  const carriers = new InstancedMesh(deck, onPath(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 }), CARRIER_GLSL, 'hub-carrier'), car.length / 2);
  carriers.frustumCulled = false;
  carriers.receiveShadow = true;
  scene.add(carriers);
}
