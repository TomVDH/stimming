// @ts-nocheck
// The witchy and odd things: each kind's own behaviour, as ACT and AIM in index.html.
// Positions are soup units; flashes, drops and the camera are world units.
// Everything outside the bodies sim goes through Fx, which main.ts supplies.
import { KINDS } from '../things/kinds.ts';
import { lab } from './tint.ts';
import { FN, FE } from './fluid.ts';
import { POT } from '../scene/stage.ts';
import { makeBody, type Act, type Body, type Bodies, type World } from './bodies.ts';

type V3 = [number, number, number];
export type Frost = { x: number; z: number; r: number; a: number };

// The hooks the behaviours call; main.ts supplies each one.
export type Fx = {
  // Plays a sound by today's function name, with today's arguments.
  sound(name: string, ...args: unknown[]): void;
  // Adds a short light at a world point: width, linear colour, duration, reach.
  flash(x: number, y: number, z: number, w: number, col: V3, dur: number, reach: number): void;
  // Fires one bolt from the soup at soup point (x, z) to the rim.
  bolt(x: number, z: number): void;
  // Adds a droplet at a world point; col is linear sRGB, or null for soup.
  drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, col?: V3 | null): void;
  // Adds a puff of steam at soup point (x, z), of size s.
  puff(x: number, z: number, s: number): void;
  // Keeps the pot awake for a moment, as splashAt = time.
  wake(): void;
  // The fire slider, 0 to 1.
  setFire(v: number): void;
  getFire(): number;
  // The pot's time rate: 0.5 with a slow clock, else 1.
  timeScale(k: number): void;
  // The soup's tilt: surface height gains x * wx + z * wz.
  tide(x: number, z: number): void;
  // The frost patch in soup units, radius in world units; null without one.
  frost(f: Frost | null): void;
  // The hole's dip in the surface: world xz, depth, reach.
  holeDip(x: number, z: number, depth: number, reach: number): void;
  // The spoon in soup units.
  spoon(): { on: boolean; x: number; z: number; vx: number; vz: number; lift: number };
  // The pointer over the pot in world xz, or null after 3 s without a move.
  hand(): [number, number] | null;
  // The camera's world position.
  camPos(): V3;
  // The flow grid, for the hole's whirl; null skips the whirl.
  grid(): { u: Float32Array; v: Float32Array; mask: Uint8Array } | null;
};

export type Acts = Record<string, Act> & {
  // Runs the pot-wide state once a frame, before bodies.step.
  before(dt: number, w: World, all: Bodies): void;
  // A tap on a thing; true when the tap is used up.
  tap(b: Body, w: World, all: Bodies): boolean;
  // Reset: storms, frost, the clock and the sun's saved fire go.
  reset(): void;
};

const TAU = Math.PI * 2;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const FC = 2 * FE / FN;
const cx = i => -FE + (i + 0.5) * FC;
const { RR, RY, RT } = POT;

// OKLCH to linear sRGB, for a drop's own colour.
export function lchLin(t: V3): V3 {
  const [L, a, b] = lab(t);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(v => Math.max(0, v)) as V3;
}
const RAIN = lchLin([0.72, 0.03, 230]);
const VIO = lchLin([0.62, 0.17, 305]);

// A thing that sits in the soup: not melting, flying, hopping, lifted or in the air.
const free = o => !(o.gone || o.fly || o.hop || o.lev || o.K.air);

export function createActs(fx: Fx): Acts {
  // What the sun took from the fire slider, to give back when it is spent.
  let sunSave = null;
  // Loose lightning from broken jars: where it got out and how long it lasts.
  const storms = [];
  let frost = null, timeK = 1, dipOn = false;
  const tide = [0, 0];
  const emit = (w, x, z, r, mass, tint, type) => w.emit({ x, z, r, mass, tint, type });
  const reduced = w => w.reduced;

  // Spores: a violet puff, glitter and tint, then the toadstool melts away.
  function sporePop(b, w) {
    const rs = w.rs, wx = b.x * rs, wz = b.z * rs;
    b.gone = Math.max(b.gone, 1e-3);
    for (let i = 0; i < 18 && !reduced(w); i++) { const g = rand(0, TAU), sp = rand(0.15, 0.6); fx.drop(wx, b.y + 0.08, wz, Math.cos(g) * sp, rand(0.8, 1.8), Math.sin(g) * sp, rand(0.006, 0.012), VIO); }
    emit(w, b.x, b.z, 0.22, 0.6, [0.5, 0.16, 305], 0);
    for (let i = 0; i < 8; i++) emit(w, b.x + rand(-0.15, 0.15), b.z + rand(-0.15, 0.15), 0.06, 1, null, 2);
    fx.flash(wx, b.y + 0.1, wz, 1.2, [0.7, 0.4, 1], 0.7, 0.6);
    fx.puff(b.x, b.z, 0.3);
    w.imps.push([b.x, b.z, 0.08, -0.015]);
    fx.wake();
    fx.sound('poofSound', b.x);
  }
  // The frog's leap to the rim: out, a sit, then back in.
  function startHop(b, w) {
    const rs = w.rs;
    let a = Math.atan2(b.z, b.x);
    // It keeps to the sides and the back, clear of the near rim.
    if (Math.sin(a) > 0.2) a = Math.cos(a) > 0 ? Math.asin(0.2) : Math.PI - Math.asin(0.2);
    const from = [b.wx ?? b.x * rs, b.y, b.wz ?? b.z * rs];
    const to = [Math.cos(a) * RR, RY + RT + 0.06, Math.sin(a) * RR];
    b.hop = { ph: 0, t: 0, dur: 0.6, from, to, ang: a, sit: rand(2.5, 5) };
    b.yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
    b.yawV = 0; b.vx = b.vz = 0;
    w.imps.push([b.x, b.z, 0.07, -0.02]);
    for (let i = 0; i < 4 && !reduced(w); i++) fx.drop(from[0], from[1], from[2], rand(-0.4, 0.4), rand(1, 1.8), rand(-0.4, 0.4), rand(0.01, 0.016));
    fx.sound('croak', b);
  }
  function stepHop(b, dt, w, all) {
    const h = b.hop, rs = w.rs;
    h.t += dt;
    b.legT = 0;
    if (h.ph === 1) {
      // On the rim it turns to face the soup, then picks a spot.
      const yin = Math.atan2(Math.sin(h.ang), -Math.cos(h.ang));
      b.yaw += turn(b.yaw, yin) * Math.min(1, dt * 3);
      b.cook = 0;
      if (h.t > h.sit) {
        const [x, z] = all.freeSpot();
        b.x = x; b.z = z;
        h.from = [b.wx, b.y, b.wz];
        h.to = [x * rs, w.surfY(x * rs, z * rs) + b.K.float, z * rs];
        h.ph = 2; h.t = 0; h.dur = 0.55;
        b.yaw = Math.atan2(-(h.to[2] - h.from[2]), h.to[0] - h.from[0]);
        fx.sound('croak', b);
      }
      return;
    }
    const u = Math.min(1, h.t / h.dur);
    b.wx = lerp(h.from[0], h.to[0], u);
    b.wz = lerp(h.from[2], h.to[2], u);
    b.y = lerp(h.from[1], h.to[1], u) + (h.ph === 0 ? 0.45 : 0.35) * 4 * u * (1 - u);
    // Legs out at the jump and tucked for the landing; nose up, then down.
    b.cook = Math.max(0, 1 - u * 1.6);
    b.pitch = 0.7 * (1 - 2 * u);
    if (u < 1) return;
    b.pitch = 0;
    if (h.ph === 0) { h.ph = 1; h.t = 0; fx.sound('rimSound', b); return; }
    b.hop = null; b.bob = 0; b.vy = 0; b.tk = rand(2, 5);
    all.splash(b, w);
  }
  // A lifted thing: up out of the soup, a slow turn in the air, then a fall and a splash.
  function stepLev(b, dt, w, all) {
    const L = b.lev, rs = w.rs;
    L.t += dt;
    const base = w.surfY(b.x * rs, b.z * rs) + b.K.float * b.scale;
    b.wx = b.x * rs; b.wz = b.z * rs;
    if (L.t < L.dur) {
      const up = smooth(0, 0.9, Math.max(L.t, 0));
      L.y = base + L.h * up + 0.02 * Math.sin(L.t * 3 + b.seed) * up;
      b.y = L.y;
      b.yaw += L.spin * dt * up;
      b.pitch = 0.35 * Math.sin(L.t * 1.7 + b.seed) * up;
      if (up > 0.2 && Math.random() < dt * 3 && !reduced(w)) fx.drop(b.wx, b.y - 0.04, b.wz, 0, -0.2, 0, rand(0.008, 0.013));
      return;
    }
    L.vy -= 9 * dt;
    L.y += L.vy * dt;
    b.y = L.y;
    if (L.y > base) return;
    b.lev = null; b.bob = 0; b.vy = 0; b.pitch = 0;
    all.splash(b, w);
  }
  // A dunk puts the flame out; it lights again by itself.
  function snuff(b) {
    b.out = 2.5;
    fx.puff(b.x, b.z, 0.12);
    fx.sound('hissSound', b.x);
  }
  // Antimatter meets matter: both go, in a white flash.
  function annihilate(a, o, w) {
    const rs = w.rs, x = (a.x + o.x) / 2, z = (a.z + o.z) / 2, wx = x * rs, wz = z * rs, y = w.surfY(wx, wz) + 0.05;
    for (const t of [a, o]) { t.gone = Math.max(t.gone, 0.97); t.zap = true; }
    fx.flash(wx, y, wz, 7, [1, 0.95, 1.1], 0.45, 1.6);
    w.imps.push([x, z, 0.14, -0.04]);
    for (let i = 0; i < 16 && !reduced(w); i++) { const g = rand(0, TAU), sp = rand(0.6, 1.6); fx.drop(wx, y, wz, Math.cos(g) * sp, rand(1.5, 3), Math.sin(g) * sp, rand(0.012, 0.024)); }
    for (let i = 0; i < 6; i++) emit(w, x + rand(-0.1, 0.1), z + rand(-0.1, 0.1), 0.08, 1, null, 2);
    fx.puff(x, z, 0.5);
    fx.wake();
    fx.sound('zapSound', x);
  }
  // The hole evaporates: a small blue pop and a ring of glitter.
  function holePop(b, w) {
    const rs = w.rs;
    b.gone = 0.97; b.zap = true; b.hs = 0;
    fx.flash(b.x * rs, b.y + 0.04, b.z * rs, 4, [0.7, 0.85, 1.2], 0.5, 1);
    w.imps.push([b.x, b.z, 0.1, 0.03]);
    for (let i = 0; i < 8; i++) { const g = i / 8 * TAU; emit(w, b.x + Math.cos(g) * 0.1, b.z + Math.sin(g) * 0.1, 0.05, 1, null, 2); }
    fx.wake();
    fx.sound('holePopSound', b.x);
  }

  const ACT = {
    frog(b, dt, w) {
      // A kick: legs out, a shove forward, a small wake.
      b.legT = Math.max(0, (b.legT || 0) - dt);
      b.cook = b.legT > 0 ? Math.sin(Math.PI * (1 - b.legT / 0.35)) : 0;
      if (b.held || reduced(w)) return;
      b.tk = (b.tk ?? rand(1, 3)) - dt;
      if (b.tk > 0) return;
      // The hotter the pot, the more it wants out.
      if (b.age > 3 && Math.random() < 0.18 + 0.5 * w.heat) { startHop(b, w); return; }
      const ax = Math.cos(b.yaw), az = -Math.sin(b.yaw);
      b.vx += ax * 0.35; b.vz += az * 0.35;
      b.yawV += rand(-3, 3);
      b.pitchV -= 3;
      b.legT = 0.35;
      w.imps.push([b.x - ax * 0.07, b.z - az * 0.07, 0.05, -0.012]);
      b.tk = rand(1.5, 4);
    },
    candle(b, dt, w) {
      b.out = Math.max(0, (b.out || 0) - dt);
      // Its wax melts into a thin film of fat round it.
      if (!b.out && Math.random() < dt * 1.2) emit(w, b.x + rand(-0.04, 0.04), b.z + rand(-0.04, 0.04), rand(0.02, 0.035), rand(0.3, 0.5), null, 1);
    },
    anti(b, dt, w, all) {
      let proximity = 0;
      if (Math.random() < dt * 2) emit(w, b.x + rand(-0.03, 0.03), b.z + rand(-0.03, 0.03), 0.04, 0.4, null, 2);
      for (const o of all.list) {
        if (o === b || !free(o) || o.kind === 'hole') continue;
        const gap = Math.hypot(o.x - b.x, o.z - b.z) * w.rs - o.rad - b.rad;
        if (gap < 0) { annihilate(b, o, w); return; }
        proximity = Math.max(proximity, 1 - gap / 0.25);
      }
      if (w.cookFX) b.charge = proximity;
    },
    // A bone never cooks; it boils out a pale stock that thickens the soup.
    bone(b, dt, w) { if (Math.random() < dt * 1.2 * (0.3 + w.heat)) emit(w, b.x + rand(-0.08, 0.08), b.z + rand(-0.08, 0.08), 0.12, 0.05, [0.88, 0.03, 85], 0); },
    // The mandrake rolls now and then, so its face comes up.
    mandrake(b, dt, w) {
      b.rt = (b.rt ?? rand(2, 4)) - dt;
      if (b.rt < 0 && !reduced(w)) { b.rollV += rand(-1, 1) < 0 ? -9 : 9; b.rt = rand(3, 6); }
    },
    // A spoonful of sun: the pot boils hard and glows orange, then it is spent.
    sun(b, dt, w, all) {
      const rs = w.rs;
      if (w.cookFX) {
        for (const o of all.list) {
          if (o.kind !== 'ice' || !free(o)) continue;
          const heat = Math.max(0, 1 - Math.hypot(o.x - b.x, o.z - b.z) / 0.64);
          o.cook = Math.min(1, o.cook + dt * heat * 0.29);
          if (heat && !reduced(w) && Math.random() < dt * heat * 4) fx.puff(o.x, o.z, 0.1);
        }
      }
      if (!b.lit) {
        b.lit = 1;
        sunSave = sunSave ?? fx.getFire();
        fx.setFire(1);
        fx.flash(b.x * rs, b.y + 0.1, b.z * rs, 1.6, [1.2, 0.55, 0.15], 12, 1.4);
        emit(w, b.x, b.z, 0.3, 0.3, [0.7, 0.16, 55], 0);
      }
      if (b.age > 8) {
        b.gone = Math.max(b.gone, 1e-3);
        if (fx.getFire() === 1 && sunSave !== null) fx.setFire(sunSave);
        sunSave = null;
      }
    },
    // The cloud rains on the soup for 25 s, then thins away.
    cloud(b, dt, w) {
      const shower = w.cookFX ? (1 - smooth(19, 25, b.age)) * (1 + 0.47 * Math.sin(b.age * 2)) : 1;
      const rs = w.rs, n = Math.floor(dt * 22 * shower + Math.random());
      for (let i = 0; i < n && !reduced(w); i++) fx.drop(b.x * rs + rand(-0.12, 0.12), b.y - 0.05, b.z * rs + rand(-0.12, 0.12), w.cookFX ? b.vx : 0, -0.8, w.cookFX ? b.vz : 0, rand(0.006, 0.01), RAIN);
      if (Math.random() < dt * 10) fx.sound('rainSound', b.x);
      b.vx += Math.sin(b.age * 0.4 + b.seed) * 0.03 * dt;
      if (b.age > 25) b.gone = Math.max(b.gone, 1e-3);
    },
    // A bat wing flutters on the surface, lifts a little, then sinks.
    bat(b, dt, w) {
      b.ft = (b.ft ?? rand(0.5, 1.5)) - dt;
      if (b.ft < 0 && b.cook < 0.6 && !reduced(w)) { b.vy += 1.4; b.rollV += rand(-8, 8); b.pitchV += rand(-5, 5); b.ft = rand(1, 2.5); }
      if (b.cook > 0.6) b.sink += dt * 0.02;
    },
    // A newt swims slow laps round the wall and keeps clear of the spoon.
    newt(b, dt, w) {
      b.dir = b.dir ?? (Math.random() < 0.5 ? -1 : 1);
      b.ph = (b.ph ?? Math.atan2(b.z, b.x)) + dt * 0.35 * b.dir;
      const tx = Math.cos(b.ph) * 0.68, tz = Math.sin(b.ph) * 0.68, k = Math.min(1, dt * 2);
      b.vx += ((tx - b.x) * 1.2 - b.vx) * k;
      b.vz += ((tz - b.z) * 1.2 - b.vz) * k;
      const spoon = fx.spoon();
      if (spoon.on || spoon.lift < 1) {
        const dx = b.x - spoon.x, dz = b.z - spoon.z, d = Math.hypot(dx, dz) + 1e-3;
        if (d < 0.35) { b.vx += dx / d * 2 * dt * 10; b.vz += dz / d * 2 * dt * 10; if (d < 0.2 && Math.random() < dt) b.dir = -b.dir; }
      }
      if (w.cookFX) {
        const speed = Math.min(1, Math.hypot(b.vx, b.vz));
        b.stroke = (b.stroke ?? 0) + dt * (5 + 12 * speed);
        b.cook = w.reduced ? 0.5 : 0.5 + (0.21 + speed * 0.29) * Math.sin(b.stroke);
      } else b.cook = 0.5 + 0.5 * Math.sin(b.age * 9);
    },
    // The watch ticks once a second of the pot's own time.
    clock(b, dt, w) {
      b.tick = (b.tick ?? 1) - dt;
      if (b.tick < 0) {
        b.tick += 1; fx.sound('tickSound', b.x);
        if (w.cookFX && !reduced(w)) w.imps.push([b.x, b.z, 0.065, -0.004]);
      }
    },
    // The magnet draws other things in to cluster round it.
    magnet(b, dt, w, all) {
      for (const o of all.list) {
        if (o === b || !free(o) || o.kind === 'hole') continue;
        const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) + 1e-4;
        if (d > 0.9) continue;
        const metal = w.cookFX && (o.kind === 'clock' || o.kind === 'magnet');
        const k = (metal ? 0.67 : 0.35) / (d + 0.15);
        if (metal) o.yawV += Math.sin(Math.atan2(-dz, dx) - o.yaw) * dt * 11;
        o.vx += dx / d * k * dt * 3; o.vz += dz / d * k * dt * 3;
      }
    },
    // Wolfsbane drops a hood each sixth of its cooking: a violet bloom where it lands.
    wolf(b, dt, w) {
      const n = Math.floor(Math.min(b.cook, 1) * 6.99);
      if (n > (b.hoods || 0)) {
        b.hoods = n;
        emit(w, b.x + rand(-0.06, 0.06), b.z + rand(-0.06, 0.06), 0.07, 0.25, [0.45, 0.17, 298], 0);
        emit(w, b.x, b.z, 0.05, 0.3, null, 2);
      }
    },
    // A rune stone draws its rune large in glitter round itself, now and then.
    rune(b, dt, w) {
      b.rt = (b.rt ?? rand(1, 2)) - dt;
      if (b.rt > 0 || reduced(w)) return;
      b.rt = rand(3, 5);
      if (w.cookFX) w.imps.push([b.x, b.z, 0.13, -0.009]);
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), k = 4.5 / w.rs;
      const strokes = [[0, -0.034, 0, 0.034], [0, 0, -0.026, 0.03], [0, 0, 0.026, 0.03]];
      for (const [ax, az, bx, bz] of strokes) for (let i = 0; i <= 8; i++) {
        const t = i / 8, x = (ax + (bx - ax) * t) * k, z = (az + (bz - az) * t) * k;
        emit(w, b.x + x * c + z * s, b.z - x * s + z * c, 0.025, 0.2, null, 2);
      }
    },
    // A snail crawls slowly, wandering, and leaves a glossy slime trail.
    snail(b, dt, w) {
      if (b.held || reduced(w)) return;
      b.hd = (b.hd ?? b.yaw) + rand(-1, 1) * dt * 1.2;
      // It turns back from the wall.
      if (Math.hypot(b.x, b.z) > 0.72) b.hd = Math.atan2(b.z, -b.x) + rand(-0.4, 0.4);
      const sp = 0.035, k = Math.min(1, dt * 2);
      b.vx += (Math.cos(b.hd) * sp - b.vx) * k;
      b.vz += (-Math.sin(b.hd) * sp - b.vz) * k;
      b.yaw += turn(b.yaw, b.hd) * Math.min(1, dt * 3);
      b.st = (b.st ?? 0) - dt;
      if (b.st < 0) { b.st = 0.35; emit(w, b.x - Math.cos(b.yaw) * 0.09, b.z + Math.sin(b.yaw) * 0.09, 0.035, 0.08, null, 1); }
    },
    // Quicksilver splits into two beads on a hard stir, and beads that touch merge.
    quick(b, dt, w, all) {
      b.qt = Math.max(0, (b.qt || 0) - dt);
      if (w.cookFX && (b.gone || b.held || w.draining)) return;
      const spoon = fx.spoon(), sp = Math.hypot(spoon.vx, spoon.vz);
      if (spoon.on && sp > 1.2 && b.scale > 0.45 && !b.qt && Math.hypot(b.x - spoon.x, b.z - spoon.z) < 0.14) {
        b.scale *= w.cookFX ? Math.cbrt(0.5) : 0.79;
        b.rad = b.K.W * b.scale; b.qt = 0.6;
        const p = makeBody('quick', b.x, b.z, { scale: b.scale });
        const nx = -spoon.vz / sp, nz = spoon.vx / sp;
        p.vx = b.vx + nx * 0.25 + spoon.vx * 0.2; p.vz = b.vz + nz * 0.25 + spoon.vz * 0.2;
        b.vx -= nx * 0.25; b.vz -= nz * 0.25;
        p.qt = 0.6; p.age = 0;
        if (w.cookFX) {
          p.y = b.y;
          b.recoil = p.recoil = 1;
          if (!w.reduced) w.imps.push([b.x, b.z, 0.054, -0.004]);
        }
        all.list.push(p);
        all.trim();
        return;
      }
      if (b.qt) return;
      for (const o of all.list) {
        if (o === b || o.kind !== 'quick' || o.gone || o.qt || o.fly) continue;
        const dx = o.x - b.x, dz = o.z - b.z;
        const gap = Math.hypot(dx, dz) * w.rs / (o.rad + b.rad);
        if (w.cookFX) {
          if (o.held || gap > 1.7) continue;
          if (gap > 0.96) {
            const pull = dt * (1.7 - gap) * 22;
            b.vx += dx * pull; b.vz += dz * pull;
            continue;
          }
          const volume = b.scale ** 3 + o.scale ** 3;
          if (volume > 1.4 ** 3) continue;
          const share = o.scale ** 3 / volume;
          b.x += dx * share; b.z += dz * share;
          b.vx += (o.vx - b.vx) * share;
          b.vz += (o.vz - b.vz) * share;
          b.scale = Math.cbrt(volume); b.rad = b.K.W * b.scale;
          b.recoil = 1; b.qt = 0.24;
          o.gone = 0.999;
          if (!w.reduced) w.imps.push([b.x, b.z, b.rad, 0.004]);
          return;
        }
        if (gap < 0.8) {
          b.scale = Math.min(1.4, Math.cbrt(b.scale ** 3 + o.scale ** 3)); b.rad = b.K.W * b.scale;
          b.vx = (b.vx + o.vx) / 2; b.vz = (b.vz + o.vz) / 2;
          o.gone = 0.9;
          return;
        }
      }
    },
    // The jar cracks when heated through or struck hard by the paddle.
    // The bolt gets out; for six seconds small bolts leap to the rim.
    jar(b, dt, w) {
      const spoon = fx.spoon(), sp = Math.hypot(spoon.vx, spoon.vz);
      const hit = spoon.on && sp > 1.4 && Math.hypot(b.x - spoon.x, b.z - spoon.z) < 0.14;
      if (b.cook < 1 && !hit) return;
      b.gone = 1e-3;
      fx.flash(b.x * w.rs, b.y + 0.08, b.z * w.rs, 1.2, [0.7, 0.85, 1.3], 8, 1.1);
      w.imps.push([b.x, b.z, 0.12, -0.01]);
      storms.push({ x: b.x, z: b.z, t: 6, next: 0.1 });
    },
    // A sprouting seed drifts to a side wall and turns to face it.
    // Its vine can then climb out over the rim; it stays upright.
    seed(b, dt) {
      b.roll = 0; b.pitch = 0; b.rollV = 0; b.pitchV = 0; b.tumble = null;
      if (b.cook < 0.03 || b.held) return;
      // It heads for the nearer side wall, so the eye sees its arch side on.
      b.side = b.side ?? (b.x >= 0 ? 1 : -1);
      const tx = b.side * 0.74, tz = 0.12, k = Math.min(1, dt * 1.5);
      b.vx += ((tx - b.x) * 1.2 - b.vx) * k;
      b.vz += ((tz - b.z) * 1.2 - b.vz) * k;
      b.yaw += turn(b.yaw, Math.atan2(-tz, tx)) * k;
      b.yawV = 0;
    },
    // A dumpling sits low while raw and bobs up as it cooks through.
    dumpling(b, dt, w) {
      if (b.gone) return;
      const up = smooth(0.35, 0.85, b.cook);
      if (up > 0.5 && !b.risen) {
        b.risen = true;
        if (!w.cookFX || !w.reduced) b.vy += 0.5;
        if (w.cookFX && !w.reduced && !w.draining) {
          fx.puff(b.x, b.z, 0.13);
          w.imps.push([b.x, b.z, 0.085, -0.006]);
        }
      }
      b.sink = 0.01 * (1 - up);
    },
    // An egg cracks open as it lands, with a splash and a white bloom.
    egg(b, dt, w) {
      // Once open it lies flat on the soup.
      if (b.cracked) { b.roll = b.pitch = b.rollV = b.pitchV = 0; return; }
      if (b.fly || b.age < 0.3) return;
      b.cracked = true;
      b.cook = Math.max(b.cook, 0.08);
      emit(w, b.x, b.z, 0.09, 0.25, [0.95, 0.01, 90], 0);
      w.imps.push([b.x, b.z, 0.08, -0.006]);
    },
    // The drop that falls up lifts every thing out of the soup, once.
    lift(b, dt, w, all) {
      if (b.age < 0.7 || b.used) return;
      b.used = true;
      for (const o of all.list) if (o !== b && free(o)) {
        const delay = w.cookFX ? Math.hypot(o.x - b.x, o.z - b.z) * 0.48 : rand(0, 0.3);
        o.lev = { t: -delay, dur: rand(2.8, 3.6), h: rand(0.22, 0.42), spin: rand(-1.5, 1.5), y: 0, vy: 0 };
      }
      fx.flash(b.x * w.rs, b.y + 0.05, b.z * w.rs, 2, [0.4, 1.1, 0.8], 0.7, 1.1);
      b.gone = 0.97; b.zap = true;
      fx.sound('liftSound', b.x);
    },
    // The toadstool bursts when it is done.
    toad(b, dt, w) { if (b.cook >= 1) sporePop(b, w); },
    ice(b, dt, w) {
      if (!frost) frost = { x: b.x, z: b.z, r: 0, a: 0 };
      if (w.cookFX) {
        frost.x += (b.x - frost.x) * dt * 1.8;
        frost.z += (b.z - frost.z) * dt * 1.8;
      }
      // Cold vapour curls off it now and then.
      if (Math.random() < 0.004) fx.puff(b.x, b.z, 0.08);
    },
    hole(b, dt, w, all) {
      const rs = w.rs;
      // It grows in, holds, then fades and pops at 20 s.
      const s = smooth(0, 1.2, b.age) * (1 - smooth(16.5, 20, b.age));
      b.hs = s;
      b.scale = 0.4 + 0.6 * s;
      b.vx *= Math.exp(-dt * 3); b.vz *= Math.exp(-dt * 3);
      const feeding = w.cookFX && !reduced(w) ? Math.max(0, (b.feeding ?? 0) - dt * 2) : 0;
      b.feeding = feeding;
      fx.holeDip(b.x * rs, b.z * rs, (0.06 + feeding * 0.045) * s, 0.16 + feeding * 0.055);
      dipOn = true;
      if (b.age >= 20) { holePop(b, w); return; }
      for (const o of all.list) {
        // A thing it took slides into it as it shrinks.
        if (o.eaten === b && o.gone) { const kk = Math.min(1, dt * 6); o.x += (b.x - o.x) * kk; o.z += (b.z - o.z) * kk; continue; }
        if (o === b || !free(o)) continue;
        // Things near it spiral in; a thing at its middle goes.
        const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) + 1e-4;
        if (d > 0.6) continue;
        const k = s * 0.6 / (d + 0.08);
        o.vx += (dx / d * 1.3 - dz / d) * k * dt * 3;
        o.vz += (dz / d * 1.3 + dx / d) * k * dt * 3;
        // The flow alone lets things orbit; a steady drift draws them in.
        const inn = Math.min(d, s * 0.035 / (d + 0.05) * dt);
        o.x += dx / d * inn; o.z += dz / d * inn;
        if (d < 0.08 + 0.4 * o.rad / rs) { o.gone = 1e-3; o.eaten = b; b.feeding = 1; fx.sound('gulpSound', o); }
      }
      // The soup turns round it and runs inward.
      const g = fx.grid();
      if (!g) return;
      const { u: fu, v: fv, mask } = g, kk = Math.min(1, dt * 3);
      for (let j = 1; j < FN - 1; j++) for (let i = 1; i < FN - 1; i++) {
        const q = j * FN + i;
        if (!mask[q]) continue;
        const dx = cx(i) - b.x, dz = cx(j) - b.z, d2 = dx * dx + dz * dz;
        if (d2 > 0.2) continue;
        const ww = s * 5 * Math.exp(-d2 / 0.03);
        fu[q] += ((-dz - 0.6 * dx) * ww - fu[q]) * kk * Math.min(1, ww);
        fv[q] += ((dx - 0.6 * dz) * ww - fv[q]) * kk * Math.min(1, ww);
      }
    },
  };

  // AIM in index.html runs after the springs; here it runs just before them.
  const AIM = {
    // The eye watches the spoon, else the pointer, else the viewer.
    // Cooked, it stares up.
    eye(b, dt, w) {
      const rs = w.rs, wx = b.x * rs, wz = b.z * rs, spoon = fx.spoon();
      let t, h;
      if (b.cook >= 1) t = null;
      else if (spoon.on || spoon.lift < 1) t = [spoon.x * rs, w.level + 0.25, spoon.z * rs];
      else if ((h = fx.hand())) t = [h[0], w.level + 0.15, h[1]];
      else t = fx.camPos();
      let yaw = b.yaw, pitch = 1.25;
      if (t) {
        const dx = t[0] - wx, dy = t[1] - b.y, dz = t[2] - wz;
        yaw = Math.atan2(-dz, dx);
        pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), 0.35, 1.45);
      }
      const k = Math.min(1, dt * 7);
      b.yaw += turn(b.yaw, yaw) * k;
      b.pitch += (pitch - b.pitch) * k;
      b.roll *= 1 - k;
    },
    // The toadstool stands upright, with only a small sway.
    toad(b) { b.pitch *= 0.5; b.roll *= 0.5; },
    // The newt faces the way it swims.
    newt(b, dt) {
      if (Math.hypot(b.vx, b.vz) < 0.02) return;
      b.yaw += turn(b.yaw, Math.atan2(-b.vz, b.vx)) * Math.min(1, dt * 5);
    },
  };

  // What every thing does each step: the tilt slides it, frost holds it.
  function common(b, dt, w) {
    b.vx -= tide[0] * 6 * dt; b.vz -= tide[1] * 6 * dt;
    b.frozen = !!frost && !b.K.air && Math.hypot(b.x - frost.x, b.z - frost.z) * w.rs < frost.r * 0.9;
    if (b.frozen) { const f = Math.exp(-dt * 10); b.vx *= f; b.vz *= f; b.yawV *= f; b.vy *= f; }
  }

  const acts = {} as Acts;
  for (const { id } of KINDS) {
    const act = ACT[id], aim = AIM[id];
    acts[id] = (b, dt, w, all) => { common(b, dt, w); act?.(b, dt, w, all); if (!b.gone) aim?.(b, dt, w, all); };
  }
  // A hopping or lifted thing skips the float step.
  acts.__step = (b, dt, w, all) => { if (b.hop) stepHop(b, dt, w, all); else stepLev(b, dt, w, all); };

  acts.before = (dt, w, all) => {
    const list = all.list;
    // A floating watch runs the pot at half speed; time eases back when it goes.
    // dt / timeK is the real gap when main.ts scales dt by the last rate.
    const slow = list.some(b => b.kind === 'clock' && !b.gone && !b.fly);
    timeK += ((slow ? 0.5 : 1) - timeK) * Math.min(1, dt / timeK * 2);
    fx.timeScale(timeK);
    // A sun taken out early still gives the fire back.
    if (sunSave !== null && !list.some(b => b.kind === 'sun' && !b.gone)) { if (fx.getFire() === 1) fx.setFire(sunSave); sunSave = null; }
    // Each moon adds a tilt that turns round once in 7 s.
    tide[0] = tide[1] = 0;
    for (const b of list) {
      if (b.kind !== 'moon' || b.fly) continue;
      b.ph = (b.ph ?? rand(0, TAU)) + dt * TAU / 7;
      const m = 0.03 * smooth(0, 2, b.age) * (b.gone ? 1 - smooth(0, 1, b.gone) : 1);
      if (w.cookFX && !reduced(w)) {
        for (const o of list) if (o !== b && free(o) && !o.K.air) {
          o.vx -= Math.cos(b.ph) * m * dt * 3;
          o.vz -= Math.sin(b.ph) * m * dt * 3;
        }
      }
      tide[0] += m * Math.cos(b.ph); tide[1] += m * Math.sin(b.ph);
    }
    fx.tide(tide[0], tide[1]);
    // Frost spreads from a cube while the fire is low; the heat thaws it back.
    if (frost) {
      const cube = list.some(b => b.kind === 'ice' && !b.gone && !b.fly);
      frost.r = clamp(frost.r + dt * ((cube ? 0.16 : 0) - (0.02 + 0.16 * w.heat)), 0, 0.55);
      frost.a = Math.min(1, frost.a + dt * 2);
      if (!cube && frost.r <= 0) frost = null;
      else if (cube && Math.random() < dt * 2.5 * (frost.r < 0.55 ? 1 : 0.2)) fx.sound('crackSound', frost.x);
    }
    fx.frost(frost);
    // Loose lightning leaps from the soup about twice a second.
    for (let i = storms.length - 1; i >= 0; i--) {
      const st = storms[i];
      st.t -= dt; st.next -= dt;
      if (st.next <= 0 && !reduced(w)) { st.next = rand(0.4, 0.7); fx.bolt(st.x + rand(-0.25, 0.25), st.z + rand(-0.25, 0.25)); }
      if (st.t <= 0) storms.splice(i, 1);
    }
    // The dip goes flat unless a hole's step sets it again this frame.
    if (dipOn) { fx.holeDip(0, 0, 0, 0.16); dipOn = false; }
  };

  // A tap on a thing: a candle goes out, a frog kicks, a toadstool bursts.
  acts.tap = (b, w) => {
    if (b.kind === 'candle') snuff(b);
    if (b.kind === 'frog') b.tk = 0.12;
    if (b.kind === 'toad' && !b.gone) { sporePop(b, w); return true; }
    return false;
  };
  acts.reset = () => {
    storms.length = 0;
    frost = null; timeK = 1; dipOn = false; sunSave = null;
    fx.frost(null); fx.timeScale(1); fx.holeDip(0, 0, 0, 0.16);
  };
  return acts;
}
