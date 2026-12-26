// The trolley wires: posts, cross wires, the pairs over the lanes, and the plates where two pairs cross. The bus stops stand here too.
import { BoxGeometry, CylinderGeometry } from 'three';
import { nearest, street } from '../dims.ts';
import { pose, ROUTES } from '../lanes.ts';
import { ROADS } from '../map.ts';
import { CROSSINGS, HOLDERS, LINES, onLine, SPANS, TURN, WIRE } from '../wires.ts';
import type { Line, Spot } from '../wires.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

const FINE = 0.014, THICK = 0.02;
/** A thin rod between two points. */
function strand([x, y, z]: Spot, [x1, y1, z1]: Spot, r = FINE, tone: Tone = 'black') {
  const dx = x1 - x, dy = y1 - y, dz = z1 - z, flat = Math.hypot(dx, dz);
  PARTS.add(new BoxGeometry(Math.hypot(flat, dy), 2 * r, 2 * r).rotateZ(Math.atan2(dy, flat)).rotateY(-Math.atan2(dz, dx)).translate((x + x1) / 2, (y + y1) / 2, (z + z1) / 2), tone);
}
/** The two wires of a line, in pieces that are short in a bend. */
function pair(line: Line) {
  const a: Spot = [0, 0, 0], b: Spot = [0, 0, 0], end = Math.min(line.upTo, line.at.length - 1), stops: number[] = [Math.ceil(line.from)];
  for (let s = stops[0] + 1; s <= end; s++) {
    const last = stops[stops.length - 1], p = line.at[last], q = line.at[Math.min(s + 1, line.at.length - 1)];
    if (s === end || s - last >= 5 || p.dx * q.dx + p.dz * q.dz < 0.9995 || line.hung.includes(s)) stops.push(s);
  }
  for (const side of [-1, 1]) for (let i = 1; i < stops.length; i++) strand(onLine(line, stops[i - 1], side, a), onLine(line, stops[i], side, b), THICK);
}
/** A cross wire between two posts, with a hanger on each pair under it. */
function spans(lines: Line[]) {
  for (const [a, b] of SPANS) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], under: { at: number; y: number; p: Spot; q: Spot }[] = [];
    for (const line of lines) for (const s of line.hung) {
      const p = onLine(line, s, -1, [0, 0, 0]), q = onLine(line, s, 1, [0, 0, 0]), x = (p[0] + q[0]) / 2 - a[0], z = (p[2] + q[2]) / 2 - a[1], at = x * u[0] + z * u[1];
      if (Math.abs(x * u[1] - z * u[0]) < 1.5 && at > 0 && at < long) under.push({ at, y: p[1], p, q });
    }
    under.sort((p, q) => p.at - q.at);
    const top = ([x, z]: readonly [number, number]): Spot => [x, street(x, z) + WIRE.span, z], knots: Spot[] = [top(a), ...under.map((h): Spot => [a[0] + u[0] * h.at, h.y + 0.42, a[1] + u[1] * h.at]), top(b)];
    for (let i = 1; i < knots.length; i++) strand(knots[i - 1], knots[i]);
    under.forEach(({ p, q }, i) => {
      const lift = (s: Spot): Spot => [s[0], s[1] + 0.05, s[2]];
      strand(lift(p), lift(q), 0.022);
      for (const s of [p, q]) strand(knots[i + 1], lift(s), 0.01);
    });
  }
}
function posts() {
  for (const [x, z] of HOLDERS) {
    const y = street(x, z);
    PARTS.add(new CylinderGeometry(0.085, 0.14, WIRE.post, 10).translate(x, y + WIRE.post / 2, z), 'black');
    PARTS.add(new CylinderGeometry(0.22, 0.24, 0.5, 10).translate(x, y + 0.25, z), 'black');
  }
}
/** A sign on a post at the front door of each stop. */
function stops() {
  const big = ROADS.filter(r => r.kind === 'primary' || r.kind === 'secondary'), p = { x: 0, z: 0, dx: 1, dz: 0 };
  for (const { way, halt } of Object.values(ROUTES)) {
    pose(way, halt - 0.4, p);
    // The first spot to the right that lies past the kerb.
    let off = 1.6;
    while (off < 8 && Math.min(...big.map(r => nearest(r.line, [p.x - p.dz * off, p.z + p.dx * off]).d - r.wide / 2)) < 0.5) off += 0.1;
    const x = p.x - p.dz * off, z = p.z + p.dx * off, y = street(x, z), turn = Math.atan2(p.dz, p.dx);
    PARTS.add(new CylinderGeometry(0.035, 0.035, 3, 8).translate(x, y + 1.5, z), 'steel');
    PARTS.add(new BoxGeometry(0.04, 0.62, 0.42).translate(0, 0, -0.24).rotateY(-turn).translate(x, y + 2.65, z), 'blue');
  }
}
/** Builds the wires. Call it once, after the streets. */
export function wires() {
  const lines = [...Object.values(LINES) as Line[], TURN];
  posts();
  stops();
  PARTS.into('wire', () => {
    for (const l of lines) pair(l);
    spans(lines);
    for (const { x, y, z, dx, dz } of CROSSINGS) PARTS.add(new BoxGeometry(0.7, 0.05, 0.07).rotateY(-Math.atan2(dz, dx)).translate(x, y + 0.03, z), 'black');
  });
}
