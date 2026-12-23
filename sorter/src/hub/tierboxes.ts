// The boxes on the upper tiers, placed by the vertex shader.
// The path repeats placeTier() in tiers.ts; change both together.
import { InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, type Scene } from 'three';
import { mats } from '../hall/surfaces.ts';
import { DOCK_X, LOOPS, PERIOD, doorZ } from './flow.ts';
import { CARTONS, boxOf, tierBoxRoute } from './goods.ts';
import { bagShape, boxSkin, boxTag, cartonShape } from './labels.ts';
import { onPath } from './parcels.ts';
import {
  LINES, SHIFT, SPIRAL, STEP, TIER, TIER_AHEAD, TIER_PITCH, TIER_SCAN, TIER_SLOTS, TIER_X, TOWER_X, liftLength, tierBox,
} from './tiers.ts';

const n = (v: number) => v.toFixed(4);
const four = (list: number[][]) => `vec4[${list.length}](${list.map(v => `vec4(${v.map(n)})`)})`;
const TIER_GLSL = /* glsl */`
// Its place in time, its door, its tower and its bridge.
attribute vec4 aUp;
// Its line and its tier.
attribute vec2 aHub;
varying float vScan;
float pScan;
const vec4 LINE[${LINES.length}] = ${four(LINES.map(l => [l.x, l.y, l.z, l.turns * 2 * Math.PI]))};
const vec4 HIGH[${LINES.length}] = ${four(LINES.map(l => [l.top, l.side, liftLength(l), 0]))};
void tierPath(out float yaw) {
  int line = int(aHub.x + 0.5);
  vec4 L = LINE[line], H = HIGH[line];
  float R = ${n(SPIRAL.r)}, side = H.y, X = ${n(TIER_X)}, tower = aUp.z, bridge = aUp.w;
  float t = mod(uRun + aUp.x + ${n(TIER_AHEAD)}, ${n(PERIOD)}) - ${n(TIER_AHEAD)};
  yaw = 0.0;
  if (t < 0.0) {
    float collector = L.z - aUp.y;
    pAt = vec3(L.x, L.y, L.z + t);
    pScan = L.z - ${n(TIER_SCAN)};
    if (-t > collector) {
      pScan = 1e4;
      pAt = vec3(L.x + t + collector, L.y, aUp.y);
      if (pAt.x < ${n(DOCK_X)}) pAt.y = -100.0;
    }
    return;
  }
  float cx = L.x + R;
  if (t < H.z) {
    yaw = t / H.z * L.w;
    pAt = vec3(cx - R * cos(yaw), mix(L.y, H.x, t / H.z), L.z + R * sin(yaw));
    return;
  }
  t -= H.z;
  yaw = 1.5707963;
  float across = -X - cx, z = L.z + R;
  if (t < across) { pAt = vec3(cx + t, H.x, z); return; }
  t -= across;
  if (bridge != 0.0) {
    if (t < z - bridge) { pAt = vec3(-X, H.x, z - t); return; }
    t -= z - bridge; z = bridge;
    if (t < 2.0 * X) { pAt = vec3(t - X, H.x, z); return; }
    t -= 2.0 * X;
  }
  float to = z - tower;
  if (t < to) { pAt = vec3(side * (X - ${n(SHIFT.off)} * smoothstep(${n(SHIFT.long)}, 0.0, to - t)), H.x, z - t); return; }
  t -= to;
  float down = ${n(STEP)} * (aHub.y + 1.0);
  if (t < down) {
    float a = t * ${n(TIER.turns * 2 * Math.PI / STEP)};
    pAt = vec3(side * (${n(TOWER_X)} + R * cos(a)), H.x - t * ${n(TIER.drop / STEP)}, tower - R * sin(a));
    yaw += side * a;
    return;
  }
  t -= down;
  pAt = vec3(side * (X - ${n(SHIFT.off)} * smoothstep(${n(SHIFT.long)}, 0.0, t)), H.x - ${n(TIER.drop)} * (aHub.y + 1.0), tower - t);
  if (pAt.z < ${n(TIER.end)}) pAt.y = -100.0;
}
void parcelPath() {
  float yaw;
  pScan = 1e4;
  tierPath(yaw);
  yaw += vTag.w * 0.5 - 0.25;
  pAt.y += vHalf.y;
  pTurn = turnBy(yaw);
}
`;

export function buildTierBoxes(scene: Scene) {
  const sets = [0, 1].map(() => ({ up: [] as number[], hub: [] as number[], tag: [] as number[] }));
  LINES.forEach((_, line) => {
    for (let slot = 0; slot < TIER_SLOTS; slot++) {
      const b = tierBox(line, slot);
      if (!b) continue;
      const { kind, seed } = boxOf(LOOPS.length + line, slot, 0), { up, hub, tag } = sets[kind < CARTONS ? 0 : 1];
      up.push(slot * TIER_PITCH, doorZ(b.door), b.tower, b.bridge);
      hub.push(line, b.tier);
      tag.push(...boxTag(tierBoxRoute(b), kind, seed));
    }
  });
  sets.forEach(({ up, hub, tag }, bag) => {
    const geo = bag ? bagShape() : cartonShape();
    geo.setAttribute('aUp', new InstancedBufferAttribute(new Float32Array(up), 4));
    geo.setAttribute('aHub', new InstancedBufferAttribute(new Float32Array(hub), 2));
    geo.setAttribute('aBox', new InstancedBufferAttribute(new Float32Array(tag), 2));
    const skin = new MeshStandardMaterial({ map: bag ? null : mats.card.map });
    const mesh = new InstancedMesh(geo, boxSkin(onPath(skin, TIER_GLSL, 'hub-tier', true), bag > 0), hub.length / 2);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
  });
}
