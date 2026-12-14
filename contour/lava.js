// Contour map lava: a vent pours molten rock that runs down the land.
// Each cell holds a thickness in metres and a heat from 1 (molten) to 0.
// Hot lava runs; cool lava stiffens; cold lava turns to rock in the height grid.
// Water quenches lava at once, so a flow into the sea builds new land.
import { N, H_MAX } from './terrain.js?v=20261213b';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// A fixed sub-step keeps the flow stable at any frame rate.
const SUB = 1 / 60;
// Eight neighbours; a diagonal pulls less by its longer reach.
const DX = [-1, 1, 0, 0, -1, 1, -1, 1], DY = [0, 0, -1, 1, -1, -1, 1, 1];
const WT = [1, 1, 1, 1, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2];

export function makeLava(T) {
  // th: thickness in metres; q: heat times thickness, carried with the melt.
  const th = new Float32Array(N * N), q = new Float32Array(N * N);
  const dTh = new Float32Array(N * N), dQ = new Float32Array(N * N);
  // The box that holds lava, and the box that changed since the last upload.
  const box = [N, N, -1, -1], dirty = [N, N, -1, -1];
  const grow = (b, x0, y0, x1, y1) => {
    b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], y0);
    b[2] = Math.max(b[2], x1); b[3] = Math.max(b[3], y1);
  };
  let acc = 0, frozeBox = null;
  // Melt poured this frame, and melt that met water, for the sound.
  let poured = 0, quenched = 0;

  // Pours melt round a vent: metres a second at its centre.
  function pour(cx, cy, rate, dt) {
    const R = 2.5, x0 = Math.max(1, Math.floor(cx - R * 2)), x1 = Math.min(N - 2, Math.ceil(cx + R * 2));
    const y0 = Math.max(1, Math.floor(cy - R * 2)), y1 = Math.min(N - 2, Math.ceil(cy + R * 2));
    if (x1 < x0 || y1 < y0) return;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d2 = (x - cx) ** 2 + (y - cy) ** 2;
      const a = rate * dt * Math.exp(-d2 / (2 * R * R));
      if (a < 1e-4) continue;
      const c = y * N + x;
      th[c] += a; q[c] += a;
      poured += a;
    }
    grow(box, x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    grow(dirty, x0, y0, x1, y1);
  }

  // One sub-step of flow, cooling and freezing inside the box.
  function sub(wetAt) {
    const x0 = Math.max(1, box[0]), y0 = Math.max(1, box[1]), x1 = Math.min(N - 2, box[2]), y1 = Math.min(N - 2, box[3]);
    if (x1 < x0 || y1 < y0) return false;
    const h = T.h;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) { const c = y * N + x; dTh[c] = 0; dQ[c] = 0; }
    // Flow: melt above its yield runs toward lower surfaces.
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = y * N + x, L = th[c];
      if (L < 0.05) continue;
      const heat = q[c] / L;
      // Cool lava holds a thicker skin before it moves.
      const yieldM = 0.3 + 5 * (1 - heat) * (1 - heat);
      const mob = L - yieldM;
      if (mob <= 0) continue;
      const s = h[c] + L;
      let sum = 0;
      const want = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let k = 0; k < 8; k++) {
        const n = c + DY[k] * N + DX[k], d = (s - h[n] - th[n]) * WT[k];
        if (d > 0) { want[k] = d; sum += d; }
      }
      if (sum <= 0) continue;
      // Hot melt runs fast; the amount never levels past the lowest neighbour.
      const move = Math.min(mob, sum / 9) * (0.15 + 0.6 * heat * heat);
      const f = move / sum;
      for (let k = 0; k < 8; k++) {
        if (!want[k]) continue;
        const n = c + DY[k] * N + DX[k], m = want[k] * f;
        dTh[n] += m; dQ[n] += m * heat;
      }
      dTh[c] -= move; dQ[c] -= move * heat;
    }
    // Apply, cool and freeze. The box shrinks to the lava that is left.
    let nx0 = N, ny0 = N, nx1 = -1, ny1 = -1, froze = false;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      const c = y * N + x;
      let L = th[c] + dTh[c], Q = q[c] + dQ[c];
      if (L <= 1e-4) { if (th[c]) { th[c] = 0; q[c] = 0; } continue; }
      let heat = clamp(Q / L, 0, 1);
      // Thin sheets lose heat fast; water quenches at once.
      const wet = wetAt(c);
      heat -= SUB * (wet ? 2.2 : 0.022 + 0.1 / (1 + L));
      if (wet) quenched += L * SUB;
      heat = Math.max(0, heat);
      // Cold melt turns to rock, a share each sub-step.
      const fr = L * clamp((0.32 - heat) / 0.32, 0, 1) * SUB * (wet ? 6 : 1.2);
      const freeze = L - fr < 0.03 ? L : fr;
      if (freeze > 0) { h[c] = Math.min(H_MAX, h[c] + freeze); L -= freeze; froze = true; frozeBox = frozeBox || [N, N, -1, -1]; grow(frozeBox, x, y, x, y); }
      th[c] = L; q[c] = L * heat;
      if (L > 0) { nx0 = Math.min(nx0, x); ny0 = Math.min(ny0, y); nx1 = Math.max(nx1, x); ny1 = Math.max(ny1, y); }
    }
    grow(dirty, x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    box[0] = nx0 - 1; box[1] = ny0 - 1; box[2] = nx1 + 1; box[3] = ny1 + 1;
    return nx1 >= 0 || froze;
  }

  /**
   * Moves the lava on by dt. vent: [cx, cy, rate] while a vent pours, or null.
   * wetAt(c): true where a cell stands under the sea or a lake.
   * Returns { busy, froze, poured, quenched }; froze is the box that turned to rock.
   */
  function step(dt, vent, wetAt) {
    poured = 0; quenched = 0;
    if (vent) pour(vent[0], vent[1], vent[2], dt);
    // A slow frame runs up to eight sub-steps, so the flow keeps its pace.
    acc = Math.min(acc + dt, SUB * 8);
    let busy = false;
    while (acc >= SUB) { acc -= SUB; busy = sub(wetAt) || busy; }
    const froze = frozeBox;
    frozeBox = null;
    return { busy: busy || box[2] >= box[0], froze, poured, quenched };
  }

  function take() {
    if (dirty[2] < dirty[0]) return null;
    const r = [Math.max(0, dirty[0]), Math.max(0, dirty[1]), Math.min(N - 1, dirty[2]), Math.min(N - 1, dirty[3])];
    dirty[0] = dirty[1] = N; dirty[2] = dirty[3] = -1;
    return r;
  }
  function clear() { th.fill(0); q.fill(0); grow(dirty, 0, 0, N - 1, N - 1); box[0] = box[1] = N; box[2] = box[3] = -1; }
  // The thickness and heat at a cell, for the sound and the hover.
  const at = c => (th[c] > 0 ? [th[c], q[c] / th[c]] : [0, 0]);
  return { th, q, step, take, clear, at, get active() { return box[2] >= box[0]; } };
}
