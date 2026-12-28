// The strip: the land with its hill, the Drive with its pavements, the cross streets, the lanes and the houses. Houses past the built segments are grey boxes.
import { ExtrudeGeometry, Mesh, MeshBasicMaterial, Shape, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxesIn } from '../../../../shared/diorama/field.js';
import type { Block } from '../../../../shared/diorama/field.js';
import { fine } from '../../lines.ts';
import type { Point } from '../../lines.ts';
import { faces } from '../../shapes.ts';
import { BLOCK, ground, kerbs, MORE, ROAD, SOIL, stands, STREET, street, TILES } from '../dims.ts';
import { CROSS, HOUSES, LANES } from '../map.ts';
import { CORNER, END, own } from '../built.ts';
import { corners, house } from './built.ts';
import { band, body, CUT, PARTS } from './grey.ts';
import { scene } from './world.ts';

const { x0, x1, back, front } = BLOCK, { half, pave, kerb } = STREET;
// The roads go by pieces of this length.
const PIECE = 5;
// The field knows the land this much lower, so that its steps throw no shadow on the slope.
const UNDER = 0.25;
const over = (by: number) => (x: number, z: number) => ground(x, z) + by;
/** A wall down from the land along a line, from one depth to another. The line runs with the outside to its right. */
function side(line: readonly Point[], from: number, to: number) {
  return line.slice(1).map(([x, z], i) => { const [u, w] = line[i], a = ground(u, w), b = ground(x, z); return [[u, a - from, w], [u, a - to, w], [x, b - to, z], [x, b - from, z]]; });
}
/** Builds the land: its top, and the slab and the soil at the four cut sides. */
function land() {
  const top: number[][][] = [], tiles: Omit<Block, 'tone'>[] = [], xs = TILES.x, v = (x: number, z: number) => [x, ground(x, z), z];
  for (const zs of TILES.z) for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k + 1 < zs.length; k++) {
    const [a, b, c, d] = [xs[i], xs[i + 1], zs[k], zs[k + 1]], mid = ground((a + b) / 2, (c + d) / 2) - UNDER;
    top.push([v(a, c), v(a, d), v(b, d), v(b, c)]);
    tiles.push({ lo: [a, mid - SOIL, c], hi: [b, mid, d] });
  }
  PARTS.known('slab', faces(top), tiles);
  const zs = TILES.z.flat(), round = [xs.map((x): Point => [x, front]), xs.map((x): Point => [x, back]).reverse(), zs.map((z): Point => [x1, z]).reverse(), zs.map((z): Point => [x0, z])];
  PARTS.into('big', () => {
    PARTS.add(faces(round.flatMap(l => side(l, 0, 0.6))), 'slab');
    PARTS.add(faces(round.flatMap(l => side(l, 0.6, SOIL))), 'soil');
  });
}
/** Builds the ground and all roads. */
export function streets() {
  land();
  const along = (a: number, b: number, z = 0) => fine([[a, z], [b, z]], PIECE);
  band('road', along(x0 - MORE, x1 + MORE), -half, half, x => street(x) - 0.3, x => street(x) + ROAD);
  corners();
  for (const { west, east, wide, open } of CROSS) {
    if (open) continue;
    // A cross street near the end of the strip is cut there.
    const road = (x: number, a: number, b: number) => { const l = Math.max(x0, x - wide / 2), r = Math.min(x1, x + wide / 2), m = (l + r) / 2; band('road', fine([[m, a], [m, b]], PIECE), (l - r) / 2, (r - l) / 2, over(-0.3), over(ROAD - 0.01)); };
    if (west !== null) road(west, back, -half);
    if (east !== null) road(east, half, front);
  }
  for (const line of LANES) band('road', fine(line.map(([x, z]) => [Math.min(x1, Math.max(x0, x)), z]), PIECE), -2.6, 2.6, over(-0.2), over(ROAD - 0.03), false);
  for (const way of ['west', 'east'] as const) for (const [a, b] of kerbs(way)) {
    // The corners of the built segment have a round pavement of their own.
    const s = way === 'east' ? 1 : -1, w = (pave - half) / 2, from = a > END ? a : a < 12 ? 14 : a < 30 ? 36 : a + CORNER.along, to = b > END ? b : b - CORNER.along;
    if (to > from + 1) band('floor', along(from, to, s * (half + w)), -w, w, over(-0.3), over(kerb));
  }
}
/** An outline drawn in a little, so that it hides in its house. */
const inner = (line: readonly Point[]): Point[] => { const n = line.length, x = line.reduce((s, p) => s + p[0], 0) / n, z = line.reduce((s, p) => s + p[1], 0) / n; return line.map(p => [x + (p[0] - x) * 0.985, z + (p[1] - z) * 0.985]); };
// The level floors that show where a row of houses has sunk: one flat tone, as every cut face of the kit has.
function floors() {
  const tone = new MeshBasicMaterial(), all = HOUSES.map(({ line, high }) => {
    const [least, most] = stands(line), top = Math.min(most + 0.15, least + high - 0.5);
    return new ExtrudeGeometry(new Shape(inner(line).map(([x, z]) => new Vector2(x, -z))), { depth: top - least + 0.4, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, least - 0.4, 0);
  });
  const m = new Mesh(mergeGeometries(all), tone);
  m.onBeforeRender = () => { tone.color.setRGB(0.3, 0.29, 0.27).multiplyScalar(CUT.uCut.value); };
  scene.add(m);
}
/** Builds the houses. Each row sinks when it stands between the camera and the street. Then its floor stays. */
export function houses() {
  floors();
  for (const { line, high, slope } of HOUSES) {
    if (own(line)) { house(line, high, slope); continue; }
    const mid = line.reduce((sum, p) => sum + p[1], 0) / line.length, [least] = stands(line), foot = least - 0.2, roof = least + high;
    PARTS.into(mid > 0 ? 'front' : 'back', () => body(mid > 0 ? 'pale' : 'wall', line, foot, roof, boxesIn(line, foot, roof).blocks.map(({ lo, hi, turn }) => ({ lo, hi, turn }))));
  }
}
