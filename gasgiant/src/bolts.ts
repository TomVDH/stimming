// S 4417 b: lightning in the decks marked bolts in LAYERS, from 64 to 500 km down.
// A return stroke shares the first stroke's acoustic path.
// From above, a flash is a soft patch under the deck; from inside, it lights the cloud round you.
import { R, AXIS, LAYERS, PIT_FUNNELS, cycloneTrack } from './world.js';
import type { StormLayer, Vec2, Vec3 } from './world.js';

// The lightning decks, top down.
const STORMS = LAYERS.filter(l => l.bolts) as StormLayer[];
// The deck that holds the eye, or the next one under it.
const stormFor = (alt: number) => STORMS.find(l => alt > l.bot) || null;

export const MAX_FLASH = 4;
// Never more than three flash starts in one second.
const MAX_PER_S = 3;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const logn = (mu: number, sd: number) => Math.exp(mu + sd * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()));

interface Discharge { distance?: number; wall: boolean }
interface Stroke {
  pos: Vec3; level: number; wait: number; on: boolean; age: number;
  discharge: Discharge; returning: boolean;
}
interface Heard { pos: Vec3; level: number; distance: number; returning: boolean; wall: boolean }
// One stroke strobes through its beats. Each beat lights another part of the cloud.
interface Beat { at: number; u: number; v: number; km: number; level: number }
interface BandStroke { u: number; v: number; beats: Beat[]; wait: number; on: boolean; age: number }
export interface BoltState { bands: BandStroke[]; bandNext: number; storm: number; spot: [number, number] | null; strokes: Stroke[]; next: number; starts: number[]; heard: Heard[]; clock?: number; feederLit?: boolean; centre?: Vec2 }

export function makeBolts(): BoltState {
  return { bands: [], bandNext: 0.4, storm: -1, spot: null, strokes: [], next: 1.5, starts: [], heard: [] };
}

// A point at height h in the local frame, curved with the planet.
function at(x: number, z: number, h: number): Vec3 {
  return [x, h - (x * x + z * z) / (2 * R), z];
}

/**
 * Steps the lightning by dt seconds.
 * alt: the eye's height. aim: [x, z] of the view's aim on the deck. soft: reduced motion. deck: 0 to 1 inside cloud.
 * live: false while the toy rests, so no new burst starts.
 */
export function stepBolts(B: BoltState, dt: number, { alt, aim, soft, live, deck = 0 }: { alt: number; aim: Vec2; soft: boolean; live: boolean; deck?: number }) {
  const now = (B.clock = (B.clock || 0) + dt);
  // Keep the discharge on its bank as the capsule travels sideways.
  if (B.centre && B.strokes.length) {
    const { centre } = cycloneTrack(alt, soft);
    for (const s of B.strokes) {
      if (!s.discharge.wall) continue;
      s.pos[0] += centre[0]-B.centre[0];
      s.pos[2] += centre[1]-B.centre[1];
    }
    B.centre = centre;
  }
  B.starts = B.starts.filter(t => now - t < 1);
  // More bursts deeper down, where the water deck is near.
  const deep = Math.max(0, Math.min(1, (40 - alt) / 110));
  // No lightning starts below the last deck.
  const st = stormFor(alt);
  if (alt > -295 || alt < -325) B.feederLit = false;
  // Inside a deck the storm is all round: flashes come three times as often.
  const inside = st?.id === 'ultra-cyclone' && alt < -336;
  const rate = st ? (0.22 + 0.55 * deep) * (inside ? 1.65 : 1 + 2 * deck) * st.bolts * (soft ? 0.5 : 1) : 0;
  B.next -= dt;
  if (live && st && rate > 0 && B.next <= 0 && !B.strokes.some(s => !s.on)) {
    B.next = 1.5 - Math.log(1 - Math.random()) / rate;
    if (st.id === 'ultra-cyclone' && !soft) B.next = Math.min(3.1, 1.5 + (B.next - 1.5) * 0.27);
    if (inside && soft) B.next = Math.min(B.next, 12);
    burst(B, alt, aim, soft, st);
  }
  if (!st) B.strokes = B.strokes.filter(s => s.on);
  for (const s of B.strokes) {
    s.wait -= dt;
    if (s.wait > 0) continue;
    if (!s.on) {
      if (B.starts.length >= MAX_PER_S) { s.wait = 0.34; continue; }
      s.on = true; s.age = 0; B.starts.push(now);
      // Schedule only when the flash guard actually admits the stroke.
      const distance = s.discharge.distance ??= Math.hypot(s.pos[0], s.pos[1] - alt, s.pos[2]);
      if (distance <= 45) {
        B.heard.push({ pos: s.pos, distance, level: Math.min(1.15, Math.sqrt(s.level)), returning: s.returning, wall: s.discharge.wall });
      }
    }
    s.age += dt;
  }
  B.strokes = B.strokes.filter(s => !s.on || s.age < 0.9);
}

function burst(B: BoltState, alt: number, aim: Vec2, soft: boolean, st: StormLayer) {
  let x, z, h: number;
  const chance = Math.random();
  const wall = st.id === 'ultra-cyclone';
  const close = !wall && !soft && alt <= st.top && chance < 0.08;
  const feeder = wall && !B.feederLit && alt <= -300 && alt >= -318;
  const far = wall ? feeder || chance > (alt > -336 ? 0.12 : 0.22) : chance >= 0.79 || alt > st.top + 10;
  if (wall) {
    // Only the outer fringe of the nearer banks lies within earshot.
    const { centre, bearing } = cycloneTrack(alt, soft);
    B.centre = centre;
    if (feeder) {
      // Aim one scheduled flash between the two satellite eyes.
      B.feederLit = true;
      x = centre[0] + 31;
      z = centre[1] + 345;
      h = -371;
    } else if (far && alt > -350 && chance > 0.52) {
      // Light the air behind the trunk, well above the far floor.
      const [fx, fz] = PIT_FUNNELS[Math.floor(Math.random() * PIT_FUNNELS.length)];
      x = (centre[0] + fx) * 1.18;
      z = (centre[1] + fz) * 1.18;
      h = rnd(-209, 16);
    } else if (!far) {
      // Glancing light from the sides, below the near lip or behind a fold.
      const a = bearing + (Math.random()<0.5 ? -1 : 1)*rnd(0.82,1.48);
      const distance = rnd(32,40);
      x = distance * Math.sin(a);
      z = -distance * Math.cos(a);
      h = alt + (alt > -295 || alt < -448 ? rnd(9,18) : -rnd(9,18));
    } else {
      // Bury the discharge under the opposite lip or deep inside the throat.
      const r = alt < -410 || chance > 0.93 ? rnd(78, 136) : rnd(215, 283);
      const a = bearing + (Math.random()<0.5 ? -1 : 1)*rnd(1.82,2.94);
      x = centre[0] - r*Math.sin(a);
      z = centre[1] + r*Math.cos(a);
      const span = Math.min(1, (r - 70) / 210);
      const surface = -474 + 109 * span * (0.58 + 0.42 * span) - 0.046 * (z - centre[1]);
      h = surface - rnd(6, 18);
    }
  } else if (alt > 0) {
    // From above: somewhere on the deck ahead, near the view's aim.
    const d = Math.hypot(aim[0], aim[1]) || 300;
    x = aim[0] + rnd(-0.6, 0.6) * d;
    z = aim[1] + rnd(-0.5, 0.7) * d;
    h = rnd(st.bot + 4, st.top - 2);
  } else {
    const r = close ? rnd(0.24, 0.8) : far ? rnd(19, 36) : rnd(2.4, 7.2);
    // A few mid-range bursts illuminate the rear slit instead of the port.
    const aft = !far && chance >= 0.67;
    const a = Math.atan2(aim[0], -aim[1]) + (aft ? Math.PI : 0) + rnd(-0.55, 0.55);
    x = Math.sin(a) * r;
    z = -Math.cos(a) * r;
    const slope = aft ? rnd(0.04, 0.31) : rnd(-0.3, 0.12);
    h = Math.max(st.bot + 0.1, Math.min(st.top - 0.1, alt + r*slope));
  }
  const repeat = !soft && !close && (!far || wall) && Math.random() < 0.34;
  const n = repeat ? (wall || Math.random() < 0.5 ? 2 : 3) : 1;
  const base = (soft ? 0.46 : 1) * (alt > 0 ? 420 : close ? 1.45 : far ? 0.72 : 1.05);
  const discharge: Discharge = { wall };
  let wait = 0;
  for (let i = 0; i < n; i++) {
    const drift = i ? rnd(-0.35, 0.35) : 0;
    const level = base * Math.min(1.35, logn(0, 0.28)) * (i ? 0.72 : 1);
    B.strokes.push({ pos: at(x + drift, z, h), level, wait, on: false, age: 0, discharge, returning: i > 0 });
    wait += wall ? rnd(0.24, 0.48) : rnd(0.19, 0.39);
  }
}

/** Fills a Float32Array(16) with the brightest live flashes: x, y, z, level. */
export function flashUniform(B: BoltState, out: Float32Array) {
  out.fill(0);
  const live = B.strokes.filter(s => s.on).map(s => {
    // A fast rise, then a decay with a flicker of return strokes.
    const decay = Math.hypot(s.pos[0], s.pos[2]) > 1200 ? 0.23 : 0.16;
    const k = s.discharge.wall
      ? Math.min(1, s.age / 0.065) * Math.exp(-Math.max(0, s.age - 0.065) / decay)
      : s.age < 0.012 ? s.age / 0.012 : Math.exp(-(s.age - 0.012) / 0.09) * (0.8 + 0.2 * Math.cos(s.age * 90));
    return { pos: s.pos, w: s.level * Math.max(0, k) };
  }).sort((a, b) => b.w - a.w).slice(0, MAX_FLASH);
  live.forEach((f, i) => out.set([f.pos[0], f.pos[1], f.pos[2], f.w], i * 4));
  return live.length;
}

// The closest range at which the storms strobe, in km from the planet's centre.
const STROBE_FROM = 7 * R;
// Storm cells hold their place in the belt atlas. A few flash far more than the rest.
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const CELLS = [-61, -47, -38, -26, -13, 8, 19, 31, 44, 57].flatMap((lat, i) =>
  Array.from({ length: 6 }, (_, j) => ({
    u: (j + 0.8 * hash(i * 7 + j)) / 6 + 0.09 * i, v: 0.5 + (lat + 3 * hash(i + 31 * j)) / 180,
    weight: 0.12 + hash(i * 13 + j * 3 + 5) ** 3,
  })));

/** The outward normal at an atlas place. t is the belts' clock. */
export function bandNormal(u: number, v: number, t: number): Vec3 {
  const lat = (v - 0.5) * Math.PI;
  const lon = (u + t * (0.00038 + 0.000055 * Math.sin(39 * lat)) - 0.5) * 2 * Math.PI;
  const c = Math.cos(lat), s = Math.sin(lat);
  return [c * Math.sin(lon), AXIS[1] * s - AXIS[2] * c * Math.cos(lon), AXIS[2] * s + AXIS[1] * c * Math.cos(lon)];
}

/** The atlas place under an outward normal. */
export function bandPlace(n: number[], t: number): [number, number] {
  const lat = Math.asin(Math.max(-1, Math.min(1, n[1] * AXIS[1] + n[2] * AXIS[2])));
  const u = Math.atan2(n[0], n[2] * AXIS[1] - n[1] * AXIS[2]) / (2 * Math.PI) + 0.5 - t * (0.00038 + 0.000055 * Math.sin(39 * lat));
  return [u - Math.floor(u), 0.5 + lat / Math.PI];
}

/** A picture's axes, as the shaders take them. small: the storms' size in it, 1 as at Orbit. streak: each flash follows its band. */
export interface BandView { fwd: number[]; right: number[]; up: number[]; small: number; streak?: boolean }
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// A dark place inside the picture, or null.
function placeIn(view: BandView, eye: number[], sun: number[], t: number): [number, number] | null {
  for (let k = 0; k < 24; k++) {
    const x = rnd(-0.85, 0.85), y = rnd(-0.85, 0.85);
    const d = view.fwd.map((f, i) => f + x * view.right[i] + y * view.up[i]);
    const a = dot(d, d), b = dot(eye, d), c = dot(eye, eye) - R * R, h = b * b - a * c;
    if (h <= 0 || b > 0) continue;
    const s = (-b - Math.sqrt(h)) / a, n = eye.map((e, i) => (e + s * d[i]) / R);
    if (dot(n, sun) < -0.12 && -dot(n, d) > 0.16 * Math.sqrt(a)) return bandPlace(n, t);
  }
  return null;
}

/** Steps the storms on the globe. cam: the eye. sun: the unit vector to the sun. t: the belts' clock. view: a briefing picture. */
export function stepBands(B: BoltState, dt: number, { cam, sun, t, soft, live, view }: { cam: Vec3; sun: Vec3; t: number; soft: boolean; live: boolean; view?: BandView }) {
  const now = B.clock || 0;
  B.bandNext -= dt;
  if (live && B.bandNext <= 0 && !B.bands.some(s => !s.on)) {
    B.bandNext = (0.35 - 0.6 * Math.log(1 - Math.random())) * (soft ? 4 : 1);
    const eye = [cam[0], cam[1] + R, cam[2]], far = Math.hypot(...eye);
    const odds = CELLS.map((cell, i) => {
      const n = bandNormal(cell.u, cell.v, t);
      const facing = (n[0] * cam[0] + n[1] * (cam[1] + R) + n[2] * cam[2]) / far;
      const day = n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2];
      if (view || facing < R / far + 0.26) return 0;
      // The night side takes most of the flashes. The last storm stays active.
      return cell.weight * facing * (day < -0.12 ? 1 : 0.02) * (i === B.storm ? 5 : 1);
    });
    let pick = Math.random() * odds.reduce((a, b) => a + b, 0);
    const i = odds.findIndex(w => (pick -= w) < 0);
    // A picture has its own storm, which moves now and then.
    if (view && (!B.spot || Math.random() < 0.4)) B.spot = placeIn(view, eye, sun, t);
    const at = view ? B.spot : i >= 0 ? [CELLS[i].u, CELLS[i].v] : null, small = view?.small ?? 1;
    // The beats of a small storm stay inside it.
    const hop = view?.streak ? small : 1;
    if (at) {
      B.storm = i;
      const n = soft ? 1 : 1 + Math.floor(Math.random() * 2.6);
      let wait = 0;
      for (let k = 0; k < n; k++) {
        const level = (soft ? 0.5 : 1) * Math.min(1.5, logn(-0.15, 0.4)) * (k ? 0.75 : 1);
        const u = at[0] + small * rnd(-0.022, 0.022), v = at[1] + small * rnd(-0.009, 0.009), km = small * rnd(3200, 7600);
        const beats: Beat[] = [{ at: 0, u, v, km, level }];
        // Strobe only while each storm covers a small part of the view.
        if (!soft && far > STROBE_FROM && Math.random() < 0.65) {
          let at = 0;
          for (let left = 2 + Math.floor(Math.random() * 4); left > 0; left--) {
            at += rnd(0.045, 0.12);
            beats.push({ at, u: u + hop * rnd(-0.007, 0.007), v: v + hop * rnd(-0.004, 0.004), km: km * rnd(0.5, 1), level: level * rnd(0.4, 1.15) });
          }
        }
        B.bands.push({ u, v, beats, wait, on: false, age: 0 });
        wait += rnd(0.12, 0.42);
      }
    }
  }
  if (!live) B.bands = B.bands.filter(s => s.on);
  for (const s of B.bands) {
    s.wait -= dt;
    if (s.wait > 0) continue;
    if (!s.on) {
      if (B.starts.length >= MAX_PER_S) { s.wait = 0.2; continue; }
      s.on = true; s.age = 0; B.starts.push(now);
    } else s.age += dt;
  }
  B.bands = B.bands.filter(s => !s.on || s.age < 1.1);
}

/** Ends the storms at once, for a cut. */
export function clearBands(B: BoltState) { B.bands.length = 0; B.spot = null; B.bandNext = 0.5; }

/** Fills a Float32Array(16) with the brightest band flashes: atlas u, v, radius, light. */
export function bandUniform(B: BoltState, out: Float32Array, gain: number) {
  out.fill(0);
  B.bands.filter(s => s.on)
    .map(s => {
      const beat = s.beats.findLast(b => b.at <= s.age) as Beat, age = s.age - beat.at;
      // Full light at once, a fast fall, then a faint afterglow.
      return { beat, w: gain * beat.level * (0.86 * Math.exp(-age / 0.032) + 0.14 * Math.exp(-age / 0.16)) };
    })
    .sort((a, b) => b.w - a.w).slice(0, MAX_FLASH)
    .forEach(({ beat, w }, i) => out.set([beat.u, beat.v, beat.km, w], i * 4));
}

export const busyBolts = (B: BoltState) => B.strokes.length > 0 || B.bands.length > 0;
