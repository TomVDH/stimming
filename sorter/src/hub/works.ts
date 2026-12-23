// Puts every machine of the plan in the hall.
import { type Scene } from 'three';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { MACHINES, SMALL, heat, paint } from './machines.ts';
import { KIND_IDS, PLAIN, SMALL_IDS, STANDS, UNITS } from './plan.ts';

const TONES = [0xd9d2bd, 0x2c64b4, 0xd9691c, 0x2f8a4a, 0x7b828c, 0xc0342a, 0x1f9088];
export function buildWorks(scene: Scene) {
  const both = { cast: true };
  for (const id of KIND_IDS) {
    const m = MACHINES[id](), all: Copy[] = STANDS.filter(s => s.kind === id).map(s => ({ x: s.x, y: s.y, z: s.z, ry: s.ry, sx: s.scale, sy: s.scale, sz: s.scale }));
    // Only the works on the sorting floor cast shadows.
    const floor = all.filter(k => k.y === 0 && k.z! > -340), rest = all.filter(k => k.y > 0 || k.z! <= -340);
    for (const [list, shadow, block] of [[floor, both, 90], [rest, {}, 330]] as const) {
      copies(scene, m.body, paint, list, shadow, block);
      if (m.glow) copies(scene, m.glow, heat, list, { receive: false }, block);
      if (m.move && m.act) copies(scene, m.move, m.act, list, shadow, block);
    }
  }
  for (const id of SMALL_IDS) {
    const m = SMALL[id](), list: Copy[] = UNITS.filter(u => u.kind === id).map(({ x, z, ry }) => ({ x, y: 0, z, ry }));
    copies(scene, m.body, paint, list, both);
    if (m.glow) copies(scene, m.glow, heat, list, { receive: false });
    if (m.move && m.act) copies(scene, m.move, m.act, list, both);
  }
  // Past the haze a machine is two plain blocks.
  const plain: Copy[] = [];
  for (const { x, y, z, tone } of PLAIN) {
    plain.push({ x, y: y + 3, z, sx: 12, sy: 6, sz: 15, color: TONES[tone % 7] });
    plain.push({ x: x - Math.sign(x) * 2, y: y + 7.5, z: z + (tone % 3 - 1) * 4, sx: 5, sy: 4, sz: 6, color: TONES[(tone * 3 + 2) % 7] });
  }
  copies(scene, BOX, mats.tint, plain, {}, 330);
}
