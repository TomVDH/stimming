// Every parcel, placed by the vertex shader: the CPU sends distances only.
import { Color, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, type Scene } from 'three';
import { taped } from './surfaces.ts';
import { BOX } from './parts.ts';
import { BELT_Y } from './lanes.ts';
import { INKS } from './inks.ts';
import { PITS } from './pits.ts';
import {
  BRIDGE, FALL, LANES, LOOP, PITCH, SLOTS, SPIRAL, SPIRAL_LEN, SPIRALS, SPUR, TRACK, TRACK_LEN, TRACK_STRAIGHT,
  BUS, COLOURS, SINK, SINK_RATE, Z0, busTarget, busX, gateSide, gateZ, hash, isPit, parcelColour, stationZ, target,
} from './flow.ts';

const H = 0.36;
const LIFT = H / 2;
const TRACK_PITCH = 0.95;
const TRACK_SLOTS = Math.floor(TRACK_LEN / TRACK_PITCH);
const SPIRAL_SLOTS = Math.floor(SPIRAL_LEN / 1.1);
const BRIDGE_SLOTS = Math.floor((BRIDGE.half * 2) / 1.2);

export const targets = LANES.map((_, l) => Int8Array.from({ length: SLOTS }, (_v, s) => target(l, s)));

// Kind, then three numbers and a base distance, per parcel.
const path: number[] = [], kind: number[] = [], ink: number[] = [];
const add = (x: number, y: number, base: number, w: number, k: number, side: number, colour: number) => {
  path.push(x, y, base, w); kind.push(k, side); ink.push(colour);
};
LANES.forEach((l, i) => {
  for (let s = 0; s < SLOTS; s++) {
    const g = targets[i][s];
    add(l.x, l.y + BELT_Y + LIFT, s * PITCH, g < 0 ? 1e5 : gateZ(g), 0, g < 0 ? 0 : gateSide(g) * (isPit(l) ? 2 : 1), parcelColour(i, s));
  }
});
for (let j = 0; j < BUS.lanes; j++) {
  for (let s = 0; s < SLOTS; s++) {
    const t = busTarget(j, s);
    add(busX(j), BUS.y + LIFT, s * PITCH, t < 0 ? 1e5 : stationZ(t), 4, Math.sign(busX(j)), parcelColour(j + 60, s));
  }
}
const any = (a: number, b: number) => Math.floor(hash(a, b, 3) * COLOURS);
for (let s = 0; s < TRACK_SLOTS; s++) add(0, TRACK.y + LIFT, (s * TRACK_LEN) / TRACK_SLOTS, 0, 1, 0, any(s, 1));
SPIRALS.forEach((c, i) => {
  for (let s = 0; s < SPIRAL_SLOTS; s++) add(c.x, c.z, (s * SPIRAL_LEN) / SPIRAL_SLOTS, 0, 2, 0, any(s, i + 9));
});
BRIDGE.z.forEach((z, i) => {
  for (let s = 0; s < BRIDGE_SLOTS; s++) add(z, BRIDGE.y + LIFT, (s * BRIDGE.half * 2) / BRIDGE_SLOTS, i % 2 ? -1 : 1, 3, 0, any(s, i + 40));
});
// Three more boxes sink in each pit, a third of a turn apart.
const WELL = SINK * SINK_RATE;
PITS.forEach((p, i) => {
  for (let k = 0; k < 3; k++) add(p.x + (k - 1) * 0.2, p.z + (k === 1 ? -0.2 : 0.18), ((hash(i, 5, 2) + k / 3) % 1) * WELL, 0, 5, 0, p.ink);
});
export const COUNT = ink.length;

export const runs = { uLane: { value: 0 }, uTrack: { value: 0 }, uSpiral: { value: 0 }, uBridge: { value: 0 }, uSink: { value: 0 } };
export function setRuns(run: number) {
  runs.uLane.value = run % LOOP;
  runs.uTrack.value = (run * 1.4) % TRACK_LEN;
  runs.uSpiral.value = (run * 0.8) % SPIRAL_LEN;
  runs.uBridge.value = run % (BRIDGE.half * 2);
  runs.uSink.value = (run * SINK_RATE * 0.5) % WELL;
}

const n = (v: number) => v.toFixed(4);
const PATH_GLSL = /* glsl */`
attribute vec4 aPath;
attribute vec2 aKind;
attribute vec3 aInk;
varying vec3 vInk;
uniform float uLane, uTrack, uSpiral, uBridge, uSink;
float pScale;
varying float vTop;
vec3 pAt;
mat2 pTurn;
mat2 turnBy(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
void parcelPath() {
  pScale = 1.0;
  float yaw = fract(aPath.z * 0.618) * 0.3 - 0.15;
  if (aKind.x < 0.5) {
    float z = ${n(Z0)} + mod(uLane + aPath.z, ${n(LOOP)});
    pAt = vec3(aPath.x, aPath.y, z);
    if (z > aPath.w) {
      float u = z - aPath.w, f = (u - ${n(SPUR)}) / ${n(FALL)}, c = clamp(f, 0.0, 1.0);
      float past = u - ${n(SPUR + FALL)};
      pAt.z = aPath.w;
      pAt.x += sign(aKind.y) * (min(u, ${n(SPUR)}) + 0.5 * c);
      pAt.y -= 0.62 * c * c;
      if (f > 1.0) {
        if (abs(aKind.y) < 1.5 || past > ${n(SINK)}) pAt.y = -100.0;
        else pAt.y -= past * ${n(SINK_RATE)};
      }
    }
  } else if (aKind.x < 1.5) {
    float d = mod(uTrack + aPath.z, ${n(TRACK_LEN)});
    float S = ${n(TRACK_STRAIGHT)}, R = ${n(TRACK.r)}, arc = ${n(Math.PI * TRACK.r)};
    if (d < S) pAt = vec3(R, aPath.y, ${n(TRACK.near)} - d);
    else if (d < S + arc) { float a = (d - S) / R; pAt = vec3(R * cos(a), aPath.y, ${n(TRACK.far)} - R * sin(a)); yaw += a; }
    else if (d < 2.0 * S + arc) pAt = vec3(-R, aPath.y, ${n(TRACK.far)} + (d - S - arc));
    else { float a = (d - 2.0 * S - arc) / R; pAt = vec3(-R * cos(a), aPath.y, ${n(TRACK.near)} + R * sin(a)); yaw += a; }
  } else if (aKind.x < 2.5) {
    float t = mod(uSpiral + aPath.z, ${n(SPIRAL_LEN)}) / ${n(SPIRAL_LEN)};
    float a = t * ${n(SPIRAL.turns * 2 * Math.PI)};
    pAt = vec3(aPath.x + ${n(SPIRAL.r)} * cos(a), ${n(SPIRAL.top + LIFT)} - t * ${n(SPIRAL.top - SPIRAL.low)}, aPath.y + ${n(SPIRAL.r)} * sin(a));
    yaw += a;
  } else if (aKind.x < 3.5) {
    float d = mod(uBridge + aPath.z, ${n(BRIDGE.half * 2)});
    pAt = vec3(aPath.w * (d - ${n(BRIDGE.half)}), aPath.y, aPath.x);
  } else if (aKind.x < 4.5) {
    float z = ${n(Z0)} + mod(uLane + aPath.z, ${n(LOOP)});
    pAt = vec3(aPath.x, aPath.y, z);
    if (z > aPath.w) {
      float u = z - aPath.w;
      pAt.x = mix(aPath.x, aKind.y * ${n(BUS.edge)}, clamp(u / ${n(BUS.diag)}, 0.0, 1.0));
      // A box turns a little as the wheels push it across.
      yaw += aKind.y * 0.5 * step(u, ${n(BUS.diag)});
      if (u > ${n(BUS.diag)}) {
        float v = u - ${n(BUS.diag)}, f = (v - ${n(BUS.branch)}) / ${n(FALL)}, c = clamp(f, 0.0, 1.0);
        pAt.z = aPath.w + ${n(BUS.diag)};
        pAt.x = aKind.y * (${n(BUS.edge)} + min(v, ${n(BUS.branch)}) + 0.5 * c);
        pAt.y -= ${n(BUS.y - BELT_Y)} * min(1.0, v / ${n(BUS.branch)}) + 0.5 * c * c;
        float past = v - ${n(BUS.branch + FALL)};
        if (past > ${n(SINK)}) pAt.y = -100.0;
        else if (past > 0.0) pAt.y -= past * ${n(SINK_RATE)};
      }
    }
  } else {
    float m = mod(uSink + aPath.z, ${n(WELL)});
    pAt = vec3(aPath.x, 0.34 - m, aPath.y);
    // A new box grows in as it lands.
    pScale = smoothstep(0.0, 0.06, m);
  }
  pTurn = turnBy(yaw);
}
`;

export function buildParcels(scene: Scene) {
  const geo = BOX.clone().scale(0.6, H, 0.6);
  geo.setAttribute('aPath', new InstancedBufferAttribute(new Float32Array(path), 4));
  geo.setAttribute('aKind', new InstancedBufferAttribute(new Float32Array(kind), 2));
  const second = new Color();
  geo.setAttribute('aInk', new InstancedBufferAttribute(new Float32Array(ink.flatMap(i => second.setHex(INKS[i][1]).toArray())), 3));
  const mat = new MeshStandardMaterial({ map: taped('#c0905c'), roughness: 0.84 });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, runs);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PATH_GLSL}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nparcelPath();\nvInk = aInk;\nvTop = step(0.5, normal.y);\nobjectNormal.xz = pTurn * objectNormal.xz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz = pTurn * transformed.xz;\ntransformed *= pScale;\ntransformed += pAt;');
    // The instance colour inks a label on the lid only.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTop;\nvarying vec3 vInk;\nfloat gLabel;')
      .replace('#include <color_fragment>', 'vec2 inLabel = step(vec2(0.16), vMapUv) * step(vMapUv, vec2(0.84));\ngLabel = vTop * inLabel.x * inLabel.y;\ndiffuseColor.rgb = mix(diffuseColor.rgb, mix(vColor, vInk, step(vMapUv.x, vMapUv.y)), gLabel);')
      // The label paper is smoother than the card.
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.4, gLabel);');
  };
  mat.customProgramCacheKey = () => 'sorter-parcel';
  const mesh = new InstancedMesh(geo, mat, COUNT);
  const c = new Color();
  ink.forEach((i, at) => mesh.setColorAt(at, c.setHex(INKS[i][0])));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  scene.add(mesh);
}
