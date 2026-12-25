// The people: they come in, take the escalators, wait, board and get off. Pure: no three.js here.
import { BAYS, DOOR, FAR_BACK, RING, SQUARE, STATION, STRIP, SUB, SUBWAY } from './dims.ts';
import type { PathId } from './lanes.ts';
import { longOf, midsOf, STOCK } from './rail.ts';
import type { Train } from './rail.ts';
import { clear, floorOf, free, heightOf, route } from './routes.ts';
import type { FloorId, Point, Spot } from './routes.ts';
import { BUS, HALT } from './traffic.ts';
import type { Road, Vehicle } from './traffic.ts';
import { BEHIND, lengthOver, ZEBRAS } from './zebras.ts';

/** A place to board: its doors on the platform's edge, the way in, and the seconds that a vehicle still stands here. */
export interface Stop { floor: FloorId; doors: [number, number][]; nx: number; nz: number; load: number; weight: number; stands: () => number;
  /** The seconds as this step began. */
  now: number }
export interface Person {
  x: number; y: number; z: number; dx: number; dz: number;
  // The stride: its phase, and 0 standing to 1 walking.
  ph: number; gait: number;
  build: number; pose: number; seed: number; size: number; pace: number;
  state: 'away' | 'walk' | 'wait' | 'board';
  // The way, the next corner on it, and the distance gone to that corner.
  way: Point[]; next: number; gone: number;
  // The step aside from the line, and the share of the lane that this person keeps.
  ox: number; oz: number; side: number;
  // The place that this person holds at a stop.
  cell: string;
  // 0 unseen to 1 full. goes is true while the person fades out.
  seen: number; goes: boolean;
  goal: Stop | null; delay: number;
  // The two ends for a person who only passes by.
  ends: Spot[] | null;
}

const PLATFORM: { floor: FloorId; edge: number; n: 1 | -1 }[] = [
  { floor: 'island', edge: STRIP.island[1], n: -1 }, { floor: 'hall', edge: STRIP.fore[0], n: 1 },
  { floor: 'station1', edge: STATION.platforms[0][0], n: 1 }, { floor: 'station1', edge: STATION.platforms[0][1], n: -1 },
  { floor: 'station2', edge: STATION.platforms[1][0], n: 1 }, { floor: 'station2', edge: STATION.platforms[1][1], n: -1 },
  { floor: 'station3', edge: STATION.platforms[2][0], n: 1 }, { floor: 'station3', edge: STATION.platforms[2][1], n: -1 },
  ...(SUBWAY ? [{ floor: 'aNear', edge: 0, n: -1 }, { floor: 'aFar', edge: 0, n: 1 }, { floor: 'bNear', edge: 0, n: -1 }, { floor: 'bFar', edge: 0, n: 1 }] as const : []),
  { floor: 'standNear', edge: SQUARE.trams[0], n: -1 }, { floor: 'standFar', edge: SQUARE.trams[1], n: 1 },
];
// How many people get off each kind, and how often it is a goal.
const LOAD = { tram: [14, 3], train: [26, 3], ic: [24, 3], hst: [0, 0], double: [32, 3], sub: [22, 3] } as const;
function railStop(a: Train, i: number): Stop {
  const { track: t } = a, p = PLATFORM[i], [load, weight] = LOAD[t.kind];
  // Across the track, to the viewer. Only the subway lies askew.
  const c = Math.abs(t.dx), s = t.dz * Math.sign(t.dx), nx = -s * p.n, nz = c * p.n;
  const off = t.kind === 'sub' ? SUB.edge - SUB.track : Math.abs(p.edge - t.z);
  const doors: [number, number][] = [];
  const mids = midsOf(t.kind);
  STOCK[t.kind].cars.forEach((car, i) => car.doors.forEach(q => {
    const u = t.stop + longOf(t.kind) / 2 - mids[i] + q;
    doors.push([t.x + t.dx * u - nx * off, t.z + t.dz * u - nz * off]);
  }));
  return { floor: p.floor, doors, nx, nz, load, weight, stands: () => a.door > 0.7 ? a.wait : 0, now: 0 };
}
const busStop = (all: Vehicle[], path: PathId, floor: FloorId, xs: number[], z: number, nz: number): Stop =>
  ({ floor, doors: xs.map(x => [x, z]), nx: 0, nz, load: 7, weight: 2, now: 0, stands: () => Math.max(0, ...all.filter(v => v.path === path && v.door > 0.7).map(v => v.wait)) });

/** The square's six bus stops. */
const bays = (all: Vehicle[]): Stop[] => (['near', 'far'] as const).flatMap(kerb => BAYS[kerb].map(({ front, long }, i) => {
  const near = kerb === 'near', dir = near ? 1 : -1;
  return busStop(all, `${kerb}${i + 1}` as PathId, near ? 'hall' : 'plaza', BUS.doors[long === 18 ? 'bendy' : 'bus'].map(d => front - dir * d), near ? SQUARE.busOut[0] : SQUARE.busIn[1], -dir);
}));

// The middle of the pavement past the station's front.
const FRONT = SQUARE.fore[1] + SQUARE.side / 2;
// The middle of the pavement past the plaza.
const BACK = SQUARE.busIn[1] - SQUARE.side / 2;
// Where people come in from the dark and go out to it.
const GATES: Spot[] = [{ floor: 'pavement', x: 91, z: 17.4 }, { floor: 'pavement', x: -27.5, z: 67 }, { floor: 'hall', x: 91, z: -19.5 }, { floor: 'hall', x: 91, z: FRONT },
  { floor: 'plaza', x: 91, z: BACK }, { floor: 'plaza', x: RING.x + RING.half + 2, z: FAR_BACK + 4 }, { floor: 'westPlaza', x: -91, z: BACK }, { floor: 'westBack', x: -91, z: FRONT }];
const WEST: Spot[][] = [
  [{ floor: 'westBack', x: -91, z: -19.5 }, { floor: 'westBack', x: -91, z: FRONT }],
  [{ floor: 'westFront', x: -91, z: 17.4 }, { floor: 'westFront', x: -52.5, z: 67 }],
];
const STRIDE = 5.8, RIDE = 0.5;
// The shared figures: average, tall, broad, a child, old, coat, hood, cap, long hair.
const BUILDS = [0, 0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 8], POSES = [0, 0, 1, 1, 2, 3, 3];

// People keep this far inside the edge of a crossing.
const INSIDE = 0.35;
// The loads above fit a hub with this many people.
const PLAIN = 700;
// The share of the people who only pass by on the left.
const PASS = 0.05;

/** The crowd. count is the most people, and want how many the hub holds now. */
export function makeCrowd(count: number, trains: Train[], { all: road, walks }: Pick<Road, 'all' | 'walks'>, seed = 5, want = count * 0.8) {
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = <T>(a: readonly T[]) => a[Math.floor(next() * a.length)];
  const stops: Stop[] = [
    // Nobody waits for the express.
    ...trains.map(railStop).filter(s => s.weight), ...bays(road),
    busStop(road, 'eastKerb', 'pavement', BUS.doors.bus.map(d => HALT.east - d), STRIP.pavement[1], -1),
    busStop(road, 'westKerb', 'island', BUS.doors.bendy.map(d => HALT.west + d), STRIP.island[0], 1),
  ];
  const goals = stops.flatMap(s => Array<Stop | Spot>(s.weight).fill(s)).concat(...GATES.map(g => [g, g]));
  const all: Person[] = Array.from({ length: count }, (_, i) => {
    const build = pick(BUILDS), slow = build === 4 ? 0.7 : build === 3 ? 0.85 : 1;
    return { x: 0, y: 0, z: 0, dx: 1, dz: 0, ph: next() * 6.28, gait: 0, build, pose: build === 3 ? 0 : pick(POSES), seed: next() * 10, size: 0.94 + next() * 0.1, pace: (1.15 + next() * 0.3) * slow,
      state: 'away', way: [], next: 1, gone: 0, ox: 0, oz: 0, side: 0.3 + next() * 0.7, cell: '', seen: 1, goes: false, goal: null, delay: next() * 60, ends: i < count * PASS ? WEST[i % 2] : null };
  });
  // How full the hub is against the plain day.
  const full = () => want / PLAIN;
  const taken = new Set<string>(), cellOf = (q: Spot) => `${q.floor} ${Math.round(q.x * 2)} ${Math.round(q.z * 2)}`;
  const drop = (p: Person) => { if (p.cell) taken.delete(p.cell); p.cell = ''; };
  const keepSpot = (p: Person, q: Spot) => { drop(p); taken.add(p.cell = cellOf(q)); };
  // A free place to wait, near one of the doors.
  function place(s: Stop): Spot {
    // A bigger crowd stands farther from the doors.
    const wide = Math.min(2, Math.max(1, Math.sqrt(full())));
    for (let i = 0; i < 40; i++) {
      const [x, z] = pick(s.doors), a = (next() + next() - 1) * 4 * wide, b = 0.7 + next() * 2 * wide;
      const q = { floor: s.floor, x: x + s.nz * a - s.nx * b, z: z - s.nx * a - s.nz * b };
      if (free(q.floor, q.x, q.z) && (i > 30 || !taken.has(cellOf(q)))) return q;
    }
    return { floor: s.floor, x: s.doors[0][0] - s.nx, z: s.doors[0][1] - s.nz };
  }
  // Sends a person off from a place. first is a step out of a vehicle's door.
  function send(p: Person, from: Spot, first?: Point) {
    let way: Point[] | null = null, goal: Stop | null = null, at: Spot | null = null;
    for (let i = 0; i < 8 && !way; i++) {
      const g = p.ends ? p.ends.find(e => e !== from)! : pick(goals);
      if (g.floor === from.floor && !p.ends) continue;
      goal = 'doors' in g ? g : null;
      at = goal && place(goal);
      way = route(from, at ?? { ...(g as Spot), x: (g as Spot).x + (next() - 0.5), z: (g as Spot).z + (next() - 0.5) });
    }
    if (!way) return false;
    if (first) way.unshift(first);
    drop(p);
    if (at) keepSpot(p, at);
    Object.assign(p, { seen: 1, goes: false, way, goal, state: 'walk', next: 1, gone: 0, ox: 0, oz: 0, gait: 0, x: way[0].x, y: way[0].y, z: way[0].z });
    return true;
  }
  const enter = (p: Person) => send(p, p.ends ? pick(p.ends) : pick(GATES));
  // The search goes on from the last one found, so it stays short.
  let last = 0;
  function spare() {
    for (let i = 0; i < all.length; i++) {
      const p = all[last = (last + 1) % all.length];
      if (p.state === 'away' && !p.ends) return p;
    }
  }
  function leave(s: Stop) {
    const p = spare();
    // A full hub takes no more.
    if (!p || on > want * 1.15) return;
    on++;
    const [x, z] = pick(s.doors), a = (next() - 0.5) * 0.6, y = heightOf(s.floor, x - s.nx, z - s.nz);
    const out = { floor: s.floor, x: x + s.nz * a - s.nx * 0.9, z: z - s.nx * a - s.nz * 0.9 };
    send(p, out, { x: out.x + s.nx * 2, y, z: out.z + s.nz * 2, floor: s.floor, ride: 0 });
  }
  // The crossing right before this person, or the one under the feet.
  const zebra = (p: Person) => p.state === 'walk' ? p.way[p.next]?.over : undefined;
  /** A person at a kerb looks: true when the way over is free for as long as it takes. */
  function may(p: Person, i: number): boolean {
    const w = walks[i], room = w.tram > lengthOver(ZEBRAS[i]) / p.pace + 2;
    if (room) w.asks = true;
    return room && w.go;
  }
  /** Moves one person on by dt seconds along the way. True at its end. */
  function walk(p: Person, dt: number): boolean {
    const a = p.way[p.next - 1], b = p.way[p.next], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1e-6;
    const v = b.ride ? RIDE : p.pace, over = b.over !== undefined;
    p.gone += v * dt;
    const t = Math.min(1, p.gone / d), flat = Math.hypot(b.x - a.x, b.z - a.z);
    if (flat > 0.01) { p.dx = (b.x - a.x) / flat; p.dz = (b.z - a.z) / flat; }
    p.gait += ((b.ride ? 0 : 1) - p.gait) * Math.min(1, dt * 6);
    if (!b.ride) p.ph += v * dt * STRIDE;
    // People keep to the right; near the end they close in on their place.
    const last = p.next === p.way.length - 1 && d - p.gone < 1.2 || p.state === 'board';
    let lane = last ? 0 : b.ride ? b.ride / 4 : over ? p.side * (ZEBRAS[b.over!].half - INSIDE) : p.side * floorOf(b.floor).lane;
    const lx = a.x + (b.x - a.x) * t, lz = a.z + (b.z - a.z) * t;
    if (lane && !b.ride && !over && !clear(b.floor, lx - p.dz * lane, lz + p.dx * lane)) lane = 0;
    // The step aside is never faster than a walk.
    const sx = -p.dz * lane - p.ox, sz = p.dx * lane - p.oz, ease = Math.min(1 - Math.exp(-dt * 2.5), p.pace * dt / (Math.hypot(sx, sz) || 1));
    p.ox += sx * ease;
    p.oz += sz * ease;
    p.x = lx + p.ox;
    p.z = lz + p.oz;
    p.y = a.y + (b.y - a.y) * t;
    // People step down the kerb, and up at the other side.
    if (over) p.y *= Math.min(1, Math.max(0, (BEHIND + 0.15 - Math.min(p.gone, d - p.gone)) / 0.3));
    else if (!b.ride && floorOf(b.floor).rise) p.y = heightOf(b.floor, p.x, p.z);
    if (t < 1) return false;
    // At a kerb everybody stops to look.
    p.gone = p.way[p.next + 1]?.over === undefined ? Math.max(0, p.gone - d) : 0;
    if (++p.next < p.way.length) return false;
    p.next = p.way.length - 1;
    return true;
  }
  /** A person waits at the kerb: the feet stop, and the group stands apart. */
  function hold(p: Person, dt: number) {
    const a = p.way[p.next - 1], b = p.way[p.next], d = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / d, dz = (b.z - a.z) / d;
    const lane = p.side * (ZEBRAS[b.over!].half - INSIDE), back = p.seed % 1 * 1.1, x = -dz * lane - dx * back, z = dx * lane - dz * back;
    const far = Math.hypot(x - p.ox, z - p.oz), go = Math.min(1, p.pace * dt / (far || 1));
    if (clear(a.floor, a.x + x, a.z + z)) { p.ox += (x - p.ox) * go; p.oz += (z - p.oz) * go; }
    p.gait += ((far > 0.1 ? 0.8 : 0) - p.gait) * Math.min(1, dt * 6);
    if (far > 0.1) p.ph += p.pace * dt * STRIDE;
    p.dx = dx;
    p.dz = dz;
    p.x = a.x + p.ox;
    p.z = a.z + p.oz;
    p.y = heightOf(a.floor, p.x, p.z);
  }
  const doors = stops.map(() => ({ open: false, left: 0, wait: 0 }));
  let t = 0, on = 0, owed = 0, extra = 0, lapse = false;
  const here = (p: Person) => p.state !== 'away' && !p.goes && !p.ends;
  /** Puts a person somewhere in the hub: at a stop, or part of the way to one. */
  function scatter(p: Person): boolean {
    const s = pick(stops), k = next() * 3;
    if (!p.ends && k < 1) {
      const q = place(s);
      keepSpot(p, q);
      Object.assign(p, { seen: 1, goes: false, state: 'wait', goal: s, x: q.x, y: heightOf(q.floor, q.x, q.z), z: q.z, dx: next() - 0.5, dz: s.nz, gait: 0, delay: next() * 5 });
      return true;
    }
    if (p.ends || k < 2 ? !enter(p) : !send(p, place(s))) return false;
    let far = next() * 0.95 * p.way.slice(1).reduce((sum, b, k) => sum + Math.hypot(b.x - p.way[k].x, b.y - p.way[k].y, b.z - p.way[k].z), 0);
    // Long strides save time. Nobody starts on a crossing.
    for (let d = 0.6; far > 0 || zebra(p) !== undefined; far -= d) { d = far > 3 ? 0.6 : 0.1; walk(p, d / (p.way[p.next].ride ? RIDE : p.pace)); }
    return true;
  }
  /** Brings the crowd to the number that the hour wants. now does it at once; else n people fade in or out. */
  function fill(now: boolean, n = Infinity) {
    on = all.reduce((sum, p) => sum + (here(p) ? 1 : 0), 0);
    for (; on < want && n > 0; n--) {
      const p = spare();
      if (!p) break;
      if (scatter(p)) on++;
      if (!now) p.seen = 0;
    }
    for (let k = 0; on > want && n > 0 && k < all.length * 4; k++) {
      const p = pick(all);
      if (!here(p)) continue;
      if (now) { p.state = 'away'; drop(p); } else p.goes = true;
      on--;
      n--;
    }
  }
  function step(dt: number) {
    t += dt;
    for (const s of stops) s.now = s.stands();
    if (lapse) {
      fill(false, Math.min(15, Math.ceil(Math.abs(want - on) * dt)));
      lapse = Math.abs(want - on) > 5;
    }
    on = 0;
    for (const p of all) {
      if (here(p)) on++;
      p.seen = Math.min(1, Math.max(0, p.seen + (p.goes ? -dt : dt) / 0.7));
      if (p.goes && !p.seen) { p.goes = false; p.state = 'away'; drop(p); }
    }
    // A trip through the hub takes minutes, so after a rush some of those too many fade out on their way.
    extra = on > want * 1.15 ? extra + dt * (on - want * 1.15) / 25 : 0;
    if (extra >= 1) { fill(false, Math.floor(extra)); extra %= 1; }
    // People come in from the dark, faster when many are missing.
    owed = on < want ? Math.min(20, owed + dt * Math.max(0.5, (want - on) / 10)) : 0;
    for (; owed >= 1; owed--) { const p = spare(); if (p && enter(p)) on++; }
    stops.forEach((s, i) => {
      const o = doors[i], still = s.now, open = still > 0;
      if (open && !o.open) { o.left = Math.round(s.load * full() * (0.6 + 0.8 * next())); o.wait = 1; }
      o.open = open;
      if (!open || still < DOOR.shut + 1.5) { o.left = 0; return; }
      o.wait -= dt;
      for (; o.left > 0 && o.wait <= 0; o.left--) { o.wait += (0.25 + next() * 0.7) / Math.max(1, full()); leave(s); }
    });
    for (const w of walks) { w.on = 0; w.asks = false; }
    let pass = all.reduce((n, p) => n + (p.ends && p.state !== 'away' ? 1 : 0), 0);
    for (const p of all) {
      const over = zebra(p);
      if (over !== undefined) {
        if (!p.gone && !may(p, over)) { hold(p, dt); continue; }
        walks[over].on++;
      }
      if (p.state === 'away') {
        // Those who pass by on the left come back in their own time.
        if (p.ends && (p.delay -= dt) <= 0) { p.delay = 30 + next() * 90; if (pass++ < want * PASS) enter(p); }
      } else if (p.state === 'wait') {
        p.gait -= p.gait * Math.min(1, dt * 5);
        const left = p.goal!.now;
        // People let the others get off first. Late ones wait for the next.
        if (left <= 0) p.delay = 3 + next() * 4;
        else if ((p.delay -= dt) <= 0) {
          const s = p.goal!, y = p.y, to = s.doors.reduce((m, q) => Math.hypot(q[0] - p.x, q[1] - p.z) < Math.hypot(m[0] - p.x, m[1] - p.z) ? q : m);
          // Nobody runs for a door that shuts.
          if (left < DOOR.shut + (Math.hypot(to[0] - p.x, to[1] - p.z) + 1.2) / p.pace) continue;
          const at = (x: number, z: number): Point => ({ x, y, z, floor: s.floor, ride: 0 });
          drop(p);
          Object.assign(p, { state: 'board', next: 1, gone: 0, ox: 0, oz: 0, way: [at(p.x, p.z), at(to[0] - s.nx * 0.3, to[1] - s.nz * 0.3), at(to[0] + s.nx * 1.2, to[1] + s.nz * 1.2)] });
        }
      } else if (walk(p, dt)) {
        if (p.state === 'walk' && p.goal) { p.state = 'wait'; p.delay = 1 + next() * 3; if (next() < 0.7) { p.dx = p.goal.nx; p.dz = p.goal.nz; if (Math.abs(p.dx) < 0.5) p.dx = next() - 0.5; } } else { p.state = 'away'; drop(p); p.delay = 5 + next() * 60; }
      }
    }
  }
  // The hub opens full: people stand at their stops or are somewhere on their way.
  fill(true);
  all.forEach((p, i) => { if (p.ends && i < want * PASS) scatter(p); });
  return {
    all, step, stops, place,
    get t() { return t; },
    /** Sets how many people the hub holds. now puts them there at once. fade lets them fade in and out, as in a time lapse.
     * walk lets them come on their own feet, and go so for the most part. */
    busy(n: number, how: 'now' | 'fade' | 'walk') { want = Math.min(n, count); if (how === 'now') fill(true); if (how === 'fade') lapse = true; },
  };
}
