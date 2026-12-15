// @ts-check
// Megacity: Vancouver tower floors as real apartments.
// A core and a corridor ring sit mid-plate; suites take the ring.
// Plans are rectangles in world metres, [x0, z0, x1, z1].
import { rng } from './models.js';

/** Area range in m2 for each suite type. */
export const UNIT_AREA = Object.freeze({
  studio: [26, 52],
  '1bed': [44, 72],
  '1bed+den': [58, 90],
  '2bed': [62, 120],
  penthouse: [150, Infinity],
});

const COR = 1.5;
const MIN_MID = 4.9;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const item = (name, w, flex = 0) => ({ name, w, flex });

// Widths of items along a run; spare length goes to the flex items.
function widths(items, len) {
  const sum = items.reduce((a, it) => a + it.w, 0);
  if (len < sum) return items.map(it => it.w * len / sum);
  const wt = items.map(it => it.flex);
  if (!wt.some(Boolean)) wt[0] = 1;
  const tot = wt.reduce((a, b) => a + b, 0);
  return items.map((it, i) => it.w + (len - sum) * wt[i] / tot);
}

// One lobe: a strip of suite along a face, in a frame of s (along) and t (inward).
// Rows: a glass band at the face and an inboard strip behind it.
function lobe(o) {
  const { org, es, et, len, dep, nn = 0, rows } = o;
  const out = [];
  const to = (s, t) => [org[0] + es[0] * s + et[0] * t, org[1] + es[1] * s + et[1] * t];
  const add = (name, s0, t0, s1, t1, cont = false) => {
    const a = to(s0, t0), b = to(s1, t1);
    out.push({ name, cont, rect: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])] });
  };
  for (const row of rows) {
    const s0 = row.s0 ?? 0, s1 = row.s1 ?? len, w = widths(row.items, s1 - s0);
    let s = s0;
    row.items.forEach((it, i) => {
      const e = s + w[i];
      // The first band room wraps a notch: its tail runs inboard past the recess.
      if (row.notch && nn > 0 && i === 0) { add(it.name, nn, row.t0, e, row.t1); add(it.name, 0, row.t0 + nn, nn, dep, true); }
      else add(it.name, s, row.t0, e, row.t1);
      s = e;
    });
  }
  return out;
}

const stripDepth = dep => clamp(dep - 3.3, 2.1, 2.4);

// A straight suite between two corner suites.
function midRows(len, dep, area, flip, den) {
  const g = dep - stripDepth(dep), sd = stripDepth(dep);
  let type, band, strip;
  if (area < 46) {
    type = 'studio';
    band = [item('LIV', 3.6, 1)];
    strip = [item('ENT', 1.3), item('BA', 1.7), ...(len >= 6.2 ? [item('W/D', 0.8)] : []), item('KIT', 2.2, 1)];
  } else if (area < 62 || !den) {
    type = '1bed';
    band = [item('LIV', 3.3, 1), item('BED', 3.1, 0.35)];
    strip = [item('ENT', 1.2), item('KIT', 2.2, 1), item('W/D', 0.8), item('BA', 1.6)];
  } else {
    type = '1bed+den';
    band = [item('LIV', 3.5, 1), item('BED', 3.2, 0.35)];
    strip = [item('ENT', 1.2), item('KIT', 2.2, 1), item('W/D', 0.8), item('DEN', 2.1, 0.3), item('BA', 1.6)];
  }
  if (flip) { band = band.slice().reverse(); strip = strip.slice().reverse(); }
  return { type, rows: [{ t0: 0, t1: g, items: band }, { t0: g, t1: dep, items: strip }] };
}

/**
 * Real floor plans for every stack: a typical floor and a penthouse floor.
 * @param {ReturnType<typeof import('./vancouver.js').vanLayout>} L
 * @param {number} seed
 */
export function vanUnits(L, seed) {
  const spec = L.spec;
  const floors = [];
  L.stacks.forEach((st, si) => {
    const r = rng(seed * 53 + si * 17 + 11);
    const W = st.w, D = st.d, X0 = st.cx - W / 2, Z0 = st.cz - D / 2;
    const n = st.f0 ? 0 : spec.notch ?? 0, cut = n ? spec.notches : [0, 0, 0, 0];
    // Corners: front left, front right, back right, back left. u runs right, v runs to the front.
    const CORN = [[0, D, 1, -1], [W, D, -1, -1], [W, 0, -1, 1], [0, 0, 1, 1]];
    const nnOf = k => (cut[k] ? n : 0);
    const notches = CORN.map(([cu, cv, sx, sz], k) => nnOf(k) ? [Math.min(cu, cu + sx * n), Math.min(cv, cv + sz * n), Math.max(cu, cu + sx * n), Math.max(cv, cv + sz * n)] : null).filter(Boolean);
    const cw = clamp(W * 0.3, 5.4, 9.2), cd = clamp(D * 0.28, 5.6, 7.2);
    const dL = (W - cw - 2 * COR) / 2, dF = (D - cd - 2 * COR) / 2;
    const core = [dL + COR, dF + COR, W - dL - COR, D - dF - COR];
    const toWorld = q => [X0 + q[0], Z0 + q[1], X0 + q[2], Z0 + q[3]];
    // True when a point lies outside the plate or inside a notch.
    const outside = (u, v) => u < 0 || u > W || v < 0 || v > D || notches.some(q => u > q[0] && u < q[2] && v > q[1] && v < q[3]);
    // Glass: a room edge runs along the exterior for at least one metre.
    const touchesGlass = q => {
      const step = 0.25, e = 0.06;
      let len = 0;
      for (let u = q[0] + step / 2; u < q[2]; u += step) {
        if (outside(u, q[1] - e)) len += step;
        if (outside(u, q[3] + e)) len += step;
      }
      for (let v = q[1] + step / 2; v < q[3]; v += step) {
        if (outside(q[0] - e, v)) len += step;
        if (outside(q[2] + e, v)) len += step;
      }
      return len >= 1;
    };
    const suiteOf = (type, parts) => {
      const rooms = parts.flat().map(p => ({ name: p.name, rect: toWorld(p.rect), glass: touchesGlass(p.rect), cont: p.cont }));
      const area = parts.flat().reduce((a, p) => a + (p.rect[2] - p.rect[0]) * (p.rect[3] - p.rect[1]), 0);
      return { type, area, rooms };
    };
    const base = { stack: si, plate: toWorld([0, 0, W, D]), notches: notches.map(toWorld), core: [toWorld(core)] };

    // Typical floor.
    {
      const cor = [
        [dL, dF, dL + COR, D - dF], [W - dL - COR, dF, W - dL, D - dF],
        [dL + COR, dF, W - dL - COR, dF + COR], [dL + COR, D - dF - COR, W - dL - COR, D - dF],
      ];
      // Corner suites, minimal first: a is the long lobe, b the short return.
      const diag = r() < 0.5 ? 0 : 1;
      const cs = CORN.map((_, k) => {
        const nn = nnOf(k), mode = r() < 0.5 ? 'x' : 'z', sq = mode === 'x' ? dL : dF, dep = mode === 'x' ? dF : dL;
        const Lw = Math.max(4.2, nn + 3), want1 = (k + diag) % 2 === 1 && r() < 0.75;
        const a2 = Math.max(sq, Lw + 3.4, nn + 5.9), a1 = Math.max(sq + 3.7, Lw + 3.2, nn + 5.5);
        const one = want1 && a1 * dep - nn * nn <= 66;
        return { k, nn, mode, sq, dep, Lw, type: one ? '1bed' : '2bed', a: one ? a1 : a2, b: one ? 0 : 3.4 };
      });
      const extX = c => (c.mode === 'x' ? c.a - c.sq : c.b);
      const extZ = c => (c.mode === 'z' ? c.a - c.sq : c.b);
      const setX = (c, v) => { if (c.mode === 'x') c.a = c.sq + v; else c.b = v; };
      const setZ = (c, v) => { if (c.mode === 'z') c.a = c.sq + v; else c.b = v; };
      // Sides: the two corners on a side, the free length between their squares, and the accessors.
      const sides = [
        { c: [0, 1], free: W - 2 * dL, get: extX, set: setX },
        { c: [3, 2], free: W - 2 * dL, get: extX, set: setX },
        { c: [0, 3], free: D - 2 * dF, get: extZ, set: setZ },
        { c: [1, 2], free: D - 2 * dF, get: extZ, set: setZ },
      ];
      // A one-bed corner has no return: it grows one into a two-bed there.
      for (const sd of sides) {
        const m = sd.free - sd.c.reduce((a, k) => a + sd.get(cs[k]), 0);
        if (m < MIN_MID) for (const k of sd.c) if (cs[k].type === '1bed' && sd.get(cs[k]) < cs[k].a - cs[k].sq - 0.01 && cs[k].b === 0) { cs[k].type = '2bed'; cs[k].b = 3.4; cs[k].a = Math.max(cs[k].sq, cs[k].Lw + 3.4, cs[k].nn + 5.9); }
      }
      // A leftover too short for a suite goes to both corners.
      for (const sd of sides) {
        const m = sd.free - sd.c.reduce((a, k) => a + sd.get(cs[k]), 0);
        if (m < MIN_MID) for (const k of sd.c) sd.set(cs[k], sd.get(cs[k]) + m / 2);
      }
      const suites = [];
      const flipB = () => r() < 0.5;
      cs.forEach((c, k) => {
        const [cu, cv, sx, sz] = CORN[k];
        const dB = c.mode === 'x' ? dL : dF, sdA = stripDepth(c.dep), gA = c.dep - sdA, sdB = stripDepth(dB), gB = dB - sdB;
        const A = c.mode === 'x'
          ? { org: [cu, cv], es: [sx, 0], et: [0, sz] }
          : { org: [cu, cv], es: [0, sz], et: [sx, 0] };
        const B = c.mode === 'x'
          ? { org: [cu, cv + sz * dF], es: [0, sz], et: [sx, 0] }
          : { org: [cu + sx * dL, cv], es: [sx, 0], et: [0, sz] };
        const bandA = { t0: 0, t1: gA, notch: true, items: [item('LIV', c.Lw, 0.6), item('BED', 3.4, 0.4)] };
        let stripA;
        if (c.type === '2bed') stripA = [{ t0: gA, t1: c.dep, s0: c.nn, items: [item('KIT', 2.4, 1), item('W/D', 0.8), item('BA', 1.7)] }];
        else {
          // A long one-bed gains a den behind the entry.
          const den = c.a * c.dep - c.nn * c.nn > 66 && c.a - c.sq >= 5.4;
          if (den) c.type = '1bed+den';
          stripA = [
            { t0: gA, t1: c.dep, s0: c.nn, s1: c.sq, items: [item('KIT', 2.4, 1)] },
            { t0: gA, t1: c.dep, s0: c.sq, items: [item('ENT', 1.3, 1), ...(den ? [item('DEN', 2.1, 0.5)] : []), item('W/D', 0.8), item('BA', 1.6)] },
          ];
        }
        const parts = [lobe({ ...A, len: c.a, dep: c.dep, nn: c.nn, rows: [bandA, ...stripA] })];
        if (c.type === '2bed') {
          let strip = [item('ENT', 1.4, 1), item('BA', 1.8)];
          if (flipB()) strip = strip.reverse();
          parts.push(lobe({ ...B, len: c.b, dep: dB, rows: [{ t0: 0, t1: gB, items: [item('BED', 3.4, 1)] }, { t0: gB, t1: dB, items: strip }] }));
        }
        suites.push(suiteOf(c.type, parts));
      });
      // Straight suites between the corners.
      const mids = [
        { from: dL + extX(cs[0]), to: W - dL - extX(cs[1]), dep: dF, org: v => [v, D], es: [1, 0], et: [0, -1] },
        { from: dL + extX(cs[3]), to: W - dL - extX(cs[2]), dep: dF, org: v => [v, 0], es: [1, 0], et: [0, 1] },
        { from: D - dF - extZ(cs[0]), to: dF + extZ(cs[3]), dep: dL, org: v => [0, v], es: [0, -1], et: [1, 0] },
        { from: D - dF - extZ(cs[1]), to: dF + extZ(cs[2]), dep: dL, org: v => [W, v], es: [0, -1], et: [-1, 0] },
      ];
      for (const m of mids) {
        const len = Math.abs(m.to - m.from);
        if (len < MIN_MID - 0.01) continue;
        let pieces = Math.max(1, Math.ceil(len * m.dep / 80));
        if (pieces === 1 && len / 2 >= MIN_MID && len * m.dep > 70 && r() < 0.4) pieces = 2;
        while (pieces > 1 && len / pieces < MIN_MID) pieces--;
        const step = len / pieces, dir = m.es[0] + m.es[1];
        for (let p = 0; p < pieces; p++) {
          const at = m.from + dir * step * p, area = step * m.dep;
          const { type, rows } = midRows(step, m.dep, area, r() < 0.5, r() < 0.8);
          suites.push(suiteOf(type, [lobe({ org: m.org(at), es: m.es, et: m.et, len: step, dep: m.dep, rows })]));
        }
      }
      floors.push({ ...base, pent: false, corridor: cor.map(toWorld), suites });
    }

    // Penthouse floor: two suites split down the middle, a lobby each side of the core.
    {
      const depF = dF + COR, depS = dL, sdP = depF > 8 ? 3 : 2.6, gP = depF - sdP;
      const cor = [[dL, dF + COR, dL + COR, D - dF - COR], [W - dL - COR, dF + COR, W - dL, D - dF - COR]];
      const lenZ = D - 2 * depF;
      const suites = [];
      [0, 1].forEach(side => {
        const sx = side ? -1 : 1, u0 = side ? W : 0, kF = side ? 1 : 0, kB = side ? 2 : 3;
        const nnF = nnOf(kF), nnB = nnOf(kB), len = W / 2;
        const front = lobe({
          org: [u0, D], es: [sx, 0], et: [0, -1], len, dep: depF, nn: nnF,
          rows: [
            { t0: 0, t1: gP, notch: true, items: [item('LIV', Math.max(5.5, nnF + 3.3), 0.4), item('LIV', 3.5, 1)] },
            { t0: gP, t1: depF, s0: nnF, items: [item('KIT', 3.5, 1), item('BA', 1.8)] },
          ],
        });
        // The second room of the band is a dining room.
        const fl = front.filter(q => q.name === 'LIV' && !q.cont);
        if (fl.length > 1) fl[fl.length - 1].name = 'DIN';
        const gS = depS - stripDepth(depS), two = lenZ >= 6.6;
        const side2 = lobe({
          org: [u0, D - depF], es: [0, -1], et: [sx, 0], len: lenZ, dep: depS,
          rows: [
            { t0: 0, t1: gS, items: two ? [item('BED', 3.2, 1), item('BED', 3.2, 1)] : [item('BED', 3.2, 1)] },
            { t0: gS, t1: depS, items: [item('ENT', 2, 1), item('BA', 1.8), item('W/D', 1.4)] },
          ],
        });
        const back = lobe({
          org: [u0, 0], es: [sx, 0], et: [0, 1], len, dep: depF, nn: nnB,
          rows: [
            { t0: 0, t1: gP, notch: true, items: [item('BED', Math.max(5.5, nnB + 3.3), 0.4), item('BED', 3.4, 1)] },
            { t0: gP, t1: depF, s0: nnB, items: [item('BA', 3), item('BA', 1.8), item('DEN', 2.4, 1)] },
          ],
        });
        suites.push(suiteOf('penthouse', [front, side2, back]));
      });
      floors.push({ ...base, pent: true, corridor: cor.map(toWorld), suites });
    }
  });
  return floors;
}
