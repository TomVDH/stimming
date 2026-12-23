// Every box and carrier, placed by the vertex shader: the CPU sends one clock.
// The paths repeat flow.ts; change both together.
import { InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, type Scene } from 'three';
import { taped } from '../hall/surfaces.ts';
import { BOX } from '../hall/parts.ts';
import {
  AHEAD, ARC, CARRIERS, CARRY, CHUTE, CHUTES, CROSS, DOCK_X, FEED, INCLINE, INDUCT, INDUCT_LEN, INDUCT_Z, LAND, LAP, LOOP, LOOPS,
  PERIOD, PITCH, REST, SLIDE, SLIDE_SPEED, STRAIGHT, TURNS, doorZ, hash, parcel,
} from './flow.ts';

// A box, before its own scale.
const SIZE = { w: 0.52, h: 0.34 };
// A carrier deck.
const DECK = { w: 0.9, h: 0.07, d: 0.82 };

export const clock = { uRun: { value: 0 } };
export function setRun(run: number) { clock.uRun.value = ((run % PERIOD) + PERIOD) % PERIOD; }

const n = (v: number) => v.toFixed(4);
const LOOP_GLSL = /* glsl */`
uniform float uRun;
vec3 pAt;
mat2 pTurn;
vec3 pScale;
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
attribute vec2 aOut;
void parcelPath() {
  float Y = ${n(LOOP.y)}, yaw = 0.0;
  float cx = aRide.x, ride = aRide.z, merge = aRide.w;
  float dA = ${n(LOOP.near)} - merge, sx = cx + ${n(LOOP.r + INDUCT.off)};
  float t = mod(uRun - aRide.y + ${n(AHEAD)}, ${n(PERIOD)}) - ${n(AHEAD)};
  pScale = vec3(0.8 + 0.4 * aOut.y, 0.7 + 0.7 * fract(aOut.y * 7.0), 0.8 + 0.4 * fract(aOut.y * 13.0));
  bool shown = ride >= 0.0;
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
    } else if ((b -= ${n(INDUCT_LEN)}) < supply) pAt = vec3(sx, Y, merge + ${n(INDUCT_Z)} + b);
    else if ((b -= supply) < transfer) pAt = vec3(sx - b, Y, aFeed.z);
    else if ((b -= transfer) < incline) { float k = b / incline; pAt = vec3(aFeed.x, Y - (Y - aFeed.y) * k, aFeed.z - ${n(INCLINE)} * k); }
    else if ((b -= incline) < collector) pAt = vec3(aFeed.x, aFeed.y, aFeed.z - ${n(INCLINE)} - b);
    else if ((b -= collector) < boom) pAt = vec3(aFeed.x - b, aFeed.y, aFeed.w);
    else shown = false;
  } else if (t <= ride) {
    pAt = loopAt(cx, dA + t, yaw);
  } else {
    float u = t - ride, dk = dA + ride, none;
    float along = dk < ${n(STRAIGHT)} ? -1.0 : 1.0;
    vec3 c = loopAt(cx, dk, none);
    float k = min(1.0, u / ${n(CROSS)});
    pAt = vec3(c.x + aOut.x * ${n(CHUTE.edge)} * k, Y, c.z + along * ${n(CARRY)} * (1.0 - (1.0 - k) * (1.0 - k)));
    if (u > ${n(CROSS)}) {
      float f = min(1.0, (u - ${n(CROSS)}) * ${n(SLIDE_SPEED / SLIDE)});
      pAt.x = c.x + aOut.x * (${n(CHUTE.edge)} + ${n(CHUTE.run)} * f);
      pAt.y = Y - ${n(LOOP.y - CHUTE.low)} * f;
      float w = u - ${n(CROSS + SLIDE / SLIDE_SPEED)}, g = clamp(w / ${n(LAND)}, 0.0, 1.0);
      pAt.x += aOut.x * 0.6 * g;
      pAt.y -= 0.5 * g * g;
      if (w > ${n(LAND + REST)}) shown = false;
    }
  }
  yaw += aOut.y * 0.5 - 0.25;
  pAt.y += ${n(SIZE.h / 2)} * pScale.y;
  if (!shown) pAt.y = -100.0;
  pTurn = turnBy(yaw);
}
`;
const CARRIER_GLSL = /* glsl */`
attribute vec2 aCar;
void parcelPath() {
  float yaw;
  pAt = loopAt(aCar.x, aCar.y + uRun, yaw);
  pAt.y -= ${n(DECK.h / 2)};
  pScale = vec3(1.0);
  pTurn = turnBy(yaw);
}
`;

// Moves each copy along its path, in a standard material.
function onPath(mat: MeshStandardMaterial, glsl: string, key: string) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, clock);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${LOOP_GLSL}${glsl}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nparcelPath();\nobjectNormal.xz = pTurn * objectNormal.xz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= pScale;\ntransformed.xz = pTurn * transformed.xz;\ntransformed += pAt;');
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export function buildParcels(scene: Scene) {
  const ride: number[] = [], feed: number[] = [], out: number[] = [];
  LOOPS.forEach((cx, l) => {
    for (let c = 0; c < CARRIERS; c++) for (let turn = 0; turn < TURNS; turn++) {
      const p = parcel(l, c, turn), f = FEED[l];
      ride.push(cx, ((p.start % PERIOD) + PERIOD) % PERIOD, p.chute < 0 ? -1 : p.ride, LOOP.near - INDUCT.d[p.line]);
      feed.push(f.x, f.y, f.turn, doorZ(p.door));
      out.push(p.chute < 0 ? 1 : CHUTES[l][p.chute].out, hash(c, l + 11, turn));
    }
  });
  const geo = BOX.clone().scale(SIZE.w, SIZE.h, SIZE.w);
  geo.setAttribute('aRide', new InstancedBufferAttribute(new Float32Array(ride), 4));
  geo.setAttribute('aFeed', new InstancedBufferAttribute(new Float32Array(feed), 4));
  geo.setAttribute('aOut', new InstancedBufferAttribute(new Float32Array(out), 2));
  const boxes = new InstancedMesh(geo, onPath(new MeshStandardMaterial({ map: taped('#b98d5e'), roughness: 0.84 }), PARCEL_GLSL, 'hub-parcel'), out.length / 2);
  boxes.frustumCulled = false;
  boxes.receiveShadow = true;

  const car: number[] = [];
  for (const cx of LOOPS) for (let c = 0; c < CARRIERS; c++) car.push(cx, c * PITCH);
  const deck = BOX.clone().scale(DECK.w, DECK.h, DECK.d);
  deck.setAttribute('aCar', new InstancedBufferAttribute(new Float32Array(car), 2));
  const carriers = new InstancedMesh(deck, onPath(new MeshStandardMaterial({ color: 0x25282e, roughness: 0.7, metalness: 0.2 }), CARRIER_GLSL, 'hub-carrier'), car.length / 2);
  carriers.frustumCulled = false;
  carriers.receiveShadow = true;
  scene.add(boxes, carriers);
}
