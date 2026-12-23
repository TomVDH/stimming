// Induction: the transfer, the supply belt, the scan tunnel, two angled belts and a platform.
import { MeshBasicMaterial, MeshStandardMaterial, type Scene } from 'three';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { FEED, INDUCT, INDUCT_Z, LOOP, LOOPS, SCAN_BACK, supplyX } from './flow.ts';
import { LINES, TIER_SCAN } from './tiers.ts';

export const rubber = new MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.82 });
export const cream = new MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.5, metalness: 0.2 });
// The scale bed under the tunnel is a blue grey.
const scale = new MeshStandardMaterial({ color: 0x3d4a5c, roughness: 0.6, metalness: 0.3 });
const housing = new MeshStandardMaterial({ color: 0x2c313a, roughness: 0.5, metalness: 0.35 });
export const grate = new MeshStandardMaterial({ color: 0x5a616c, roughness: 0.6, metalness: 0.6 });
// The tunnel lamps and the scan line are real light sources.
const led = new MeshBasicMaterial({ color: 0xf2f6ff });
const laser = new MeshBasicMaterial({ color: 0xff2a1c });
const screen = new MeshBasicMaterial({ color: 0x2f6f62 });

export function buildInduction(scene: Scene) {
  const both = { cast: true };
  const belts: Copy[] = [], bodies: Copy[] = [], guards: Copy[] = [], legs: Copy[] = [], braces: Copy[] = [];
  const frames: Copy[] = [], shells: Copy[] = [], beds: Copy[] = [], lamps: Copy[] = [], lines: Copy[] = [], screens: Copy[] = [], cabinets: Copy[] = [];
  const decks: Copy[] = [], rails: Copy[] = [], posts: Copy[] = [], steps: Copy[] = [];
  const Y = LOOP.y;

  // One conveyor between two floor points, at one height.
  const conveyor = (x0: number, z0: number, x1: number, z1: number, stand = true) => {
    const long = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
    const at = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, ry };
    belts.push({ ...at, y: Y - 0.04, sx: 0.84, sy: 0.06, sz: long });
    bodies.push({ ...at, y: Y - 0.2, sx: 1, sy: 0.26, sz: long - 0.04 });
    const nx = Math.cos(ry), nz = -Math.sin(ry);
    for (const e of [-1, 1]) guards.push({ ...at, x: at.x + e * 0.49 * nx, z: at.z + e * 0.49 * nz, y: Y + 0.07, sx: 0.03, sy: 0.16, sz: long - 0.04 });
    if (!stand) return;
    for (let d = 1.2; d < long; d += 4) {
      const k = d / long, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
      for (const e of [-1, 1]) legs.push({ x: x + e * 0.42 * nx, y: (Y - 0.33) / 2, z: z + e * 0.42 * nz, sx: 0.08, sy: Y - 0.33, sz: 0.08 });
      braces.push({ x, y: Y * 0.45, z, sx: 0.9, sy: 0.05, sz: 0.05, ry });
    }
  };

  // The scan tunnel: an open frame with cameras, lamps and a scan line.
  const tunnel = (sx: number, z: number, Y: number, aside: number) => {
    const top = Y + 1.9;
    for (const e of [-1, 1]) for (const g of [-1, 1]) frames.push({ x: sx + e * 0.86, y: (top + 0.1) / 2, z: z + g * 1.1, sx: 0.1, sy: top + 0.1, sz: 0.1 });
    shells.push({ x: sx, y: top, z, sx: 1.9, sy: 0.22, sz: 2.4 });
    for (const e of [-1, 1]) {
      shells.push({ x: sx + e * 0.9, y: Y + 1.35, z, sx: 0.06, sy: 0.8, sz: 2.3 });
      // Two cameras a side look down at the belt.
      for (const g of [-1, 1]) shells.push({ x: sx + e * 0.66, y: Y + 1.5, z: z + g * 0.8, sx: 0.22, sy: 0.2, sz: 0.3, rz: e * 0.6 });
      lamps.push({ x: sx + e * 0.45, y: top - 0.19, z, sx: 0.08, sy: 0.03, sz: 2 });
      lines.push({ x: sx + e * 0.5, y: Y + 0.07, z, sx: 0.035, sy: 0.17, sz: 0.02 });
    }
    lines.push({ x: sx, y: Y - 0.006, z, sx: 0.84, sy: 0.006, sz: 0.02 });
    beds.push({ x: sx, y: Y - 0.21, z, sx: 1.06, sy: 0.3, sz: 2.2 });
    // The tunnel's cabinet stands on the floor, with one small screen.
    cabinets.push({ x: sx + aside, y: 0.9, z, sx: 0.6, sy: 1.8, sz: 0.9 });
    screens.push({ x: sx + aside, y: 1.35, z: z + 0.46, sx: 0.36, sy: 0.26, sz: 0.02 });
  };
  for (const n of LINES) tunnel(n.x, n.z - TIER_SCAN, n.y, 1.4);

  LOOPS.forEach((_cx, l) => {
    const sx = supplyX(l), f = FEED[l];
    const merges = INDUCT.d.map(d => LOOP.near - d);
    conveyor(f.x - 0.5, f.turn, sx + 0.5, f.turn);
    conveyor(sx, merges[1] + INDUCT_Z, sx, f.turn - 0.5);
    // Each angled line is three short belts: they set the gap to a carrier.
    for (const z of merges) {
      const x1 = sx - INDUCT.off + 0.52, z1 = z + INDUCT_Z * 0.52 / INDUCT.off;
      for (let i = 0; i < 3; i++) {
        const a = i / 3 + 0.008, b = (i + 1) / 3 - 0.008;
        conveyor(sx + (x1 - sx) * a, z + INDUCT_Z + (z1 - z - INDUCT_Z) * a, sx + (x1 - sx) * b, z + INDUCT_Z + (z1 - z - INDUCT_Z) * b, i === 1);
      }
      cabinets.push({ x: sx + 0.9, y: Y - 0.55, z: z + INDUCT_Z + 0.6, sx: 0.3, sy: 0.6, sz: 0.8 });
    }

    tunnel(sx, f.turn - SCAN_BACK, Y, -1.3);

    // A platform runs beside the supply belt, with rails and a stair.
    const px = sx + 1.35, z0 = merges[1] + 1, z1 = f.turn + 0.8, high = Y - 0.95, long = z1 - z0;
    decks.push({ x: px, y: high - 0.04, z: (z0 + z1) / 2, sx: 1.2, sy: 0.08, sz: long });
    for (const h of [0.55, 1.05]) rails.push({ x: px + 0.57, y: high + h, z: (z0 + z1) / 2, sx: 0.045, sy: 0.045, sz: long });
    for (let d = 0; d <= long; d += 2) {
      posts.push({ x: px + 0.57, y: high + 0.53, z: z0 + d, sx: 0.045, sy: 1.06, sz: 0.045 });
      // One row of legs, so the lane beside stays clear.
      if (d % 6 === 0) for (const e of [-0.5]) legs.push({ x: px + e, y: (high - 0.08) / 2, z: z0 + d, sx: 0.09, sy: high - 0.08, sz: 0.09 });
    }
    // The stair goes down past the far end, clear of the tugger lanes.
    const count = 12, rise = high / count;
    for (let i = 0; i < count; i++) steps.push({ x: px, y: high - (i + 0.5) * rise, z: z1 + 0.15 + i * 0.27, sx: 1, sy: 0.04, sz: 0.27 });
    for (const e of [-0.52, 0.52]) rails.push({ x: px + e, y: high / 2 + 0.9, z: z1 + count * 0.135, sx: 0.045, sy: 0.045, sz: Math.hypot(count * 0.27, high), rx: Math.atan2(high, count * 0.27) });
  });

  copies(scene, BOX, rubber, belts);
  copies(scene, BOX, cream, bodies, both);
  copies(scene, BOX, mats.steel, guards);
  copies(scene, BOX, mats.dark, legs, both);
  copies(scene, BOX, mats.dark, braces);
  copies(scene, BOX, mats.steel, frames, both);
  copies(scene, BOX, housing, shells, both);
  copies(scene, BOX, scale, beds);
  copies(scene, BOX, led, lamps, { receive: false });
  copies(scene, BOX, laser, lines, { receive: false });
  copies(scene, BOX, screen, screens, { receive: false });
  copies(scene, BOX, mats.frame, cabinets, both);
  copies(scene, BOX, grate, decks, both);
  copies(scene, BOX, mats.paintLine, rails);
  copies(scene, BOX, mats.paintLine, posts);
  copies(scene, BOX, grate, steps);
}
