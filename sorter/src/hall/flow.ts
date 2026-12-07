// The hall's layout and parcel paths, with no drawing code.
// parcels.ts runs the same paths in its vertex shader.

// Lanes run from Z0, far in the haze, to Z1, behind the camera.
export const Z0 = -330;
export const Z1 = 44;
// The gap between two parcels on one lane.
export const PITCH = 1.1;
export const SLOTS = Math.floor((Z1 - Z0) / PITCH);
export const LOOP = SLOTS * PITCH;
// The side belt's length, then the drop into the cage.
export const SPUR = 2.1;
export const FALL = 0.9;
export const GATES = 46;
export const GATE_GAP = 7;
// This share of parcels rides to the end, so near belts stay full.
export const THROUGH = 0.55;
export const SPEEDS = { calm: 1.5, busy: 2.8, rush: 5 };
// The top of a floor belt.
export const BELT = 0.9;

// The mezzanine levels of the side blocks.
export const LEVELS = [0, 7, 14, 21];
export const FLOOR_X = [12.5, 19.5];
export const BLOCK_X = [32, 39, 46, 62, 69];

export interface Lane { x: number, y: number }
// Ground lanes of the atrium drop into pits.
export const isPit = (l: Lane) => l.y === 0 && Math.abs(l.x) < 25;
// Belt metres a box takes to sink out of sight, and its drop per metre.
export const SINK = 12;
export const SINK_RATE = 0.28;

// Four floor lanes, then five lanes a side on four levels.
export const LANES: Lane[] = [];
for (const side of [-1, 1]) {
  for (const x of FLOOR_X) LANES.push({ x: side * x, y: 0 });
  for (const x of BLOCK_X) for (const y of LEVELS) LANES.push({ x: side * x, y });
}

// The overhead loop sorter: two straights and two half circles.
export const TRACK = { r: 9, near: -6, far: -300, y: 11 };
export const TRACK_STRAIGHT = TRACK.near - TRACK.far;
export const TRACK_LEN = 2 * (TRACK_STRAIGHT + Math.PI * TRACK.r);

// Spiral chutes carry parcels down between the atrium and blocks.
export const SPIRAL = { r: 2.4, top: 21.9, low: 0.9, turns: 4.5 };
export const SPIRAL_LEN = SPIRAL.turns * Math.hypot(2 * Math.PI * SPIRAL.r, (SPIRAL.top - SPIRAL.low) / SPIRAL.turns);
export const SPIRALS = [-18, -80, -142, -204, -266].flatMap(z => [-26, 26].map(x => ({ x, z })));

// Bridges cross the whole hall, high over the atrium.
export const BRIDGE = { y: 17.5, half: 66, z: [-58, -150, -242] };

export const gateZ = (k: number) => Z0 + 18 + k * GATE_GAP;
export const gateSide = (k: number) => (k % 2 ? 1 : -1);
// Six solid inks, then six two-ink combinations.
export const COLOURS = 12;
// Gates pair up by colour, one on each side.
export const gateColour = (k: number) => Math.floor(k / 2) % COLOURS;

export const hash = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
export const parcelColour = (l: number, slot: number) => Math.floor(hash(l, slot, 0.5) * COLOURS);

// Every gate of each colour.
const BY_COLOUR = Array.from({ length: COLOURS }, (_, c) => c).map(c => Array.from({ length: GATES }, (_, k) => k).filter(k => gateColour(k) === c));

// The gate a parcel takes; -1 rides to the end.
export function target(l: number, slot: number): number {
  if (hash(l, slot, 1) < THROUGH) return -1;
  const own = BY_COLOUR[parcelColour(l, slot)];
  return own[Math.floor(hash(slot, 7, l + 2) * own.length)];
}
// The distance along its lane after run metres of belt.
export const distance = (run: number, slot: number) => (((run + slot * PITCH) % LOOP) + LOOP) % LOOP;

export interface Spot { dx: number, dy: number, z: number, shown: boolean }

// Where a parcel is after d metres, offset from its lane.
export function place(d: number, gate: number, out: Spot, pit = false): Spot {
  const z = Z0 + d;
  out.dx = 0; out.dy = 0; out.z = z; out.shown = true;
  if (gate < 0 || z <= gateZ(gate)) return out;
  const u = z - gateZ(gate), side = gateSide(gate);
  out.z = gateZ(gate);
  if (u <= SPUR) { out.dx = side * u; return out; }
  const f = (u - SPUR) / FALL, c = Math.min(1, f);
  out.dx = side * (SPUR + 0.5 * c);
  out.dy = -0.62 * c * c;
  if (f > 1) sink(out, u - SPUR - FALL, pit);
  return out;
}
// How far ahead of a gate its arm closes.
const REACH = 1.2;
// True while a parcel for gate k is about to arrive.
export function armWanted(run: number, targets: ArrayLike<number>, k: number): boolean {
  const from = gateZ(k) - Z0 - REACH;
  // The first slot at or past the start of the reach.
  const first = Math.ceil((from - distance(run, 0)) / PITCH);
  for (let n = first; n < first + 2; n++) {
    const slot = ((n % SLOTS) + SLOTS) % SLOTS;
    if (targets[slot] === k && distance(run, slot) <= from + REACH) return true;
  }
  return false;
}

// The main bus: eight belts side by side down the middle.
export const BUS = { y: 1.7, pitch: 1.18, lanes: 8, edge: 4.9, diag: 4, branch: 2.6, gap: 16, stations: 21 };
export const busX = (j: number) => (j - (BUS.lanes - 1) / 2) * BUS.pitch;
export const stationZ = (s: number) => 4 - s * BUS.gap;
export const stationColour = (s: number) => s % COLOURS;
// This share of bus parcels rides on to the next hall.
const BUS_THROUGH = 0.3;

// The station a bus parcel leaves at; -1 rides to the end.
export function busTarget(j: number, slot: number): number {
  if (hash(j, slot, 21) < BUS_THROUGH) return -1;
  const c = parcelColour(j + 60, slot);
  const own: number[] = [];
  for (let s = c; s < BUS.stations; s += COLOURS) own.push(s);
  return own[Math.floor(hash(slot, 11, j) * own.length)];
}
// Where a bus parcel is: across the bus, down the branch, into the cage.
// Past the drop, a box sinks into a pit or leaves the scene.
function sink(out: Spot, past: number, pit: boolean) {
  if (!pit || past > SINK) { out.shown = false; return; }
  out.dy -= past * SINK_RATE;
}
export function busPlace(d: number, station: number, j: number, out: Spot & { x: number }) {
  const z = Z0 + d, x0 = busX(j);
  out.x = x0; out.dy = 0; out.z = z; out.shown = true;
  if (station < 0 || z <= stationZ(station)) return out;
  const u = z - stationZ(station), side = Math.sign(x0);
  if (u <= BUS.diag) { out.x = x0 + (side * BUS.edge - x0) * (u / BUS.diag); return out; }
  const v = u - BUS.diag;
  out.z = stationZ(station) + BUS.diag;
  out.x = side * (BUS.edge + Math.min(v, BUS.branch));
  out.dy = -(BUS.y - BELT) * Math.min(1, v / BUS.branch);
  const f = (v - BUS.branch) / FALL;
  if (f <= 0) return out;
  const c = Math.min(1, f);
  out.x += side * 0.5 * c;
  out.dy -= 0.5 * c * c;
  if (f > 1) sink(out, v - BUS.branch - FALL, true);
  return out;
}

// A bus parcel for a near station, 30 to 60 m short of it.
export function rideAhead(run: number, rand: () => number): { j: number, slot: number } {
  const first = Math.floor(rand() * 9), start = Math.floor(rand() * BUS.lanes * SLOTS);
  // Stations one to nine; another one serves if this one has no box.
  for (let k = 0; k < 9; k++) {
    const station = 1 + ((first + k) % 9);
    for (let n = 0; n < BUS.lanes * SLOTS; n++) {
      const i = (start + n) % (BUS.lanes * SLOTS), j = i % BUS.lanes, slot = Math.floor(i / BUS.lanes);
      if (busTarget(j, slot) !== station) continue;
      const to = stationZ(station) - Z0 - distance(run, slot);
      if (to > 30 && to < 60) return { j, slot };
    }
  }
  return { j: 0, slot: 0 };
}
