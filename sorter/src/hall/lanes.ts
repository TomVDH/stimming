// The lanes: belts, side belts, cages, stock, scan arches and decks.
import { PlaneGeometry, type BufferGeometry, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd } from '../scene/tex.ts';
import { BOX, copies, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { BELT, GATES, LANES, LOOP, SPUR, Z0, Z1, gateColour, gateSide, gateZ, isPit } from './flow.ts';

import { INKS } from './inks.ts';

// The top of every belt, over its own deck.
export const BELT_Y = BELT;
export const KRAFT = [0xc29463, 0xa97c4c, 0xd2a973];
// Past this depth the cages get a simple shape and no stock.
const FAR = -130;

// Half an open cage, so a combined ink paints two halves.
export function cage(half: 1 | -1, full: boolean, base = true): BufferGeometry {
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => BOX.clone().scale(w, h, d).translate(x, y, z);
  const e = 0.58 * half;
  const list = [bar(0.62, 0.09, 0.09, 0.3 * half, 0.72, 0.58), bar(0.62, 0.09, 0.09, 0.3 * half, 0.72, -0.58), bar(0.09, 0.09, 1.23, e, 0.72, 0)];
  if (full) for (const z of [-0.58, 0.58]) list.push(bar(0.08, 0.72, 0.08, e, 0.36, z));
  if (base) list.push(bar(0.6, 0.08, 1.2, 0.3 * half, 0.04, 0));
  return mergeGeometries(list);
}

export function buildLanes(scene: Scene) {
  const belts: Copy[] = [], rails: Copy[] = [], legs: Copy[] = [], spurs: Copy[] = [], lips: Copy[] = [];
  const nearA: Copy[] = [], nearB: Copy[] = [], openA: Copy[] = [], openB: Copy[] = [], farA: Copy[] = [], farB: Copy[] = [], stock: Copy[] = [], tags: Copy[] = [];
  const decks: Copy[] = [], edges: Copy[] = [], posts: Copy[] = [], heads: Copy[] = [], scans: Copy[] = [];
  const underBelt: Copy[] = [], underCage: Copy[] = [];
  const mid = Z0 + LOOP / 2;
  for (const l of LANES) {
    // The outer block sits behind the inner one, so it gets less.
    const inner = Math.abs(l.x) < 55;
    belts.push({ x: l.x, y: l.y + BELT_Y - 0.06, z: mid, sx: 0.86, sy: 0.1, sz: LOOP });
    underBelt.push({ x: l.x, y: l.y + 0.012, z: mid, sx: 2.6, sz: LOOP });
    for (const e of [-1, 1]) rails.push({ x: l.x + e * 0.47, y: l.y + BELT_Y - 0.08, z: mid, sx: 0.09, sy: 0.2, sz: LOOP });
    for (let z = Z0 + 2; z < Z1; z += inner && z > FAR ? 5 : 15) legs.push({ x: l.x, y: l.y + (BELT_Y - 0.14) / 2, z, sx: 0.8, sy: BELT_Y - 0.14, sz: 0.12 });
    for (let k = 0; k < GATES; k++) {
      const side = gateSide(k), z = gateZ(k), [colour, second] = INKS[gateColour(k)];
      const sx = l.x + side * (0.5 + (SPUR - 0.5) / 2);
      spurs.push({ x: sx, y: l.y + BELT_Y - 0.07, z, sx: SPUR - 0.5, sy: 0.08, sz: 0.8 });
      lips.push({ x: sx, y: l.y + BELT_Y - 0.04, z: z + 0.44, sx: SPUR - 0.5, sy: 0.1, sz: 0.08, color: colour });
      const cx = l.x + side * (SPUR + 0.55);
      const close = inner && z > FAR;
      // A pit cage is a bare guard rail round the opening.
      if (isPit(l)) { openA.push({ x: cx, y: l.y, z, color: colour }); openB.push({ x: cx, y: l.y, z, color: second }); continue; }
      (close ? nearA : farA).push({ x: cx, y: l.y, z, color: colour });
      (close ? nearB : farB).push({ x: cx, y: l.y, z, color: second });
      if (!close) continue;
      underCage.push({ x: cx, y: l.y + 0.014, z, sx: 2.2, sz: 2.2 });
      const n = 2 + Math.floor(rnd() * 5);
      for (let i = 0; i < n; i++) {
        const at = { x: cx + (i % 2 ? 0.24 : -0.24), y: l.y + 0.2 + Math.floor(i / 4) * 0.32, z: z + (i % 4 < 2 ? -0.24 : 0.24), ry: (rnd() - 0.5) * 0.5 };
        stock.push({ ...at, sx: 0.46, sy: 0.3, sz: 0.46, color: KRAFT[Math.floor(rnd() * 3)] });
        tags.push({ ...at, y: at.y + 0.158, sx: 0.32, sy: 0.016, sz: 0.32, color: i % 2 ? second : colour });
      }
    }
    // A scan arch with a thin red line.
    for (let z = -272; z < 0; z += 90) {
      for (const e of [-1, 1]) posts.push({ x: l.x + e * 0.66, y: l.y + 1.1, z, sx: 0.12, sy: 2.2, sz: 0.3 });
      heads.push({ x: l.x, y: l.y + 2.25, z, sx: 1.56, sy: 0.34, sz: 0.5 });
      scans.push({ x: l.x, y: l.y + 2.06, z, sx: 0.9, sy: 0.05, sz: 0.06 });
    }
    if (l.y > 0) {
      // The deck under a raised lane, with a yellow edge and columns.
      const e = -Math.sign(l.x) * 3.25;
      decks.push({ x: l.x, y: l.y - 0.14, z: mid, sx: 6.6, sy: 0.24, sz: LOOP });
      edges.push({ x: l.x + e, y: l.y - 0.1, z: mid, sx: 0.14, sy: 0.38, sz: LOOP });
      for (let z = Z0; z < Z1; z += 14) posts.push({ x: l.x + e, y: l.y - 3.6, z, sx: 0.34, sy: 7, sz: 0.34 });
    }
  }
  const both = { cast: true };
  copies(scene, BOX, mats.belt, belts, both);
  copies(scene, BOX, mats.frame, rails);
  copies(scene, BOX, mats.dark, legs);
  copies(scene, BOX, mats.spur, spurs);
  copies(scene, BOX, mats.tint, lips);
  copies(scene, cage(-1, true), mats.tint, nearA, both);
  copies(scene, cage(1, true), mats.tint, nearB, both);
  copies(scene, cage(-1, true, false), mats.tint, openA, both);
  copies(scene, cage(1, true, false), mats.tint, openB, both);
  copies(scene, cage(-1, false), mats.tint, farA);
  copies(scene, cage(1, false), mats.tint, farB);
  copies(scene, BOX, mats.card, stock, both);
  copies(scene, BOX, mats.tint, tags);
  copies(scene, BOX, mats.deck, decks, both);
  copies(scene, BOX, mats.paintLine, edges);
  copies(scene, BOX, mats.steel, posts, both);
  copies(scene, BOX, mats.frame, heads, both);
  copies(scene, BOX, mats.scan, scans);
  const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  copies(scene, flat, mats.shadeLine, underBelt, { receive: false });
  copies(scene, flat, mats.shadeSpot, underCage, { receive: false });
}
