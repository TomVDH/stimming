// What each box is and the route code it follows, with no drawing code.
import { CARRIERS, CHUTE, CHUTES, LOOPS, TURNS, hash, lineOf, parcel, type Parcel } from './flow.ts';
import { LINES, TIER_SLOTS, tierBox, type TierBox } from './tiers.ts';
import { BAY } from './bays.ts';
import { CAGE_OFF, STATIONS, type Station } from './yard.ts';

// --- Kinds ---
// Four cartons, then two mailers. A quarter of a cage holds each one.
export interface Kind { w: number, h: number, d: number, share: number }
export const KINDS: Kind[] = [
  { w: 0.34, h: 0.22, d: 0.27, share: 0.17 },
  { w: 0.44, h: 0.3, d: 0.36, share: 0.27 },
  { w: 0.48, h: 0.4, d: 0.47, share: 0.18 },
  { w: 0.48, h: 0.15, d: 0.4, share: 0.14 },
  { w: 0.44, h: 0.11, d: 0.34, share: 0.14 },
  { w: 0.38, h: 0.09, d: 0.29, share: 0.1 },
];
export const CARTONS = 4;
// The kind of a box, and a seed for its card, its label and its turn.
export function boxOf(l: number, c: number, turn: number): { kind: number, seed: number } {
  let left = hash(c + 3, l + 17, turn + 29), kind = 0;
  while (kind < KINDS.length - 1 && left >= KINDS[kind].share) left -= KINDS[kind++].share;
  return { kind, seed: hash(c, l + 11, turn) };
}
// The small turn of a box on its belt.
export const skew = (seed: number) => seed * 0.5 - 0.25;

// --- Route codes ---
// K33-07: zone K, van bay 33, chute 7 of that bay. All codes are made up.
// A zone is eight bays in a row, with two inks. Its boxes wear both.
export const ZONES = [
  { letter: 'B', inks: [0xd8302a, 0xf4f4f0] }, { letter: 'F', inks: [0xf5780f, 0x1f6fd0] },
  { letter: 'H', inks: [0xf6c915, 0x1b1c20] }, { letter: 'K', inks: [0x1f9a4a, 0xf6c915] },
  { letter: 'M', inks: [0x17a39c, 0xf4f4f0] }, { letter: 'R', inks: [0x1f6fd0, 0xf6c915] },
  { letter: 'T', inks: [0x7a3fc0, 0xf5780f] }, { letter: 'W', inks: [0xee5aa0, 0x7a3fc0] },
];
const PER_ZONE = 8;
// Line haul is white and red. A dock door has no band.
export const HAUL_BAND = ZONES.length, NO_BAND = ZONES.length + 1;
export const HAUL_INKS = [0xf4f4f0, 0xd8302a];
// Each upper tier goes to one far hub, with its own inks: three left, three right.
export const HUB_BAND = NO_BAND + 1;
export const HUBS = [
  { letter: 'N', inks: [0xf6c915, 0xd8302a] }, { letter: 'N', inks: [0xee5aa0, 0xf4f4f0] }, { letter: 'N', inks: [0x17a39c, 0xf5780f] },
  { letter: 'S', inks: [0x1f6fd0, 0xf4f4f0] }, { letter: 'S', inks: [0xf5780f, 0xf6c915] }, { letter: 'S', inks: [0x7a3fc0, 0xf4f4f0] },
];
// One number holds the letter and the two pairs of digits. Zero is no code.
const pack = (letter: string, two: number, last: number) => (letter.charCodeAt(0) - 65) * 10000 + two * 100 + last;
export function read(code: number): string {
  if (!code) return '---';
  const two = String(Math.floor(code / 100) % 100).padStart(2, '0'), last = code % 100;
  return String.fromCharCode(65 + Math.floor(code / 10000)) + two + (last ? `-${String(last).padStart(2, '0')}` : '');
}
export interface Route { code: number, band: number }
export const NO_ROUTE: Route = { code: 0, band: NO_BAND };
const zoneOf = (bay: number) => Math.floor(bay / PER_ZONE);
export const bayRoute = (bay: number): Route => ({ code: pack(ZONES[zoneOf(bay)].letter, bay + 1, 0), band: zoneOf(bay) });
// N02: the second tier on the left. The last pair on a box is its tower.
export const tierRoute = (line: number, tier: number, tower = 0): Route => {
  const hub = LINES.slice(0, line).reduce((sum, n) => sum + n.tiers, 0) + tier;
  return { code: pack(HUBS[hub].letter, tier + 1, tower), band: HUB_BAND + hub };
};
export const tierBoxRoute = (b: TierBox) => tierRoute(b.line, b.tier, LINES[b.line].towers.indexOf(b.tower) + 1);
// F03-17: a giant box of zone F on giant belt 317.
export const giantRoute = (zone: number, line: number): Route => ({ code: pack(ZONES[zone].letter, 1 + Math.floor(line / 100), line % 100), band: zone });
// L01 to L12 on the left, R01 to R12 on the right.
export const deckRoute = (side: number, deck: number): Route => ({ code: pack(side < 0 ? 'L' : 'R', deck + 1, 0), band: NO_BAND });
export const dockRoute = (door: number): Route => ({ code: pack('D', door + 1, 0), band: NO_BAND });

// The route of each chute, by loop and chute. A chute with no box has none.
export const ROUTES: Route[][] = CHUTES.map((list, l) => {
  let haul = 0;
  return list.map(c => c.drop ? { code: pack('X', l + 1, ++haul), band: HAUL_BAND } : NO_ROUTE);
});
// The chutes of a bay count from the near end of the hall.
for (let bay = 0; bay < BAY.count; bay++) {
  STATIONS.filter(s => s.bay === bay).sort((a, b) => b.z - a.z || a.x - b.x)
    .forEach((s, i) => { ROUTES[s.l][s.k] = { code: bayRoute(bay).code + i + 1, band: zoneOf(bay) }; });
}
export const routeOf = (p: Parcel): Route => p.chute < 0 ? NO_ROUTE : ROUTES[p.l][p.chute];

// --- The pile in a cage ---
// Four columns; a box goes on the lowest one.
export const PILE = { floor: 0.225, half: 0.5, top: 1.75 };
export interface Slot { x: number, y: number, z: number, kind: number, seed: number }
// Where each box of a full cage rests: metres from the cage's middle, the chute at minus x.
export function pile(s: Station): Slot[] {
  const tops = [PILE.floor, PILE.floor, PILE.floor, PILE.floor], slots: Slot[] = [];
  for (let j = 0; j < s.n * s.m; j++) {
    const id = s.boxes[j % s.n], { kind, seed } = boxOf(s.l, Math.floor(id / TURNS), id % TURNS), k = KINDS[kind];
    const q = tops.indexOf(Math.min(...tops)), room = (side: number, r: number) => (r - 0.5) * Math.max(0, PILE.half - 0.01 - side);
    slots.push({
      x: (q & 1 ? 0.25 : -0.25) + room(k.w, hash(s.k, j, s.l + 31)), y: tops[q] + k.h / 2,
      z: (q & 2 ? 0.25 : -0.25) + room(k.d, hash(j, s.k, s.l + 7)), kind, seed,
    });
    tops[q] += k.h;
  }
  return slots;
}
// Where a box is, g of the way from the chute's foot to its slot.
export function fall(slot: Slot, g: number) {
  const ease = 1 - (1 - g) * (1 - g), from = CHUTE.low + KINDS[slot.kind].h / 2;
  return { x: -CAGE_OFF + (slot.x + CAGE_OFF) * ease, y: from + (slot.y - from) * g * g, z: slot.z * ease };
}

// A box for the load of a trailer: one that this door really sends.
export function loadOf(door: number, i: number) {
  const l = lineOf(door), line = l - LOOPS.length;
  for (let n = i * 7 + door; line >= 0; n++) {
    const slot = n * 31 % TIER_SLOTS, b = tierBox(line, slot);
    if (b) return { ...boxOf(l, slot, 0), ...tierBoxRoute(b) };
  }
  for (let n = i * 7 + door; ; n++) {
    const c = n * 31 % CARRIERS, turn = n % TURNS, p = parcel(l, c, turn);
    if (p.chute >= 0) return { ...boxOf(l, c, turn), ...routeOf(p) };
  }
}
