// The trolley wires of any place, as parts: the cross wires with their hangers, the pairs over the lanes, and the plates where two pairs cross. The poles of the buses reach for them here too.
import { BoxGeometry, Matrix4, Vector3 } from 'three';
import type { Parts, Tone } from '../../../shared/diorama/parts.js';
import { COACH } from '../../../shared/vehicles/sizes.js';
import { onLine, platesOf, reach, WIRE } from '../trolley.ts';
import type { Line, Span, Spot } from '../trolley.ts';

const FINE = 0.014, THICK = 0.02;
/** Hangs all wires. street gives the height at the foot of a post. */
export function hangWires(PARTS: Parts, lines: readonly Line[], spans: readonly Span[], street: (x: number, z: number) => number) {
  function strand([x, y, z]: Spot, [x1, y1, z1]: Spot, r = FINE, tone: Tone = 'black') {
    const dx = x1 - x, dy = y1 - y, dz = z1 - z, flat = Math.hypot(dx, dz);
    PARTS.add(new BoxGeometry(Math.hypot(flat, dy), 2 * r, 2 * r).rotateZ(Math.atan2(dy, flat)).rotateY(-Math.atan2(dz, dx)).translate((x + x1) / 2, (y + y1) / 2, (z + z1) / 2), tone);
  }
  /** The two wires of a line, in pieces that are short in a bend. */
  function pair(line: Line) {
    const a: Spot = [0, 0, 0], b: Spot = [0, 0, 0], end = Math.min(line.upTo, line.at.length - 1), stops = [Math.ceil(line.from)];
    for (let s = stops[0] + 1; s <= end; s++) {
      const last = stops[stops.length - 1], p = line.at[last], q = line.at[Math.min(s + 1, line.at.length - 1)];
      if (s === end || s - last >= 5 || p.dx * q.dx + p.dz * q.dz < 0.9995 || line.hung.includes(s)) stops.push(s);
    }
    for (const side of [-1, 1]) for (let i = 1; i < stops.length; i++) strand(onLine(line, stops[i - 1], side, a), onLine(line, stops[i], side, b), THICK);
  }
  /** A cross wire between two posts, with a hanger on each pair under it. */
  function span([a, b]: Span) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], under: { at: number; y: number; p: Spot; q: Spot }[] = [];
    for (const line of lines) for (const s of line.hung) {
      const p = onLine(line, s, -1, [0, 0, 0]), q = onLine(line, s, 1, [0, 0, 0]), x = (p[0] + q[0]) / 2 - a[0], z = (p[2] + q[2]) / 2 - a[1], at = x * u[0] + z * u[1];
      if (Math.abs(x * u[1] - z * u[0]) < 1.5 && at > 0 && at < long && under.every(h => Math.abs(h.at - at) > 0.2)) under.push({ at, y: p[1], p, q });
    }
    under.sort((p, q) => p.at - q.at);
    const top = ([x, z]: readonly [number, number]): Spot => [x, street(x, z) + WIRE.span, z], knots: Spot[] = [top(a), ...under.map((h): Spot => [a[0] + u[0] * h.at, h.y + 0.42, a[1] + u[1] * h.at]), top(b)], lift = (s: Spot): Spot => [s[0], s[1] + 0.05, s[2]];
    for (let i = 1; i < knots.length; i++) strand(knots[i - 1], knots[i]);
    under.forEach(({ p, q }, i) => {
      strand(lift(p), lift(q), 0.022);
      for (const s of [p, q]) strand(knots[i + 1], lift(s), 0.01);
    });
  }
  PARTS.into('wire', () => {
    lines.forEach(pair);
    spans.forEach(span);
    for (const { x, y, z, dx, dz } of platesOf(lines)) PARTS.add(new BoxGeometry(0.7, 0.05, 0.07).rotateY(-Math.atan2(dz, dx)).translate(x, y + 0.03, z), 'black');
  });
}

const { pole } = COACH;
// The poles as they are built: they lean back by this much, from a foot over their x 0.
const REST = Math.asin((pole.wire - pole.pivot) / pole.long);
const foot = new Vector3(), way = new Vector3(), side = new Vector3(), up = new Vector3(0, 1, 0), fore = new Vector3(), tip: Spot = [0, 0, 0], tilt = new Matrix4();
/** The place of a pair of poles that reach from a bus's roof to a line. body is the bus's own place, x the foot's place on it, and s the foot's length on the way. */
export function polesTo(line: Line, s: number, body: Matrix4, x: number): Matrix4 {
  foot.set(x, pole.pivot, 0).applyMatrix4(body);
  reach(line, s, [foot.x, foot.y, foot.z], tip);
  way.set(tip[0], tip[1], tip[2]).sub(foot).normalize();
  // The heading of the poles, level, and square to it the way across.
  fore.set(-way.x, 0, -way.z).normalize();
  side.crossVectors(fore, up);
  const turn = Math.asin(way.y) - REST, c = Math.cos(turn), n = Math.sin(turn);
  tilt.set(fore.x * c, fore.x * n, side.x, 0, -n, c, 0, 0, fore.z * c, fore.z * n, side.z, 0, 0, 0, 0, 1);
  // The poles are built over the road, so their foot goes to the middle first.
  const e = tilt.elements;
  return tilt.setPosition(foot.x - e[4] * pole.pivot, foot.y - e[5] * pole.pivot, foot.z - e[6] * pole.pivot);
}
