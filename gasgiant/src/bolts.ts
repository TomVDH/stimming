// Gas giant dive: lightning in the decks marked bolts in LAYERS, from 64 to 500 km down.
// A return stroke shares the first stroke's acoustic path.
// From above, a flash is a soft patch under the deck; from inside, it lights the cloud round you.
import { R, LAYERS, PIT_FUNNELS, cycloneTrack } from './world.js';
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
export interface BoltState { strokes: Stroke[]; next: number; starts: number[]; heard: Heard[]; clock?: number; feederLit?: boolean; centre?: Vec2 }

export function makeBolts(): BoltState {
  return { strokes: [], next: 1.5, starts: [], heard: [] };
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
    if (st.id === 'ultra-cyclone' && !soft) B.next = Math.min(4.2, 1.5 + (B.next - 1.5) * 0.49);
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
  const far = wall ? chance > (alt > -336 ? 0.4 : 0.73) : chance >= 0.79 || alt > st.top + 10;
  if (wall) {
    // Separate the thunder overhead from the silent far wall.
    const { centre, bearing } = cycloneTrack(alt, soft);
    B.centre = centre;
    if (!B.feederLit && alt <= -300 && alt >= -318) {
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
    } else if (!far && alt > -336) {
      // Charge follows the hanging rolls, then the torn anvil.
      const a = bearing + rnd(-1.1, 1.1), distance = rnd(12, 31);
      x = distance * Math.sin(a);
      z = -distance * Math.cos(a);
      h = alt + (alt > -295 ? rnd(6, 16) : -rnd(11, 23));
    } else {
      // Move the flashes down the inner surface as the pit narrows.
      const r = far ? (alt < -410 || chance > 0.93 ? rnd(78, 136) : rnd(215, 283))
        : Math.max(72, Math.hypot(...centre) - rnd(7, 19));
      const a = bearing + (far ? (Math.random()<0.5 ? -1 : 1)*rnd(1.82,2.94) : rnd(-18, 18)/r);
      x = centre[0] - r*Math.sin(a);
      z = centre[1] + r*Math.cos(a);
      const span = Math.min(1, (r - 70) / 210);
      const surface = -474 + 109 * span * (0.58 + 0.42 * span) - 0.046 * (z - centre[1]);
      h = far ? surface + rnd(-6, 6) : Math.max(st.bot + 3, alt - 28, Math.min(alt - 9, surface + 4));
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
  const n = !soft && !close && !far && Math.random() < 0.34 ? (Math.random() < 0.5 ? 2 : 3) : 1;
  const base = (soft ? 0.46 : 1) * (alt > 0 ? 420 : close ? 1.45 : far ? 0.72 : 1.05);
  const discharge: Discharge = { wall };
  let wait = 0;
  for (let i = 0; i < n; i++) {
    const drift = i ? rnd(-0.35, 0.35) : 0;
    const level = base * Math.min(1.35, logn(0, 0.28)) * (i ? 0.72 : 1);
    B.strokes.push({ pos: at(x + drift, z, h), level, wait, on: false, age: 0, discharge, returning: i > 0 });
    wait += rnd(0.19, 0.39);
  }
}

/** Fills a Float32Array(16) with the brightest live flashes: x, y, z, level. */
export function flashUniform(B: BoltState, out: Float32Array) {
  out.fill(0);
  const live = B.strokes.filter(s => s.on).map(s => {
    // A fast rise, then a decay with a flicker of return strokes.
    const decay = Math.hypot(s.pos[0], s.pos[2]) > 1200 ? 0.29 : 0.18;
    const k = s.discharge.wall
      ? Math.min(1, s.age / 0.065) * Math.exp(-Math.max(0, s.age - 0.065) / decay)
      : s.age < 0.012 ? s.age / 0.012 : Math.exp(-(s.age - 0.012) / 0.09) * (0.8 + 0.2 * Math.cos(s.age * 90));
    return { pos: s.pos, w: s.level * Math.max(0, k) };
  }).sort((a, b) => b.w - a.w).slice(0, MAX_FLASH);
  live.forEach((f, i) => out.set([f.pos[0], f.pos[1], f.pos[2], f.w], i * 4));
  return live.length;
}

export const busyBolts = (B: BoltState) => B.strokes.length > 0;
