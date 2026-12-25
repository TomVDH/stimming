// The field at work: pairs of flat robots that lift a car by its wheels.
// A car deep in a row needs the cars in front of it moved first. They go to other rows.
// Each car has a flight home. A car that comes in never stands in front of one that leaves earlier, if there is a choice.
import { reduced } from '../../../shared/stim.js';
import { alone, carOn, fillLot, paceOf, palletOf, some } from '../lot.ts';
import { EMPTY } from '../pace.ts';
import { haltStreet, serve, stepDoors, stepStreet, street } from '../street.ts';
import type { Host } from '../street.ts';
import { NONE } from '../traffic.ts';
import type { Floor, Run, Span } from '../traffic.ts';
import { BANKS, CABINS, CELL, CELLS, cellX, cellZ, colOf, cell, DEEP, FIRST, HANDS, HOLDER, HOLDERS, INS, kindOf, OUTS, padOf, PLACES, RAISE, ROBOTS, ROWS, rowOf, SPARE } from './dims.ts';
import { book, PACE, route, share } from './traffic.ts';
import { ends, inFront, room, spread } from './yard.ts';

// rest: it stands at its charger or drives there. go: it drives under its car. hook: it lifts it.
// wait: no way is free. carry: it brings the car to a cabin or a place. drop: it lets it down.
type Stage = 'rest' | 'go' | 'hook' | 'wait' | 'carry' | 'drop';
export interface Robot {
  stage: Stage;
  t: number;
  // The last cell of its way, its way, and the runs that began.
  at: number;
  runs: Run[];
  begun: number;
  // The car that it goes for or carries, and the holder that the car goes to, or -1.
  c: number;
  to: number;
  // How far it holds the car, 0 to 1.
  grip: number;
  x: number;
  z: number;
}
/** A car that someone wants. on: its robots may start. */
interface Want { c: number; alone: boolean; on: boolean }
interface Works {
  t: number;
  // The time of the next try for the robots that wait.
  next: number;
  robots: Robot[];
  wants: Want[];
  // The cars that may still come in: the bank that each one goes to, or -1. nears holds the same for each in cabin.
  comes: number[];
  nears: number[];
}
/** The time of each car's flight home, on the garage's clock. */
export const home = new Float64Array(HOLDERS);
// How many wanted cars the robots work on at one time, and how many more wait.
const MOST = 4, QUEUE = 2;

const random = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const fresh = (): Works => ({
  t: 0, next: 0, wants: [], comes: [], nears: CABINS.map(() => NONE),
  robots: Array.from({ length: ROBOTS }, (_, r): Robot => ({ stage: 'rest', t: 0, at: padOf(r), runs: [], begun: 0, c: NONE, to: NONE, grip: 0, x: cellX(colOf(padOf(r))), z: cellZ(rowOf(padOf(r))) })),
});
export let works = fresh();
/** A new field from a seed, with every door shut. part: how many of the places have a car, 0 to 1. The spare ones stay free. */
export function fill(seed: number, part = 1) {
  const rnd = random(seed), full = spread(BANKS.length, PLACES - SPARE, part, rnd);
  fillLot(1, seed, [...carOn.keys()].filter(p => !full.includes(p)));
  // The outer cars of a bank leave first.
  for (const c of home.keys()) home[c] = 3000 * rnd();
  for (let b = 0; b < BANKS.length; b++) {
    const own = Array.from({ length: DEEP }, (_, n) => b * DEEP + n).filter(p => carOn[p] >= 0), mid = (own.length - 1) / 2;
    const times = own.map(p => home[carOn[p]]).sort((a, z) => a - z);
    const out = own.map((p, i) => ({ p, off: Math.abs(i - mid) })).sort((a, z) => z.off - a.off);
    for (const [i, { p }] of out.entries()) home[carOn[p]] = times[i];
  }
  haltStreet();
  works = fresh();
}

const bankOf = (p: number) => Math.floor(p / DEEP);
const robotFor = (c: number) => works.robots.find(r => r.c === c);
const wanted = (c: number) => works.wants.some(w => w.c === c);
const holds = (r: Robot) => r.stage === 'carry' || r.stage === 'drop';
const coming = (p: number) => works.robots.some(r => r.to === p);
/** The place of holder p: x and z in metres, and how far its car is up. */
export function placeOf(p: number): { x: number; z: number; up: number } {
  if (p >= HANDS) { const r = works.robots[p - HANDS]; return { x: r.x, z: r.z, up: RAISE * liftOf(r.grip) }; }
  const r = carOn[p] >= 0 && robotFor(carOn[p]);
  return { x: cellX(colOf(CELLS[p])), z: cellZ(rowOf(CELLS[p])), up: r && r.stage !== 'go' ? RAISE * liftOf(r.grip) : 0 };
}
/** The three steps of a grip, each 0 to 1: the two robots part, their arms go out, and they lift. */
export const partOf = (g: number) => Math.min(1, g / 0.4), armsOf = (g: number) => Math.min(1, Math.max(0, (g - 0.4) / 0.3)), liftOf = (g: number) => Math.min(1, Math.max(0, (g - 0.7) / 0.3));

// The bank with the places that have a car or get one. Null while robots take cars out of it.
// A wanted car that waits for its turn does not close its bank, or the room could run out.
function bankAt(b: number): boolean[] | null {
  const own = Array.from({ length: DEEP }, (_, n) => b * DEEP + n);
  if (own.some(p => carOn[p] >= 0 && (works.wants.some(w => w.on && w.c === carOn[p]) || robotFor(carOn[p])))) return null;
  return own.map(p => carOn[p] >= 0 || coming(p));
}
const banks = () => BANKS.map((_, b) => bankAt(b));
// The cars in front of a wanted car, the outer one first.
function blockers(c: number): number[] {
  const p = palletOf(c);
  if (p < 0 || p >= PLACES) return [];
  const b = bankOf(p) * DEEP;
  return inFront(p - b, n => carOn[b + n] >= 0, n => !!robotFor(carOn[b + n])).map(n => carOn[b + n]);
}
// The cars that still need a place: those in front of a car that has started, and those that come in.
const inside = () => CABINS.flatMap((_, k) => { const c = carOn[INS + k]; return c >= 0 || street.doors[k + CABINS.length].p >= 0 ? [c] : []; });
function homeless(): number {
  const own = new Set(works.wants.filter(w => w.on).flatMap(w => blockers(w.c)).filter(c => !wanted(c)));
  return own.size + inside().filter(c => c < 0 || !wanted(c)).length + works.robots.filter(r => r.stage === 'wait' && palletOf(r.c) < PLACES && !own.has(r.c) && !wanted(r.c)).length;
}
// A wanted car closes its own bank, with up to five free places. So these stay free, and one more car can always leave.
const KEEP = 5;
const space = () => banks().reduce((n, b) => n + (b ? room(b) : 0), 0);

// The times when the other robots need a cell.
function busyFor(r: Robot): Map<number, Span[]> {
  const busy = new Map<number, Span[]>();
  for (const o of works.robots) if (o !== r) book(busy, o.at, o.runs);
  return busy;
}
const free = (i: number) => { const kind = kindOf(i); return kind === 'lane' || kind === 'place'; };
// With a car a robot needs an empty way. With none it drives under the cars.
const floorFor = (r: Robot, loaded: boolean, goal: number): Floor => ({
  rows: ROWS, busy: busyFor(r), goal: i => i === goal,
  open: i => free(i) && (!loaded || kindOf(i) === 'lane' || carOn[HOLDER[i]] < 0),
});
// A new way for a robot. A robot on the move ends its present run first.
function wayTo(r: Robot, loaded: boolean, goal: number, pace: number): Run[] | null {
  const now = r.runs[r.begun - 1], on = now && now.t1 > works.t ? now : null;
  const at = on ? on.to : r.begun && now ? now.to : r.runs[0]?.from ?? r.at;
  const runs = route(floorFor(r, loaded, goal), at, on ? on.t1 + PACE.corner : works.t, pace);
  return runs && (on ? [on, ...runs] : runs);
}
function send(r: Robot, runs: Run[]) {
  const on = r.runs[r.begun - 1];
  r.begun = on && runs[0] === on ? 1 : 0;
  // With no way to go, the robot stays on the cell where it stands.
  r.at = runs.at(-1)?.to ?? on?.to ?? r.runs[0]?.from ?? r.at;
  r.runs = runs;
}

/** Asks for the car on holder p, or for a car on the bank of an empty place p. Up to two more taps wait. */
export function fetch(p: number) {
  if (p < 0 || p >= HOLDERS) return;
  const c = carOn[p], { wants, comes } = works, solo = alone.delete(p);
  if (c < 0) { if (p < PLACES && comes.length < CABINS.length + QUEUE) comes.push(bankOf(p)); return; }
  // A car in an out cabin leaves already.
  if (wanted(c) || p >= OUTS && p < INS) return;
  wants.push({ c, alone: solo, on: false });
  // The last taps count.
  if (wants.length > MOST + QUEUE) wants.splice(wants.findIndex(w => !w.on), 1);
}

// Starts the wanted cars, in turn, while there is room for the cars in front of them.
function startWants() {
  for (const w of works.wants) {
    if (w.on) continue;
    if (works.wants.filter(o => o.on).length >= MOST) return;
    w.on = true;
    // Its own bank takes no car now, so the room is counted with it.
    if (space() < homeless()) { w.on = false; return; }
  }
}
// Gives car c the robots that are there first. Returns false when none can go.
function assign(c: number): boolean {
  const goal = CELLS[palletOf(c)];
  let best: { r: Robot; runs: Run[]; end: number } | null = null;
  for (const r of works.robots) {
    if (r.stage !== 'rest') continue;
    const runs = wayTo(r, false, goal, EMPTY), end = runs?.at(-1)?.t1 ?? works.t;
    if (runs && (!best || end < best.end)) best = { r, runs, end };
  }
  if (!best) return false;
  send(best.r, best.runs);
  Object.assign(best.r, { stage: 'go', t: 0, c });
  return true;
}
function sendRobots() {
  let idle = works.robots.filter(r => r.stage === 'rest').length;
  // The outer cars get their robots first, so no robot waits for a car with none.
  const cars = [...inside().filter(c => c >= 0), ...works.wants.filter(w => w.on).flatMap(w => { const p = palletOf(w.c); return p < PLACES && p >= 0 ? [...blockers(w.c), w.c] : []; })];
  for (const c of new Set(cars)) {
    if (!idle) return;
    if (robotFor(c)) continue;
    if (!assign(c)) return;
    idle--;
  }
}

/** The places for car c, the best one first. A place in front of a car that leaves earlier is a bad one. */
export function placesFor(c: number, near: number): number[] {
  const from = CELLS[palletOf(c)];
  return banks().flatMap((bank, b) => (bank ? ends(bank).map(({ n, beside }) => {
    const p = b * DEEP + n, next = beside < 0 ? NONE : carOn[b * DEEP + beside], side = n < DEEP / 2 ? 0 : DEEP - 1;
    // The way goes along x to the end of the row and then across.
    const way = CELL * (Math.abs(colOf(from) - FIRST - side) + Math.abs(side - n)) + Math.abs(cellZ(rowOf(from)) - cellZ(BANKS[b]));
    return { p, cost: way + (next >= 0 && home[next] < home[c] ? 80 : 0) - (b === near ? 1000 : 0) };
  }) : [])).sort((a, z) => a.cost - z.cost).map(o => o.p);
}
// A robot with a car looks for its way: to a free cabin, or to a place.
function carry(r: Robot, i: number) {
  const { c } = r, from = palletOf(c), out = wanted(c), near = from >= INS && from < HANDS ? works.nears[from - INS] : NONE;
  const goals = out ? CABINS.map((_, k) => OUTS + k).filter(p => street.doors[p - OUTS].phase === 'idle' && carOn[p] < 0 && !coming(p))
    .sort((a, z) => Math.abs(rowOf(CELLS[a]) - rowOf(CELLS[from])) - Math.abs(rowOf(CELLS[z]) - rowOf(CELLS[from]))) : placesFor(c, near).slice(0, 3);
  for (const p of goals) {
    const runs = wayTo(r, true, CELLS[p], paceOf(from));
    if (!runs?.length) continue;
    send(r, runs);
    Object.assign(r, { stage: 'carry', t: 0, to: p });
    carOn[from] = NONE;
    carOn[HANDS + i] = c;
    if (from >= INS) works.nears[from - INS] = NONE;
    if (!out) return;
    serve(p - OUTS, p, 0);
    // The next car can come in now.
    if (!works.wants.find(w => w.c === c)!.alone) works.comes.push(NONE);
    return;
  }
}

function stepRobot(r: Robot, i: number, dt: number) {
  const there = !r.runs.length, to = (stage: Stage) => { r.stage = stage; r.t = 0; };
  r.t += dt;
  switch (r.stage) {
    case 'rest': {
      if (!there || r.at === padOf(i) || works.t < works.next) return;
      const runs = wayTo(r, false, padOf(i), EMPTY);
      if (runs) send(r, runs);
      return;
    }
    case 'go': if (there) to('hook'); return;
    case 'hook':
      r.grip = Math.min(1, r.t / PACE.hook);
      if (r.grip >= 1) to('wait');
      return;
    case 'wait': if (works.t >= works.next) carry(r, i); return;
    case 'carry': if (there) to('drop'); return;
    case 'drop':
      r.grip = Math.max(0, 1 - r.t / PACE.hook);
      if (r.grip > 0) return;
      carOn[r.to] = r.c;
      carOn[HANDS + i] = NONE;
      if (r.to >= OUTS) works.wants = works.wants.filter(w => w.c !== r.c);
      r.c = r.to = NONE;
      to('rest');
  }
}
// Moves a robot along its way.
function drive(r: Robot) {
  const { t } = works;
  if (!r.runs.length) return;
  while (r.begun < r.runs.length && r.runs[r.begun].t0 <= t) {
    const run = r.runs[r.begun++];
    if (r.stage === 'carry') lean(r.c, run, t - run.t0);
  }
  const run = r.runs[Math.max(0, r.begun - 1)], done = t >= run.t1 ? 1 : t <= run.t0 ? 0 : share(run, t);
  // With reduced motion a robot steps from cell to cell.
  // So it leaves each cell in time for the next robot.
  const cells = Math.abs(colOf(run.to) - colOf(run.from)) + Math.abs(rowOf(run.to) - rowOf(run.from)), u = reduced() ? Math.floor(done * cells + 1e-6) / cells : done;
  const mix = (a: number, b: number) => a + (b - a) * u;
  r.x = mix(cellX(colOf(run.from)), cellX(colOf(run.to)));
  r.z = mix(cellZ(rowOf(run.from)), cellZ(rowOf(run.to)));
  if (t >= r.runs[r.runs.length - 1].t1) { r.runs = []; r.begun = 0; }
}
// The car on the robots leans with the run.
function lean(c: number, run: Run, age: number) {
  const x = cellX(colOf(run.to)) - cellX(colOf(run.from)), z = cellZ(rowOf(run.to)) - cellZ(rowOf(run.from)), time = run.t1 - run.t0;
  street.leans.push({ c, age, key: `run${x.toFixed(1)},${z.toFixed(1)},${time.toFixed(2)}`, time, street: false, pose: t => { const u = share(run, run.t0 + t); return { x: x * u, y: 0, z: z * u, h: Math.PI }; } });
}

// Lets the next cars into the free cabins.
function letIn() {
  const { comes, robots, nears } = works;
  for (const k of CABINS.keys()) {
    if (!comes.length || space() - homeless() <= KEEP) return;
    const d = k + CABINS.length, i = CELLS[INS + k], x = cellX(colOf(i)), z = cellZ(rowOf(i));
    if (street.doors[d].phase !== 'idle' || carOn[INS + k] >= 0 || robots.some(r => r.at === i || Math.abs(r.x - x) < 0.95 * CELL && Math.abs(r.z - z) < 1)) continue;
    nears[k] = comes.shift()!;
    serve(d, INS + k, 0);
  }
}

// The seconds until the car of an out cabin stands on the ground.
const host: Host = {
  left(d) {
    if (d >= CABINS.length || carOn[OUTS + d] >= 0) return 0;
    const r = works.robots.find(o => o.to === OUTS + d);
    return !r ? 99 : r.stage === 'drop' ? PACE.hook - r.t : (r.runs.at(-1)?.t1 ?? works.t) - works.t + PACE.hook;
  },
  stored(d) { home[carOn[INS + d - CABINS.length]] = works.t + 300 + 3000 * Math.random(); },
};

/** Moves the field and the streets on by dt seconds. Returns false when nothing moves. */
export function stepRun(dt: number, onArrive: (c: number) => void): boolean {
  const busy = stepStreet(dt, host, onArrive), { robots } = works;
  works.t += dt;
  for (const r of robots) drive(r);
  for (const [i, r] of robots.entries()) stepRobot(r, i, dt);
  if (works.t >= works.next) {
    // A search costs time, so the robots look a few times a second.
    works.next = works.t + 0.2;
    startWants();
    sendRobots();
    letIn();
  }
  const moves = stepDoors(dt, host) || busy || works.wants.length > 0 || robots.some((r, i) => r.stage !== 'rest' || r.runs.length > 0 || r.at !== padOf(i)) || inside().length > 0;
  // With no room left, the cars that wait to come in go away.
  if (!moves && works.comes.length && space() - homeless() <= KEEP) works.comes = [];
  return moves || works.comes.length > 0;
}

/** The holders that the lamps follow, or null while the field rests. */
export function asked(): number[] | null {
  const all = [...works.wants.filter(w => w.on).map(w => palletOf(w.c)), ...works.robots.flatMap((r, i) => (holds(r) ? [HANDS + i] : r.c >= 0 ? [palletOf(r.c)] : []))].filter(p => p >= 0);
  return all.length || works.robots.some(r => r.runs.length) ? all : null;
}
const quiet = () => { const open = banks(); return Array.from({ length: PLACES }, (_, p) => p).filter(p => open[bankOf(p)] && !coming(p)); };
/** A random place with a car that no one has asked for, or an empty one when no car is left. */
export const anyCar = () => { const all = quiet(), full = all.filter(p => carOn[p] >= 0), ps = full.length ? full : all; return ps.length ? ps[Math.floor(Math.random() * ps.length)] : NONE; };
// Slow TV: the seconds to the next car.
let calm = 0;
/** Asks for the next car when its time comes. on: Slow TV runs. Returns true while it runs. */
export function stepAuto(dt: number, on: boolean): boolean {
  if (!on) { calm = 0; return false; }
  if (works.wants.length + works.comes.length >= MOST || (calm -= dt) > 0) return true;
  // The cars with the first flights home leave first.
  const all = quiet(), first = all.filter(p => carOn[p] >= 0).sort((a, z) => home[carOn[a]] - home[carOn[z]]).slice(0, 12);
  fetch(some([...first, ...all.filter(p => carOn[p] < 0)]));
  calm = Math.random() < 0.8 ? 3 + 9 * Math.random() : 20 + 20 * Math.random();
  return true;
}
