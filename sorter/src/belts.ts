// The pure sorter: belt lines, two gates, parcels and cages.
// The belts run toward +z, at the viewer.

export type Colour = 0 | 1 | 2;
export type Cage = 0 | 1 | 2;
export type GateState = 'straight' | 'turn';
export type LegId = 'feed' | 'mid' | 'tail' | 'turnA' | 'turnB';
export interface Pt { x: number, z: number }

// Cage 0 stands left, cage 1 right, cage 2 at the front.
export const CAGE_COLOUR: readonly Colour[] = [0, 1, 2];

// Belt places in scene units.
export const START_Z = -6.2;
export const END_Z = 3.9;
export const GATE_Z = [-1.9, 1.3] as const;
// The side belt of each gate: its centre line and its end.
export const SIDE_Z = [-1.4, 1.8] as const;
export const SIDE_X = 2.35;
// Gate 0 turns left, gate 1 turns right.
export const GATE_SIDE = [-1, 1] as const;

// A rounded corner from the gate onto a side belt.
function corner(g: 0 | 1): Pt[] {
  const a = { x: 0, z: GATE_Z[g] };
  const c = { x: GATE_SIDE[g] * 0.1, z: SIDE_Z[g] };
  const b = { x: GATE_SIDE[g] * 0.9, z: SIDE_Z[g] };
  const pts: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, u = 1 - t;
    pts.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, z: u * u * a.z + 2 * u * t * c.z + t * t * b.z });
  }
  pts.push({ x: GATE_SIDE[g] * SIDE_X, z: SIDE_Z[g] });
  return pts;
}

// A belt leg is a line that ends at a gate or a cage.
export interface Leg { pts: Pt[], total: number, gate?: 0 | 1, cage?: Cage }
function leg(pts: Pt[], end: { gate: 0 | 1 } | { cage: Cage }): Leg {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  return { pts, total, ...end };
}
export const LEGS: Record<LegId, Leg> = {
  feed: leg([{ x: 0, z: START_Z }, { x: 0, z: GATE_Z[0] }], { gate: 0 }),
  mid: leg([{ x: 0, z: GATE_Z[0] }, { x: 0, z: GATE_Z[1] }], { gate: 1 }),
  tail: leg([{ x: 0, z: GATE_Z[1] }, { x: 0, z: END_Z }], { cage: 2 }),
  turnA: leg(corner(0), { cage: 0 }),
  turnB: leg(corner(1), { cage: 1 }),
};
const NEXT: Record<GateState, LegId>[] = [
  { turn: 'turnA', straight: 'mid' },
  { turn: 'turnB', straight: 'tail' },
];

// The point and the heading at distance s along a leg.
export function posAt(id: LegId, s: number) {
  const { pts } = LEGS[id];
  let rest = Math.max(0, s);
  for (let i = 1; ; i++) {
    const a = pts[i - 1], b = pts[i];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    if (rest <= d || i === pts.length - 1) {
      const t = Math.min(1, rest / d);
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / d, dz: (b.z - a.z) / d };
    }
    rest -= d;
  }
}

// The cage a parcel reaches while the gates stay as they are.
export function routeFor(gates: readonly GateState[]): Cage {
  if (gates[0] === 'turn') return 0;
  return gates[1] === 'turn' ? 1 : 2;
}

// speed: belt units a second. gap: seconds between parcels.
export const PACES = {
  calm: { speed: 1.1, gap: 3.0 },
  busy: { speed: 1.6, gap: 2.1 },
  rush: { speed: 2.2, gap: 1.45 },
};
export type PaceId = keyof typeof PACES;
export type Pace = typeof PACES[PaceId];
// The pace grows by this share over this many seconds.
export const RAMP = { share: 0.4, secs: 150 };
export const speedOf = (pace: Pace, t: number) => pace.speed * (1 + RAMP.share * Math.min(1, t / RAMP.secs));

export interface Parcel { id: number, colour: Colour, leg: LegId, s: number }
export interface Arrival { parcel: Parcel, cage: Cage, right: boolean }
export interface World {
  parcels: Parcel[];
  gates: GateState[];
  // Seconds of belt run since the start.
  t: number;
  // Belt travel since the last parcel, and the travel that brings the next.
  since: number;
  due: number;
  nextId: number;
  last: Colour[];
}
export function makeWorld(): World {
  return { parcels: [], gates: ['straight', 'straight'], t: 0, since: 0, due: 0, nextId: 1, last: [] };
}
export function flip(w: World, g: 0 | 1) {
  w.gates[g] = w.gates[g] === 'turn' ? 'straight' : 'turn';
}

// A colour never comes three times in a row.
function pick(w: World, rand: () => number): Colour {
  const [a, b] = w.last;
  let c = Math.min(2, Math.floor(rand() * 3)) as Colour;
  if (a === c && b === c) c = ((c + 1 + Math.floor(rand() * 2)) % 3) as Colour;
  w.last = [c, a];
  return c;
}

// Moves every parcel and returns those that left a belt end.
export function step(w: World, dt: number, pace: Pace, rand: () => number): Arrival[] {
  const out: Arrival[] = [];
  if (dt <= 0) return out;
  w.t += dt;
  const move = speedOf(pace, w.t) * dt;
  for (const p of w.parcels) {
    p.s += move;
    let line = LEGS[p.leg];
    // The gate decides at the moment the parcel reaches it.
    while (line.gate !== undefined && p.s >= line.total) {
      p.s -= line.total;
      p.leg = NEXT[line.gate][w.gates[line.gate]];
      line = LEGS[p.leg];
    }
    if (line.cage !== undefined && p.s >= line.total) {
      out.push({ parcel: p, cage: line.cage, right: CAGE_COLOUR[line.cage] === p.colour });
    }
  }
  if (out.length) w.parcels = w.parcels.filter(p => !out.some(a => a.parcel === p));
  w.since += move;
  if (w.since >= w.due) {
    w.since = 0;
    // The gap varies a little, so the flow has no beat.
    w.due = pace.speed * pace.gap * (0.85 + 0.3 * rand());
    w.parcels.push({ id: w.nextId++, colour: pick(w, rand), leg: 'feed', s: 0 });
  }
  return out;
}
