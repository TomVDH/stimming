// The rails of the station's tracks, with the switches: blades, frog, check rails and motor.
import { FAR, GAUGE } from '../dims.ts';
import { RADIUS, ROUTES, SWITCHES } from '../switches.ts';
import type { Route, Switch } from '../switches.ts';
import { poseOn } from '../../../shared/trafficsim.js';
import { box, plate } from './grey.ts';
import { RAIL } from './rails.ts';

// Half the gauge to the middle of a rail, and half a rail's width.
const G = GAUGE / 2, W = 0.035;
// From the blades' tips: the blades' length, the point where the two inner rails cross, and the switch's end.
const BLADE = 6, FROG = Math.sqrt(2 * RADIUS * GAUGE), END = 17.5;
// The gap that a wheel's flange needs, and how far an open blade stands off.
const FLANGE = 0.06, THROW = 0.14;
/** How far to the side the turning rail lies at u. o is its place across the route. */
const turned = (u: number, o: number) => RADIUS - Math.sqrt((RADIUS - o) ** 2 - u ** 2);
type Line = (u: number) => number;

/** One switch, set for the straight track. u runs from the tips, v to the side that turns off. */
function lay({ x, z, dir, side }: Switch, top: number) {
  const strip = (u0: number, u1: number, lo: Line, hi: Line, step = 0.5, y = top) => {
    const n = Math.ceil((u1 - u0) / step), at = (f: Line) => Array.from({ length: n + 1 }, (_, i): [number, number] => { const u = u0 + (u1 - u0) * i / n; return [x + dir * u, z + side * f(u)]; });
    plate('steel', [...at(lo), ...at(hi).reverse()], top - RAIL, y);
  };
  const rail = (u0: number, u1: number, mid: Line) => strip(u0, u1, u => mid(u) - W, u => mid(u) + W);
  const outer: Line = u => turned(u, G), inner: Line = u => turned(u, -G);
  rail(0, END, outer);
  // A blade is ground thin where it meets the rail beside it.
  strip(0, BLADE, () => G - W, u => Math.max(G - W + 0.006, Math.min(G + W, outer(u) - W)));
  // The other blade stands open.
  const open: Line = u => THROW * (1 - u / BLADE);
  strip(0, BLADE, u => open(u) + Math.min(inner(u) + W - 0.006, Math.max(inner(u) - W, W - G)), u => open(u) + inner(u) + W);
  // The frog: both inner rails stop short, and their wings lead past its nose.
  const throat = FROG - 0.8, nose = FROG + 0.1, wing = 2 * W + FLANGE;
  for (const mid of [() => G, inner] as Line[]) { rail(BLADE, throat, mid); rail(nose, END, mid); }
  const flare = (u: number, a: number, b: number) => 0.06 * Math.max(0, 1 - (u - a) / 0.4, 1 - (b - u) / 0.4), past = FROG + 1.4;
  rail(throat, past, u => Math.min(inner(u), G - wing) - flare(u, -9, past));
  rail(throat, past, u => Math.max(G, inner(u) + wing) + flare(u, -9, past));
  // A check rail holds the other wheel while its mate passes the frog.
  const a = FROG - 1.8, b = FROG + 1.5;
  rail(a, b, u => wing - G + flare(u, a, b));
  rail(a, b, u => outer(u) - wing - flare(u, a, b));
  // The motor beside the track, and its rods to the blades.
  const X = (u: number) => x + dir * u, Z = (v: number) => z + side * v, foot = top - RAIL;
  box('steel', X(-0.15), X(0.65), foot, foot + 0.26, Z(-G - 0.5), Z(-G - 0.95));
  for (const u of [0.12, 0.4]) box('steel', X(u - 0.025), X(u + 0.025), foot + 0.05, foot + 0.1, Z(-G - 0.5), Z(G - W));
}
/** Two rails along a route from s0 to s1. */
function run({ way }: Route, s0: number, s1: number, top: number) {
  const p = { x: 0, z: 0, dx: 1, dz: 0 };
  for (const g of way.segs) {
    const a = Math.max(s0, g.s), b = Math.min(s1, g.s + g.long), n = g.r ? Math.ceil((b - a) / 0.5) : 1;
    if (b <= a) continue;
    const edge = (o: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => {
      poseOn(way, Math.min(a + (b - a) * i / n, g.s + g.long - 1e-6), p);
      return [p.x - o * p.dz, p.z + o * p.dx];
    });
    for (const o of [-G, G]) plate('steel', [...edge(o - W), ...edge(o + W).reverse()], top - RAIL, top);
  }
}
/** Lays the rails of the tracks at these depths, their switches and the two routes. */
export function tracks(depths: readonly number[], top: number) {
  // A switch draws its own part of the rail on the side that turns off.
  for (const z of depths) for (const s of [-1, 1]) {
    const cuts = SWITCHES.filter(w => w.z === z && w.side === s).map(w => [w.x, w.x + w.dir * END].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
    let x = -FAR;
    for (const [a, b] of [...cuts, [FAR, FAR]]) { box('steel', x, a, top - RAIL, top, z + s * G - W, z + s * G + W); x = b; }
  }
  for (const w of SWITCHES) lay(w, top);
  const part = RADIUS * Math.asin(END / RADIUS), { cross, siding } = ROUTES;
  run(cross, part, cross.way.long - part, top);
  run(siding, part, siding.way.long, top);
}
