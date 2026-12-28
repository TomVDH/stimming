// The briefing's six pods: each one's place and trail at one second of the cut.
// Places are in the lens's own axes: x right, y up, -z away.
type P = number[];
/** The cut's way: `cast` leaves the ship, `fall` goes down to the storm. */
export type PodsWay = 'cast' | 'fall';
/** The lens's axes. Right and up reach to the picture's edges at depth 1. */
export interface PodsLens { uFwd: P; uRight: P; uUp: P }
export interface BriefPods {
  way: PodsWay;
  // The cut's second.
  at: number;
  // The ship's speed across the picture, in half frames a second.
  drift: [number, number];
  // The cut's last lens, without the hand's sway. The paths of `fall` stand on it.
  home: PodsLens;
}
/** The picture: half its height at depth 1, its shape, and one pixel.
 *  The pixel is in half heights. */
export interface PodsFrame { tan: number; asp: number; px: number }

export const PODS = 6, NODES = 72;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P) => { const d = Math.hypot(...a); return a.map(v => v / d); };

// The drop deck's six cradles in ship.ts, in the ship's units.
const CRADLE: P[] = [[3030, -26, 184], [3030, -26, -92], [3030, -26, 92], [3030, -26, -184], [3030, -26, 138], [3030, -26, -138]];
// The second when each pod leaves its cradle.
const LEAVE = [3.2, 4.6, 6.7, 8.2, 9.6, 11.1];
// Its speed to the planet, in lens distances a second.
const SPEED = [0.074, 0.084, 0.08, 0.09, 0.085, 0.1];
// Each one flies its own way out into the black, in half heights.
const FAN: [number, number][] = [[-0.1, 0.2], [0.12, 0.46], [-0.36, 0.1], [-0.14, 0.27], [-0.4, 0.4], [0.02, 0.56]];
// A pod floats clear of the hull, then its engine burns. In seconds.
const FLOAT = 1.3, KICK = 0.9;
// The smoke of one pod in `cast` lasts this long.
const CAST_LIFE = 3;

// `fall`: where each pod starts and ends, in the home lens's half frames.
// The third number is the depth in km.
// `secs` is the length of the flight.
// `thick` is its smoke's density against the others.
interface Fall { from: [number, number, number]; to: [number, number, number]; start: number; secs: number; bend: number; thick: number }
const FALL: Fall[] = [
  { from: [1.62, -1, 4100], to: [-0.34, 0.3, 8300], start: -0.4, secs: 9, bend: 0.05, thick: 1 },
  { from: [1.75, -0.5, 4900], to: [-0.06, 0.36, 8100], start: 0.6, secs: 8.4, bend: -0.04, thick: 0.55 },
  { from: [1.12, -1.65, 3700], to: [-0.2, 0.04, 8400], start: 1, secs: 8.8, bend: 0.06, thick: 0.85 },
  { from: [1.7, -1.35, 5300], to: [0.1, 0.12, 8000], start: 2.2, secs: 7.8, bend: 0.03, thick: 0.42 },
  { from: [1.8, -0.78, 3900], to: [-0.24, 0.46, 8400], start: 2.6, secs: 8.3, bend: -0.05, thick: 1.15 },
  { from: [0.86, -1.7, 4500], to: [-0.12, 0.22, 8200], start: 3.7, secs: 7.6, bend: 0.04, thick: 0.68 },
];
const FALL_LIFE = 7;
// The storm's turn drags the smoke round its eye, in radians a second.
const TURN = 0.085;
// The storm's depth in the picture, in km.
export const FLOOR = 9000;
// A pod's half width in km, and the whole point against it.
const BODY = 1.5, HALO = 2.6;

/** One frame of the pods: strips of smoke, and one point of light for each pod. */
export function makeTracks() {
  const n = PODS * NODES * 2;
  // `way`: the place across, the smoke's second, its depth, the sun's side.
  // `age`: how ragged the smoke is, the engine's light, and the pod's seed.
  // `spot`: the smoke's own place in half heights, and its slow change.
  const trail = { place: new Float32Array(n * 3), way: new Float32Array(n * 4), age: new Float32Array(n * 3), spot: new Float32Array(n * 3) };
  // `ray`: the corner's place, the sunlight, the engine's light or the heat.
  // `aim`: the way it flies in the picture, then 1 for a solid body.
  const head = { place: new Float32Array(PODS * 12), ray: new Float32Array(PODS * 16), aim: new Float32Array(PODS * 12) };

  // A pod with no light has no size.
  function hide(i: number) {
    trail.place.fill(0, i * NODES * 6, (i + 1) * NODES * 6);
    head.place.fill(0, i * 12, (i + 1) * 12);
  }
  function point(i: number, p: P, r: number, light: number, spark: number, aim: P) {
    for (let c = 0; c < 4; c++) {
      const x = c % 2 ? 1 : -1, y = c < 2 ? -1 : 1;
      head.place.set([p[0] + x * r, p[1] + y * r, p[2]], i * 12 + c * 3);
      head.ray.set([x, y, light, spark], i * 16 + c * 4);
      head.aim.set(aim, i * 12 + c * 3);
    }
  }
  /** `path` gives the smoke of second `t`: its place now, then its first place.
   *  `puff` gives the smoke's half width, depth and engine light. */
  function strip(i: number, now: number, life: number, path: (t: number, age: number) => [P, P], puff: (t: number, age: number) => [number, number, number], sun: P, { tan, px }: PodsFrame) {
    const span = Math.min(now, life), nodes = [...Array(NODES)].map((_, j) => {
      const age = span * (j / (NODES - 1)) ** 1.5, t = now - age, [p, rest] = path(t, age);
      let [w, depth, spark] = puff(t, age);
      const least = 1.1 * px * tan * -p[2], k = Math.max(1, least / w);
      return { p, rest, t, age, w: w * k, depth: depth / k, spark };
    });
    // The strip lies square to the smoke's way in the picture.
    const square = (j: number) => {
      const a = nodes[Math.max(0, j - 1)].p, b = nodes[Math.min(NODES - 1, j + 1)].p;
      const x = a[0] / -a[2] - b[0] / -b[2], y = a[1] / -a[2] - b[1] / -b[2], d = Math.hypot(x, y) || 1;
      return [-y / d, x / d];
    };
    // Old smoke bends in slow eddies, each at its own place.
    nodes.map((_, j) => square(j)).forEach((side, j) => {
      const { p, t, age, w } = nodes[j], sway = w * clamp(age / life) * (0.9 * Math.sin(1.7 * t + 1.9 * i) + 0.45 * Math.sin(4.1 * t + 4.2 * i));
      nodes[j].p = [p[0] + side[0] * sway, p[1] + side[1] * sway, p[2]];
    });
    nodes.forEach(({ p, rest, t, age, w, depth, spark }, j) => {
      const side = square(j), wide = w / (tan * -p[2]);
      for (let s = 0; s < 2; s++) {
        const c = s ? 1 : -1, v = (i * NODES + j) * 2 + s;
        trail.place.set([p[0] + side[0] * c * w, p[1] + side[1] * c * w, p[2]], v * 3);
        trail.way.set([c, t, j === NODES - 1 ? 0 : depth, sun[0] * side[0] + sun[1] * side[1]], v * 4);
        trail.age.set([Math.sqrt(clamp(age / life)), spark, wide], v * 3);
        trail.spot.set([rest[0] + side[0] * c * wide, rest[1] + side[1] * c * wide, 7.3 * i + 0.12 * age], v * 3);
      }
    });
  }

  return {
    trail, head,
    /** Six pods leave the ship. `berth` gives a cradle's place now.
     *  `far` is the ship's distance. `mark` is the planet's place in half frames. */
    cast({ at, drift }: BriefPods, berth: (cradle: P) => P, far: number, mark: P, sun: P, frame: PodsFrame) {
      const { tan, asp, px } = frame, high = tan * far, wide = high * asp, out = [mark[0] * tan * asp, mark[1] * tan, -1];
      const ship = [drift[0] * wide, drift[1] * high];
      // Sunlight on the side that the lens sees.
      const lit = 0.25 + 0.75 * clamp(0.5 + 0.5 * sun[2]);
      for (let i = 0; i < PODS; i++) {
        const now = at - LEAVE[i];
        if (now <= 0) { hide(i); continue; }
        const from = berth(CRADLE[i]).map((v, c) => c < 2 ? v - ship[c] * now : v);
        // The way to the planet: a kick, then a coast that gathers slowly.
        const gone = (t: number) => { const b = Math.max(0, t - FLOAT); return SPEED[i] * (b - KICK * (1 - Math.exp(-b / KICK))) * (1 + (b / 8) ** 3); };
        const path = (t: number) => {
          const b = Math.max(0, t - FLOAT), s = gone(t) * far, clear = 1 - Math.exp(-t / 0.9);
          // The engine throws it off the ship's course. The planet's point then takes the curve.
          const off = high * (1 - Math.exp(-Math.max(0, b - 0.5 * (1 - Math.exp(-2 * b))) / 3.4));
          // It keeps the ship's speed until its engine burns.
          const along = Math.min(t, FLOAT) + KICK * (1 - Math.exp(-b / KICK));
          return [from[0] + ship[0] * along + FAN[i][0] * off + out[0] * s, from[1] + ship[1] * along + 330 * clear + FAN[i][1] * off + out[1] * s, from[2] + 420 * clear - s];
        };
        const burn = (t: number) => { const b = t - FLOAT; return ramp(0, 0.3, b) * (1 - ramp(1.1, 3, b)); };
        const s = gone(now), p = path(now), near = tan * -p[2], lost = 1 - ramp(10, 26, s);
        // 5 pixels hold the soft point at 1080 lines. Its bright part is 2 to 3.
        const r = Math.max(2 * px, (0.0052 + 0.0022 * burn(now)) / (1 + s) ** 0.25) * near;
        point(i, p, r, lost * (1.1 + 0.5 * lit) / (1 + s) ** 0.3, 5 * burn(now), [0, 0, 0]);
        strip(i, now, CAST_LIFE, t => { const q = path(t); return [q, [q[0] / -q[2] / tan, q[1] / -q[2] / tan]]; }, (t, age) =>
          [near * (0.0012 + 0.0022 * age ** 0.7), 0.42 * burn(t) * Math.exp(-age / 0.8), 0.9 * burn(now) * Math.exp(-age / 0.2)], sun, frame);
      }
    },
    /** Six pods fall to the storm. `eye` is the lens now. `mark` is the storm's eye in half frames. */
    fall({ at, home }: BriefPods, eye: PodsLens, mark: P, sun: P, frame: PodsFrame) {
      const axes = [unit(eye.uRight), unit(eye.uUp), unit(eye.uFwd).map(v => -v)];
      const place = ([x, y, z]: P) => home.uFwd.map((v, c) => z * (v + x * home.uRight[c] + y * home.uUp[c]));
      const across = unit(home.uRight), up = unit(home.uUp), high = Math.hypot(...home.uUp);
      const flat = (p: P) => { const z = dot(p, home.uFwd) * high; return [dot(p, across) / z, dot(p, up) / z]; };
      const hub = unit(place([mark[0], mark[1], 1])).map(v => v * FLOOR);
      // The storm turns about the vertical through its eye, faster near it.
      const swirl = ([x, y, z]: P, age: number) => {
        const e = x - hub[0], n = z - hub[2], a = -TURN * age / (0.5 + Math.hypot(e, n) / 800), c = Math.cos(a), q = Math.sin(a);
        return [hub[0] + e * c - n * q, y, hub[2] + e * q + n * c];
      };
      const seen = (p: P) => axes.map(axis => dot(axis, p));
      FALL.forEach(({ from, to, start, secs, bend, thick }, i) => {
        const now = at - start;
        if (now <= 0) { hide(i); return; }
        const a = place(from), b = place(to);
        // The thicker air slows it a little.
        const part = (t: number) => { const k = clamp(t / secs); return k * (1.2 - 0.2 * k); };
        const path = (t: number) => {
          const k = part(t), q = 4 * k * (1 - k) * bend * 500;
          return a.map((v, c) => v + (b[c] - v) * k + q * (up[c] + across[c]));
        };
        const k = part(now), gone = 1 - ramp(0.62, 0.9, k), p = seen(path(now)), q = seen(path(now + 0.05));
        const x = q[0] / -q[2] - p[0] / -p[2], y = q[1] / -q[2] - p[1] / -p[2], d = Math.hypot(x, y) || 1;
        const lit = 0.25 + 0.75 * clamp(0.5 + 0.5 * sun[2]), body = Math.max(BODY, 0.95 * frame.px * frame.tan * -p[2]);
        // The front edge heats in the thin air.
        point(i, p, HALO * body * (gone > 0 ? 1 : 0), 0.05 * lit * gone, gone * (2.5 + 4.5 * ramp(0.05, 0.4, k)), [x / d, y / d, 1]);
        strip(i, now, FALL_LIFE, (t, age) => { const r = path(t); return [seen(swirl(r, age)), flat(r)]; }, (t, age) =>
          [1.6 + 19 * age ** 0.85, thick * (1 - ramp(0.5, 0.86, part(t))) * (2.4 * Math.exp(-age / 0.35) + 1.2 * Math.exp(-((age / 2.4) ** 1.4))), 0], sun, frame);
      });
    },
  };
}
