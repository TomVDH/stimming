// The drone's moves: no flight model, only eased motion along the wall.
// A spring per axis pulls the craft to its target at a capped speed.
import { WALL } from './layout.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// A heavy, critically damped spring: the craft moves with intent and never wobbles.
const OMEGA = 3.6, ZETA = 1;
// Input arrives in uneven bursts; the target glides through them first.
const TARGET_TAU = 0.09;
const CAP = 2.5;
const DIST = { min: 1.5, max: 7, start: 5 };
// Spraying, the craft eases in this far toward the glass, slowly.
const WORK = { in: 1.2, tau: 0.9 };
const KICK = { back: 0.12, omega: 6 };
const BOB = { amp: 0.04, hz: 0.35 };
// A small smooth vibration toward the wall while the jet runs.
const SHAKE = { amp: 0.003, hz: 11 };
// The craft leans into its acceleration and a little into its speed.
const TILT = { acc: 0.06, vel: 0.04, max: 0.28 };
// A flicked release coasts on; this friction stops it in about a second.
const FRICTION = 2.5;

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
  // The smoothed target the spring follows.
  const ts = { x: tg.x, y: tg.y, d: tg.d };
  const p = { x: tg.x, y: tg.y, d: tg.d };
  const v = { x: 0, y: 0, d: 0 };
  // The target's own coast after a flick, and the smoothed acceleration.
  const glide = { x: 0, y: 0 }, acc = { x: 0, y: 0 };
  // The kick is a spring offset away from the wall.
  let k = 0, kv = 0;
  // 0 hovering back, 1 in close to spray; it eases both ways.
  let work = 0;

  const spring = (a, dt) => {
    const f = OMEGA * OMEGA * (ts[a] - p[a]) - 2 * ZETA * OMEGA * v[a];
    v[a] += f * dt;
  };

  return {
    // The margins let the jet reach each side of the wall; the tower has no top or foot.
    aim(x, y) {
      tg.x = clamp(x, 0.3, WALL.w - 0.3);
      tg.y = y;
    },
    nudge(dx, dy) { this.aim(tg.x + dx, tg.y + dy); },
    /** A flicked release: the target coasts on at this speed, in m/s. */
    fling(vx, vy) {
      const s = Math.hypot(vx, vy), c = s > 6 ? 6 / s : 1;
      glide.x = vx * c; glide.y = vy * c;
    },
    /** A press stops the coast. */
    hold() { glide.x = glide.y = 0; },
    setDist(m) { tg.d = clamp(m, DIST.min, DIST.max); },
    get dist() { return tg.d; },
    get target() { return { x: tg.x, y: tg.y }; },
    /** True when the craft is within r metres of its target on the wall. */
    near(r) { return Math.hypot(tg.x - p.x, tg.y - p.y) < r; },
    // The peak of an impulse on a damped spring is v0 / (omega * e).
    kick() { kv = KICK.back * KICK.omega * Math.E; },
    /**
     * @returns {{ x: number, y: number, z: number, roll: number, pitch: number, speed: number, vx: number, vy: number, ax: number, ay: number }}
     */
    step(dt, t, spraying) {
      if (glide.x || glide.y) {
        this.aim(tg.x + glide.x * dt, tg.y + glide.y * dt);
        const k = Math.exp(-FRICTION * dt);
        glide.x *= k; glide.y *= k;
        if (Math.hypot(glide.x, glide.y) < 0.02) glide.x = glide.y = 0;
      }
      const ox = v.x, oy = v.y;
      const kt = 1 - Math.exp(-dt / TARGET_TAU);
      work += ((spraying ? 1 : 0) - work) * (1 - Math.exp(-dt / WORK.tau));
      // Smoothstep on the blend: the approach starts and ends gently.
      const w = work * work * (3 - 2 * work);
      const want = tg.d - Math.min(WORK.in, tg.d - DIST.min) * w;
      ts.x += (tg.x - ts.x) * kt; ts.y += (tg.y - ts.y) * kt; ts.d += (want - ts.d) * kt;
      spring('x', dt); spring('y', dt); spring('d', dt);
      const sp = Math.hypot(v.x, v.y);
      if (sp > 0.7 * CAP) { const c = softCap(sp, CAP) / sp; v.x *= c; v.y *= c; }
      if (Math.abs(v.d) > CAP) v.d = Math.sign(v.d) * CAP;
      p.x += v.x * dt; p.y += v.y * dt; p.d += v.d * dt;
      if (dt > 0) {
        // Banking reads a slow acceleration, so the craft leans, it does not twitch.
        const k = 1 - Math.exp(-dt / 0.25);
        acc.x += ((v.x - ox) / dt - acc.x) * k;
        acc.y += ((v.y - oy) / dt - acc.y) * k;
      }

      kv += (-KICK.omega * KICK.omega * k - 2 * KICK.omega * kv) * dt;
      k += kv * dt;

      let y = p.y, z = p.d + k;
      if (!still) {
        y += BOB.amp * Math.sin(2 * Math.PI * BOB.hz * t);
        if (spraying) z += SHAKE.amp * Math.sin(2 * Math.PI * SHAKE.hz * t);
      }
      return {
        x: p.x, y, z,
        roll: clamp(-(acc.x * TILT.acc + v.x * TILT.vel), -TILT.max, TILT.max),
        pitch: clamp(acc.y * TILT.acc * 0.5 + v.y * TILT.vel, -TILT.max, TILT.max),
        speed: Math.hypot(v.x, v.y),
        vx: v.x, vy: v.y, ax: acc.x, ay: acc.y
      };
    }
  };
}
