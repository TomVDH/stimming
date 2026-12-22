// The row houses down the street: brick fronts with deep windows, stone, balconies and a tin cornice.
import { ExtrudeGeometry, Group, MeshStandardNodeMaterial, Path, Shape, type Material, type Node } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { M, box, icicles, matte, put } from './kit.ts';
import { stair } from './stairs.ts';

type N = any;
const { abs, float, floor, fract, fwidth, max, mix, mod, normalWorldGeometry, positionWorld, select, sin, smoothstep, vec2, vec3 } = TSL as unknown as Record<string, N>;

/** Brick in running bond, 21.5 by 7.5 cm. The joints fade where they get too fine to draw. */
export function brick(L: number, C: number, h: number): Material {
  const mat = new MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 }), base = matte(L, C, h).color;
  const across: N = select(abs(normalWorldGeometry.x).greaterThan(0.5), positionWorld.z, positionWorld.x), v: N = positionWorld.y.div(0.075), row: N = floor(v), u: N = across.div(0.215).add(mod(row, 2).mul(0.5));
  const gap = (f: N, w: number): N => { const e = fwidth(f).max(0.001), d = abs(fract(f).sub(0.5)).sub(0.5).abs(); return smoothstep(float(w), float(w).add(e), d).oneMinus().mul(smoothstep(0.25, 0.7, e).oneMinus()); };
  const joint: N = max(gap(v, 0.07), gap(u, 0.025)), tint: N = fract(sin(floor(u).mul(12.99).add(row.mul(78.23))).mul(43758.5));
  const fine: N = smoothstep(0.3, 0.9, fwidth(v)).oneMinus(), one: N = vec3(base.r, base.g, base.b);
  mat.colorNode = mix(one.mul(mix(float(1), tint.mul(0.5).add(0.72), fine)), vec3(0.27, 0.25, 0.23), joint.mul(0.55)) as unknown as Node;
  return mat;
}
export const BRICK = { tan: brick(0.5, 0.045, 62), red: brick(0.43, 0.075, 30), brown: brick(0.4, 0.035, 48) };
/** Cut grey stone, as on the older fronts. */
export const stone = matte(0.52, 0.01, 85);
const tin = { green: matte(0.38, 0.045, 165, 0.6), red: matte(0.36, 0.09, 28, 0.6), cream: matte(0.72, 0.03, 90, 0.6) };
export type Tin = keyof typeof tin;

/** The wall stands this deep in front of the glass, in metres. */
const REVEAL = 0.16;

export interface HouseOptions {
  brick?: Material; h?: number; d?: number; lit?: Material[]; stair?: 1 | -1; tin?: Tin;
  /** The windows upstairs that open on a balcony. */
  balcony?: number[];
}

/** A glazed opening: its stone, its sash and its pane. y0 to y1, w wide. */
function opening(g: Group, x: number, w: number, y0: number, y1: number, pane: Material, door = false) {
  const a = x - w / 2, b = x + w / 2, back = -REVEAL;
  box(g, pane, [a, b], [y0, y1], [back - 0.04, back - 0.02]);
  // The stone over it, and the sill.
  box(g, stone, [a - 0.1, b + 0.1], [y1, y1 + 0.2], [-0.02, 0.035]);
  const bar = (p: [number, number], q: [number, number], z = 0.05) => box(g, door ? M.paint : M.frame, p, q, [back - 0.02, back + z]);
  bar([a, a + 0.07], [y0, y1]); bar([b - 0.07, b], [y0, y1]); bar([a, b], [y1 - 0.08, y1]);
  if (door) {
    // A panelled door under a pane of glass.
    box(g, M.paint, [a + 0.07, b - 0.07], [y0, y0 + 0.95], [back - 0.02, back + 0.02]);
    bar([a, b], [y1 - 0.5, y1 - 0.42]);
    box(g, M.snow, [a, b], [y0, y0 + 0.05], [back, 0.1]);
    return;
  }
  bar([a, b], [y0, y0 + 0.07]); bar([a, b], [(y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03], 0.07);
  box(g, stone, [a - 0.1, b + 0.1], [y0 - 0.12, y0], [-REVEAL, 0.07]);
  box(g, M.snow, [a - 0.08, b + 0.08], [y0, y0 + 0.055], [-REVEAL + 0.05, 0.06]);
}

/** An iron balcony on two brackets. */
function balcony(g: Group, x: number, w: number, y: number) {
  const a = x - w / 2, b = x + w / 2, D = 0.95;
  box(g, M.iron, [a, b], [y - 0.1, y], [0, D]);
  box(g, M.snow, [a + 0.03, b - 0.03], [y, y + 0.13], [0.04, D - 0.06]);
  for (const px of [a + 0.15, b - 0.2]) { const s = box(g, M.iron, [px, px + 0.05], [y - 0.62, y - 0.57], [-0.05, 0.95]); s.position.y = y - 0.36; s.rotation.x = -0.6; }
  for (const [p, q] of [[a, a + 0.03], [b - 0.03, b]] as const) for (let z = 0.1; z < D; z += 0.12) box(g, M.iron, [p, q], [y, y + 0.95], [z, z + 0.018]);
  for (let px = a; px <= b - 0.02; px += 0.12) box(g, M.iron, [px, px + 0.018], [y, y + 0.95], [D - 0.03, D - 0.012]);
  box(g, M.iron, [a, b], [y + 0.93, y + 0.98], [D - 0.05, D + 0.005]);
  box(g, M.snow, [a, b], [y + 0.98, y + 1.02], [D - 0.045, D]);
  for (const p of [a, b - 0.04]) box(g, M.iron, [p, p + 0.04], [y + 0.93, y + 0.98], [0, D]);
}

/** A pressed-tin cornice: a frieze, its brackets, a deep crown, then snow. */
function crown(g: Group, x0: number, x1: number, y: number, mat: Material, depth: number) {
  box(g, mat, [x0, x1], [y - 0.55, y], [-0.1, 0.06]);
  box(g, mat, [x0, x1], [y - 0.58, y - 0.52], [-0.1, 0.11]);
  for (let x = x0 + 0.2; x < x1 - 0.15; x += 0.62) {
    box(g, mat, [x, x + 0.12], [y - 0.4, y], [0, 0.26]);
    box(g, mat, [x + 0.015, x + 0.105], [y - 0.54, y - 0.4], [0, 0.15]);
  }
  box(g, mat, [x0, x1], [y, y + 0.1], [-0.2, 0.34]);
  box(g, mat, [x0, x1], [y + 0.1, y + 0.2], [-0.2, 0.41]);
  icicles(g, x0, x1, y + 0.18, 0.415);
  const s = new Shape(); s.moveTo(-0.2, 0); s.lineTo(0.4, 0); s.bezierCurveTo(0.45, 0.06, 0.38, 0.17, 0.2, 0.2); s.bezierCurveTo(0, 0.23, -0.2, 0.21, -0.2, 0.2);
  const cap = put(g, new ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 6 }), M.snow, x1, y + 0.2, 0);
  // The outline's x runs out from the wall.
  cap.rotation.y = -Math.PI / 2;
  box(g, M.snow, [x0, x1], [y, y + 0.22], [-depth, -0.2]);
}

/** A two-storey row house on the front line, x0 to x1. */
export function house(g: Group, x0: number, x1: number, o: HouseOptions = {}) {
  const { brick: wall = BRICK.tan, h = 6.9, d = 6, lit = [], balcony: out = [], tin: trim = 'green' } = o, n = Math.max(2, Math.round((x1 - x0) / 2.4)), bay = (x1 - x0) / n, flat = o.stair ? (o.stair > 0 ? 0 : n - 1) : -1;
  const holes: { x: number; w: number; y0: number; y1: number; pane: Material; door: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * bay, up = out.includes(i) || i === flat, low = i === 0 || i === n - 1;
    holes.push({ x, w: up ? 0.95 : 1.05, y0: up ? 3.62 : 4.2, y1: 5.95, pane: lit[i] ?? M.dark, door: up });
    holes.push({ x, w: low ? 0.95 : 1.05, y0: low ? 0.2 : 0.95, y1: 2.72, pane: lit[i + n] ?? M.dark, door: low });
  }
  const face = new Shape();
  face.moveTo(x0, 0); face.lineTo(x1, 0); face.lineTo(x1, h); face.lineTo(x0, h); face.closePath();
  for (const q of holes) {
    const p = new Path(), a = q.x - q.w / 2, b = q.x + q.w / 2;
    p.moveTo(a, q.y0); p.lineTo(a, q.y1); p.lineTo(b, q.y1); p.lineTo(b, q.y0); p.closePath();
    face.holes.push(p);
    opening(g, q.x, q.w, q.y0, q.y1, q.pane, q.door);
  }
  put(g, new ExtrudeGeometry(face, { depth: REVEAL, bevelEnabled: false }), wall, 0, 0, -REVEAL);
  box(g, wall, [x0, x1], [0, h], [-d, -REVEAL - 0.05]);
  // Stone at the foot, between the doors, and a course between the floors.
  for (let i = 0; i < n; i++) if (i && i < n - 1) box(g, stone, [x0 + i * bay, x0 + (i + 1) * bay], [0, 0.55], [-0.02, 0.05]);
  box(g, stone, [x0, x1], [3.3, 3.42], [-0.02, 0.05]);
  crown(g, x0 + 0.03, x1 - 0.03, h, tin[trim], d);
  // A pipe marks the line between two houses.
  box(g, M.iron, [x1 - 0.1, x1 - 0.02], [0, h - 0.55], [0, 0.08]);
  for (const i of out) balcony(g, x0 + (i + 0.5) * bay, bay * 0.92, 3.58);
  if (o.stair) stair(g, x0 + (flat + 0.5) * bay + o.stair, o.stair);
}
