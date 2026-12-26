// The freight line in the trench: now and then a long, slow train runs through it, and it never stops. Pure: no three.js here.
import { BOX, TRAINS } from '../../../shared/vehicles/sizes.js';
import type { BodyId } from '../../../shared/vehicles/sizes.js';
import { full, lowerRail, path } from './dims.ts';
import { TRACKS } from './map.ts';

const { cars, gap } = TRAINS.freight, LONG = Object.fromEntries(cars.map(c => [c.body, c.long])) as Record<string, number>;
export const WAY = path(full(TRACKS.freight));
/** The rail tops of the freight line at x. */
export const rail = (x: number) => lowerRail(x) - 0.3;
/** 24 km/h. Trains go slowly here. */
export const SPEED = 6.7;
/** The seconds between two trains, at least and at most. */
const PAUSE = [110, 220], WAGONS = [24, 38];
/** One car: its model, its middle behind the train's front, and its paint, 0 to 1. boxes holds the paint of each container on it. */
export interface Car { body: BodyId; mid: number; long: number; back: boolean; paint: number; boxes: number[] }
/** The train. s is its front along its own way. dir is 1 to the south-east, and -1 to the north-west. wait counts down while none is here. */
export interface Freight { cars: Car[]; long: number; dir: 1 | -1; s: number; wait: number }
/** Where a car stands: its middle, and the unit vector of the way that it faces. */
export interface Place { x: number; y: number; z: number; dx: number; dy: number; dz: number }

export function makeFreight(seed = 23) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = ([a, b]: number[]) => a + (b - a) * next();
  /** Makes up a train: two locomotives, then blocks of wagons of one kind. */
  function makeUp(): Car[] {
    const out: Car[] = [], count = Math.round(between(WAGONS));
    let at = 0;
    const put = (body: BodyId, back = false, boxes: number[] = []) => { const long = LONG[body]; out.push({ body, mid: at + long / 2, long, back, paint: next(), boxes }); at += long + gap; };
    put('dieselLoco');
    put('dieselLoco', true);
    let kind: BodyId = 'wellCar', left = 0;
    for (let i = 0; i < count; i++) {
      if (left-- <= 0) { const r = next(); kind = r < 0.5 ? 'wellCar' : r < 0.8 ? 'hopper' : 'tankCar'; left = 3 + Math.floor(next() * 7); }
      // Most well cars carry two containers. A few carry one or none.
      const load = next();
      put(kind, next() < 0.5, kind === 'wellCar' ? Array.from({ length: load < 0.75 ? 2 : load < 0.94 ? 1 : 0 }, () => next()) : []);
    }
    return out;
  }
  const train: Freight = { cars: [], long: 0, dir: -1, s: 0, wait: 0 };
  function come() {
    train.cars = makeUp();
    const last = train.cars[train.cars.length - 1];
    train.long = last.mid + last.long / 2;
    train.dir = next() < 0.5 ? 1 : -1;
    train.s = 0;
  }
  come();
  // The place opens with a train that comes toward the first view.
  train.dir = 1;
  train.s = 0.35 * WAY.long;
  return {
    train,
    step(dt: number) {
      if (train.wait > 0) { if ((train.wait -= dt) <= 0) come(); return; }
      train.s += SPEED * dt;
      if (train.s - train.long > WAY.long + 5) train.wait = between(PAUSE);
    },
  };
}
/** True while a car is on the line. */
export const onLine = ({ s, wait }: Freight, { mid, long }: Car) => wait <= 0 && s - mid > -long / 2 && s - mid < WAY.long + long / 2;
/** Reads where a car stands, on its two bogies. */
export function place({ s, dir }: Freight, { mid, long }: Car): Place {
  const at = (d: number) => WAY.at(dir > 0 ? d : WAY.long - d), a = at(s - mid + 0.38 * long), b = at(s - mid - 0.38 * long), ya = rail(a.x), yb = rail(b.x), far = Math.hypot(a.x - b.x, ya - yb, a.z - b.z) || 1;
  return { x: (a.x + b.x) / 2, y: (ya + yb) / 2, z: (a.z + b.z) / 2, dx: (a.x - b.x) / far, dy: (ya - yb) / far, dz: (a.z - b.z) / far };
}
/** The height of a container over the rails: the lower one, then the one on it. */
export const stack = (k: number) => BOX.floor + 0.02 + k * (BOX.high + 0.02);
/** The most cars of one kind that the line can show at once. */
export const most = (body: BodyId) => Math.ceil(WAY.long / (LONG[body] + gap)) + 2;
