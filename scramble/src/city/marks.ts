// Road markings: centre lines, lane lines and stop lines, as flat strips.
// Markings stop at zebras and at junctions, where another road opens beside them.
import { Surface, toKerbs } from './surface.ts';

export const WHITE = 0, YELLOW = 1;
// Metres: line width, stop line width, dash and gap, lane width.
const LINE = 0.15, STOP_W = 0.45, DASH = 5, GAP = 5, LANE_W = 3.2;
// Roads narrower than MIN_W have no markings.
// Roads from WIDE up get a solid yellow centre line: no overtaking.
const MIN_W = 6, WIDE = 12;
const STEP = 0.5;
// The stop line's middle, in metres from the crossing line.
export const STOP_AT = 3.3;
// A side probe this far past the kerb finds a junction.
const PROBE = 1.5;
// A stop line needs this much plain road behind it, in metres.
const OUTSIDE = 15;
// The widest junction box between stop lines, in metres.
const BOX = 34;

export interface Road { pts: [number, number][]; w: number }

// Strips as flat runs of six: x0, z0, x1, z1, width, colour.
// side: 1 where traffic keeps left, -1 where it keeps right.
export function findMarks(roads: Road[], cross: [number, number][][], surface: Surface, side = 1): number[] {
  const out: number[] = [];
  // Lane lines end at the outer edge of each stop line.
  const zebras = new Surface();
  const kerbed = cross.map(c => toKerbs(c, surface));
  for (const c of kerbed) zebras.add(c, STOP_AT + STOP_W / 2);
  // True when a side road opens beside the point.
  const junction = (x: number, z: number, tx: number, tz: number, half: number) => {
    const r = half + PROBE;
    return surface.across(x - tz * r, z + tx * r, tx, tz) || surface.across(x + tz * r, z - tx * r, tx, tz);
  };
  // The distance to the next zebra ahead along (tx, tz), up to BOX metres.
  // Zebras close on both sides mark a junction box.
  const zebraAt = (x: number, z: number, tx: number, tz: number) => {
    for (let k = 0; k <= BOX; k += 1) if (zebras.has(x + tx * k, z + tz * k)) return k;
    return BOX;
  };
  // The lines across one road: offset to the left of the way, dashed, colour.
  // A twin is a one-way road beside this one; the pair make one road.
  // The pair's centre lies halfway; one of the two draws it.
  const linesOf = (half: number, tx: number, tz: number, twin: number) => {
    const lines: [number, boolean, number][] = [];
    if (!twin) {
      const per = Math.max(1, Math.min(3, Math.floor(half / LANE_W)));
      lines.push([0, half * 2 < WIDE, half * 2 < WIDE ? WHITE : YELLOW]);
      for (let k = 1; k < per; k++) lines.push([k * half / per, true, WHITE], [-k * half / per, true, WHITE]);
      return lines;
    }
    const g = Math.sign(twin), cw = half + Math.abs(twin) / 2, mid = twin / 2;
    const per = Math.max(1, Math.min(3, Math.floor(cw / LANE_W)));
    if ((-tz * 0.6 + tx * 0.8) * g > 0) lines.push([mid, cw * 2 < WIDE, cw * 2 < WIDE ? WHITE : YELLOW]);
    for (let k = 1; k < per; k++) lines.push([mid - g * k * cw / per, true, WHITE]);
    return lines;
  };

  for (const { pts, w } of roads) {
    if (w < MIN_W) continue;
    const half = w / 2;
    let at = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      const lines = linesOf(half, tx, tz, surface.twin((ax + bx) / 2, (az + bz) / 2, tx, tz, w + 1));
      // Every line breaks where the road centre meets a junction.
      const free: boolean[] = [];
      for (let s = 0; s < L; s += STEP) {
        const m = Math.min(s + STEP / 2, L);
        const x = ax + tx * m, z = az + tz * m;
        const ahead = zebraAt(x, z, tx, tz);
        free.push(!junction(x, z, tx, tz, half) && (ahead === BOX || ahead + zebraAt(x, z, -tx, -tz) > BOX));
      }
      for (const [off, dashed, col] of lines) {
        const nx = -tz * off, nz = tx * off;
        let from = -1;
        const close = (s: number) => {
          if (from >= 0 && s - from > 0.4) out.push(ax + tx * from + nx, az + tz * from + nz, ax + tx * s + nx, az + tz * s + nz, LINE, col);
          from = -1;
        };
        for (let j = 0, s = 0; s < L; j++, s += STEP) {
          const m = Math.min(s + STEP / 2, L), x = ax + tx * m + nx, z = az + tz * m + nz;
          const on = !dashed || (at + m) % (DASH + GAP) < DASH;
          if (on && free[j] && surface.has(x, z) && !zebras.has(x, z)) { if (from < 0) from = s; } else close(s);
        }
        close(L);
      }
      at += L;
    }
  }

  // A stop line on each side of a crossing, across the half where cars come in.
  for (const c of kerbed) {
    if (c.length < 2) continue;
    const [ax, az] = c[0], [bx, bz] = c[c.length - 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < MIN_W) continue;
    const dx = (bx - ax) / len, dz = (bz - az) / len, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    for (const side of [1, -1]) {
      // Outward from the zebra; cars come in along minus this.
      const ox = -dz * side, oz = dx * side;
      const cx = mx + ox * STOP_AT, cz = mz + oz * STOP_AT;
      // The junction side is out: a side road opens within OUTSIDE metres.
      let inner = false;
      for (let k = STOP_AT; k <= OUTSIDE; k += 3) inner ||= junction(mx + ox * k, mz + oz * k, ox, oz, len / 2);
      if (inner || !surface.has(cx + ox * 8, cz + oz * 8)) continue;
      // The drivers' left is (-oz, ox); traffic comes in on the kept side.
      const g = (Math.sign(dx * -oz + dz * ox) || 1) * side;
      let s0 = -1, s1 = -1;
      for (let s = LINE; s < len / 2; s += STEP) {
        const m = s + STEP / 2;
        if (surface.has(cx + dx * g * m, cz + dz * g * m)) { if (s0 < 0) s0 = s; s1 = s + STEP; } else if (s0 >= 0) break;
      }
      if (s0 < 0) continue;
      s1 = Math.min(s1, len / 2);
      out.push(cx + dx * g * s0, cz + dz * g * s0, cx + dx * g * s1, cz + dz * g * s1, STOP_W, WHITE);
    }
  }
  return out;
}
