// The upper tiers: spiral lifts, a mixed line on each side, spiral towers and sorted tiers.
// It holds no drawing code. tierboxes.ts repeats the path in its vertex shader.
import { COLLECT, DOCK_X, LOOPS, PERIOD, doorZ, doorsOf, hash, type Spot } from './flow.ts';

// Every spiral has this radius, at the middle of its belt.
export const SPIRAL = { r: 2.4 };
// The mixed lines and the sorted tiers run at this distance from the middle of the hall.
export const TIER_X = 50;
// The metres between two tiers, and the turns a box makes from one to the next.
export const TIER = { drop: 3.5, turns: 2, end: -344 };
// A tower stands this far inside its line; a box moves across over this length.
export const SHIFT = { off: 1.1, long: 2 };
export const TOWER_X = TIER_X - SHIFT.off - SPIRAL.r;

export interface Line {
  // The collector, the place of the lift, and its turns.
  x: number, y: number, z: number, turns: number,
  // The height of the mixed line, and the side of its towers.
  top: number, side: -1 | 1, towers: number[], tiers: number,
  // The bridges to the other side of the hall.
  bridges: number[],
}
const row = (from: number, count: number) => Array.from({ length: count }, (_, k) => from - 36 * k);
export const LINES: Line[] = [
  { ...COLLECT[LOOPS.length], z: 6, turns: 6.25, top: 18, side: -1, towers: row(-20, 8), tiers: 3, bridges: [] },
  { ...COLLECT[LOOPS.length + 1], z: 22, turns: 7.25, top: 21.5, side: 1, towers: row(-58, 7), tiers: 3, bridges: [-40, -150] },
];
// The scan tunnel stands this far before the lift.
export const TIER_SCAN = 9;
export const tierY = (n: Line, tier: number) => n.top - TIER.drop * (tier + 1);
export const liftLength = (n: Line) => Math.hypot(2 * Math.PI * SPIRAL.r * n.turns, n.top - n.y);
// The belt from one tier to the next inside a tower.
export const STEP = Math.hypot(2 * Math.PI * SPIRAL.r * TIER.turns, TIER.drop);

// The boxes stand at one pitch, so no two can meet.
export const TIER_SLOTS = 1600;
export const TIER_PITCH = PERIOD / TIER_SLOTS;
// The longest way from a trailer to a lift.
export const TIER_AHEAD = 300;
const GAPS = 0.1;
// Each tower takes this share of the boxes that reach it, so the near ones stay busy.
const TAKE = 0.28;

export interface TierBox { line: number, slot: number, door: number, tower: number, tier: number, bridge: number }
// The box in one slot of a line, or null for a gap.
export function tierBox(line: number, slot: number): TierBox | null {
  if (hash(slot, line + 41, 3) < GAPS) return null;
  const n = LINES[line], doors = doorsOf(LOOPS.length + line);
  const pick = (list: number[], a: number) => list[Math.floor(hash(slot + 7, a, line + 53) * list.length)];
  const past = Math.floor(Math.log(1 - hash(slot + 7, 11, line + 53)) / Math.log(1 - TAKE));
  const tower = n.towers[past % n.towers.length];
  // A box crosses on a bridge that comes before its tower.
  const ways = n.bridges.filter(z => z - tower > SHIFT.long + 1);
  return { line, slot, door: pick(doors, 23), tower, tier: Math.floor(hash(line + 3, slot, 31) * n.tiers), bridge: ways.length ? pick(ways, 37) : 0 };
}
// Belt metres since the box met its lift, negative before.
export function tierLife(b: TierBox, run: number): number {
  const t = run + b.slot * TIER_PITCH + TIER_AHEAD;
  return (((t % PERIOD) + PERIOD) % PERIOD) - TIER_AHEAD;
}
const ease = (k: number) => k * k * (3 - 2 * k);

export function placeTier(b: TierBox, run: number, out: Spot): Spot {
  const n = LINES[b.line], R = SPIRAL.r;
  let t = tierLife(b, run);
  out.shown = true; out.yaw = 0; out.y = n.y;
  if (t < 0) {
    const collector = n.z - doorZ(b.door), boom = n.x - DOCK_X;
    out.x = n.x; out.z = n.z + t;
    if (-t <= collector) return out;
    out.z = doorZ(b.door); out.x = n.x + t + collector;
    if (-t > collector + boom) out.shown = false;
    return out;
  }
  const lift = liftLength(n), cx = n.x + R;
  if (t < lift) {
    const a = t / lift * n.turns * 2 * Math.PI;
    out.x = cx - R * Math.cos(a); out.y = n.y + (n.top - n.y) * t / lift; out.z = n.z + R * Math.sin(a); out.yaw = a;
    return out;
  }
  t -= lift;
  // The box keeps the quarter turn of its lift.
  out.y = n.top; out.yaw = Math.PI / 2;
  const across = -TIER_X - cx;
  let z = n.z + R;
  if (t < across) { out.x = cx + t; out.z = z; return out; }
  t -= across;
  out.x = -TIER_X;
  if (b.bridge) {
    if (t < z - b.bridge) { out.z = z - t; return out; }
    t -= z - b.bridge; z = b.bridge;
    if (t < 2 * TIER_X) { out.x = -TIER_X + t; out.z = z; return out; }
    t -= 2 * TIER_X;
    out.x = TIER_X;
  }
  // Towers stand on the inner side of the line.
  const X = n.side * TIER_X, mid = n.side * TOWER_X, to = z - b.tower;
  if (t < to) {
    out.z = z - t;
    out.x = X - n.side * SHIFT.off * ease(Math.max(0, 1 - (to - t) / SHIFT.long));
    return out;
  }
  t -= to;
  const down = STEP * (b.tier + 1);
  if (t < down) {
    const a = t / STEP * TIER.turns * 2 * Math.PI;
    out.x = mid + n.side * R * Math.cos(a); out.y = n.top - TIER.drop * t / STEP; out.z = b.tower - R * Math.sin(a);
    out.yaw += n.side * a;
    return out;
  }
  t -= down;
  out.y = tierY(n, b.tier); out.z = b.tower - t;
  out.x = X - n.side * SHIFT.off * ease(Math.max(0, 1 - t / SHIFT.long));
  if (out.z < TIER.end) out.shown = false;
  return out;
}
