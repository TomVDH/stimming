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

export const PODS = 6, NODES = 48;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P) => { const d = Math.hypot(...a); return a.map(v => v / d); };

// The drop deck's six cradles in ship.ts, in the ship's units.
const CRADLE: P[] = [[3030, -26, 184], [3030, -26, -92], [3030, -26, 92], [3030, -26, -184], [3030, -26, 138], [3030, -26, -138]];
// The second when each pod leaves its cradle.
// Then its speed, in lens distances a second.
const LEAVE = [5.4, 6.5, 8.9, 9.8, 12.1, 13.3], SPEED = [0.3, 0.34, 0.27, 0.32, 0.36, 0.33];
// How far each one floats from the deck, in the ship's units.
const CLEAR = [260, 620, 380, 760, 300, 560];
// A pod floats clear of the hull, then its engine burns. In seconds.
const FLOAT = 1.3, KICK = 0.55;
// The smoke of one pod in `cast` lasts this long.
const CAST_LIFE = 5;

// `fall`: where each pod starts and ends, in the home lens's half frames.
// The third number is the depth in km.
// `secs` is the length of the flight.
interface Fall { from: [number, number, number]; to: [number, number, number]; start: number; secs: number; bend: number }
const FALL: Fall[] = [
  { from: [1.62, -1, 4100], to: [-0.34, 0.3, 8300], start: -0.4, secs: 9, bend: 0.05 },
  { from: [1.75, -0.5, 4900], to: [-0.06, 0.36, 8100], start: 0.6, secs: 8.4, bend: -0.04 },
  { from: [1.12, -1.65, 3700], to: [-0.2, 0.04, 8400], start: 1, secs: 8.8, bend: 0.06 },
  { from: [1.7, -1.35, 5300], to: [0.1, 0.12, 8000], start: 2.2, secs: 7.8, bend: 0.03 },
  { from: [1.8, -0.78, 3900], to: [-0.24, 0.46, 8400], start: 2.6, secs: 8.3, bend: -0.05 },
  { from: [0.86, -1.7, 4500], to: [-0.12, 0.22, 8200], start: 3.7, secs: 7.6, bend: 0.04 },
];
const FALL_LIFE = 5.5;

/** One frame of the pods: strips of smoke, and one point of light for each pod. */
export function makeTracks() {
  const n = PODS * NODES * 2;
  // `way`: the place across, the smoke's second, its depth, the sun's side.
  // `age`: how ragged the smoke is, the engine's light, and the pod's seed.
  const trail = { place: new Float32Array(n * 3), way: new Float32Array(n * 4), age: new Float32Array(n * 3) };
  // `ray`: the corner's place, the sunlight, the engine's light.
  const head = { place: new Float32Array(PODS * 12), ray: new Float32Array(PODS * 16) };

  // A pod with no light has no size.
  function hide(i: number) {
    trail.place.fill(0, i * NODES * 6, (i + 1) * NODES * 6);
    head.place.fill(0, i * 12, (i + 1) * 12);
  }
  function point(i: number, p: P, radius: number, sunlit: number, spark: number, { tan, px }: PodsFrame) {
    const near = -p[2] * tan, r = Math.max(radius, 1.1 * px * near);
    // A pod smaller than a pixel keeps its light, not its size.
    const light = sunlit * Math.min(1, radius / r) ** 0.5;
    for (let c = 0; c < 4; c++) {
      const x = c % 2 ? 1 : -1, y = c < 2 ? -1 : 1;
      head.place.set([p[0] + x * r, p[1] + y * r, p[2]], i * 12 + c * 3);
      head.ray.set([x, y, light, spark], i * 16 + c * 4);
    }
  }
  /** `path` gives a place for each second of the flight. `puff` gives the smoke left there: half width, depth, engine light. */
  function strip(i: number, now: number, life: number, path: (t: number) => P, puff: (t: number, age: number) => [number, number, number], sun: P, { tan, px }: PodsFrame) {
    const span = Math.min(now, life), flat = (p: P) => [p[0] / -p[2], p[1] / -p[2]];
    for (let j = 0; j < NODES; j++) {
      const age = span * (j / (NODES - 1)) ** 1.5, t = now - age, p = path(t);
      // The strip lies square to the smoke's way in the picture.
      const a = flat(path(t + 0.02)), b = flat(path(Math.max(0, t - 0.02))), d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      const side = [(b[1] - a[1]) / d, (a[0] - b[0]) / d];
      let [w, depth, spark] = puff(t, age);
      // Old smoke bends in slow eddies, each at its own place.
      const old = clamp(age / life), sway = w * old * (0.8 * Math.sin(2.3 * t + 1.9 * i) + 0.5 * Math.sin(5.1 * t + 4.2 * i));
      const least = 1.1 * px * tan * -p[2], k = Math.max(1, least / w);
      w *= k; depth /= k;
      for (let s = 0; s < 2; s++) {
        const c = s ? 1 : -1, v = (i * NODES + j) * 2 + s;
        trail.place.set([p[0] + side[0] * (sway + c * w), p[1] + side[1] * (sway + c * w), p[2]], v * 3);
        trail.way.set([c, t, j === NODES - 1 ? 0 : depth, sun[0] * side[0] + sun[1] * side[1]], v * 4);
        trail.age.set([Math.sqrt(old), spark, 7.3 * i], v * 3);
      }
    }
  }

  return {
    trail, head,
    /** Six pods leave the ship. `berth` gives a cradle's place now.
     *  `far` is the ship's distance. `mark` is the planet's place in half frames. */
    cast({ at, drift }: BriefPods, berth: (cradle: P) => P, far: number, mark: P, sun: P, frame: PodsFrame) {
      const { tan, asp } = frame, high = tan * far, wide = high * asp, out = [mark[0] * tan * asp, mark[1] * tan, -1];
      const ship = [drift[0] * wide, drift[1] * high];
      // Sunlight on the side that the lens sees.
      const lit = 0.25 + 0.75 * clamp(0.5 + 0.5 * sun[2]);
      for (let i = 0; i < PODS; i++) {
        const now = at - LEAVE[i];
        if (now <= 0) { hide(i); continue; }
        const from = berth(CRADLE[i]).map((v, c) => c < 2 ? v - ship[c] * now : v);
        // The pod's distance along its course, in lens distances: a kick, then a coast.
        const gone = (t: number) => { const b = Math.max(0, t - FLOAT); return SPEED[i] * (b - KICK * (1 - Math.exp(-b / KICK))) * (1 + b / 7); };
        const path = (t: number) => {
          const b = Math.max(0, t - FLOAT), s = gone(t) * far, clear = 1 - Math.exp(-t / 0.9);
          // It keeps the ship's speed until its engine burns.
          const along = Math.min(t, FLOAT) + 0.6 * (1 - Math.exp(-b / 0.6));
          return [from[0] + ship[0] * along + out[0] * s, from[1] + ship[1] * along + CLEAR[i] * clear + out[1] * s, from[2] + 420 * clear - s];
        };
        const burn = (t: number) => t < FLOAT ? 0 : ramp(0, 0.14, t - FLOAT) * Math.exp(-(t - FLOAT) / 0.6);
        const s = gone(now), lost = 1 - ramp(6.5, 12, s);
        point(i, path(now), high * (0.0018 + 0.0032 * burn(now)), 0.9 * lit * lost / (1 + s) ** 0.8, 2.4 * burn(now), frame);
        strip(i, now, CAST_LIFE, path, (t, age) => {
          const b = t - FLOAT, gas = b < 0 ? 0 : ramp(0, 0.2, b) * (0.85 * Math.exp(-b / 1.2) + 0.15 * Math.exp(-b / 5));
          const w = high * (0.0012 + 0.0022 * age ** 0.7);
          return [w, 0.8 * gas * high * 0.0012 / w * Math.exp(-((age / 2.6) ** 1.6)), 1.3 * burn(now) * Math.exp(-age / 0.16)];
        }, sun, frame);
      }
    },
    /** Six pods fall to the storm. `eye` is the lens now. */
    fall({ at, home }: BriefPods, eye: PodsLens, sun: P, frame: PodsFrame) {
      const axes = [unit(eye.uRight), unit(eye.uUp), unit(eye.uFwd).map(v => -v)];
      const place = ([x, y, z]: P) => home.uFwd.map((v, c) => z * (v + x * home.uRight[c] + y * home.uUp[c]));
      FALL.forEach(({ from, to, start, secs, bend }, i) => {
        const now = at - start;
        if (now <= 0) { hide(i); return; }
        const a = place(from), b = place(to), across = unit(home.uRight), up = unit(home.uUp);
        // The thicker air slows it a little.
        const part = (t: number) => { const k = clamp(t / secs); return k * (1.2 - 0.2 * k); };
        const path = (t: number) => {
          const k = part(t), q = 4 * k * (1 - k) * bend * 500, p = a.map((v, c) => v + (b[c] - v) * k + q * (up[c] + across[c]));
          return axes.map(axis => dot(axis, p));
        };
        const k = part(now), gone = 1 - ramp(0.8, 1, k), lit = 0.25 + 0.75 * clamp(0.5 + 0.5 * sun[2]);
        point(i, path(now), 1.3 * gone, 1.1 * lit * gone, 0, frame);
        strip(i, now, FALL_LIFE, path, (t, age) => {
          const w = 1.6 + 3.6 * age ** 0.8;
          return [w, 3 * (1.6 / w) ** 0.8 * (1 - ramp(0.6, 0.94, part(t))) * (1 - 0.4 * part(t)) * Math.exp(-((age / 3.2) ** 1.8)), 0];
        }, sun, frame);
      });
    },
  };
}
