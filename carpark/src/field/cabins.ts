// The six cabins: a concrete portal at the street, glass walls, and a flat roof. The field side is open for the robots.
import type { BufferGeometry } from 'three';
import { DoubleSide } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { DOORS } from '../lane.ts';
import { cast } from '../scene/cast.ts';
import { shines } from '../scene/env.ts';
import { clear } from '../scene/haze.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { roads } from '../scene/world.ts';
import { STREET } from './dims.ts';
import { ROOM } from './lampmap.ts';

const OPEN = 2.5, WIDE = 2 * ROOM.half + 0.36, TOP = ROOM.high + 0.18, HEAD = 2.4, THICK = 0.3;
const glass = new MeshStandardNodeMaterial({ color: 0x9fb4b4, roughness: 0.08, transparent: true, opacity: 0.07, side: DoubleSide, depthWrite: false });
shines(glass, 0.3);
for (const way of new Set(roads)) {
  const wall: BufferGeometry[] = [], frame: BufferGeometry[] = [], panes: BufferGeometry[] = [], side = (WIDE - OPEN) / 2;
  for (const [d, { wall: face, z }] of DOORS.entries()) if (roads[d] === way) {
    const mid = face + ROOM.out, end = mid + ROOM.in, long = end - face, x = face - THICK / 2;
    for (const s of [-1, 1]) box(wall, THICK, HEAD - STREET, side, x, (HEAD + STREET) / 2, z + s * (OPEN + side) / 2);
    box(wall, THICK, TOP - HEAD, WIDE, x, (TOP + HEAD) / 2, z);
    box(wall, long + 0.5, 0.18, WIDE + 0.5, face + long / 2 + 0.1, TOP - 0.09, z);
    for (const s of [-1, 1]) {
      const w = z + s * (ROOM.half + 0.08);
      for (const px of [end - 0.06, face + long / 2]) box(frame, 0.1, ROOM.high - STREET, 0.1, px, (ROOM.high + STREET) / 2, w);
      box(frame, long, 0.08, 0.1, face + long / 2, STREET + 0.04, w);
      box(panes, long, ROOM.high - STREET - 0.1, 0.02, face + long / 2, (ROOM.high + STREET) / 2 + 0.04, w);
    }
  }
  weld(wall, cast, way);
  weld(frame, painted, way);
  clear.push(weld(panes, glass, way));
}
