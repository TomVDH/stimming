// The main bus: eight belts side by side, wheel sorters, chutes and signs.
import { PlaneGeometry, type Scene } from 'three';
import { rnd } from '../scene/tex.ts';
import { BOX, copies, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { INKS } from './inks.ts';
import { cage, KRAFT } from './lanes.ts';
import { BELT, BUS, LOOP, Z0, busX, stationColour, stationZ } from './flow.ts';

export function buildBus(scene: Scene) {
  const mid = Z0 + LOOP / 2, y = BUS.y;
  const belts: Copy[] = [], rails: Copy[] = [], sides: Copy[] = [], edges: Copy[] = [], legs: Copy[] = [], shade: Copy[] = [];
  for (let j = 0; j < BUS.lanes; j++) belts.push({ x: busX(j), y: y - 0.06, z: mid, sx: 0.96, sy: 0.1, sz: LOOP });
  for (let j = 0; j <= BUS.lanes; j++) rails.push({ x: busX(j) - BUS.pitch / 2, y: y - 0.05, z: mid, sx: 0.12, sy: 0.13, sz: LOOP });
  for (const e of [-1, 1]) {
    sides.push({ x: e * (BUS.edge + 0.05), y: y - 0.36, z: mid, sx: 0.22, sy: 0.5, sz: LOOP });
    edges.push({ x: e * (BUS.edge + 0.18), y: y - 0.14, z: mid, sx: 0.06, sy: 0.12, sz: LOOP });
  }
  for (let z = Z0 + 3; z < 44; z += 6) for (const x of [-BUS.edge, -1.7, 1.7, BUS.edge]) legs.push({ x, y: (y - 0.4) / 2, z, sx: 0.18, sy: y - 0.4, sz: 0.18 });
  shade.push({ x: 0, y: 0.015, z: mid, sx: BUS.edge * 3.2, sz: LOOP });

  const wheels: Copy[] = [], chutes: Copy[] = [], cheeks: Copy[] = [], posts: Copy[] = [], beams: Copy[] = [];
  const signsA: Copy[] = [], signsB: Copy[] = [], frames: Copy[] = [], scans: Copy[] = [];
  const cagesA: Copy[] = [], cagesB: Copy[] = [], stock: Copy[] = [], tags: Copy[] = [];
  const slope = BUS.y - BELT;
  for (let s = 0; s < BUS.stations; s++) {
    const z = stationZ(s), [a, b] = INKS[stationColour(s)], out = z + BUS.diag;
    // Slanted rows of small wheels lift to push a box sideways.
    for (let j = 0; j < BUS.lanes; j++) for (let r = 0; r < 7; r++) {
      const side = Math.sign(busX(j));
      wheels.push({ x: busX(j), y: y - 0.005, z: z + 0.3 + r * 0.56, sx: 0.62, sy: 0.03, sz: 0.11, ry: -side * 0.7 });
    }
    // A gantry with a big two-ink board and a scanner.
    for (const e of [-1, 1]) posts.push({ x: e * (BUS.edge + 0.45), y: 2.6, z: z - 1, sx: 0.28, sy: 5.2, sz: 0.28 });
    beams.push({ x: 0, y: 4.35, z: z - 1, sx: BUS.edge * 2 + 1.2, sy: 0.3, sz: 0.34 });
    scans.push({ x: 0, y: 4.16, z: z - 1, sx: BUS.edge * 2 - 0.4, sy: 0.06, sz: 0.07 });
    frames.push({ x: 0, y: 5.15, z: z - 1.04, sx: 3.8, sy: 1.34, sz: 0.1 });
    signsA.push({ x: -0.9, y: 5.15, z: z - 0.96, sx: 1.8, sy: 1.14, sz: 0.1, color: a });
    signsB.push({ x: 0.9, y: 5.15, z: z - 0.96, sx: 1.8, sy: 1.14, sz: 0.1, color: b });
    for (const side of [-1, 1]) {
      const cx = side * (BUS.edge + BUS.branch / 2);
      // The chute steps down in short plates to the cage.
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6;
        chutes.push({ x: side * (BUS.edge + t * BUS.branch), y: y - 0.07 - t * slope, z: out, sx: BUS.branch / 6 + 0.04, sy: 0.07, sz: 1 });
        for (const e of [-0.56, 0.56]) cheeks.push({ x: side * (BUS.edge + t * BUS.branch), y: y + 0.06 - t * slope, z: out + e, sx: BUS.branch / 6 + 0.04, sy: 0.16, sz: 0.08, color: i % 2 ? b : a });
      }
      legs.push({ x: cx, y: 0.55, z: out, sx: 0.16, sy: 1.1, sz: 0.8 });
      const x = side * (BUS.edge + BUS.branch + 0.62);
      // A bank of three cages: one filling, two waiting.
      for (const e of [0, -1.36, 1.36]) {
        const at = { x, y: 0, z: out + e };
        cagesA.push({ ...at, color: a });
        cagesB.push({ ...at, color: b });
        if (z < -150) continue;
        const n = e ? 6 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 4);
        for (let i = 0; i < n; i++) {
          const p = { x: x + (i % 2 ? 0.25 : -0.25), y: 0.22 + Math.floor(i / 4) * 0.33, z: out + e + (i % 4 < 2 ? -0.25 : 0.25), ry: (rnd() - 0.5) * 0.4 };
          stock.push({ ...p, sx: 0.46, sy: 0.3, sz: 0.46, color: KRAFT[Math.floor(rnd() * 3)] });
          tags.push({ ...p, y: p.y + 0.158, sx: 0.32, sy: 0.016, sz: 0.32, color: i % 2 ? b : a });
        }
      }
    }
  }
  const both = { cast: true };
  copies(scene, BOX, mats.belt, belts, both);
  copies(scene, BOX, mats.steel, rails);
  copies(scene, BOX, mats.frame, sides, both);
  copies(scene, BOX, mats.paintLine, edges);
  copies(scene, BOX, mats.dark, legs);
  copies(scene, new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mats.shadeLine, shade, { receive: false });
  copies(scene, BOX, mats.arm, wheels);
  copies(scene, BOX, mats.spur, chutes, both);
  copies(scene, BOX, mats.tint, cheeks);
  copies(scene, BOX, mats.steel, posts, both);
  copies(scene, BOX, mats.frame, beams, both);
  copies(scene, BOX, mats.scan, scans);
  copies(scene, BOX, mats.dark, frames, both);
  copies(scene, BOX, mats.sign, signsA);
  copies(scene, BOX, mats.sign, signsB);
  copies(scene, cage(-1, true), mats.tint, cagesA, both);
  copies(scene, cage(1, true), mats.tint, cagesB, both);
  copies(scene, BOX, mats.card, stock, both);
  copies(scene, BOX, mats.tint, tags);
}
