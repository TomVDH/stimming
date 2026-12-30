// The sizes of the shared vehicles, in metres. No three.js here, so a traffic sim can read them.
// x runs along a vehicle, y is height over the road or the rails, z is across it.

/** The three.js models, by name. index.ts builds them. */
export type BodyId = 'cityBike' | 'farBike' | 'cityBus' | 'bendyFront' | 'bendyRear' | 'tramCab' | 'tramHung' | 'tramMid' | 'tramFold' | 'trainCab' | 'trainMid' | 'icLoco' | 'icCoach' | 'hstCab' | 'hstMid' | 'hstPower' | 'doubleCab' | 'doubleMid' | 'subCab' | 'subMid' | 'metroCab' | 'metroMid' | 'firstMetroCar' | 'shunter' | 'coach' | 'coachFront' | 'coachRear' | 'rapidFront' | 'rapidRear' | 'trolleyPoles' | 'dieselLoco' | 'wellCar' | 'container' | 'hopper' | 'tankCar' | 'redPower' | 'redEnd' | 'redMid' | 'blueCab' | 'blueMid' | 'blueTwin' | 'bluePower' | 'ferry' | 'commuterCab' | 'commuterCoach' | 'commuterLoco' | 'lightCab' | 'lightMate' | 'corridorLoco' | 'corridorCoach' | 'corridorCab';
export type CarKind = 'sedan' | 'hatch' | 'van' | 'pickup' | 'clown' | 'covered' | 'small' | 'estate' | 'suv' | 'evhatch' | 'evsedan' | 'compact';
export type BusKind = 'bus' | 'bendy' | 'trolley' | 'trolleyBendy' | 'rapid';
/** The colours of a tram, a bus or a subway train. flemish is white, black and yellow; brussels is silver, gold and copper.
 * dutch is for the one-floor train: white, with a blue window band and yellow doors.
 * rotterdam is for the tram, the buses and the subway train: silver, with a red stripe and its own front. */
export type Livery = 'flemish' | 'brussels' | 'dutch' | 'rotterdam';
export type TrainKind = 'tram' | 'train' | 'ic' | 'hst' | 'double' | 'subway' | 'metro' | 'firstMetro' | 'shunter' | 'freight' | 'hstRed' | 'hstBlue' | 'commuter' | 'lightTrain' | 'corridor';

/** Each car: length, width, height, wheelbase and wheel radius. */
export const CAR: Record<CarKind, { L: number; W: number; H: number; wb: number; r: number }> = {
  sedan: { L: 4.7, W: 1.82, H: 1.45, wb: 2.8, r: 0.33 },
  hatch: { L: 4.1, W: 1.76, H: 1.48, wb: 2.55, r: 0.31 },
  van: { L: 4.9, W: 1.95, H: 1.96, wb: 3, r: 0.34 },
  pickup: { L: 5.4, W: 1.94, H: 1.84, wb: 3.3, r: 0.39 },
  clown: { L: 5.68, W: 2, H: 1.8, wb: 3.6, r: 0.42 },
  covered: { L: 5.4, W: 1.94, H: 1.84, wb: 3.3, r: 0.39 },
  small: { L: 3.6, W: 1.64, H: 1.56, wb: 2.3, r: 0.28 },
  estate: { L: 4.7, W: 1.82, H: 1.48, wb: 2.8, r: 0.33 },
  suv: { L: 4.6, W: 1.9, H: 1.72, wb: 2.75, r: 0.37 },
  evhatch: { L: 4.2, W: 1.8, H: 1.55, wb: 2.77, r: 0.34 },
  evsedan: { L: 4.75, W: 1.86, H: 1.43, wb: 2.95, r: 0.34 },
  compact: { L: 4.48, W: 1.7, H: 1.395, wb: 2.62, r: 0.298 },
};

/** The rare car: the close-up compact sedan.
 * It has far more triangles than all other cars.
 * So a page has one only.
 * odds is the chance for one page: 1 is every page. */
export const RARE: { kind: CarKind; odds: number } = { kind: 'compact', odds: 1 };
let page: CarKind | null | undefined;
/** Rolls the dice: the rare kind, or null. The address with ?rare always wins. Without a roll of its own, a page gets one answer, however often it asks. */
export const rareCar = (roll?: number, search = globalThis.location?.search ?? ''): CarKind | null => {
  const dice = (r: number) => (r < RARE.odds || new URLSearchParams(search).has('rare') ? RARE.kind : null);
  if (roll !== undefined) return dice(roll);
  if (page === undefined) page = dice(Math.random());
  return page;
};

/** The street paints of the cars: one list for every toy.
 * share is the count of cars in 100 with the paint.
 * The rare car's green is not here.
 * Only that car has it. */
export const CAR_PAINTS: { id: string; label: string; hex: number; share: number }[] = [
  { id: 'white', label: 'White', hex: 0xcfcdc6, share: 16 }, { id: 'silver', label: 'Silver', hex: 0x9da1a3, share: 14 },
  { id: 'grey', label: 'Grey', hex: 0x5a5f64, share: 13 }, { id: 'black', label: 'Black', hex: 0x24272b, share: 13 },
  { id: 'graphite', label: 'Graphite', hex: 0x3b3f45, share: 5 },
  { id: 'darkblue', label: 'Dark blue', hex: 0x2b4562, share: 6 }, { id: 'bluegrey', label: 'Blue grey', hex: 0x53708a, share: 4 },
  { id: 'blue', label: 'Blue', hex: 0x2c5a96, share: 3 }, { id: 'lightblue', label: 'Light blue', hex: 0x8eafc6, share: 2 },
  { id: 'darkred', label: 'Dark red', hex: 0x7c2a26, share: 5 }, { id: 'red', label: 'Red', hex: 0xa6241f, share: 4 },
  { id: 'darkgreen', label: 'Dark green', hex: 0x3d5446, share: 3 }, { id: 'teal', label: 'Teal', hex: 0x2e6866, share: 2 },
  { id: 'beige', label: 'Beige', hex: 0xa8946f, share: 3 }, { id: 'champagne', label: 'Champagne', hex: 0xc4b8a0, share: 2 },
  { id: 'brown', label: 'Brown', hex: 0x5a3f30, share: 2 }, { id: 'orange', label: 'Orange', hex: 0xbf5f26, share: 1 },
  { id: 'yellow', label: 'Yellow', hex: 0xcfae38, share: 1 }, { id: 'aubergine', label: 'Aubergine', hex: 0x4b2f47, share: 1 },
];
const ALL_PAINTS = CAR_PAINTS.reduce((sum, p) => sum + p.share, 0);
/** The place in CAR_PAINTS for a number from 0 to 1.
 * A common paint takes more of that range. */
export const carPaint = (at: number): number => {
  let left = Math.min(Math.max(at, 0), 0.999999) * ALL_PAINTS;
  return CAR_PAINTS.findIndex(p => (left -= p.share) < 0);
};

/** The buses. front is the front bumper from the middle of the first two axles, axle half their distance.
 * All else counts back from the front bumper: the bendy bus's joint and last axle, and the middle of each door.
 * fold is half the length of the bellows. track is the width between the wheels. floor is the floor's height. */
export const BUS = { front: 5.65, axle: 2.95, joint: 10.25, last: 14.6, fold: 0.7, track: 2.3, floor: 0.33, long: { bus: 12, bendy: 18 }, doors: { bus: [1.35, 5.85, 10], bendy: [1.35, 5.85, 12.5, 16] } };

/** The North American buses: the trolleybus (solo), and the two bendy ones. first is the front axle of all three.
 * All numbers count back from the front bumper, as in BUS. pole there is the foot of the trolley poles.
 * COACH.pole holds the poles: their length, half the space between them, their foot's height, and the wire's height over the road. */
export const COACH = {
  wide: 2.59, floor: 0.38, track: 2.18, fold: 0.6, first: 2.45, pole: { long: 6.2, apart: 0.3, pivot: 3.45, wire: 5.5 },
  solo: { long: 12.5, second: 9.75, pole: 8.2, doors: [1.24, 7.95] },
  bendy: { long: 18.5, second: 8.25, joint: 10.3, last: 15.7, pole: 12.1, doors: [1.24, 6.5, 13.95] },
};

/** The bicycle: its length, its front tyre from its x 0, and its handlebar's width. */
export const BIKE = { long: 1.8, front: 0.9, wide: 0.57 };

/** The length of each road vehicle. */
export const LONG: Record<CarKind | BusKind, number> = { sedan: CAR.sedan.L, hatch: CAR.hatch.L, van: CAR.van.L, pickup: CAR.pickup.L, clown: CAR.clown.L, covered: CAR.covered.L, small: CAR.small.L, estate: CAR.estate.L, suv: CAR.suv.L, evhatch: CAR.evhatch.L, evsedan: CAR.evsedan.L, compact: CAR.compact.L, ...BUS.long, trolley: COACH.solo.long, trolleyBendy: COACH.bendy.long, rapid: COACH.bendy.long };

/** The rails' gauge. */
export const GAUGE = 1.435;
/** One body of a train: its model, its length, and its doors from its middle. back: it faces the rear.
 * bogies: the middles of its two bogies, along it from its middle. A toy puts the body on these two points of the track.
 * A bogie past the body's end lies in the joint: the next body shares it. */
export interface Unit { body: BodyId; long: number; doors: number[]; back?: boolean; bogies?: readonly [number, number] }
/** A kind of train. A new kind is one more list of bodies.
 * The list is the usual make-up. The toy places each body, so a coach can leave one train and join the next. */
export interface TrainSize {
  label: string;
  /** The bodies from front to rear. */
  cars: Unit[];
  /** The space between two bodies. */
  gap: number;
  /** The floor by the doors, over the rails. */
  floor: number;
  /** The overhead wire that the model is made for, over the rails. 0: no wire. */
  wire: number;
  /** The driver's place in the first body: along it, then the height of the feet over the rails. */
  driver?: readonly [x: number, y: number];
  /** The first body's bogie, along it from its middle, when the bodies hang between bogies. */
  bogie?: number;
}
const HST_DOORS = [-10.9, 10.9], hstCar = (body: BodyId): Unit => ({ body, long: 24.25, doors: HST_DOORS });
const SUB_DOORS = [-6.45, -2.15, 2.15, 6.45], METRO_DOORS = [4.4, 0, -4.4], COMMUTER_DOORS = [-4.9, 4.9], LIGHT_DOORS = [5.7, -0.5, -6.7];
// The red HST. Published: 22.15 m for a power car, 21.845 m for the first and last trailer, 18.7 m for the six others.
// Those lengths count to the middle of each joint, so each body here is one gap shorter.
// Estimates: the power car's bogies, the end trailer's own bogie, the doors, the floor.
const RED_POWER: Unit = { body: 'redPower', long: 21.9, doors: [], bogies: [5.95, -8.05] };
const RED_END: Unit = { body: 'redEnd', long: 21.345, doors: [7.77], bogies: [7.7775, -10.9225] };
const RED_MID: Unit = { body: 'redMid', long: 18.2, doors: [7.85], bogies: [9.35, -9.35] };
// The blue HST. Published: 26.035 m for an end car and 24.775 m for the others, with the couplings; bogies 17.375 m apart.
// Those lengths count to the middle of each joint. Estimates, from a side drawing: the doors, and the cars with two.
const BLUE_CAB: Unit = { body: 'blueCab', long: 25.785, doors: [4.5], bogies: [7.9325, -9.4425] };
const blueCar = (body: BodyId, back: boolean): Unit => ({ body, long: 24.275, doors: body === 'blueMid' ? [11.2] : [11.2, -11.2], bogies: [8.6875, -8.6875], back });
/** Eight cars from a nose to the train's middle. The second and the fifth have a pantograph. */
const blueHalf = (back: boolean): Unit[] => [{ ...BLUE_CAB, back }, ...(['bluePower', 'blueMid', 'blueMid', 'bluePower', 'blueMid', 'blueMid', 'blueTwin'] as const).map(body => blueCar(body, back))];
const FIRST: Unit = { body: 'firstMetroCar', long: 12.3, doors: [0.5, -3.1], bogies: [3.8, -3.8] };
export const TRAINS: Record<TrainKind, TrainSize> = {
  // The tram's second and fourth parts hang between the others.
  tram: {
    label: 'Tram', gap: 0.5, floor: 0.35, wire: 5.5, driver: [2.42, 0.2], bogie: -1.72,
    cars: [{ body: 'tramCab', long: 6.7, doors: [0.72] }, { body: 'tramHung', long: 6.5, doors: [-1.6, 1.6] }, { body: 'tramMid', long: 3.6, doors: [] }, { body: 'tramHung', long: 6.5, doors: [-1.6, 1.6] }, { body: 'tramCab', long: 6.7, doors: [-0.72], back: true }],
  },
  train: {
    label: 'IR', gap: 0.5, floor: 0.78, wire: 5.31, driver: [10.35, 0.86],
    cars: [{ body: 'trainCab', long: 25, doors: [-7, 7] }, { body: 'trainMid', long: 25, doors: [-7, 7] }, { body: 'trainCab', long: 25, doors: [-7, 7], back: true }],
  },
  // The coach's two ends are the same. A toy can add coaches.
  ic: {
    label: 'IC, a locomotive and two coaches', gap: 0.5, floor: 1.22, wire: 5.31, driver: [7.25, 1.08],
    cars: [{ body: 'icLoco', long: 18.6, doors: [] }, { body: 'icCoach', long: 26.4, doors: [-11.9, 11.9] }, { body: 'icCoach', long: 26.4, doors: [-11.9, 11.9], back: true }],
  },
  // The second car from each end has a pantograph.
  hst: {
    label: 'HST, eight cars', gap: 0.5, floor: 1.2, wire: 5.31, driver: [7.95, 0.92],
    cars: [{ body: 'hstCab', long: 25.5, doors: [-11.55] }, hstCar('hstPower'), ...Array.from({ length: 4 }, () => hstCar('hstMid')), { ...hstCar('hstPower'), back: true }, { body: 'hstCab', long: 25.5, doors: [-11.55], back: true }],
  },
  // A power car at each end has no seats. The eight trailers hang between shared bogies, 18.7 m apart.
  // Put each body on the two points of its bogies: a point inside a trailer makes the joints open in a bend.
  hstRed: {
    label: 'HST to Paris, red, ten cars', gap: 0.5, floor: 1.1, wire: 5.31, driver: [7.39, 1.28],
    cars: [RED_POWER, RED_END, ...Array.from({ length: 3 }, () => RED_MID), ...Array.from({ length: 3 }, () => ({ ...RED_MID, back: true })), { ...RED_END, back: true }, { ...RED_POWER, back: true }],
  },
  // Two halves of eight cars, back to back.
  hstBlue: {
    label: 'HST to London, blue, sixteen cars', gap: 0.5, floor: 1.24, wire: 5.31, driver: [8.7, 1.3],
    cars: [...blueHalf(false), ...blueHalf(true).reverse()],
  },
  // floor is the floor by the doors. The two floors lie at 0.42 and 2.5 m.
  double: {
    label: 'IR with two floors', gap: 0.5, floor: 0.78, wire: 5.31, driver: [10.3, 0.86],
    cars: [{ body: 'doubleCab', long: 25, doors: [-7, 7] }, { body: 'doubleMid', long: 25, doors: [-7, 7] }, { body: 'doubleCab', long: 25, doors: [-7, 7], back: true }],
  },
  subway: {
    label: 'Subway train', gap: 0.5, floor: 1.05, wire: 0,
    cars: [{ body: 'subCab', long: 17.2, doors: SUB_DOORS }, { body: 'subMid', long: 17.2, doors: SUB_DOORS }, { body: 'subCab', long: 17.2, doors: SUB_DOORS, back: true }],
  },
  // No driver: people sit behind the front window. The cars are open to each other.
  metro: {
    label: 'Driverless metro, four cars', gap: 0.42, floor: 0.8, wire: 0,
    cars: [{ body: 'metroCab', long: 16.6, doors: [3.3, -0.8, -4.9] }, { body: 'metroMid', long: 16.6, doors: METRO_DOORS }, { body: 'metroMid', long: 16.6, doors: METRO_DOORS, back: true }, { body: 'metroCab', long: 16.6, doors: [3.3, -0.8, -4.9], back: true }],
  },
  // The first cars of that metro, of 1985.
  // Two cars couple back to back as a pair.
  // Published: 12.7 m a car, with its couplers.
  // Estimates: the doors and the bogies.
  firstMetro: {
    label: 'Driverless metro of 1985, four cars', gap: 0.4, floor: 0.8, wire: 0,
    cars: [FIRST, { ...FIRST, back: true }, FIRST, { ...FIRST, back: true }],
  },
  // Two cars back to back make a pair.
  // A rush hour train is two pairs.
  // Published: 19.05 m a car with its couplers, and bogies 12.61 m apart.
  // Estimates from photographs: the doors and the floor.
  // Only the first car of a pair has a pantograph.
  lightTrain: {
    label: 'Driverless light train, two cars', gap: 0.45, floor: 1.2, wire: 4.5,
    cars: [{ body: 'lightCab', long: 18.6, doors: LIGHT_DOORS, bogies: [6.305, -6.305] }, { body: 'lightMate', long: 18.6, doors: LIGHT_DOORS, bogies: [6.305, -6.305], back: true }],
  },
  // A locomotive, four coaches, and a coach with a cab.
  // It runs both ways and never turns round.
  // Published: 25.908 m a coach and 21.793 m the locomotive, with the couplers.
  // Published: bogies 18.136 m and 12.436 m apart, and the floor.
  // Estimates from photographs: the doors.
  corridor: {
    label: 'Intercity train, five coaches', gap: 0.5, floor: 1.3, wire: 0, driver: [8.8, 1.5],
    cars: [{ body: 'corridorLoco', long: 21.293, doors: [], bogies: [6.218, -6.218] }, ...Array.from({ length: 4 }, (): Unit => ({ body: 'corridorCoach', long: 25.408, doors: [-11.7, 11.7], bogies: [9.068, -9.068] })), { body: 'corridorCab', long: 25.408, doors: [-11.7], bogies: [9.068, -9.068], back: true }],
  },
  // One car of each kind. A toy makes its own long train of them. The well car carries BOX, one or two high.
  freight: {
    label: 'Freight train', gap: 0.5, floor: 1.68, wire: 0, driver: [7.6, 2.4],
    cars: [{ body: 'dieselLoco', long: 21.8, doors: [] }, { body: 'wellCar', long: 16.6, doors: [] }, { body: 'hopper', long: 17.7, doors: [] }, { body: 'tankCar', long: 17.3, doors: [], back: true }],
  },
  // Two floors, with low doors. The locomotive pushes from the rear, so its front faces back.
  // Published: 25.91 m for a coach and 17.86 m for the locomotive, with the couplers. The doors are estimates from photographs.
  commuter: {
    label: 'Commuter train, four coaches', gap: 0.6, floor: 0.46, wire: 0, driver: [11.6, 1.3],
    cars: [{ body: 'commuterCab', long: 25.31, doors: COMMUTER_DOORS }, ...Array.from({ length: 3 }, (): Unit => ({ body: 'commuterCoach', long: 25.31, doors: COMMUTER_DOORS })), { body: 'commuterLoco', long: 17.26, doors: [], back: true }],
  },
  shunter: { label: 'Shunter', gap: 0.5, floor: 1.42, wire: 0, driver: [-1.6, 1.08], cars: [{ body: 'shunter', long: 9, doors: [] }] },
};
/** The ships. floor is the cabin's floor over the water, and doors are the middles of the doors on each side.
 * Published: the length and the width. The rest are estimates from photographs. */
export type ShipKind = 'ferry';
export const SHIPS: Record<ShipKind, { label: string; long: number; wide: number; floor: number; high: number; doors: number[] }> = {
  ferry: { label: 'Harbour ferry', long: 34.29, wide: 12.65, floor: 1.75, high: 12.75, doors: [-10.6, -7.5, -4.4, 4.4, 7.5, 10.6] },
};
/** A container: its length, width and height, and the well car's floor over the rails. */
export const BOX = { long: 12.19, wide: 2.44, high: 2.75, floor: 0.4 };
/** The length of a train, from bumper to bumper. */
const trainLong = ({ cars, gap }: TrainSize) => cars.reduce((sum, c) => sum + c.long + gap, -gap);

/** One vehicle: its name, its family, its length, and its bodies from front to rear.
 * at is a body's x 0, behind the front bumper. A car has no list: makeCar() makes it whole.
 * poles is the place of the trolley poles, which reach past the rear. loads are bodies that a car carries, up metres over the rails. */
export interface VehicleInfo { label: string; family: 'car' | 'bike' | 'bus' | 'train' | 'ship'; long: number; bodies: { body: BodyId; at: number; back?: boolean }[]; poles?: number; loads?: { body: BodyId; at: number; up: number }[] }
export type VehicleId = CarKind | 'bike' | BusKind | TrainKind | ShipKind;
const bendy = (label: string, front: BodyId, rear: BodyId, poles?: number): VehicleInfo => ({ label, family: 'bus', long: COACH.bendy.long, bodies: [{ body: front, at: (COACH.first + COACH.bendy.second) / 2 }, { body: rear, at: (COACH.bendy.joint + COACH.bendy.last) / 2 }], poles });
const car = (label: string, k: CarKind): VehicleInfo => ({ label, family: 'car', long: LONG[k], bodies: [] });
function train(k: TrainKind): VehicleInfo {
  const size = TRAINS[k];
  let x = 0;
  const bodies: VehicleInfo['bodies'] = size.cars.map(({ body, long, back }) => {
    const at = x + long / 2;
    x += long + size.gap;
    return { body, at, back };
  });
  // A ring stands in the middle of each of the tram's joints.
  if (k === 'tram') size.cars.slice(0, -1).reduce((end, c) => { bodies.push({ body: 'tramFold', at: end + c.long + size.gap / 2 }); return end + c.long + size.gap; }, 0);
  const well = bodies.find(b => b.body === 'wellCar'), loads = well && [0, 1].map(k => ({ body: 'container' as const, at: well.at, up: BOX.floor + k * BOX.high }));
  return { label: size.label, family: 'train', long: trainLong(size), bodies, loads };
}
/** All the vehicles. */
export const VEHICLES: Record<VehicleId, VehicleInfo> = {
  sedan: car('Sedan', 'sedan'), hatch: car('Hatchback', 'hatch'), van: car('Small van', 'van'), pickup: car('Pickup', 'pickup'), clown: car('Clown truck', 'clown'), covered: car('Covered pickup', 'covered'), small: car('Small hatchback', 'small'), estate: car('Estate', 'estate'), suv: car('SUV', 'suv'), evhatch: car('EV hatchback', 'evhatch'), evsedan: car('EV sedan', 'evsedan'), compact: car('Compact sedan, 2000', 'compact'),
  bike: { label: 'City bicycle', family: 'bike', long: BIKE.long, bodies: [{ body: 'cityBike', at: BIKE.front }] },
  bus: { label: 'City bus', family: 'bus', long: LONG.bus, bodies: [{ body: 'cityBus', at: BUS.front }] },
  bendy: { label: 'Bendy bus', family: 'bus', long: LONG.bendy, bodies: [{ body: 'bendyFront', at: BUS.front }, { body: 'bendyRear', at: (BUS.joint + BUS.last) / 2 }] },
  trolley: { label: 'Trolleybus', family: 'bus', long: LONG.trolley, bodies: [{ body: 'coach', at: (COACH.first + COACH.solo.second) / 2 }], poles: COACH.solo.pole },
  trolleyBendy: bendy('Bendy trolleybus', 'coachFront', 'coachRear', COACH.bendy.pole), rapid: bendy('Fast bendy bus', 'rapidFront', 'rapidRear'),
  tram: train('tram'), train: train('train'), ic: train('ic'), hst: train('hst'), hstRed: train('hstRed'), hstBlue: train('hstBlue'), double: train('double'), subway: train('subway'), metro: train('metro'), firstMetro: train('firstMetro'), shunter: train('shunter'), freight: train('freight'), commuter: train('commuter'), lightTrain: train('lightTrain'), corridor: train('corridor'),
  // A ship floats at height 0.
  ferry: { label: SHIPS.ferry.label, family: 'ship', long: SHIPS.ferry.long, bodies: [{ body: 'ferry', at: SHIPS.ferry.long / 2 }] },
};
