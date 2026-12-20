// The things in the pot: thrown in an arc, then they float, ride the flow,
// spin with the swirl, bob and rock, cook, give up colour, break into pieces and melt.
// Positions are soup units (the soup's radius is 1). The same maths as index.html.
import { KIND, type Kind } from '../things/kinds.ts';
import type { Emit } from './tint.ts';
import type { Imp } from '../scene/ripples.ts';

export const NB = 24;
const TAU = Math.PI * 2;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export type Quat = [number, number, number, number];
const qmul = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qaxis = (x: number, y: number, z: number, a: number): Quat => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };

export type Body = {
  id: number; kind: string; K: Kind;
  x: number; z: number; y: number; vx: number; vz: number; vy: number; bob: number;
  yaw: number; yawV: number; pitch: number; pitchV: number; roll: number; rollV: number;
  scale: number; cook: number; seed: number; pend: number; gone: number; sink: number; rad: number; age: number;
  fly: { t: number; dur: number; start: number[]; end: number[]; ax: number[]; spin: number; arc?: number; spill?: boolean } | null;
  tumble: Quat | null; grow?: number; split?: boolean; dunk?: number; wx?: number; wz?: number;
  peeled?: number;
  // Free fields for a kind's own behaviour.
  [k: string]: unknown;
};

// What the bodies read from the rest of the pot each step.
export type World = {
  rs: number; level: number;
  surfY(wx: number, wz: number): number;
  flow(x: number, z: number): [number, number];
  spinAt(x: number, z: number): number;
  omega: number; heat: number; draining: boolean; reduced: boolean;
  emit(e: Emit): void; imps: Imp[];
  // A droplet at a world point; optional.
  drop?(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number): void;
  // The boil's plumes in soup units; optional.
  plumes?: { x: number; z: number }[];
  whirl?: number;
  cookFX?: boolean;
};
// A kind's own behaviour, run each step: today's ACT table.
export type Act = (b: Body, dt: number, w: World, all: Bodies) => void;

let nextId = 1;
export function makeBody(kind: string, x: number, z: number, o: { scale?: number; cook?: number } = {}): Body {
  const K = KIND[kind];
  return {
    id: nextId++, kind, K, x, z, y: 0, vx: 0, vz: 0, vy: 0, bob: 0,
    yaw: rand(0, TAU), yawV: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0,
    scale: o.scale ?? 1, cook: o.cook ?? 0, seed: rand(0, 50), pend: 0, gone: 0, sink: 0,
    rad: K.W * (o.scale ?? 1), fly: null, tumble: null, age: 0,
  };
}

export function createBodies(acts: Record<string, Act> = {}) {
  const list: Body[] = [];
  const api = {
    list,
    acts,
    // The pot holds 24 things; the oldest piece melts away to make room.
    trim() {
      let live = list.filter(b => !b.gone);
      while (live.length > NB) {
        const old = live.find(b => b.K.into === 'melt') || live.find(b => !b.fly) || live[0];
        old.gone = 1e-3;
        live = list.filter(b => !b.gone);
      }
    },
    // One throw: from above the near rim, in an arc, into the soup at (x, z).
    // o: a start point in world units, the flight time and the arc's height; a toss sets them.
    throwIn(kind: string, x: number, z: number, w: World, delay = 0, o: { start?: number[]; dur?: number; arc?: number } = {}) {
      const b = makeBody(kind, x, z);
      const end = [x * w.rs, w.surfY(x * w.rs, z * w.rs) + b.K.float, z * w.rs];
      const start = o.start ?? [x * w.rs * 0.4 + rand(-0.4, 0.4), 2.4, 1.9 + rand(-0.2, 0.2)];
      const a = [rand(-1, 1), rand(-1, 1), rand(-1, 1)], l = Math.hypot(a[0], a[1], a[2]) || 1, dur = o.dur ?? 0.72;
      b.fly = { t: -delay / dur, dur, start, end, ax: a.map(v => v / l), spin: rand(5, 9) * (Math.random() < 0.5 ? -1 : 1), arc: o.arc };
      b.y = start[1];
      list.push(b);
      api.trim();
      return b;
    },
    // The tip spills a thing over the front lip: it tumbles down to end, in soup-frame world units.
    spill(b: Body, end: number[]) {
      const a = [rand(-1, 1), rand(-1, 1), rand(-1, 1)], l = Math.hypot(a[0], a[1], a[2]) || 1;
      b.fly = { t: 0, dur: 0.7, start: [b.wx ?? 0, b.y, b.wz ?? 0], end, ax: a.map(v => v / l), spin: rand(3, 6), arc: 0.2, spill: true };
      b.held = null;
    },
    // A spot clear of other things.
    freeSpot(): [number, number] {
      let best: [number, number] = [0, 0], bestD = -1;
      for (let i = 0; i < 8; i++) {
        const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 0.7, x = Math.cos(a) * r, z = Math.sin(a) * r;
        let d = 9;
        for (const b of list) d = Math.min(d, Math.hypot(b.x - x, b.z - z));
        if (d > bestD) { bestD = d; best = [x, z]; }
      }
      return best;
    },
    // What lands where the thrown thing lands: a crater, a kick down, a first wash of colour.
    splash(b: Body, w: World) {
      const K = b.K, big = clamp(K.sq + 0.1);
      w.imps.push([b.x, b.z, 0.07 + 0.12 * big, -(0.025 + 0.06 * big)]);
      b.vy = -(1.1 + 1.6 * big);
      if (K.tint) w.emit({ x: b.x, z: b.z, r: 0.14, mass: K.mass * 0.12, tint: K.tint, type: 0 });
      api.onSplash?.(b);
    },
    // A cooked thing falls apart into its pieces, with a burst of colour.
    breakUp(b: Body, w: World) {
      const K = b.K, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      const burst = w.cookFX && b.kind === 'tomato' && !w.reduced;
      if (K.tint && !burst) w.emit({ x: b.x, z: b.z, r: 0.18, mass: K.mass * 0.3, tint: K.tint, type: 0 });
      if (K.k === 7) for (let i = 0; i < 6; i++) w.emit({ x: b.x + rand(-0.12, 0.12), z: b.z + rand(-0.12, 0.12), r: 0.09, mass: 1.2, tint: null, type: 2 });
      w.imps.push([b.x, b.z, 0.12, -0.012]);
      for (let i = b.peeled ?? 0; i < K.n; i++) {
        // Pieces spread along the thing's length.
        const u = K.n > 1 ? i / (K.n - 1) - 0.5 : 0, len = K.bound * 0.9;
        const angle = b.yaw + (i + 0.5) * TAU / K.n;
        const px = b.x + (burst ? 0.09 * Math.cos(angle) / w.rs : c * u * len / w.rs + rand(-0.03, 0.03));
        const pz = b.z + (burst ? -0.09 * Math.sin(angle) / w.rs : -s * u * len / w.rs + rand(-0.03, 0.03));
        const into = K.into as string;
        const scale = burst ? [1.12, 0.84, 1.03, 0.94][i] : into === 'star' ? 0.36 : into === 'ring' ? [1.25, 0.95, 0.68][i]
          : w.cookFX && into === 'coin' ? 1.24 - i * 0.135 : 1;
        const p = makeBody(into, px, pz, { scale, cook: into === 'star' ? 0.55 : 0 });
        if (into === 'star') p.K = { ...KIND.star, into: 'melt', cook: 9, mass: 0.04 };
        p.rad = p.K.W * scale;
        // Pieces drift gently apart from where they sat in the whole.
        p.vx = b.vx + (px - b.x) * 0.6 + rand(-0.04, 0.04); p.vz = b.vz + (pz - b.z) * 0.6 + rand(-0.04, 0.04);
        p.yaw = b.yaw + (into === 'bones' ? 0 : rand(-0.25, 0.25));
        p.vy = rand(0.05, 0.15);
        if (burst) {
          p.vx = b.vx + Math.cos(angle) * 0.36;
          p.vz = b.vz - Math.sin(angle) * 0.36;
          p.yaw = angle + Math.PI + rand(-0.44, 0.44);
          p.roll = rand(-0.5, 0.5);
          p.pitch = -0.64;
          p.vy = 0.36;
          p.y = b.y;
          // Split the original colour budget between the four chambers.
          w.emit({ x: px, z: pz, r: 0.085, mass: K.mass * 0.3 / K.n, tint: K.tint, type: 0 });
        }
        p.grow = 0;
        list.push(p);
      }
      api.trim();
      api.onBreak?.(b);
    },
    onSplash: null as null | ((b: Body) => void),
    onBreak: null as null | ((b: Body) => void),
    onSeeds: null as null | ((b: Body) => void),

    step(dt: number, w: World) {
      const rs = w.rs, heat = 0.25 + 0.95 * w.heat;
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i], K = b.K;
        b.age += dt;
        if (b.grow !== undefined && b.grow < 1) b.grow = Math.min(1, b.grow + dt / 0.5);
        // In flight: an arc that tumbles, then lands flat on the soup.
        if (b.fly) {
          const f = b.fly;
          f.t += dt / f.dur;
          if (f.t < 0) continue;
          const t = Math.min(1, f.t);
          // A spilled thing falls to its own end; a thrown one lands on the soup.
          const end = f.spill ? f.end : [b.x * rs, w.surfY(b.x * rs, b.z * rs) + K.float, b.z * rs];
          b.wx = lerp(f.start[0], end[0], t);
          b.wz = lerp(f.start[2], end[2], t);
          b.y = lerp(f.start[1], end[1], t) + (f.arc ?? 1.1) * t * (1 - t);
          b.tumble = qaxis(f.ax[0], f.ax[1], f.ax[2], f.spin * (1 - t) * (1 - t));
          if (t >= 1) { const sp = f.spill; b.fly = null; b.tumble = null; if (sp) { list.splice(i, 1); continue; } if (!K.air) api.splash(b, w); }
          continue;
        }
        // A hopping or lifted thing takes its own step, not the float.
        if (b.hop || b.lev) { acts.__step?.(b, dt, w, api); continue; }
        // A held thing follows the hand, lifted a little; otherwise it rides the flow.
        const held = b.held as { tx: number; tz: number } | null | undefined;
        if (held) {
          const kh = 1 - Math.exp(-dt * 10);
          b.vx += ((held.tx - b.x) * 9 - b.vx) * kh;
          b.vz += ((held.tz - b.z) * 9 - b.vz) * kh;
          b.pitchV += b.vx * 2.5 * dt * 10; b.rollV -= b.vz * 2.5 * dt * 10;
          // It drips and leaves a small wake.
          if (Math.random() < dt * 6 && !w.reduced) w.drop?.(b.x * rs, b.y - 0.02, b.z * rs, b.vx * 0.3, -0.2, b.vz * 0.3, rand(0.01, 0.016));
          if (Math.hypot(b.vx, b.vz) > 0.15 && Math.random() < dt * 20) w.imps.push([b.x, b.z, 0.05, -0.006]);
        } else {
          const [ux, uz] = w.flow(b.x, b.z), k = 1 - Math.exp(-dt / K.lag);
          b.vx += (ux - b.vx) * k;
          b.vz += (uz - b.vz) * k;
        }
        b.liftH = ((b.liftH as number) || 0) + ((held ? 0.07 : 0) - ((b.liftH as number) || 0)) * (1 - Math.exp(-dt * (held ? 6 : 9)));
        if (!b.gone) acts[b.kind]?.(b, dt, w, api);
        // The boil pushes things off the plumes.
        if (w.plumes) for (const p of w.plumes) {
          const dx = b.x - p.x, dz = b.z - p.z, push = 0.06 * w.heat * Math.exp(-(dx * dx + dz * dz) / 0.05);
          b.vx += dx * push * dt * 10; b.vz += dz * push * dt * 10;
        }
        // Floating things are lighter than soup, so a spinning pot draws them in.
        const rr = Math.hypot(b.x, b.z);
        if (w.whirl && !held) {
          const draw = w.whirl * dt * 2.6;
          b.vx -= b.x * draw;
          b.vz -= b.z * draw;
          const slope = draw * 32 / (1 + 14 * rr * rr) ** 2;
          b.pitchV += (b.x * Math.cos(b.yaw) - b.z * Math.sin(b.yaw)) * slope;
          b.rollV -= (b.z * Math.cos(b.yaw) + b.x * Math.sin(b.yaw)) * slope;
        }
        if (rr > 0.05) { const pull = 0.035 * w.omega * w.omega * rr; b.vx -= b.x / rr * pull * dt * 6; b.vz -= b.z / rr * pull * dt * 6; }
        // A drain pulls everything to the middle.
        if (w.draining) { const r0 = rr + 1e-3; b.vx -= b.x / r0 * 0.9 * dt; b.vz -= b.z / r0 * 0.9 * dt; }
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        // The wall keeps things in; a long thing turns to lie along it.
        const r = Math.hypot(b.x, b.z) + 1e-5, nx = b.x / r, nz = b.z / r;
        const axx = Math.cos(b.yaw), axz = -Math.sin(b.yaw), cosA = axx * nx + axz * nz;
        // The near rim hides the soup's front edge, so things keep a little off it there.
        const ext = (K.W + (K.L - K.W) * Math.abs(cosA)) * b.scale / rs, lim = 0.97 - ext - 0.07 * Math.max(0, nz);
        if (r > lim) {
          b.x = nx * Math.max(lim, 0); b.z = nz * Math.max(lim, 0);
          const vn = b.vx * nx + b.vz * nz;
          if (vn > 0) { b.vx -= 1.4 * vn * nx; b.vz -= 1.4 * vn * nz; }
          b.yawV += Math.sin(2 * Math.atan2(axx * nz - axz * nx, cosA)) * 8 * dt;
        }
        // Spin with the swirl.
        b.yawV += (w.spinAt(b.x, b.z) - b.yawV) * (1 - Math.exp(-dt / (K.lag * 1.3)));
        b.yaw += b.yawV * dt;
        // Bob: a spring to the surface; tilt: springs that rock back.
        b.vy += (-b.bob * 46 - b.vy * 5.5) * dt;
        b.bob += b.vy * dt;
        b.dunk = Math.max((b.dunk || 0) - dt * 0.02, -b.bob);
        const righting = w.cookFX && b.kind === 'duck' ? 54 : 30;
        b.pitchV += (-b.pitch * righting - b.pitchV * 4) * dt;
        b.rollV += (-b.roll * righting - b.rollV * 4) * dt;
        b.pitch += b.pitchV * dt;
        b.roll += b.rollV * dt;
        // A thing about to break shivers.
        const shiver = K.into && K.into !== 'melt' && b.cook > 0.86 && b.cook < 1 && !w.reduced ? (b.cook - 0.86) * 0.5 : 0;
        if (shiver) { b.roll += rand(-1, 1) * shiver; b.pitch += rand(-1, 1) * shiver; }
        b.wx = b.x * rs; b.wz = b.z * rs;
        b.y = w.surfY(b.wx, b.wz) + K.float * b.scale + b.bob - b.sink + ((b.liftH as number) || 0);
        if (w.cookFX) {
          if (b.kind === 'mushroom') b.y -= 0.062 * smooth(0.24, 0.98, b.cook);
          if (b.kind === 'pea') b.y += 0.009 * Math.sin(b.seed) - b.cook * 0.011;
          if (b.kind === 'bay') b.y += 0.012 * (1 - smooth(0.15, 0.7, b.cook));
          if (b.kind === 'boot') b.y -= 0.067 * smooth(0.08, 0.91, b.cook);
        }
        if (w.whirl && !held) b.y -= w.whirl * 0.24 * (1 - smooth(0.12, 0.46, rr));
        // Cook, and give up colour as it goes.
        if (K.cook > 0 && !b.gone) {
          const previous = b.cook;
          b.cook = Math.min(K.into ? 1.2 : 1, b.cook + dt * heat / K.cook);
          if (w.cookFX && !w.draining && !w.reduced && K.into) {
            // Shed the outer layers first. breakUp only creates the pieces left.
            const layer = b.peeled ?? 0;
            if (b.kind === 'chilli' && previous < 0.76 && b.cook >= 0.76) api.onSeeds?.(b);
            const onion = b.kind === 'onion', garlic = b.kind === 'garlic', leek = b.kind === 'leek';
            const release = onion ? 0.64 + layer * 0.18 : 0.58 + layer * 0.42 / (K.n - 1);
            if ((onion || garlic || leek) && layer < K.n - 1 && b.cook >= release) {
              const angle = b.yaw + (leek ? Math.PI : Math.PI / 2 + layer * Math.PI);
              const offset = (leek ? 0.19 : b.rad * 0.85) / rs;
              const dx = Math.cos(angle), dz = -Math.sin(angle);
              const scale = onion ? (layer ? 0.95 : 1.25) : 1 - 0.06 * layer;
              const piece = makeBody(K.into, b.x + dx * offset, b.z + dz * offset, { scale });
              piece.y = b.y; piece.vx = b.vx + dx * 0.12; piece.vz = b.vz + dz * 0.12;
              piece.pitch = layer % 2 ? 0.44 : -0.44;
              piece.vy = 0.19; piece.yawV = 1.4;
              list.push(piece);
              b.peeled = layer + 1;
              const shrink = onion ? 0.82 : 0.91;
              b.scale *= shrink; b.rad *= shrink;
              w.imps.push([b.x, b.z, 0.12, -0.004]);
              api.trim();
            }
          }
          if (K.tint) {
            b.pend += K.mass * 1.2 * smooth(0.1, 0.6, b.cook) * heat / K.cook * dt;
            if (b.pend > 0.012) {
              const starch = w.cookFX && b.kind === 'potato' && b.cook > 0.55;
              const plume = w.cookFX && !w.reduced && ['tomato', 'onion', 'carrot', 'potato', 'beet'].includes(b.kind);
              const a = b.yaw + b.cook * 23;
              const radius = plume ? b.rad * 0.86 : 0;
              if (plume && b.kind === 'beet') {
                for (const side of [-1, 1]) w.emit({
                  x: b.x + side * radius * Math.cos(b.yaw), z: b.z - side * radius * Math.sin(b.yaw),
                  r: 0.037, mass: b.pend / 2, tint: K.tint, type: 0 });
              } else w.emit({ x: b.x + radius * Math.cos(a), z: b.z - radius * Math.sin(a),
                r: starch ? 0.105 : plume ? 0.048 : 0.1 + 0.25 * b.rad, mass: b.pend,
                tint: starch ? [0.94, 0.03, 91] : K.tint, type: 0 });
              b.pend = 0;
            }
          }
          if (K.k === 7 && Math.random() < dt * 3) w.emit({ x: b.x + rand(-0.06, 0.06), z: b.z + rand(-0.06, 0.06), r: 0.06, mass: 0.25, tint: null, type: 2 });
          // A chilli sweats its oil as it cooks: fat beads float off it.
          if (K.k === 19 && Math.random() < dt * 2.5) w.emit({ x: b.x + rand(-0.05, 0.05), z: b.z + rand(-0.05, 0.05), r: rand(0.02, 0.04), mass: rand(0.4, 0.7), tint: null, type: 1 });
          if (b.cook >= 1 && K.into) {
            if (K.into === 'melt') b.gone = 1e-3;
            else { api.breakUp(b, w); b.gone = 1e-3; b.split = true; b.K = { ...K, into: null, cook: 0 }; }
          }
        }
        // Melting: shrink and sink, and let the last colour go.
        if (b.gone) {
          b.gone += dt / (b.split || b.eaten ? 0.45 : 2.2);
          b.sink += dt * (b.eaten ? 0.25 : 0.05);
          if (K.tint && !b.split && !b.eaten && Math.random() < dt * 4) w.emit({ x: b.x, z: b.z, r: 0.12, mass: K.mass * 0.12, tint: K.tint, type: 0 });
          if (b.gone >= 1) { list.splice(i, 1); continue; }
        }
      }
      // Things nudge each other apart.
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a.fly || b.fly || a.split || b.split || a.hop || b.hop || a.lev || b.lev || a.K.air || b.K.air || a.kind === 'hole' || b.kind === 'hole') continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) + 1e-4, min = (a.rad + b.rad) / rs * 0.85;
        if (d < min) {
          const push = (min - d) * 0.5, nx = dx / d, nz = dz / d;
          a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
          a.vx -= nx * push * 2; a.vz -= nz * push * 2; b.vx += nx * push * 2; b.vz += nz * push * 2;
        }
      }
    },
    // A body's pose for the renderer: world position, rotation, scale, cook (1 to 2 while melting).
    pose(b: Body, rs: number) {
      const shrink = b.gone ? 1 - smooth(0, 1, b.gone) : 1;
      const grow = b.grow === undefined ? 1 : 0.35 + 0.65 * smooth(0, 1, b.grow);
      const sc = Math.max(0.02, b.scale * shrink * grow * (1 - 0.08 * Math.min(b.cook, 1)));
      let q = qaxis(0, 1, 0, b.yaw);
      q = qmul(q, qaxis(1, 0, 0, b.roll));
      q = qmul(q, qaxis(0, 0, 1, b.pitch));
      if (b.tumble) q = qmul(b.tumble, q);
      return { x: b.wx ?? b.x * rs, y: b.y, z: b.wz ?? b.z * rs, q, scale: sc, cook: Math.min(b.cook, 1), melt: b.gone ? smooth(0, 1, b.gone) : 0 };
    },
  };
  return api;
}
export type Bodies = ReturnType<typeof createBodies>;
