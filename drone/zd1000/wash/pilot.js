// The drone's moves: no flight model, only eased motion along the wall.
// A spring per axis pulls the craft to its target at a capped speed.
import { WALL } from './layout.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const OMEGA = 4;
const CAP = 2.5;
const DIST = { min: 1.2, max: 5, start: 2.5 };
const KICK = { back: 0.12, omega: 6 };
const BOB = { amp: 0.04, hz: 0.35 };
// A small smooth vibration toward the wall while the jet runs.
const SHAKE = { amp: 0.003, hz: 11 };
const TILT = { k: 0.08, max: 0.2 };

/**
 * A speed limit with no kink: speeds under 70% of the cap pass unchanged.
 * Above that, speed bends smoothly toward the cap.
 */
export function softCap(s, cap) {
  const k = 0.7 * cap;
  return s <= k ? s : k + (cap - k) * Math.tanh((s - k) / (cap - k));
}

/**
 * @param {{ still?: boolean }} [o] still: no bob, no shake (reduced motion)
 */
export function createPilot({ still = false } = {}) {
  const tg = { x: WALL.w / 2, y: WALL.h / 2, d: DIST.start };
  const p = { x: tg.x, y: tg.y, d: tg.d };
  const v = { x: 0, y: 0, d: 0 };
  // The kick is a spring offset away from the wall.
  let k = 0, kv = 0;

  const spring = (a, dt) => {
    const acc = OMEGA * OMEGA * (tg[a] - p[a]) - 2 * OMEGA * v[a];
    v[a] += acc * dt;
  };

  return {
    // The margins let the jet reach every edge of the wall.
    aim(x, y) {
      tg.x = clamp(x, 0.3, WALL.w - 0.3);
      tg.y = clamp(y, 0.8, WALL.h - 0.4);
    },
    nudge(dx, dy) { this.aim(tg.x + dx, tg.y + dy); },
    setDist(m) { tg.d = clamp(m, DIST.min, DIST.max); },
    get dist() { return tg.d; },
    get target() { return { x: tg.x, y: tg.y }; },
    /** True when the craft is within r metres of its target on the wall. */
    near(r) { return Math.hypot(tg.x - p.x, tg.y - p.y) < r; },
    // The peak of an impulse on a damped spring is v0 / (omega * e).
    kick() { kv = KICK.back * KICK.omega * Math.E; },
    /**
     * @returns {{ x: number, y: number, z: number, roll: number, pitch: number, speed: number, vx: number, vy: number }}
     */
    step(dt, t, spraying) {
      spring('x', dt); spring('y', dt); spring('d', dt);
      const sp = Math.hypot(v.x, v.y);
      if (sp > 0.7 * CAP) { const c = softCap(sp, CAP) / sp; v.x *= c; v.y *= c; }
      if (Math.abs(v.d) > CAP) v.d = Math.sign(v.d) * CAP;
      p.x += v.x * dt; p.y += v.y * dt; p.d += v.d * dt;

      kv += (-KICK.omega * KICK.omega * k - 2 * KICK.omega * kv) * dt;
      k += kv * dt;

      let y = p.y, z = p.d + k;
      if (!still) {
        y += BOB.amp * Math.sin(2 * Math.PI * BOB.hz * t);
        if (spraying) z += SHAKE.amp * Math.sin(2 * Math.PI * SHAKE.hz * t);
      }
      return {
        x: p.x, y, z,
        roll: clamp(-v.x * TILT.k, -TILT.max, TILT.max),
        pitch: clamp(v.y * TILT.k, -TILT.max, TILT.max),
        speed: Math.hypot(v.x, v.y),
        vx: v.x, vy: v.y
      };
    }
  };
}
