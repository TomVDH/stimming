// The hall's lanes and parcel paths, with no drawing code.

// Parcels ride from Z0, far in the haze, to Z1, behind the camera.
export const Z0 = -150;
export const Z1 = 34;
// The gap between two parcels on one lane.
export const PITCH = 1.1;
export const SLOTS = Math.floor((Z1 - Z0) / PITCH);
export const LOOP = SLOTS * PITCH;
// The side belt's length, then the drop into the cage.
export const SPUR = 2.1;
export const FALL = 0.9;
export const GATES = 24;
export const GATE_GAP = 6;
// This share of parcels rides to the end, so near belts stay full.
export const THROUGH = 0.55;
export const SPEEDS = { calm: 1.5, busy: 2.8, rush: 5 };

export interface Lane { x: number, y: number, offset: number }

// Nine floor lanes, then four decks on each flank.
export const LANES: Lane[] = [];
const lane = (x: number, y: number) => LANES.push({ x, y, offset: (LANES.length * 0.61) % PITCH });
for (let i = -4; i <= 4; i++) lane(i * 7, 0);
for (const side of [-1, 1]) for (const x of [38, 45]) for (let level = 0; level < 4; level++) lane(side * x, level * 5);

export const gateZ = (k: number) => Z0 + 16 + k * GATE_GAP;
export const gateSide = (k: number) => (k % 2 ? 1 : -1);
// Gates pair up by colour, one on each side.
export const gateColour = (k: number) => Math.floor(k / 2) % 3;

const hash = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
export const parcelColour = (l: number, slot: number) => Math.floor(hash(l, slot, 0.5) * 3);

// Every gate of each colour.
const BY_COLOUR = [0, 1, 2].map(c => Array.from({ length: GATES }, (_, k) => k).filter(k => gateColour(k) === c));

// The gate a parcel takes on one lap; -1 rides to the end.
export function target(l: number, slot: number, lap: number): number {
  if (hash(l, slot, lap + 1) < THROUGH) return -1;
  const own = BY_COLOUR[parcelColour(l, slot)];
  return own[Math.floor(hash(slot, lap, l + 2) * own.length)];
}

export interface Spot { dx: number, dy: number, z: number, shown: boolean }

// Where a parcel is after s metres, offset from its lane.
export function place(s: number, gate: number, out: Spot): Spot {
  const z = Z0 + s;
  out.dx = 0; out.dy = 0; out.z = z; out.shown = true;
  if (gate < 0 || z <= gateZ(gate)) return out;
  const u = z - gateZ(gate), side = gateSide(gate);
  out.z = gateZ(gate);
  if (u <= SPUR) { out.dx = side * u; return out; }
  const f = (u - SPUR) / FALL;
  if (f > 1) { out.shown = false; return out; }
  out.dx = side * (SPUR + 0.5 * f);
  out.dy = -0.62 * f * f;
  return out;
}
