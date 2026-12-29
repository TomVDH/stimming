// The dome over the hall: four walls with a row of lights and a half-round window in each, four curved faces with ribs, and the lantern.
import { CylinderGeometry } from 'three';
import { faces } from '../../shapes.ts';
import { DOME, HOUSE, VAULT } from '../dims.ts';
import { lantern, spoke, turned } from './building.ts';
import { PARTS } from './grey.ts';
import { block, EAST, glass, hole, NORTH, ring, SOUTH, wall, WEST } from './stone.ts';
import type { Face } from './stone.ts';

/** Builds the dome. The hall under it is open to its top. */
export function dome() {
  const { x, z, half, foot, curve, fan, lights, ribs, lantern: head, tip } = DOME, deep = 1.4;
  for (const turn of [WEST, SOUTH, EAST, NORTH]) {
    const f: Face = { x: x + Math.sin(turn) * half, z: z + Math.cos(turn) * half, turn }, w = 2 * (fan.r - 0.2) / lights.count, us = Array.from({ length: lights.count }, (_, i) => (i - (lights.count - 1) / 2) * w);
    // The wall under the dome: the arch to the arm of the hall, then the lights.
    wall(f, 'wall', [[-half, 0], [half, 0], [half, foot], [-half, foot]], [hole(0, 2 * VAULT.r, 0, VAULT.spring + VAULT.r, true), ...us.map(u => hole(u, w - 0.7, lights.foot, foot - 0.7, true))], -deep, 0, 12);
    block(f, 'pale', -half - 0.4, half + 0.4, lights.foot - 1, lights.foot - 0.5, 0, 0.5);
    block(f, 'pale', -half - 0.3, half + 0.3, foot - 0.45, foot, 0, 0.45);
    PARTS.into('pane', () => { for (const u of us) glass(f, u, w - 0.7, lights.foot, foot - 0.7, true, -deep / 2, 'glass'); });
    // The half-round window stands out of the dome's face, in a wide pale ring with a notched edge.
    ring(f, 'white', 0, foot, fan.r, fan.ring - 0.9, -2.6, fan.out - 0.35, 28);
    ring(f, 'pale', 0, foot, fan.ring - 0.9, fan.ring, -4.4, fan.out, 28);
    for (let i = 0; i < 21; i++) { const a = Math.PI * (i + 0.5) / 21; PARTS.add(notch(f, a, fan.ring, foot, fan.out), 'pale'); }
    PARTS.into('pane', () => glass(f, 0, 2 * fan.r, foot, foot + fan.r, true, -0.5, 'glass'));
    ring(f, 'white', 0, foot, 2.3, 2.8, -0.4, 0.1, 16);
    ring(f, 'white', 0, foot, 5.6, 6.05, -0.4, 0.1, 22);
    for (let i = 1; i < 12; i++) spoke(f, 0, foot, 2.6, fan.r, Math.PI * i / 12, 0.2, 0);
    // Small rings of iron between the spokes, near the edge.
    PARTS.into('wire', () => { for (let i = 0; i < 12; i++) { const a = Math.PI * (i + 0.5) / 12, r = 7.6; ring({ ...f }, 'white', Math.cos(a) * r, foot + Math.sin(a) * r, 0.55, 0.85, -0.4, 0, 6); } });
    block(f, 'white', -fan.r, fan.r, foot - 0.1, foot + 0.35, -0.7, 0.1);
  }
  // Each face is one curve, drawn four times. It shows its inside too.
  const quads: number[][][] = [], at = ([w, y]: [number, number], k: number, s: number, by = 0) => { const a = w + by, [u, v] = [[w * s, a], [a, -w * s], [-w * s, -a], [-a, w * s]][k]; return [x + u, y + by * 0.5, z + v]; };
  curve.slice(1).forEach((q, i) => { for (let k = 0; k < 4; k++) quads.push([at(curve[i], k, -1), at(curve[i], k, 1), at(q, k, 1), at(q, k, -1)]); });
  PARTS.known('zinc', faces(quads), curve.slice(2).map(([w, y], i) => ({ lo: [x - w, curve[i + 1][1], z - w], hi: [x + w, y, z + w] })));
  PARTS.add(faces(quads.map(q => q.map(([a, b, c]) => [x + (a - x) * 0.965, b - 0.5, z + (c - z) * 0.965]).reverse())), 'white');
  // The ribs run from the foot to the lantern, and the corners have a wide one.
  const seams: number[][][] = [];
  for (let k = 0; k < 4; k++) for (let j = 0; j <= ribs + 1; j++) {
    const s = -1 + 2 * j / (ribs + 1), t = j % (ribs + 1) ? 0.012 : 0.02;
    curve.slice(1).forEach((q, i) => { const p = curve[i]; seams.push([at(p, k, s - t), at(p, k, s, 0.16), at(q, k, s, 0.16), at(q, k, s - t)], [at(p, k, s, 0.16), at(p, k, s + t), at(q, k, s + t), at(q, k, s, 0.16)]); });
  }
  PARTS.into('wire', () => PARTS.add(faces(seams), 'zinc'));
  // The lantern on top.
  turned('zinc', x, z, 8, [[head.r * 1.35, head.foot - 0.9], [head.r * 1.15, head.foot + 0.5]]);
  lantern(x, z, head.r, head.foot + 0.3, head.top, tip);
  PARTS.known('pale', null, [{ lo: [x - 1.8, head.foot, z - 1.8], hi: [x + 1.8, head.cap - 2, z + 1.8] }]);
}
/** A round knob on the edge of the window's ring, at the angle a. */
const notch = (f: Face, a: number, r: number, y: number, n: number) => new CylinderGeometry(0.62, 0.62, 1.1, 8).rotateX(Math.PI / 2).translate(Math.cos(a) * (r + 0.12), y + Math.sin(a) * (r + 0.12), n - 0.55).rotateY(f.turn).translate(f.x, 0, f.z);
