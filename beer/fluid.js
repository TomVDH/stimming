// @ts-check
// Probe 2: a live 2-D FLIP solver in the vertical slice through the jet.
// Lengths in cm, time in s. The slice is the glass's x-y plane.
// It gives the beer's surface line across the glass and a measure of churn.
// The volumes stay with the pour model (model.js).

const SOLID = 0, AIR = 1, FLUID = 2;
// Particles per cell at rest, and the surface samples across the glass.
const PPC = 4, NS = 48;
// A mean bubble's rise speed through the beer (cm/s).
const RISE = 5;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** @typedef {{ ri: (y: number) => number, h: number, ybot: number }} Wall */

export function makeSlice() {
  let nx = 0, ny = 0, h = 0.25, x0 = 0, y0 = 0, np = 0, cap = 0;
  let u = new Float32Array(0), v = u, du = u, dv = u, pu = u, pv = u, s = u, dens = u;
  let type = new Uint8Array(0);
  // The bubble cloud: gas share per cell, carried by the flow.
  let gas = u, gas2 = u;
  let px = u, py = u, vx = u, vy = u;
  /** @type {Wall | null} */
  let wall = null;
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const sl = {
    surface: new Float32Array(NS),   // height above the flat level (cm), across x
    xmax: 5,                         // the samples span -xmax to xmax
    energy: 0,                       // mean particle speed squared
    cloud: new Float32Array(0),      // the bubble cloud, row by row, for a texture
    nx: 0, ny: 0, y0: 0, height: 1,
    get count() { return np; },
    // Build the grid for a glass.
    fit(/** @type {Wall} */ w) {
      wall = w;
      let rmax = 1;
      for (let y = w.ybot; y < w.h; y += 0.2) rmax = Math.max(rmax, w.ri(y));
      sl.xmax = rmax + 0.4;
      nx = 32;
      h = 2 * sl.xmax / nx;
      ny = Math.min(Math.ceil((w.h - w.ybot + 1.5) / h) + 1, 110);
      x0 = -sl.xmax; y0 = w.ybot - h;
      const n = nx * ny;
      u = new Float32Array(n); v = new Float32Array(n); du = new Float32Array(n); dv = new Float32Array(n);
      pu = new Float32Array(n); pv = new Float32Array(n); s = new Float32Array(n); dens = new Float32Array(n);
      type = new Uint8Array(n);
      gas = new Float32Array(n); gas2 = new Float32Array(n);
      sl.cloud = new Float32Array(n);
      sl.nx = nx; sl.ny = ny; sl.y0 = y0; sl.height = ny * h;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = x0 + (i + 0.5) * h, y = y0 + (j + 0.5) * h;
        const open = y > w.ybot && (y > w.h || Math.abs(x) < w.ri(y)) && i > 0 && i < nx - 1;
        s[i * ny + j] = open ? 1 : 0;
      }
      cap = 9000;
      px = new Float32Array(cap); py = new Float32Array(cap); vx = new Float32Array(cap); vy = new Float32Array(cap);
      sl.clear();
    },
    clear() { np = 0; sl.surface.fill(0); sl.energy = 0; gas.fill(0); sl.cloud.fill(0); },
    // The jet drives gas under the surface: at x, from top down by depth.
    addGas(x, top, depth, amount) {
      for (let i = 1; i < nx - 1; i++) {
        const dx = x0 + (i + 0.5) * h - x;
        if (Math.abs(dx) > 0.8) continue;
        for (let j = 1; j < ny - 1; j++) {
          const y = y0 + (j + 0.5) * h, c = i * ny + j;
          if (wet(c) && y < top && y > top - depth) gas[c] = Math.min(gas[c] + amount * (1 - Math.abs(dx) / 0.8), 1);
        }
      }
    },
    // Stirring frees gas all through the beer.
    seedGas(amount) { for (let c = 0; c < gas.length; c++) if (wet(c)) gas[c] = Math.min(gas[c] + amount, 1); },
    // The slice's area below a level: the particle count aims for it.
    areaBelow(level) {
      if (!wall) return 0;
      let a = 0;
      for (let y = wall.ybot; y < level; y += 0.05) a += 2 * wall.ri(y) * 0.05;
      return a;
    },
    /**
     * @param {number} dt
     * @param {{ area: number, gx: number, gy: number, level: number, jet: null | { x: number, vx: number, vy: number } }} o
     * area: the slice area the beer fills (cm²). gx, gy: gravity in the glass frame (cm/s²).
     * level: the flat level at the axis (cm). jet: where the jet lands, and its velocity.
     */
    step(dt, o) {
      if (!wall || nx === 0) return;
      const want = Math.min(Math.round(o.area / (h * h) * PPC), cap);
      // Too many particles after a sip or a spill: drop some.
      while (np > want + 12) { const k = Math.floor(rnd() * np); np--; px[k] = px[np]; py[k] = py[np]; vx[k] = vx[np]; vy[k] = vy[np]; }
      // The jet brings new particles with its speed; a slice takes a share of it.
      let add = Math.min(want - np, Math.ceil(2400 * dt));
      for (; add > 0 && np < cap; add--) {
        const jx = o.jet ? o.jet.x : (rnd() - 0.5) * wall.ri(o.level) * 1.6;
        const y = Math.max(o.level, wall.ybot + 0.2) + rnd() * 0.6;
        const r = Math.max(wall.ri(Math.min(y, wall.h - 0.1)) - 0.15, 0.1);
        px[np] = clamp(jx + (rnd() - 0.5) * 0.5, -r, r); py[np] = y;
        vx[np] = o.jet ? o.jet.vx * 0.9 : 0; vy[np] = o.jet ? o.jet.vy * 0.9 : 0;
        np++;
      }
      if (np === 0) { sl.surface.fill(0); sl.energy = 0; return; }
      const sub = 2, sdt = dt / sub;
      for (let k = 0; k < sub; k++) {
        integrate(sdt, o.gx, o.gy);
        separate(1);
        collide();
        toGrid();
        solve(30);
        fromGrid(0.92);
      }
      advectGas(dt);
      readSurface(dt);
    },
  };

  function integrate(dt, gx, gy) {
    const w = /** @type {Wall} */ (wall);
    let e = 0;
    const drag = Math.exp(-dt * 0.25);
    for (let k = 0; k < np; k++) {
      e += vx[k] * vx[k] + vy[k] * vy[k];
      // A light drag stands in for the walls' friction.
      vx[k] = vx[k] * drag + gx * dt; vy[k] = vy[k] * drag + gy * dt;
      // A speed cap keeps a particle from crossing the wall in one step.
      const sp = Math.hypot(vx[k], vy[k]);
      if (sp > 160) { vx[k] *= 160 / sp; vy[k] *= 160 / sp; }
      px[k] += vx[k] * dt; py[k] += vy[k] * dt;
    }
    sl.energy += (e / np - sl.energy) * 0.2;
  }
  // Keep each particle inside the glass.
  function collide() {
    const w = /** @type {Wall} */ (wall);
    for (let k = 0; k < np; k++) {
      if (py[k] < w.ybot + 0.03) { py[k] = w.ybot + 0.03; if (vy[k] < 0) vy[k] = 0; }
      if (py[k] > w.h + 1) { py[k] = w.h + 1; if (vy[k] > 0) vy[k] = 0; }
      const r = Math.max(w.ri(Math.min(py[k], w.h - 0.05)) - 0.06, 0.05);
      if (px[k] > r) { px[k] = r; if (vx[k] > 0) vx[k] = 0; } else if (px[k] < -r) { px[k] = -r; if (vx[k] < 0) vx[k] = 0; }
    }
  }
  // Push apart particles that overlap; without this they stack in one layer.
  // A counting sort puts them in cells one diameter wide.
  let cellStart = new Int32Array(0), cellIds = new Int32Array(0);
  function separate(iters) {
    const rad = 0.3 * h, sp = 2.2 * rad, inv = 1 / sp, min = 2 * rad;
    const cx = Math.ceil(nx * h * inv) + 1, cy = Math.ceil(ny * h * inv) + 1, nc = cx * cy;
    if (cellStart.length !== nc + 1) cellStart = new Int32Array(nc + 1);
    if (cellIds.length < np) cellIds = new Int32Array(cap);
    const cellOf = k => clamp(Math.floor((px[k] - x0) * inv), 0, cx - 1) * cy + clamp(Math.floor((py[k] - y0) * inv), 0, cy - 1);
    cellStart.fill(0);
    for (let k = 0; k < np; k++) cellStart[cellOf(k)]++;
    let first = 0;
    for (let c = 0; c < nc; c++) { first += cellStart[c]; cellStart[c] = first; }
    cellStart[nc] = first;
    for (let k = 0; k < np; k++) cellIds[--cellStart[cellOf(k)]] = k;
    for (let it = 0; it < iters; it++) {
      for (let k = 0; k < np; k++) {
        const ci = clamp(Math.floor((px[k] - x0) * inv), 0, cx - 1), cj = clamp(Math.floor((py[k] - y0) * inv), 0, cy - 1);
        for (let a = Math.max(ci - 1, 0); a <= Math.min(ci + 1, cx - 1); a++) for (let b = Math.max(cj - 1, 0); b <= Math.min(cj + 1, cy - 1); b++) {
          const c = a * cy + b;
          for (let q = cellStart[c]; q < cellStart[c + 1]; q++) {
            const o = cellIds[q];
            if (o === k) continue;
            let dx = px[o] - px[k], dy = py[o] - py[k];
            const d2 = dx * dx + dy * dy;
            if (d2 > min * min) continue;
            let d = Math.sqrt(d2);
            // Two particles at one point part along a fixed direction.
            if (d < 1e-6) { dx = 0; dy = 1e-3; d = 1e-3; }
            const push = 0.5 * (min - d) / d;
            px[k] -= dx * push; py[k] -= dy * push; px[o] += dx * push; py[o] += dy * push;
          }
        }
      }
    }
  }

  // Bilinear weights for one particle on a grid shifted by (ox, oy).
  const W = new Float32Array(4), I = new Int32Array(4);
  function weights(k, ox, oy) {
    const x = clamp(px[k] - x0, h, (nx - 1) * h) - ox, y = clamp(py[k] - y0, h, (ny - 1) * h) - oy;
    const i0 = Math.min(Math.floor(x / h), nx - 2), j0 = Math.min(Math.floor(y / h), ny - 2);
    const tx = x / h - i0, ty = y / h - j0;
    W[0] = (1 - tx) * (1 - ty); W[1] = tx * (1 - ty); W[2] = tx * ty; W[3] = (1 - tx) * ty;
    I[0] = i0 * ny + j0; I[1] = (i0 + 1) * ny + j0; I[2] = (i0 + 1) * ny + j0 + 1; I[3] = i0 * ny + j0 + 1;
  }

  function toGrid() {
    const n = nx * ny;
    pu.set(u); pv.set(v);
    u.fill(0); v.fill(0); du.fill(0); dv.fill(0); dens.fill(0);
    for (let c = 0; c < n; c++) type[c] = s[c] === 0 ? SOLID : AIR;
    for (let k = 0; k < np; k++) {
      const i = clamp(Math.floor((px[k] - x0) / h), 0, nx - 1), j = clamp(Math.floor((py[k] - y0) / h), 0, ny - 1);
      if (type[i * ny + j] === AIR) type[i * ny + j] = FLUID;
      weights(k, 0, h / 2);
      for (let q = 0; q < 4; q++) { u[I[q]] += vx[k] * W[q]; du[I[q]] += W[q]; }
      weights(k, h / 2, 0);
      for (let q = 0; q < 4; q++) { v[I[q]] += vy[k] * W[q]; dv[I[q]] += W[q]; }
      weights(k, h / 2, h / 2);
      for (let q = 0; q < 4; q++) dens[I[q]] += W[q];
    }
    for (let c = 0; c < n; c++) { if (du[c] > 0) u[c] /= du[c]; if (dv[c] > 0) v[c] /= dv[c]; }
    // No flow through a wall face.
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const c = i * ny + j, solid = s[c] === 0;
      if (solid || (i > 0 && s[c - ny] === 0)) u[c] = 0;
      if (solid || (j > 0 && s[c - 1] === 0)) v[c] = 0;
    }
    pu.set(u); pv.set(v);
  }

  // Gauss-Seidel with over-relaxation; crowded cells push out (drift correction).
  function solve(iters) {
    for (let it = 0; it < iters; it++) {
      for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) {
        const c = i * ny + j;
        if (type[c] !== FLUID) continue;
        const sx0 = s[c - ny], sx1 = s[c + ny], sy0 = s[c - 1], sy1 = s[c + 1], ss = sx0 + sx1 + sy0 + sy1;
        if (ss === 0) continue;
        let div = u[c + ny] - u[c] + v[c + 1] - v[c];
        const over = dens[c] - PPC;
        if (over > 0) div -= Math.min(over, 4) * 1.0;
        const p = -div / ss * 1.9;
        u[c] -= sx0 * p; u[c + ny] += sx1 * p; v[c] -= sy0 * p; v[c + 1] += sy1 * p;
      }
    }
  }

  // FLIP: a particle takes the grid's change in velocity, blended with the grid's value.
  function fromGrid(flip) {
    for (let comp = 0; comp < 2; comp++) {
      const f = comp === 0 ? u : v, prev = comp === 0 ? pu : pv, pvel = comp === 0 ? vx : vy, off = comp === 0 ? ny : 1;
      for (let k = 0; k < np; k++) {
        weights(k, comp === 0 ? 0 : h / 2, comp === 0 ? h / 2 : 0);
        let d = 0, pic = 0, corr = 0;
        for (let q = 0; q < 4; q++) {
          const c = I[q];
          // A face counts when fluid lies on either side of it.
          if (type[c] === AIR && (c - off < 0 || type[c - off] === AIR)) continue;
          d += W[q]; pic += W[q] * f[c]; corr += W[q] * (f[c] - prev[c]);
        }
        if (d > 0) pvel[k] = (1 - flip) * pic / d + flip * (pvel[k] + corr / d);
      }
    }
  }

  // Beer fills a cell by its density; a cell with no particle this step can still be wet.
  const wet = c => s[c] !== 0 && dens[c] > 1;

  // Carry the cloud with the flow, plus its own rise; it leaves at the surface.
  function advectGas(dt) {
    const at = (fx, fy) => {
      const i0 = clamp(Math.floor(fx), 0, nx - 2), j0 = clamp(Math.floor(fy), 0, ny - 2), tx = clamp(fx - i0, 0, 1), ty = clamp(fy - j0, 0, 1);
      const c = i0 * ny + j0;
      return (gas[c] * (1 - tx) + gas[c + ny] * tx) * (1 - ty) + (gas[c + 1] * (1 - tx) + gas[c + ny + 1] * tx) * ty;
    };
    const out = Math.exp(-dt * 6);
    for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) {
      const c = i * ny + j;
      if (!wet(c)) { gas2[c] = 0; continue; }
      const ux = 0.5 * (u[c] + u[c + ny]), uy = 0.5 * (v[c] + v[c + 1]) + RISE;
      let g = at(i - ux * dt / h, j - uy * dt / h);
      if (dens[c + 1] < 0.5 && s[c + 1] !== 0) g *= out;
      gas2[c] = g;
    }
    const t = gas; gas = gas2; gas2 = t;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) sl.cloud[j * nx + i] = gas[i * ny + j];
  }

  // The top of the fluid in each column, less the best straight line through it.
  const col = new Float32Array(64), ok = new Uint8Array(64), raw = new Float32Array(NS);
  function readSurface(dt) {
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < nx; i++) {
      ok[i] = 0;
      for (let j = ny - 2; j > 0; j--) {
        const c = i * ny + j;
        if (dens[c] > PPC * 0.45 && s[c] !== 0) {
          // The cell above holds part of the surface.
          col[i] = y0 + (j + 0.5) * h + clamp(dens[c + 1] / PPC, 0, 1) * h;
          ok[i] = 1;
          const x = x0 + (i + 0.5) * h;
          n++; sx += x; sy += col[i]; sxx += x * x; sxy += x * col[i];
          break;
        }
      }
    }
    const den = n * sxx - sx * sx, b = n > 2 && Math.abs(den) > 1e-6 ? (n * sxy - sx * sy) / den : 0, a = n > 0 ? (sy - b * sx) / n : 0;
    for (let q = 0; q < NS; q++) {
      const x = -sl.xmax + (q + 0.5) / NS * 2 * sl.xmax, f = (x - x0) / h - 0.5;
      const i0 = clamp(Math.floor(f), 0, nx - 2), t = clamp(f - i0, 0, 1);
      raw[q] = ok[i0] && ok[i0 + 1] ? clamp(col[i0] * (1 - t) + col[i0 + 1] * t - (a + b * x), -1.5, 1.5) : 0;
    }
    const k = 1 - Math.exp(-dt / 0.06);
    for (let q = 0; q < NS; q++) {
      const m = (raw[Math.max(q - 1, 0)] + 2 * raw[q] + raw[Math.min(q + 1, NS - 1)]) / 4;
      sl.surface[q] += (m - sl.surface[q]) * k;
    }
  }
  return sl;
}
