// The garage on the page. The kit reads its sizes and its light from here.
// Each garage folder calls the setters before any kit part loads.
import type { initPage, SettingRow } from '../../shared/stim.js';
import type { N } from './gpu.ts';

/** The numbers of a garage. No three.js here. */
export interface Site {
  id: 'tower' | 'shaft' | 'silo' | 'screw' | 'barge' | 'paternoster' | 'carousel' | 'library' | 'field' | 'stacker' | 'pencil' | 'sky';
  // The stage's name for a screen reader.
  label: string;
  // The pallets, and the cars with the ones that wait outside.
  pallets: number;
  cars: number;
  // The cars behind each door's next car in a rush hour.
  line?: number;
  // Each door: its wall, its middle, the side of its in lane, and its street's turn about y.
  // The first three are street places, before the turn. At turn 0 a door looks along -x.
  // Doors with the same turn share one street.
  // through: cars only leave here, or only come in here, straight on and with no turntable.
  doors: { wall: number; z: number; way: number; turn: number; through?: 'out' | 'in' }[];
  // The wall to the turntable's centre, and the pallet's centre to the turntable's.
  apron: number;
  reach: number;
  // The barrier of each door, or -1 for none. Doors with the same number share one.
  gate: number[];
  // The beacon's place across the door, from the first door's middle.
  beacon: number;
  // The moon's shadow box, in metres.
  sun: { left: number; right: number; bottom: number; top: number; near?: number; far: number };
  // The camera's start, and how far it turns to each side in degrees.
  view: { az: number; dist: number; y: number; lx: number; ly: number; fov: number; fit: number };
  swing: number;
  // What the camera adds to its view in a rush hour, so the lines show. az: a turn, for lines at the back.
  wide?: { dist?: number; lx?: number; ly?: number; fit?: number; fov?: number; az?: number };
}
/** The shader side of a garage. Each takes a place in world metres. */
export interface Look {
  // 1 where the car lamps and the mirrors are indoors, and the lamps' level there.
  inside: (p: N) => N;
  level: (p: N) => N;
  // 1 where the street lamps reach.
  outside: (p: N) => N;
  // A floor that tilts: its angle about z in radians, for a car at this x.
  lean?: (x: N) => N;
  // The haze: its light at p for a ray d, and the boxes that hold it.
  air: { light: (p: N, d: N, lit: { lamp: N; street: (p: N, d: N) => N }) => N; street: Box; rooms: Box[] };
}
export type Page = ReturnType<typeof initPage>;
export type V3 = [number, number, number];
/** A box of air. round: an upright cylinder about the y axis, as wide as the box. open: its haze glows, but hides nothing. */
export interface Box { lo: V3; hi: V3; round?: boolean; open?: boolean }

/** The parts of a garage that the loop and the bar call. */
export interface Garage {
  // A new garage from a seed, with cars on a share of its pallets, 0 to 1.
  fill(seed: number, share?: number): void;
  // Asks for the car on pallet p. An empty pallet takes the next car in.
  fetch(p: number): void;
  // A random pallet with a car, or an empty one when no car is there.
  anyCar(): number;
  // Moves the machine on. Returns false when nothing moves.
  step(dt: number, onArrive: (c: number) => void): boolean;
  // Rush hour: a line of cars at every way in. rush.ts gives one to each garage without its own.
  rush?: { start(): void; on(): boolean };
  // Slow TV's own fetches. Returns true while they run.
  auto(dt: number, on: boolean): boolean;
  // Puts every pallet, parked car and machine part in place.
  place(): void;
  // The height of a floating deck over the street, for a car at this x.
  rise?(x: number): number;
  // Moves what never rests while someone may look, such as water. Returns false when it stands still.
  drift?(dt: number, on: boolean): boolean;
  // Fades the lamps and the cutaway. Returns true while one changes.
  glow(dt: number, now: number): boolean;
  // Wakes the lamps near pallet p, or those that a turn of the camera passes.
  touch(now: number, p: number): boolean;
  pass(now: number, az: number): void;
  // The time when the next woken lamp goes off, or Infinity.
  due(): number;
  rows: SettingRow[];
  // Takes the stored values of a shared module's rows.
  restore?(ui: Page): void;
}

/** The cars behind each door's next car in a rush hour. The Tower has one more. */
export const LINE = 3;

export let site: Site;
export let look: Look;
export let garage: Garage;
export const setSite = (s: Site) => { site = s; };
export const setLook = (l: Look) => { look = l; };
export const setGarage = (g: Garage) => { garage = g; };
