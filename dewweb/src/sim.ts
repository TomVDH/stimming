// Dew web physics: Verlet nodes, silk constraints, drops that let go and fall.
import { type Web, ON, FALLING, GONE, R_MEAN } from './web.ts';
import { GROWN, FOLD, dryAt } from './dawn.ts';

// Fixed step for the solver.
const H = 1 / 120;
// Silk passes per step; more passes carry a pluck further each step.
const ITER = 6;
// Pull back to the rest shape, per second squared: tension and gravity in one.
const HOME = 30;
// Velocity kept per step.
const DAMP = 0.982;
// Gravity on free drops, world units per second squared.
const G = 18;
// The node speed at which a mean drop lets go.
const LETGO = 0.32;
// The grid cell for drop hits.
const CELL = 0.06;

export interface Sim {
  step(dt: number, calm: boolean): boolean;
  pluck(node: number, ox: number, oy: number): void;
  across(node: number): [number, number];
  hold(node: number, x: number, y: number): void;
  release(): void;
  nearest(x: number, y: number, maxD: number): number;
  dropPos(i: number): [number, number];
  dawn(u: number, dt: number): void;
  falling: number;
  // Drop hits since the last drain: x and the merged radius.
  hits: number[];
}

export function makeSim(w: Web, rand: () => number = Math.random): Sim {
  let held = -1, hx = 0, hy = 0, acc = 0, falling = 0;
  const hits: number[] = [];
  // The neighbour lists, for plucks that move a short run of silk.
  const nb: number[][] = Array.from({ length: w.n }, () => []);
  for (let e = 0; e < w.ne; e++) { nb[w.ea[e]].push(w.eb[e]); nb[w.eb[e]].push(w.ea[e]); }
  const grid = new Map<number, number[]>();

  function dropPos(i: number): [number, number] {
    if (w.dst[i] !== ON) return [w.dx[i], w.dy[i]];
    const e = w.de[i], a = w.ea[e], b = w.eb[e], t = w.dt[i];
    // A drop hangs below its thread.
    return [w.x[a] + (w.x[b] - w.x[a]) * t, w.y[a] + (w.y[b] - w.y[a]) * t - w.dr[i] * 0.32];
  }
  function dropVel(i: number): [number, number] {
    const e = w.de[i], a = w.ea[e], b = w.eb[e], t = w.dt[i];
    const vx = (w.x[a] - w.px[a]) * (1 - t) + (w.x[b] - w.px[b]) * t;
    const vy = (w.y[a] - w.py[a]) * (1 - t) + (w.y[b] - w.py[b]) * t;
    return [vx / H, vy / H];
  }
  // A drop leaves its thread; the thread springs up a little.
  function letGo(i: number) {
    const [x, y] = dropPos(i), [vx, vy] = dropVel(i);
    const e = w.de[i], k = w.dr[i] / R_MEAN * 0.0009;
    for (const n of [w.ea[e], w.eb[e]]) if (!w.pin[n]) w.py[n] -= k;
    w.dst[i] = FALLING; w.de[i] = -1;
    w.dr[i] *= w.dk[i]; w.dk[i] = 1;
    w.dx[i] = x; w.dy[i] = y; w.dvx[i] = vx * 0.6; w.dvy[i] = vy * 0.6;
    falling++;
  }

  function solve() {
    const { x, y, px, py, rx, ry, pin } = w;
    const k = HOME * H * H;
    for (let i = 0; i < w.n; i++) {
      if (pin[i]) continue;
      const vx = (x[i] - px[i]) * DAMP, vy = (y[i] - py[i]) * DAMP;
      px[i] = x[i]; py[i] = y[i];
      x[i] += vx + (rx[i] - x[i]) * k;
      y[i] += vy + (ry[i] - y[i]) * k;
    }
    for (let it = 0; it < ITER; it++) {
      for (let e = 0; e < w.ne; e++) {
        const a = w.ea[e], b = w.eb[e];
        const dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy) || 1e-9;
        // Silk takes no push: a short edge stays slack.
        if (d <= w.el[e]) continue;
        const f = (d - w.el[e]) / d, wa = pin[a] ? 0 : 1, wb = pin[b] ? 0 : 1, s = wa + wb;
        if (!s) continue;
        x[a] += dx * f * wa / s; y[a] += dy * f * wa / s;
        x[b] -= dx * f * wb / s; y[b] -= dy * f * wb / s;
      }
      if (held >= 0) { x[held] = hx; y[held] = hy; }
    }
  }

  // Shaken drops let go; big drops go first.
  function shed(dt: number, calm: boolean) {
    const lim = LETGO * (calm ? 1.6 : 1);
    for (let i = 0; i < w.nd; i++) {
      if (w.dst[i] !== ON) continue;
      const [vx, vy] = dropVel(i);
      // A drying drop holds on as it shrinks.
      const over = Math.hypot(vx, vy) * (w.dr[i] * w.dk[i] / R_MEAN) / lim - 1;
      if (over > 0 && rand() < Math.min(1, over * dt * 25)) letGo(i);
    }
  }

  // Free drops fall; a hit drop joins the fall, its volume added.
  function fall(dt: number) {
    grid.clear();
    for (let i = 0; i < w.nd; i++) {
      if (w.dst[i] !== ON || w.dk[i] < 0.05) continue;
      const [x, y] = dropPos(i), key = (Math.floor(x / CELL) + 512) * 4096 + Math.floor(y / CELL) + 512;
      const c = grid.get(key);
      if (c) c.push(i); else grid.set(key, [i]);
    }
    for (let i = 0; i < w.nd; i++) {
      if (w.dst[i] !== FALLING) continue;
      w.dvy[i] -= G * dt;
      w.dx[i] += w.dvx[i] * dt; w.dy[i] += w.dvy[i] * dt;
      if (w.dy[i] < -2.2) { w.dst[i] = GONE; falling--; continue; }
      const cx = Math.floor(w.dx[i] / CELL), cy = Math.floor(w.dy[i] / CELL);
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
        const c = grid.get((gx + 512) * 4096 + gy + 512);
        if (!c) continue;
        for (const j of c) {
          if (w.dst[j] !== ON) continue;
          const [x, y] = dropPos(j);
          if (Math.hypot(x - w.dx[i], y - w.dy[i]) > w.dr[i] + w.dr[j] * w.dk[j]) continue;
          // The hit tugs its thread down.
          const e = w.de[j];
          for (const n of [w.ea[e], w.eb[e]]) if (!w.pin[n]) w.py[n] += w.dr[j] * 0.08;
          w.dr[i] = Math.cbrt(w.dr[i] ** 3 + (w.dr[j] * w.dk[j]) ** 3);
          w.dst[j] = GONE; w.de[j] = -1;
          if (hits.length < 64) hits.push(w.dx[i], w.dr[i]);
        }
      }
    }
  }

  return {
    get falling() { return falling; },
    hits,
    dropPos,
    step(dt, calm) {
      acc = Math.min(acc + dt, 0.1);
      let moving = false;
      while (acc >= H) {
        acc -= H;
        solve();
      }
      shed(dt, calm);
      fall(dt);
      let e = 0;
      for (let i = 0; i < w.n; i++) e = Math.max(e, Math.abs(w.x[i] - w.px[i]) + Math.abs(w.y[i] - w.py[i]), Math.abs(w.x[i] - w.rx[i]) * 0.02 + Math.abs(w.y[i] - w.ry[i]) * 0.02);
      moving = e > 8e-6 || held >= 0 || falling > 0;
      return moving;
    },
    // The dawn: dew grows on its home silk, then the sun dries it.
    dawn(u, dt) {
      const grow = u < GROWN || u > FOLD;
      for (let i = 0; i < w.nd; i++) {
        if (w.dst[i] === FALLING) continue;
        if (w.dst[i] === GONE) {
          // Bare silk beads again while the dew forms.
          if (!grow || rand() > dt * 0.25) continue;
          w.dst[i] = ON; w.de[i] = w.he[i]; w.dt[i] = w.ht[i]; w.dr[i] = w.hr[i] * 0.2; w.dk[i] = 1;
        }
        if (grow) {
          // A dried drop starts again small.
          if (w.dk[i] < 0.02) w.dr[i] = w.hr[i] * 0.2;
          w.dr[i] += (w.hr[i] * 1.1 - w.dr[i]) * Math.min(1, dt * 0.06);
          w.dk[i] = Math.min(1, w.dk[i] + dt * 0.2);
        } else {
          const [x, y] = dropPos(i), t = dryAt(x, y, w.ds[i]);
          w.dk[i] = Math.min(w.dk[i], 1 - Math.min(1, Math.max(0, (u - t) / 0.06)));
        }
      }
    },
    // A pluck pulls the node and a short run of silk aside; tension snaps it back.
    pluck(n, ox, oy) {
      const seen = new Set([n]);
      let ring = [n], k = 1;
      for (let d = 0; d < 5; d++) {
        const next: number[] = [];
        for (const i of ring) {
          if (!w.pin[i]) { w.x[i] += ox * k; w.y[i] += oy * k; w.px[i] += ox * k; w.py[i] += oy * k; }
          for (const j of nb[i]) if (!seen.has(j)) { seen.add(j); next.push(j); }
        }
        ring = next; k *= 0.62;
      }
    },
    // The unit normal to the silk at a node.
    across(n) {
      const m = nb[n];
      if (m.length < 2) return [0, 1];
      const dx = w.x[m[1]] - w.x[m[0]], dy = w.y[m[1]] - w.y[m[0]], d = Math.hypot(dx, dy) || 1;
      return [-dy / d, dx / d];
    },
    hold(n, x, y) { held = w.pin[n] ? -1 : n; hx = x; hy = y; },
    release() { held = -1; },
    nearest(x, y, maxD) {
      let best = -1, bd = maxD * maxD;
      for (let i = 0; i < w.n; i++) {
        const d = (w.x[i] - x) ** 2 + (w.y[i] - y) ** 2;
        if (d < bd && !w.pin[i]) { bd = d; best = i; }
      }
      return best;
    },
  };
}
