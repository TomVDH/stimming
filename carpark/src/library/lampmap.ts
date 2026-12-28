// Where the lamps under the library hang, how far each is on, and their light level at any point.
// One tube hangs over each cell of the hall, and one over each lift at the street.
import { type N, T } from '../gpu.ts';
import { BACK, CELL, COLS, CORE, EDGE, floorY, HIGH, HOUSE, LANE, LEVELS, levelY, LIFTS, ROWS, SIDE } from './dims.ts';
import { LAMPS, START } from './sensors.ts';

/** A tube's half length along x, and its height over the pallets of its level. */
export const TUBE = { half: 1.9, high: 2.52 };
/** The tubes at the street: half the length, and the height. */
export const DOORLAMP = { half: 2.2, high: 2.74 };
/** The library's own tubes: the way from one line to the next along z, and how far they hang under the ceiling. */
export const READ = { step: 3.7, under: 0.45, half: HOUSE.x - 1 };
export const ALL = LAMPS + LIFTS.length;
/** How far each tube is on, 0 to 1. The last three are at the street. */
export const ON = new Float32Array(ALL);
const lampOn = T.uniformArray(ON, 'float');

const { abs, clamp, float, floor, int, length, max, mix, round, sign, smoothstep, step, vec3 } = T;
const get = (i: N) => lampOn.element(int(i.add(0.5)));
const levelAt = (y: N) => clamp(floor(float(levelY(0) + TUBE.high + 0.12).sub(y).div(HIGH)), 0, LEVELS - 1);
const edgeOf = (l: N) => mix(mix(float(EDGE[0]), float(EDGE[1]), clamp(l, 0, 1)), float(EDGE[2]), clamp(l.sub(1), 0, 1));

/** The two tubes nearest to p on its level: the nearest point of each, and how much it counts. */
export function tubesBy(p: N): { at: N; on: N }[] {
  const l = levelAt(p.y).toVar(), last = l.mul(2).add(ROWS[0] - 1).toVar(), first = l.mul(START[1]).add(step(1.5, l).mul(START[2] - 2 * START[1])).toVar();
  const z = p.z.div(LANE).add(LIFTS[0]).toVar(), r = clamp(round(z), 0, last).toVar(), off = z.sub(r).toVar(), next = r.add(sign(off.add(1e-5))).toVar();
  const x = p.x.div(CELL).add(CORE).toVar(), c = clamp(round(x), 0, COLS - 1).toVar(), side = x.sub(c).toVar(), beside = clamp(c.add(sign(side.add(1e-5))), 0, COLS - 1).toVar();
  const y = float(levelY(0) + TUBE.high).sub(l.mul(HIGH)).toVar(), mid = c.sub(CORE).mul(CELL).toVar(), blend = smoothstep(0.36, 0.5, abs(side)).mul(0.5).toVar();
  const tube = (row: N, share: N) => {
    const own = first.add(clamp(row, 0, last).mul(COLS)).toVar();
    // Two tubes meet at the same level on their border.
    return { at: vec3(clamp(p.x, mid.sub(TUBE.half), mid.add(TUBE.half)), y, row.sub(LIFTS[0]).mul(LANE)).toVar(), on: mix(get(own.add(c)), get(own.add(beside)), blend).mul(share).toVar() };
  };
  return [tube(r, float(1)), tube(next, smoothstep(0, 0.5, abs(off)).mul(step(-0.5, next)).mul(step(next, last.add(0.5))))];
}
/** The street tube nearest to p. */
export function doorTube(p: N): { at: N; on: N } {
  const k = clamp(round(p.z.div(-3 * LANE)), 0, LIFTS.length - 1).toVar();
  return { at: vec3(clamp(p.x, -DOORLAMP.half, DOORLAMP.half), DOORLAMP.high, k.mul(-3 * LANE)).toVar(), on: get(k.add(LAMPS)).toVar() };
}
/** The library's tube nearest to p. */
export function readTube(p: N): N {
  const s = clamp(floor(p.y.sub(HOUSE.y).div(HOUSE.storey)), 0, 1), mid = (HOUSE.back + HOUSE.front) / 2;
  return vec3(clamp(p.x, -READ.half, READ.half), s.add(1).mul(HOUSE.storey).add(HOUSE.y - READ.under), clamp(round(p.z.sub(mid).div(READ.step)), -1, 1).mul(READ.step).add(mid)).toVar();
}
/** 1 in the hall, up to the cut of each level. */
export const inHall = T.Fn(([p]: N[]) => {
  const l = levelAt(p.y);
  return step(abs(p.x), SIDE + 0.25).mul(step(BACK - 0.25, p.z)).mul(step(p.z, edgeOf(l).add(0.02))).mul(smoothstep(-0.35, -0.2, p.y).oneMinus()).mul(step(floorY(LEVELS - 1) - 1.2, p.y));
});
/** 1 in the rooms of the library. */
export const inHouse = T.Fn(([p]: N[]) => step(abs(p.x), HOUSE.x + 0.02).mul(step(HOUSE.back - 0.02, p.z)).mul(step(p.z, HOUSE.front - 0.05)).mul(step(HOUSE.y - 0.02, p.y)).mul(step(p.y, HOUSE.y + 2 * HOUSE.storey - 0.1)));
/** 1 near the lifts at the street. */
export const atDoor = T.Fn(([p]: N[]) => step(-0.35, p.y).mul(step(p.y, DOORLAMP.high + 0.3)).mul(smoothstep(3.3, 3.7, abs(p.x)).oneMinus()));

/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const [a, b] = tubesBy(p), d = doorTube(p);
  return max(max(a.on, b.on).mul(inHall(p)), d.on.mul(atDoor(p)).mul(smoothstep(1.5, 4, length(d.at.sub(p))).oneMinus()));
});
/** 1 in the hall, and over a lift at the street. */
export const inside = T.Fn(([p]: N[]) => max(inHall(p), atDoor(p).mul(smoothstep(1.4, 1.7, abs(doorTube(p).at.z.sub(p.z))).oneMinus())));
