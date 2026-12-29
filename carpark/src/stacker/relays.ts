// The rooms of the street floor. In the middle stand the relay cabinets that run the machine: their lamps flicker while it works.
import type { BufferGeometry } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { T } from '../gpu.ts';
import { box, concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { HOUSE, STREET } from './dims.ts';

const uTick = T.uniform(0), uWork = T.uniform(0);
const WIDE = 0.94, TALL = 2.35, DEEP = 0.5, Z = HOUSE.back + 0.45, face = new MeshStandardNodeMaterial({ color: 0x6f7a72, roughness: 0.6 });
{
  // A grid of small lamps, 7 across a cabinet. Each one changes on its own beat.
  const { floor, fract, hash, mix, positionWorld: p, smoothstep, step, vec2, vec3 } = T;
  const g = vec2(p.x, p.y).div(vec2(0.125, 0.105)).toVar(), id = floor(g).toVar(), f = fract(g).sub(0.5).toVar();
  const seed = id.x.mul(37).add(id.y.mul(131)).add(5000).toVar(), beat = floor(uTick.mul(hash(seed.add(7)).mul(0.8).add(0.2))).toVar();
  const on = step(0.72, hash(seed.add(beat.mul(17)))).mul(uWork).add(step(0.94, hash(seed.add(3))).mul(0.5)).clamp();
  const side = fract(p.x.div(WIDE)).toVar(), dot = smoothstep(0.3, 0.18, f.length()).mul(step(0.55, p.y)).mul(step(p.y, STREET + TALL - 0.2)).mul(step(0.09, side)).mul(step(side, 0.91));
  face.emissiveNode = mix(vec3(1.5, 0.85, 0.3), vec3(1.4, 1.3, 1.05), step(0.6, hash(seed.add(11)))).mul(on).mul(dot);
}
const cabinets: BufferGeometry[] = [], tops: BufferGeometry[] = [], wood: BufferGeometry[] = [], walls: BufferGeometry[] = [];
for (let i = -7; i < 7; i++) {
  const x = (i + 0.5) * WIDE;
  box(cabinets, WIDE - 0.03, TALL, DEEP, x, STREET + TALL / 2, Z);
  box(tops, WIDE, 0.08, DEEP + 0.06, x, STREET + TALL + 0.04, Z);
}
weld(cabinets, face);
weld(tops, painted);
// Two walls part the relay room from the shop on the right and the workshop on the left.
for (const s of [-1, 1]) box(walls, 0.16, 3.7, 2.6, s * 8.4, STREET + 1.85, HOUSE.back + 1.35);
weld(walls, skin(new MeshStandardNodeMaterial({ color: 0xb9b2a0 }), matt(concrete(0.7, 0.4, 0.4))));
// A desk for the man who watches the lamps, the shop's counter with its shelves, and the workshop's benches.
const table = (x: number, z: number, w: number) => { box(wood, w, 0.06, 0.7, x, STREET + 0.86, z); for (const s of [-1, 1]) box(wood, 0.06, 0.84, 0.6, x + s * (w / 2 - 0.1), STREET + 0.42, z); };
table(1.8, HOUSE.back + 1.9, 2.2);
table(14, HOUSE.back + 1.7, 3.4);
for (const x of [-26, -21, -16, -11.5]) table(x, HOUSE.back + 0.6, 3.2);
for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) box(wood, 2.6, 0.05, 0.4, 11.5 + i * 3.6, STREET + 0.5 + k * 0.6, HOUSE.back + 0.3);
weld(wood, skin(new MeshStandardNodeMaterial({ color: 0x8a5f36 }), matt(concrete(0.75, 0.3, 0.3))));

let clock = 0;
/** Moves the relay lamps on by dt seconds. on: the machine works. */
export function stepRelays(dt: number, on: boolean) {
  clock += dt;
  uTick.value = Math.floor(clock * 9);
  uWork.value = on ? 1 : 0;
}
