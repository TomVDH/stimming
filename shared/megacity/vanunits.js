// @ts-check
// Megacity: Vancouver tower floors as real apartments.
// A core and a corridor ring sit mid-plate; suites take the ring.
// Plans are rectangles in world metres, [x0, z0, x1, z1].
// Every wall that meets the glass stands on a mullion.
// The living room is open: its kitchen stands on its back wall.
import { rng } from './models.js';
import { FLOOR_H } from './vancouver.js';

/** Area range in m2 for each suite type. */
export const UNIT_AREA = Object.freeze({
  studio: [26, 62],
  '1bed': [40, 100],
  '1bed+den': [55, 115],
  '2bed': [55, 150],
  '3bed': [80, 200],
  penthouse: [150, Infinity],
});

const COR = 1.5;
const E = 0.05;
// A filler under this size in either axis becomes corridor.
const ROOM_MIN = 1.2;
// The depth of a hall behind a row of bedrooms.
const HALL = 1.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Widths along a run of length len: fixed items, spare to the flex items.
function widths(items, len) {
  const sum = items.reduce((a, it) => a + it.w, 0);
  if (len < sum) return items.map(it => it.w * len / sum);
  const wt = items.map(it => it.flex ?? 0);
  if (!wt.some(Boolean)) wt[wt.length - 1] = 1;
  const tot = wt.reduce((a, b) => a + b, 0);
  return items.map((it, i) => it.w + (len - sum) * wt[i] / tot);
}

// The glass band of a bedroom: the rest of the depth holds bath and closets.
const bandOf = dep => clamp(dep - (dep > 8.2 ? 3.2 : 2.5), 3.0, 5.4);

// The service rooms behind a bedroom, from the end that meets the living room.
// A doorway needs 1.5 m of one room behind it, so each end room is at least that.
function stripItems(w, ent, extra) {
  const it = [];
  const e = clamp(w / 2, 1.5, 1.6);
  if (ent) it.push({ name: 'ENT', w: e });
  const rest = w - (ent ? e : 0);
  if (rest >= 4.4) it.push({ name: 'BA', w: 2.2, flex: 1 }, { name: extra, w: 0.9, flex: 0.3 }, { name: 'CL', w: 1.5 });
  else if (rest >= 3.0 && !ent) it.push({ name: 'BA', w: 1.6, flex: 1 }, { name: extra === 'W/D' ? 'CL' : extra, w: 1.5 });
  else if (rest >= 1.4) it.push({ name: 'BA', w: rest, flex: 1 });
  if (!it.length) it.push({ name: ent ? 'ENT' : 'CL', w });
  return it;
}

/**
 * Real floor plans for every stack: a typical floor and a penthouse floor.
 * @param {ReturnType<typeof import('./vancouver.js').vanLayout>} L
 * @param {number} seed
 * @param {number} [dense] 0 gives few large homes; 1 gives many small ones.
 */
export function vanUnits(L, seed, dense = 0.5) {
  const spec = L.spec;
  const floors = [];
  L.stacks.forEach((st, si) => {
    const r = rng(seed * 53 + si * 17 + 11);
    const W = st.w, D = st.d, X0 = st.cx - W / 2, Z0 = st.cz - D / 2;
    const n = st.f0 ? 0 : spec.notch ?? 0, cut = n ? spec.notches : [0, 0, 0, 0];
    // Corners: front left, front right, back right, back left. s runs along front and back, t along the sides.
    const CORN = [[0, D, 1, -1], [W, D, -1, -1], [W, 0, -1, 1], [0, 0, 1, 1]];
    const nnOf = k => (cut[k] ? n : 0);
    const notches = CORN.map(([cu, cv, sx, sz], k) => nnOf(k) ? [Math.min(cu, cu + sx * n), Math.min(cv, cv + sz * n), Math.max(cu, cu + sx * n), Math.max(cv, cv + sz * n)] : null).filter(Boolean);
    const cw = clamp(W * 0.3, 5.4, 9.2), cd = clamp(D * 0.28, 5.6, 7.2);
    const dL = (W - cw - 2 * COR) / 2, dF = (D - cd - 2 * COR) / 2;
    const core = [dL + COR, dF + COR, W - dL - COR, D - dF - COR];
    const toWorld = q => [X0 + q[0], Z0 + q[1], X0 + q[2], Z0 + q[3]];
    const box = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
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

    // The mullions of each side, in plate metres: front and back in u, the sides in v.
    const y0 = L.podiumH + st.f0 * FLOOR_H;
    const own = L.faces.filter(f => !f.podium && !f.nook && Math.abs(f.origin.y - y0) < 0.01
      && f.origin.x > X0 - 0.01 && f.origin.x < X0 + W + 0.01 && f.origin.z > Z0 - 0.01 && f.origin.z < Z0 + D + 0.01);
    const mulls = (alongX, line) => {
      const f = own.find(q => Math.abs(alongX ? q.tangent.x : q.tangent.z) > 0.99 && Math.abs((alongX ? q.origin.z - Z0 : q.origin.x - X0) - line) < 0.01);
      if (!f) return [];
      const e = [];
      for (let k = 0; k <= f.cols.length; k++) e.push(alongX ? f.origin.x + f.tangent.x * k * f.pitch - X0 : f.origin.z + f.tangent.z * k * f.pitch - Z0);
      return e.sort((a, b) => a - b);
    };
    const M = { front: mulls(true, D), back: mulls(true, 0), left: mulls(false, 0), right: mulls(false, W) };
    const pitchOf = list => list.length > 1 ? (list[list.length - 1] - list[0]) / (list.length - 1) : 3.2;

    /**
     * One floor plan. dS: side band depth; dT: front and back band depth.
     * pent: two homes, one per half; otherwise corner homes and homes between them.
     */
    const floorPlan = (pent, rho) => {
      const dS = dL, dT = pent ? dF + COR : dF;
      const corridor = [];
      /** @type {{ rooms: any[], liv: number, ent: boolean, beds: number, den: boolean, pent: boolean }[]} */
      const homes = [];
      const home = () => { const h = { rooms: [], liv: 0, ent: false, beds: 0, den: false, pent }; homes.push(h); return h; };
      const room = (h, name, rect, extra = {}) => {
        if ((rect[2] - rect[0]) < 0.01 || (rect[3] - rect[1]) < 0.01) return;
        h.rooms.push({ name, rect, ...extra });
        if (name === 'ENT') h.ent = true;
      };

      // Corner frames: s-mullions from the front or back, t-mullions from the side.
      const sList = k => (k < 2 ? M.front : M.back).map(u => (u - CORN[k][0]) * CORN[k][2]).filter(v => v > 0.01).sort((a, b) => a - b);
      const tList = k => (k === 0 || k === 3 ? M.left : M.right).map(v => (v - CORN[k][1]) * CORN[k][3]).filter(v => v > 0.01).sort((a, b) => a - b);
      const cRect = (k, s0, t0, s1, t1) => {
        const [cu, cv, sx, sz] = CORN[k];
        return box([cu + sx * s0, cv + sz * t0], [cu + sx * s1, cv + sz * t1]);
      };

      // Corner living rooms: [0, sL] x [0, tL], never past both ring depths.
      // big: how far the room may reach past the ring, in bays.
      const corners = [0, 1, 2, 3].map(k => {
        const nn = nnOf(k), sm = sList(k).filter(v => v > nn + 2.4), tm = tList(k).filter(v => v > nn + 1.4);
        const ps = pitchOf(sList(k)), pt = pitchOf(tList(k));
        const out = [];
        for (const sL of sm) for (const tL of tm) {
          const a = sL <= dS && tL >= dT, b = !a && sL >= dS && tL <= dT;
          // Case c: the room takes part of the corridor's corner square.
          const c = !pent && !a && !b && sL > dS && tL > dT && sL <= dS + COR + E && tL <= dT + COR + E;
          if (!a && !b && !c) continue;
          if (sL > dS + 3.2 * ps + E || tL > dT + 3.2 * pt + E || sL < dS - 1.6 * ps || tL < dT - 1.6 * pt) continue;
          const kind = a ? 'a' : b ? 'b' : 'c', w = c ? 0 : Math.abs(dS - sL), h = c ? 0 : Math.abs(tL - dT);
          out.push({ k, nn, sL, tL, kind, w, h, area: sL * tL - nn * nn });
        }
        return out;
      });
      // A filler room is good when it is a real room or nothing.
      const fillCost = c => {
        const m = Math.min(c.w, c.h);
        return m < E ? 0 : m < ROOM_MIN ? 3 + c.w * c.h : 0;
      };
      // A penthouse corner leaves the side run free: its entry faces the lobby.
      const allowed = c => !pent || (c.sL <= W / 2 + E && c.tL <= dT + E);
      const pick = (k, want, ok = c => true) => {
        // A penthouse half keeps its living room to its own half.
        const list = corners[k].filter(c => ok(c) && allowed(c));
        let best = list[0] ?? corners[k][0], bs = Infinity;
        for (const c of list) {
          // A long thin room is a corridor, not a living room.
          const thin = Math.max(0, 4.2 - Math.min(c.sL - c.nn * 0.5, c.tL - c.nn * 0.5)) * 3 + Math.max(0, Math.max(c.sL, c.tL) / Math.min(c.sL, c.tL) - 1.9) * 4;
          const s = fillCost(c) + thin + Math.abs(c.area - want) / 12 + r() * 0.4;
          if (s < bs) { bs = s; best = c; }
        }
        return best;
      };
      const wantLiv = pent ? 95 : 30 + (1 - rho) * 22;
      const want = k => pent && (k === 2 || k === 3) ? 26 : wantLiv;
      const cs = [0, 1, 2, 3].map(k => pick(k, want(k)));
      // Runs: along each face between two corner rooms. x runs along, y from the glass inward.
      const runs = [
        { a: 0, b: 1, list: M.front, dep: dT, x0: cs[0].sL, x1: W - cs[1].sL, at: (x, y) => [x, D - y], sAxis: true },
        { a: 3, b: 2, list: M.back, dep: dT, x0: cs[3].sL, x1: W - cs[2].sL, at: (x, y) => [x, y], sAxis: true },
        { a: 3, b: 0, list: M.left, dep: dS, x0: cs[3].tL, x1: D - cs[0].tL, at: (x, y) => [y, x], sAxis: false },
        { a: 2, b: 1, list: M.right, dep: dS, x0: cs[2].tL, x1: D - cs[1].tL, at: (x, y) => [W - y, x], sAxis: false },
      ];
      // Two corner rooms that would cross: the longer one steps back a bay.
      for (const run of runs) {
        const len = c => run.sAxis ? c.sL : c.tL, span = run.sAxis ? W : D;
        for (let i = 0; i < 8 && len(cs[run.a]) + len(cs[run.b]) > span + E; i++) {
          const k = len(cs[run.a]) >= len(cs[run.b]) ? run.a : run.b, cap = len(cs[k]) - E;
          if (!corners[k].some(c => len(c) < cap)) break;
          cs[k] = pick(k, want(k), c => len(c) < cap);
        }
      }
      for (const run of runs) {
        run.x0 = run.sAxis ? cs[run.a].sL : cs[run.a].tL;
        run.x1 = run.sAxis ? W - cs[run.b].sL : D - cs[run.b].tL;
        run.m = run.list.filter(v => v > run.x0 - E && v < run.x1 + E);
        run.K = Math.max(0, run.m.length - 1);
        run.rect = (x0, x1, a, b) => box(run.at(x0, a), run.at(x1, b));
      }
      // A run may leave a corner home no bays only where the corner reaches the corridor.
      const zeroOk = (k, run) => run.sAxis ? cs[k].sL >= dS - E : cs[k].tL >= dT - E;

      // Bays each corner home takes on each of its runs.
      const claim = new Map();
      for (const run of runs) claim.set(run, { a: 0, b: 0 });
      const runsOf = k => runs.filter(q => q.a === k || q.b === k);
      [0, 1, 2, 3].forEach(k => {
        const total = pent ? 0 : rho > 0.75 ? 1 : rho > 0.5 ? (r() < 0.5 ? 1 : 2) : rho > 0.25 ? 2 : 3;
        const rs = runsOf(k), first = r() < 0.5 ? 0 : 1;
        for (const run of rs) claim.get(run)[run.a === k ? 'a' : 'b'] = zeroOk(k, run) ? 0 : 1;
        let have = rs.reduce((acc, run) => acc + claim.get(run)[run.a === k ? 'a' : 'b'], 0);
        for (let i = 0; have < total && i < 6; i++) {
          const run = rs[(first + i) % 2], c = claim.get(run), key = run.a === k ? 'a' : 'b';
          if (c.a + c.b < run.K) { c[key]++; have++; }
        }
      });
      for (const run of runs) {
        const c = claim.get(run);
        // Too many claims: the corner that may go without loses first.
        while (c.a + c.b > run.K) {
          if (c.a > 0 && (zeroOk(run.a, run) || c.a > 1) && c.a >= c.b) c.a--;
          else if (c.b > 0) c.b--;
          else c.a--;
        }
      }

      // A corner home with no bay takes a spare bay, or one from its neighbour.
      [0, 1, 2, 3].forEach(k => {
        const rs = runsOf(k), mine = run => claim.get(run)[run.a === k ? 'a' : 'b'];
        if (pent || rs.some(run => mine(run) > 0)) return;
        for (const run of rs) {
          const c = claim.get(run), key = run.a === k ? 'a' : 'b', other = key === 'a' ? 'b' : 'a';
          if (c.a + c.b < run.K) { c[key]++; return; }
          if (c[other] > 1) { c[other]--; c[key]++; return; }
        }
      });

      // Corner homes: the living room, its filler, then the bays it claims.
      const cornerHome = (k, h, name) => {
        const c = cs[k], nn = c.nn;
        const opts = { open: name === 'LIV' };
        if (nn > 0) { room(h, name, cRect(k, nn, 0, c.sL, c.tL), opts); room(h, name, cRect(k, 0, nn, nn, c.tL), { ...opts, cont: true }); }
        else room(h, name, cRect(k, 0, 0, c.sL, c.tL), opts);
        if (name === 'LIV') h.liv = c.sL * c.tL - nn * nn;
        // Case c: what is left of the corridor's corner square.
        if (c.kind === 'c') {
          const pieces = [[c.sL, dT, dS + COR, dT + COR], [dS, c.tL, c.sL, dT + COR]];
          for (const q of pieces) {
            const m = Math.min(q[2] - q[0], q[3] - q[1]);
            if (m < 1e-4) continue;
            if (m >= ROOM_MIN && name === 'LIV' && !h.ent) room(h, 'ENT', cRect(k, ...q));
            else if (m >= 0.9) room(h, name === 'LIV' ? 'CL' : 'BA', cRect(k, ...q));
            else corridor.push(cRect(k, ...q));
          }
        }
        // The filler between the room and the corridor ring.
        if (c.kind !== 'c' && Math.min(c.w, c.h) > 1e-4) {
          const f = c.kind === 'a' ? [c.sL, dT, dS, c.tL] : [dS, c.tL, c.sL, dT];
          if (Math.min(c.w, c.h) < ROOM_MIN) { corridor.push(cRect(k, f[0], f[1], f[2], f[3])); return; }
          // Pieces cut across the corridor edge, so each one meets it.
          const along = c.kind === 'a' ? [f[1], f[3]] : [f[0], f[2]], len = along[1] - along[0];
          const names = name === 'LIV' ? (len < 2.8 ? ['ENT'] : len < 4.6 ? ['ENT', 'BA'] : ['ENT', 'BA', 'W/D']) : (len < 2.8 ? ['BA'] : ['BA', 'CL']);
          const items = names.map((nm, i) => ({ name: nm, w: nm === 'ENT' ? 1.5 : nm === 'BA' ? 1.8 : 1.0, flex: nm === 'BA' ? 1 : i === 0 ? 0.3 : 0.5 }));
          // In case b the corridor runs from s = dS: the entry sits there.
          const ws = widths(items, len);
          let at = along[0];
          items.forEach((it, i) => {
            const e = at + ws[i];
            room(h, it.name, c.kind === 'a' ? cRect(k, f[0], at, f[2], e) : cRect(k, at, f[1], e, f[3]));
            at = e;
          });
        }
      };

      // Glass rooms along a run between bays i0 and i1, with the strip behind.
      // order: room specs from the low end, each { name, bays, full, ent }.
      // Two or more bedrooms side by side share a short hall behind them.
      const lay = (h, run, i0, specs) => {
        const g = bandOf(run.dep), gH = clamp(run.dep - HALL - 2.2, 3.0, 5.4);
        const sleeps = sp => !sp.full && (sp.name === 'BED' || sp.name === 'DEN');
        // Each spec's first bay, and the group of bedrooms it belongs to.
        const at0 = [];
        specs.reduce((i, sp) => { at0.push(i); return i + sp.bays; }, i0);
        const hall = specs.map(() => false);
        if (run.dep - gH >= HALL + 2.2 - E) for (let a = 0; a < specs.length;) {
          let b = a;
          while (b < specs.length && sleeps(specs[b])) b++;
          if (b - a >= 2) {
            for (let k = a; k < b; k++) hall[k] = true;
            room(h, 'HAL', run.rect(run.m[at0[a]], run.m[at0[b - 1] + specs[b - 1].bays], gH, gH + HALL));
          }
          a = Math.max(b, a + 1);
        }
        specs.forEach((sp, k) => {
          const x0 = run.m[at0[k]], x1 = run.m[at0[k] + sp.bays], band = hall[k] ? gH : g, back = hall[k] ? gH + HALL : g;
          if (sp.full) { room(h, sp.name, run.rect(x0, x1, 0, run.dep), { open: sp.name === 'LIV' }); return; }
          room(h, sp.name, run.rect(x0, x1, 0, band), { open: sp.name === 'LIV' });
          if (sp.name === 'BED') h.beds++;
          if (sp.name === 'DEN') h.den = true;
          let items = stripItems(x1 - x0, sp.ent && !h.ent, sp.extra ?? (h.beds % 2 ? 'CL' : 'W/D'));
          if (sp.entHigh) items = items.reverse();
          const ws = widths(items, x1 - x0);
          let at = x0;
          items.forEach((it, j) => { room(h, it.name, run.rect(at, at + ws[j], back, run.dep)); at += ws[j]; });
        });
      };
      // Bedroom specs for a corner home's claim, outward from the living room.
      const bedSpecs = (bays, first) => {
        const out = [];
        const sizes = bays === 1 ? [1] : bays === 2 ? (rho < 0.4 && r() < 0.6 ? [2] : [1, 1]) : bays === 3 ? [1, 2] : [2, 2];
        sizes.forEach((b, i) => out.push({ name: 'BED', bays: b, ent: first && i === 0 }));
        return out;
      };

      if (!pent) {
        const ch = [0, 1, 2, 3].map(k => { const h = home(); cornerHome(k, h, 'LIV'); return h; });
        // Corner claims first, near end before far end.
        for (const run of runs) {
          const c = claim.get(run);
          if (c.a) {
            const specs = bedSpecs(c.a, true);
            for (const sp of specs) sp.entHigh = false;
            // From the low end the living room lies below: entry at the low side.
            lay(ch[run.a], run, 0, specs);
          }
          if (c.b) {
            const specs = bedSpecs(c.b, true).reverse();
            for (const sp of specs) sp.entHigh = true;
            lay(ch[run.b], run, run.K - c.b, specs);
          }
        }
        // Homes between the corners.
        for (const run of runs) {
          const c = claim.get(run);
          let rest = run.K - c.a - c.b, at = c.a;
          if (rest <= 0) continue;
          const size = rho > 0.7 ? 2 : rho > 0.4 ? 3 : 4;
          let count = Math.max(1, Math.round(rest / size));
          while (count > 1 && rest / count < 2) count--;
          if (rest < 2) {
            // One bay left: the corner beside it takes it as a bedroom.
            const k = c.a <= c.b ? run.a : run.b, low = k === run.a;
            lay(ch[k], run, at, [{ name: 'BED', bays: 1, ent: true, entHigh: !low }]);
            continue;
          }
          const sizes = Array.from({ length: count }, (_, i) => Math.floor(rest / count) + (i < rest % count ? 1 : 0));
          for (const nb of sizes) {
            const h = home(), flip = r() < 0.5;
            /** @type {any[]} */
            let specs;
            if (nb === 2) specs = rho > 0.55 || r() < 0.6
              ? [{ name: 'LIV', bays: 2, ent: true, extra: 'W/D' }]
              : [{ name: 'LIV', bays: 1, full: true }, { name: 'BED', bays: 1, ent: true }];
            else if (nb === 3) specs = rho < 0.6 || r() < 0.5
              ? [{ name: 'LIV', bays: 2, full: true }, { name: 'BED', bays: 1, ent: true }]
              : [{ name: 'LIV', bays: 1, full: true }, { name: 'BED', bays: 1, ent: true }, { name: r() < 0.5 ? 'DEN' : 'BED', bays: 1 }];
            else if (nb === 4) specs = [{ name: 'LIV', bays: 2, full: true }, { name: 'BED', bays: 1, ent: true }, { name: 'BED', bays: 1 }];
            else specs = [{ name: 'LIV', bays: 2, full: true }, { name: 'BED', bays: 1, ent: true }, { name: 'BED', bays: nb - 3 }];
            // A studio keeps its entry by the corridor whichever way it turns.
            if (flip) { specs = specs.reverse(); for (const sp of specs) sp.entHigh = true; }
            lay(h, run, at, specs);
            at += nb;
          }
        }
        // The corridor ring.
        corridor.push([dL, dF + COR, dL + COR, D - dF - COR], [W - dL - COR, dF + COR, W - dL, D - dF - COR], [dL + COR, dF, W - dL - COR, dF + COR], [dL + COR, D - dF - COR, W - dL - COR, D - dF]);
        // The corner squares of the ring, unless a living room took one.
        for (const k of [0, 1, 2, 3]) if (cs[k].kind !== 'c') corridor.push(cRect(k, dS, dT, dS + COR, dT + COR));
      } else {
        // Penthouse: two homes, left half and right half, a lobby each side of the core.
        const hs = [home(), home()];
        cornerHome(0, hs[0], 'LIV'); cornerHome(1, hs[1], 'LIV');
        cornerHome(3, hs[0], 'BED'); cornerHome(2, hs[1], 'BED');
        hs[0].beds++; hs[1].beds++;
        for (const run of runs) {
          if (!run.K) continue;
          if (run.sAxis) {
            // Front and back split at the mullion nearest the middle.
            let mid = 0;
            run.m.forEach((v, i) => { if (Math.abs(v - W / 2) < Math.abs(run.m[mid] - W / 2)) mid = i; });
            const front = run === runs[0];
            const halves = [[0, mid, hs[0], false], [mid, run.K, hs[1], true]];
            for (const [i0, i1, h, high] of halves) {
              const nb = i1 - i0;
              if (nb <= 0) continue;
              const specs = [];
              // A den is one bay, as in real plans; dining may take two.
              for (let b = 0; b < nb;) {
                const name = !front ? 'BED' : b === 0 ? 'DIN' : specs.some(sp => sp.name === 'DEN') ? 'BED' : 'DEN';
                const w = name === 'DEN' ? 1 : nb - b >= 3 ? 2 : nb - b;
                specs.push({ name, bays: w, ent: false, entHigh: high });
                b += w;
              }
              if (high) specs.reverse();
              lay(h, run, i0, specs);
            }
          } else {
            const h = run.a === 3 ? hs[0] : hs[1], specs = [];
            for (let b = 0; b < run.K;) {
              const w = run.K - b >= 3 && r() < 0.5 ? 2 : 1;
              specs.push({ name: 'BED', bays: w, ent: false, at: (run.m[b] + run.m[b + w]) / 2 });
              b += w;
            }
            // The entry goes behind the bedroom nearest the lobby's middle.
            specs.reduce((p, sp) => Math.abs(sp.at - D / 2) < Math.abs(p.at - D / 2) ? sp : p).ent = true;
            lay(h, run, 0, specs);
          }
        }
        corridor.push([dL, dF + COR, dL + COR, D - dF - COR], [W - dL - COR, dF + COR, W - dL, D - dF - COR]);
      }

      const area = q => (q[2] - q[0]) * (q[3] - q[1]);
      // An edge is glass when any point just past it is outside.
      const glassEdge = (q, j) => {
        const e = 0.06, n = 12;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n, u = q[0] + (q[2] - q[0]) * t, v = q[1] + (q[3] - q[1]) * t;
          if (j === 0 ? outside(q[0] - e, v) : j === 1 ? outside(u, q[1] - e) : j === 2 ? outside(q[2] + e, v) : outside(u, q[3] + e)) return true;
        }
        return false;
      };
      // A large bedroom gives an inner strip to an ensuite and a walk-in closet.
      // The bedroom keeps this much of a strip's glass end as its wing.
      const NICHE = 1.2;
      // A large bedroom gives an inner strip to an ensuite or a dressing room.
      // wing: the bedroom's wing; a cut never takes the side the wing is on.
      const ensuite = (q, cap, second, wing) => {
        let best = null;
        for (let j = 0; j < 4; j++) {
          if (glassEdge(q, j)) continue;
          const along = j % 2 ? q[2] - q[0] : q[3] - q[1], across = j % 2 ? q[3] - q[1] : q[2] - q[0];
          const s = j === 0 ? [q[0], q[1], q[0], q[3]] : j === 1 ? [q[0], q[1], q[2], q[1]] : j === 2 ? [q[2], q[1], q[2], q[3]] : [q[0], q[3], q[2], q[3]];
          if (wing && Math.min(wing[2], s[2]) - Math.max(wing[0], s[0]) > -E && Math.min(wing[3], s[3]) - Math.max(wing[1], s[1]) > -E) continue;
          const area0 = area(q) + (wing ? area(wing) : 0);
          const cutAt = d => j === 0 ? [q[0], q[1], q[0] + d, q[3]] : j === 1 ? [q[0], q[1], q[2], q[1] + d] : j === 2 ? [q[2] - d, q[1], q[2], q[3]] : [q[0], q[3] - d, q[2], q[3]];
          // The cut wall snaps to a 5 cm grid, so every window reads it alike.
          const edge = q[j], sign = j < 2 ? 1 : -1;
          const snap = v => sign * (Math.round((edge + sign * v) * 20) / 20 - edge);
          let d = snap(clamp((area0 - cap) / along, 1.5, 2.6)), strip = cutAt(d);
          let lo = glassEdge(strip, j % 2 ? 0 : 1), hi = glassEdge(strip, j % 2 ? 2 : 3), den = false;
          // A second cut that meets the glass is a small den with a window.
          if (second && (lo || hi)) { den = true; d = snap(clamp((area0 - cap) / along, 2.8, 3.2)); strip = cutAt(d); lo = hi = false; }
          if (across - d < 2.8) continue;
          // Each glass end of the strip stays with the bedroom as a niche.
          if ((lo && hi) || ((lo || hi) && wing)) continue;
          const len = along - (lo || hi ? NICHE : 0);
          if (len < 1.5) continue;
          const left = area0 - d * len, score = Math.abs(left - cap);
          if (!best || score < best.score) best = { j, d, len, strip, lo, hi, den, score };
        }
        if (!best) return null;
        const { j, d, len, strip: s, lo, hi, den } = best;
        const bed = [...q];
        if (j === 0) bed[0] += d; else if (j === 1) bed[1] += d; else if (j === 2) bed[2] -= d; else bed[3] -= d;
        let a0 = j % 2 ? s[0] : s[1], a1 = j % 2 ? s[2] : s[3], niche = null;
        if (lo) { niche = j % 2 ? [a0, s[1], a0 + NICHE, s[3]] : [s[0], a0, s[2], a0 + NICHE]; a0 += NICHE; }
        if (hi) { niche = j % 2 ? [a1 - NICHE, s[1], a1, s[3]] : [s[0], a1 - NICHE, s[2], a1]; a1 -= NICHE; }
        // The first cut is the ensuite; a second cut is a dressing room.
        const items = second ? [{ name: den ? 'DEN' : 'CL', w: len }]
          : len >= 6 ? [{ name: 'BA', w: 2.6, flex: 0.3 }, { name: 'CL', w: 2.0, flex: 1 }, { name: 'W/D', w: 1.0, flex: 0.2 }]
          : len >= 3.0 ? [{ name: 'BA', w: 1.8, flex: 1 }, { name: 'CL', w: 1.2, flex: 0.4 }] : [{ name: 'BA', w: len }];
        const ws = widths(items, len), strip = [];
        let at = a0;
        items.forEach((it, i) => {
          const e = at + ws[i];
          strip.push({ name: it.name, rect: j % 2 ? [at, s[1], e, s[3]] : [s[0], at, s[2], e] });
          at = e;
        });
        return { bed, niche, strip };
      };

      // A bedroom never outgrows the living room: it gives space to an ensuite.
      const suites = homes.map(h => {
        const sum = name => h.rooms.filter(q => q.name === name).reduce((a, q) => a + area(q.rect), 0);
        const liv = sum('LIV');
        // Real plans keep a bedroom near 10 to 15 m2.
        const cap = Math.max(10, Math.min(0.8 * liv, h.pent ? 22 : 15));
        // A large bedroom by a notch gives its wing up as a small den.
        h.rooms.forEach((q, i) => {
          const w = h.rooms[i + 1];
          if (q.name === 'BED' && !q.cont && w?.cont && area(q.rect) + area(w.rect) > cap) { w.cont = false; w.name = 'DEN'; }
        });
        for (const second of [false, true]) {
          const out = [];
          for (let i = 0; i < h.rooms.length; i++) {
            const q = h.rooms[i], w = h.rooms[i + 1]?.cont ? h.rooms[i + 1] : null;
            if (q.cont) continue;
            const whole = area(q.rect) + (w ? area(w.rect) : 0);
            const cut = q.name === 'BED' && whole > cap * (second ? 1.15 : 1) ? ensuite(q.rect, cap, second, w?.rect) : null;
            if (!cut) { out.push(q); if (w) out.push(w); continue; }
            out.push({ ...q, rect: cut.bed });
            if (w) out.push(w);
            if (cut.niche) out.push({ name: 'BED', rect: cut.niche, cont: true });
            out.push(...cut.strip);
          }
          h.rooms = out;
        }
        // A room's area includes its wing, which follows it in the list.
        const whole = i => area(h.rooms[i].rect) + (h.rooms[i + 1]?.cont ? area(h.rooms[i + 1].rect) : 0);
        h.rooms.forEach((q, i) => { if (q.name === 'BED' && !q.cont && whole(i) >= liv) q.name = 'DEN'; });
        h.rooms.forEach((q, i) => { if (q.cont) q.name = h.rooms[i - 1].name; });
        const beds = h.rooms.filter(q => q.name === 'BED' && !q.cont).length;
        const den = h.rooms.some(q => q.name === 'DEN');
        const type = h.pent ? 'penthouse' : beds === 0 ? 'studio' : beds === 1 ? (den ? '1bed+den' : '1bed') : beds === 2 ? '2bed' : '3bed';
        const rooms = h.rooms.map(q => ({ name: q.name, rect: toWorld(q.rect), glass: touchesGlass(q.rect), cont: !!q.cont, open: !!q.open }));
        return { type, area: h.rooms.reduce((a, q) => a + area(q.rect), 0), rooms };
      });
      return { stack: si, plate: toWorld([0, 0, W, D]), notches: notches.map(toWorld), core: [toWorld(core)], pent, corridor: corridor.map(toWorld), suites };
    };
    floors.push(floorPlan(false, dense), floorPlan(true, 0));
  });
  return floors;
}
