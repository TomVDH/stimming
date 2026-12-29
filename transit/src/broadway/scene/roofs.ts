// The roofs north of Broadway, after Street View: a silver wing on five white masts with struts, and the old hall's arch over walls of glass with tall fins.
import { Color, CylinderGeometry, Quaternion, Vector3 } from 'three';
import { street, UPPER } from '../dims.ts';
import { BEAMS, HALL_ROOF, hallAt, hallHigh, MAST, MASTS, WING, wingAt, wingHigh } from '../roofs.ts';
import type { Point } from '../map.ts';
import { STATION } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { faces, onWall, post } from './shapes.ts';

const SILVER = new Color(1.25, 1.28, 1.32), METAL = new Color(0.7, 0.73, 0.77), SEAM = new Color(0.5, 0.53, 0.57), DECK = new Color(0.75, 0.78, 0.82), RIB = new Color(1.1, 1.12, 1.15), FIN = new Color(0.62, 0.66, 0.7);
type Up = (a: number, b: number) => number[];
/** A bent sheet. at gives its upper side from a to b, and it is thick metres thick. a runs to the east, and b to the north. */
function sheet(at: Up, [a0, a1]: number[], [b0, b1]: number[], na: number, nb: number, thick: number, top: [Tone, Color?], under: [Tone, Color?]) {
  const a = (i: number) => a0 + (a1 - a0) * i / na, b = (j: number) => b0 + (b1 - b0) * j / nb, low = (p: number[]) => [p[0], p[1] - thick, p[2]], over: number[][][] = [], below: number[][][] = [], rim: number[][][] = [];
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
    const q = [at(a(i), b(j)), at(a(i + 1), b(j)), at(a(i + 1), b(j + 1)), at(a(i), b(j + 1))];
    over.push(q); below.push(q.map(low).reverse());
  }
  const side = (p: number[], q: number[]) => rim.push([low(p), low(q), q, p]);
  for (let i = 0; i < na; i++) { side(at(a(i), b0), at(a(i + 1), b0)); side(at(a(i + 1), b1), at(a(i), b1)); }
  for (let j = 0; j < nb; j++) { side(at(a1, b(j)), at(a1, b(j + 1))); side(at(a0, b(j + 1)), at(a0, b(j))); }
  PARTS.add(faces([...over, ...rim]), top[0], undefined, top[1]);
  PARTS.add(faces(below), under[0], undefined, under[1]);
}
/** A round bar from a to b. */
function tube(tone: Tone, a: number[], b: number[], r: number, tint?: Color, r1 = r) {
  const p = new Vector3(...a), q = new Vector3(...b), way = q.clone().sub(p), long = way.length();
  PARTS.add(new CylinderGeometry(r1, r, long, 12, 1).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), tone, undefined, tint);
}
/** The wing over the forecourt. */
function wing() {
  const on = (drop: number): Up => (u, v) => { const [x, z] = wingAt(u, v); return [x, wingHigh(u) - drop, z]; }, half = 0.0022, { thick } = WING;
  sheet(on(0), [0, 1], [0, 1], 16, 1, thick, ['zinc', METAL], ['steel', DECK]);
  // Seams run down the metal about every metre.
  for (let i = 1; i < 38; i++) sheet(on(-0.045), [0.004, 0.996], [i / 38 - 0.0007, i / 38 + 0.0007], 10, 1, 0.05, ['zinc', SEAM], ['zinc', SEAM]);
  // A silver edge goes along both ends and the low side.
  for (const v of [0.002, 0.998]) sheet(on(-0.05), [0, 1], [v - half, v + half], 16, 1, 0.42, ['zinc', SILVER], ['zinc', SILVER]);
  // Ribs run from side to side, and two long beams carry them.
  for (let i = 1; i < 10; i++) sheet(on(thick - 0.02), [0.012, 0.99], [i / 10 - half, i / 10 + half], 12, 1, 0.34, ['zinc', RIB], ['zinc', RIB]);
  for (const u of BEAMS) sheet(on(thick + 0.24), [u - 0.007, u + 0.007], [0.012, 0.988], 1, 1, 0.3, ['zinc', RIB], ['zinc', RIB]);
  // Thin bars under the sheet, between the ribs.
  for (const u of [0.08, 0.2, 0.44, 0.55, 0.77, 0.88, 0.97]) sheet(on(thick - 0.01), [u - 0.003, u + 0.003], [0.005, 0.995], 1, 1, 0.12, ['zinc', RIB], ['zinc', RIB]);
  for (const { u, v, at: [x, z], struts } of MASTS) {
    const foot = street(x, z), split = MAST.split;
    tube('white', [x, foot - 0.3, z], [x, split, z], MAST.foot);
    tube('white', [x, split - 0.02, z], [x, split + 0.25, z], MAST.foot, undefined, MAST.top);
    tube('white', [x, split, z], [x, wingHigh(u) - thick - 0.2, z], MAST.top);
    tube('zinc', [x, foot - 0.3, z], [x, foot + 0.12, z], MAST.foot + 0.12);
    for (const s of struts) { const [p, q] = wingAt(s.u, s.v); tube('white', [x + (p - x) * 0.05, split + 0.1, z + (q - z) * 0.05], [p, wingHigh(s.u) - thick - 0.48, q], 0.13); }
    // A beam across joins the tops of the struts and the mast.
    sheet(on(thick + 0.26), [BEAMS[0], BEAMS[1]], [v - half * 0.8, v + half * 0.8], 5, 1, 0.24, ['zinc', RIB], ['zinc', RIB]);
  }
}
/** The arch over the old hall, and its walls of glass. */
function hall() {
  const { end, long } = HALL_ROOF, [sw, nw, ne, se] = STATION.houseWest, wide = Math.hypot(se[0] - sw[0], se[1] - sw[1]), over = 0.35 / wide;
  const at: Up = (u, s) => { const [x, z] = hallAt(u, s); return [x, hallHigh(s), z]; };
  sheet(at, [-over, 1 + over], [-0.35, end], 1, 26, 0.26, ['zinc', METAL], ['steel', DECK]);
  for (let s = 0.6; s < end; s += 1.2) { const y = hallHigh(s) + 0.03; sheet((u, v) => { const [x, z] = hallAt(u, v); return [x, y, z]; }, [-over, 1 + over], [s - 0.03, s + 0.03], 1, 1, 0.05, ['zinc', SEAM], ['zinc', SEAM]); }
  // Its north end is a low flat roof over the stairs.
  sheet((u, s) => { const [x, z] = hallAt(u, s); return [x, UPPER + 0.24, z]; }, [0, 1], [end - 0.2, long], 1, 1, 0.24, ['zinc', METAL], ['steel', DECK]);
  const step = end / 26, under = (s: number) => hallHigh(s) - 0.2;
  // Each long wall as the street sees it, with the place s metres from the south end along it.
  for (const [w, along] of [[onWall(nw, sw, 0), (s: number) => long - s], [onWall(se, ne, 0), (s: number) => s]] as const) {
    const line = Array.from({ length: 27 }, (_, i) => [along(i * step), under(i * step)]);
    PARTS.into('pane', () => w.plate('glass', [[along(0), UPPER], ...line, [along(end), UPPER]], -0.06, 0));
    const box = (s: number, half: number, y0: number, y1: number, d0: number, d1: number) => w.box('steel', along(s) - half, along(s) + half, y0, y1, d0, d1, FIN);
    for (let s = 0.1; s < end - 0.6; s += 1.15) box(s, 0.05, UPPER - 0.35, under(s) + 0.02, -0.05, 0.28);
    // One rail goes along the wall at each floor's height, and one over it.
    for (const [y, upTo] of [[UPPER, end], [UPPER + 2.6, 26.2]]) w.box('steel', Math.min(along(0), along(upTo)), Math.max(along(0), along(upTo)), y - 0.06, y + 0.06, -0.08, 0.06, FIN);
  }
  // Glass closes the south end over the bridge's roof.
  const south = onWall(sw, se, 0), high = hallHigh(0) - 0.2, low = 11.2;
  PARTS.into('pane', () => south.box('glass', 0, wide, low, high, -0.05, 0.01));
  for (let i = 0; i <= 5; i++) south.box('steel', Math.max(0, i * wide / 5 - 0.05), Math.min(wide, i * wide / 5 + 0.05), low, high, -0.08, 0.12, FIN);
  south.box('zinc', 0, wide, low - 0.15, low + 0.08, -0.2, 0.15, SILVER);
  for (const p of [sw, se] as Point[]) post('white', ...p, Math.atan2(se[1] - sw[1], se[0] - sw[0]), 0.22, 0.22, UPPER, high);
  // White hoops stand inside, one in every third bay.
  for (let s = 2.4; s < end - 4; s += 3.45) for (const u of [0.02, 0.98]) { const [x, z] = hallAt(u, s); tube('white', [x, UPPER, z], [x, under(s), z], 0.09); }
}
/** Builds both roofs. */
export function roofs() { wing(); hall(); }
