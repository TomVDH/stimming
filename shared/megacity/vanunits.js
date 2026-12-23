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
  studio: [26, 65],
  '1bed': [40, 122],
  '1bed+den': [55, 146],
  '2bed': [55, 176],
  '3bed': [80, 205],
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
    // The lifts and stairs reach the back wall in the same bays on every floor.
    const strip = st.strip ? [M.back[st.strip[0]], M.back[st.strip[1]]] : null;
    const pitchOf = list => list.length > 1 ? (list[list.length - 1] - list[0]) / (list.length - 1) : 3.2;

    /**
     * One floor plan. dS: side band depth; dT: front and back band depth.
     * pent: two homes, one per half; otherwise corner homes and homes between them.
     */
    const floorPlan = (pent, rho) => {
      const dS = dL, dT = pent ? dF + COR : dF;
      const corridor = [];
      /** @type {{ rooms: any[], liv: number, ent: boolean, beds: number, baths: number, wd: boolean, ensuite: boolean, den: boolean, pent: boolean }[]} */
      const homes = [];
      const home = () => { const h = { rooms: [], liv: 0, ent: false, beds: 0, baths: 0, wd: false, ensuite: false, den: false, pent }; homes.push(h); return h; };
      const room = (h, name, rect, extra = {}) => {
        if ((rect[2] - rect[0]) < 0.01 || (rect[3] - rect[1]) < 0.01) return;
        h.rooms.push({ name, rect, ...extra });
        if (name === 'ENT') h.ent = true;
        if (name === 'BA') h.baths++;
        if (name === 'W/D') h.wd = true;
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
          if (sL > dS + 3.2 * ps + E || tL > dT + 3.2 * pt + E || sL < dS - 2.2 * ps || tL < dT - 2.2 * pt) continue;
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
      const allowed = c => (!pent || (c.sL <= W / 2 + E && c.tL <= dT + E))
        && (!strip || c.k < 2 || c.sL <= (c.k === 3 ? strip[0] : W - strip[1]) + E);
      const pick = (k, want, ok = c => true) => {
        // A penthouse half keeps its living room to its own half.
        const list = corners[k].filter(c => ok(c) && allowed(c));
        let best = list[0] ?? corners[k][0], bs = Infinity;
        for (const c of list) {
          // A long thin room is a corridor, not a living room.
          const thin = Math.max(0, 4.2 - Math.min(c.sL - c.nn * 0.5, c.tL - c.nn * 0.5)) * 3 + Math.max(0, Math.max(c.sL, c.tL) / Math.min(c.sL, c.tL) - 1.9) * 4;
          const s = fillCost(c) + thin + Math.abs(c.area - want) / 5 + r() * 0.4;
          if (s < bs) { bs = s; best = c; }
        }
        return best;
      };
      const wantLiv = pent ? 95 : 32 + (1 - rho) * 18;
      const want = k => pent && (k === 2 || k === 3) ? 26 : wantLiv;
      const cs = [0, 1, 2, 3].map(k => pick(k, want(k)));
      // Runs: along each face between two corner rooms. x runs along, y from the glass inward.
      const runs = [
        { a: 0, b: 1, list: M.front, dep: dT, x0: cs[0].sL, x1: W - cs[1].sL, at: (x, y) => [x, D - y], sAxis: true },
        // The strip cuts the back run in two; each half belongs to one corner.
        ...(strip ? [{ a: 3, b: -1 }, { a: -1, b: 2 }] : [{ a: 3, b: 2 }]).map(q => ({ ...q, list: M.back, dep: dT, x0: 0, x1: 0, at: (x, y) => [x, y], sAxis: true })),
        { a: 3, b: 0, list: M.left, dep: dS, x0: cs[3].tL, x1: D - cs[0].tL, at: (x, y) => [y, x], sAxis: false },
        { a: 2, b: 1, list: M.right, dep: dS, x0: cs[2].tL, x1: D - cs[1].tL, at: (x, y) => [W - y, x], sAxis: false },
      ];
      // Two corner rooms that would cross: the longer one steps back a bay.
      for (const run of runs) {
        if (run.a < 0 || run.b < 0) continue;
        const len = c => run.sAxis ? c.sL : c.tL, span = run.sAxis ? W : D;
        for (let i = 0; i < 8 && len(cs[run.a]) + len(cs[run.b]) > span + E; i++) {
          const k = len(cs[run.a]) >= len(cs[run.b]) ? run.a : run.b, cap = len(cs[k]) - E;
          if (!corners[k].some(c => len(c) < cap)) break;
          cs[k] = pick(k, want(k), c => len(c) < cap);
        }
      }
      for (const run of runs) {
        run.x0 = run.a < 0 ? strip[1] : run.sAxis ? cs[run.a].sL : cs[run.a].tL;
        run.x1 = run.b < 0 ? strip[0] : run.sAxis ? W - cs[run.b].sL : D - cs[run.b].tL;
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
          // The entry takes the end that meets the run beside it, where its hall starts.
          // A penthouse enters from its lobby, so its corners hold no foyer.
          // Its bedroom corner's filler is the hall that joins the side and back halls.
          const names = pent ? (name === 'LIV' ? (len < 2.8 ? ['BA'] : ['W/D', 'BA']) : ['HAL'])
            : name === 'LIV' ? (len < 2.8 ? ['ENT'] : len < 4.6 ? ['BA', 'ENT'] : ['W/D', 'BA', 'ENT']) : (len < 2.8 ? ['BA'] : ['BA', 'CL']);
          // A bedroom corner's bath is its ensuite.
          if (name !== 'LIV' && !pent) h.ensuite = true;
          const items = names.map(nm => ({ name: nm, w: nm === 'ENT' ? 1.5 : nm === 'BA' ? 1.8 : 1.0, flex: nm === 'BA' ? 1 : nm === 'ENT' ? 0.3 : 0.5 }));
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
      // liv: the side the home's great room lies on, 'low' or 'high', when it is not in specs.
      // Circulation comes first, as in real suites: every bedroom opens onto
      // the great room or a hall, and the hall reaches the great room or the foyer.
      const lay = (h, run, i0, specs, liv = null) => {
        const g = bandOf(run.dep), gH = run.dep - HALL;
        const at0 = [];
        specs.reduce((i, sp) => { at0.push(i); return i + sp.bays; }, i0);
        const great = sp => sp.full && (sp.name === 'LIV' || sp.name === 'DIN');
        // Which side of each spec meets the great room, if any.
        const livSide = specs.map((sp, k) => specs[k - 1] && great(specs[k - 1]) ? 'low' : specs[k + 1] && great(specs[k + 1]) ? 'high'
          : k === 0 && liv === 'low' ? 'low' : k === specs.length - 1 && liv === 'high' ? 'high' : null);
        // A bedroom away from the great room needs a hall, and so do those between.
        const sleeps = sp => !sp.full && (sp.name === 'BED' || sp.name === 'DEN');
        const hall = specs.map(() => false);
        for (let k = 0; k < specs.length; k++) {
          if (!sleeps(specs[k]) || livSide[k]) continue;
          // Walk back toward the great room; every bedroom on the way joins the hall.
          for (const dir of [-1, 1]) {
            const path = [];
            let j = k;
            while (specs[j] && sleeps(specs[j])) { path.push(j); if (livSide[j]) break; j += dir; }
            if (specs[j] && sleeps(specs[j]) && livSide[j]) { for (const q of path) hall[q] = true; break; }
          }
        }
        for (let k = 0; k < specs.length; k++) if (specs[k].hall) hall[k] = true;
        const hallOk = run.dep - HALL >= 3.0;
        specs.forEach((sp, k) => {
          const x0 = run.m[at0[k]], x1 = run.m[at0[k] + sp.bays], w = x1 - x0;
          if (sp.full) { room(h, sp.name, run.rect(x0, x1, 0, run.dep), { open: sp.name === 'LIV' }); return; }
          if (sp.name === 'BED') h.beds++;
          if (sp.name === 'DEN') h.den = true;
          if (hall[k] && hallOk) {
            // A deep band keeps the bedroom near 4 m and backs it with a closet,
            // or the ensuite; a 1.2 m passage beside it reaches the hall.
            const d = clamp(gH - 4.0, 0, 2.2), back = d >= 1.0 && w - 1.2 >= 1.2;
            if (back) {
              const pass = sp.entHigh ? [x1 - 1.2, x1] : [x0, x0 + 1.2], cl = sp.entHigh ? [x0, x1 - 1.2] : [x0 + 1.2, x1];
              room(h, sp.name, run.rect(x0, x1, 0, gH - d));
              room(h, sp.name, run.rect(pass[0], pass[1], gH - d, gH), { cont: true });
              // The slot opens onto the hall too, so it can hold the main bath.
              const bath = (!h.baths || (!h.ensuite && sp.name === 'BED')) && cl[1] - cl[0] >= 1.5;
              if (bath && h.baths) h.ensuite = true;
              room(h, bath ? 'BA' : 'CL', run.rect(cl[0], cl[1], gH - d, gH));
            } else room(h, sp.name, run.rect(x0, x1, 0, gH));
            // The foyer is the hall's first stretch when the home has none yet.
            room(h, sp.ent && !h.ent ? 'ENT' : 'HAL', run.rect(x0, x1, gH, run.dep));
            return;
          }
          /** @type {{ name: string, w: number, flex?: number }[]} */
          let items = [];
          const fit = it => { if (items.reduce((a, q) => a + q.w, 0) + it.w <= w + E) items.push(it); };
          if (sp.name === 'LIV') items = stripItems(w, sp.ent && !h.ent, 'W/D');
          else {
            // From the great room's side: the foyer, the bath, the laundry, the closet.
            if (!h.ent && (sp.ent || livSide[k])) fit({ name: 'ENT', w: 1.5, flex: 0.2 });
            if (!h.baths) fit({ name: 'BA', w: 1.5, flex: 1 });
            else if (!h.ensuite && sp.name === 'BED') { h.ensuite = true; fit({ name: 'BA', w: 1.5, flex: 1 }); }
            if (!h.wd) fit({ name: 'W/D', w: 1.0, flex: 0.2 });
            fit({ name: 'CL', w: 1.0, flex: 0.6 });
            // Laundry and closet go to the bedroom's far side, so the bath meets the foyer.
            if (!livSide[k] && items[0]?.name === 'W/D') items.push(items.shift());
          }
          if (!items.length) items = [{ name: 'CL', w }];
          room(h, sp.name, run.rect(x0, x1, 0, g), { open: sp.name === 'LIV' });
          if (livSide[k] === 'high' || (!livSide[k] && sp.entHigh)) items = items.reverse();
          const ws = widths(items, w);
          let at = x0;
          items.forEach((it, j) => { room(h, it.name, run.rect(at, at + ws[j], g, run.dep)); at += ws[j]; });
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
        // A single bay left between corners joins the nearer corner's claim.
        for (const run of runs) {
          const c = claim.get(run);
          if (run.K - c.a - c.b === 1) c[run.b < 0 || run.a >= 0 && c.a <= c.b ? 'a' : 'b']++;
        }
        // Corner claims first, near end before far end.
        for (const run of runs) {
          const c = claim.get(run);
          if (c.a) {
            const specs = bedSpecs(c.a, true);
            for (const sp of specs) sp.entHigh = false;
            // From the low end the living room lies below: entry at the low side.
            lay(ch[run.a], run, 0, specs, 'low');
          }
          if (c.b) {
            const specs = bedSpecs(c.b, true).reverse();
            for (const sp of specs) sp.entHigh = true;
            lay(ch[run.b], run, run.K - c.b, specs, 'high');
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
            const k = run.b < 0 || run.a >= 0 && c.a <= c.b ? run.a : run.b, low = k === run.a;
            lay(ch[k], run, at, [{ name: 'BED', bays: 1, ent: true, entHigh: !low }], low ? 'low' : 'high');
            continue;
          }
          const sizes = Array.from({ length: count }, (_, i) => Math.floor(rest / count) + (i < rest % count ? 1 : 0));
          for (const nb of sizes) {
            const h = home(), flip = r() < 0.5;
            /** @type {any[]} */
            let specs;
            // Bedrooms flank the great room, as in real suites; a third one takes a hall.
            if (nb === 2) specs = rho > 0.55 || r() < 0.6
              ? [{ name: 'LIV', bays: 2, ent: true, extra: 'W/D' }]
              : [{ name: 'LIV', bays: 1, full: true }, { name: 'BED', bays: 1, ent: true }];
            else if (nb === 3) specs = rho < 0.6 || r() < 0.5
              ? [{ name: 'LIV', bays: 2, full: true }, { name: 'BED', bays: 1, ent: true }]
              : [{ name: 'DEN', bays: 1, ent: true }, { name: 'LIV', bays: 1, full: true }, { name: 'BED', bays: 1 }];
            else if (nb === 4) specs = [{ name: 'BED', bays: 1, ent: true }, { name: 'LIV', bays: 2, full: true }, { name: 'BED', bays: 1 }];
            else if (nb === 5) specs = [{ name: 'BED', bays: 1, ent: true }, { name: 'LIV', bays: 2, full: true }, { name: 'BED', bays: 2 }];
            else specs = [{ name: 'BED', bays: 1 }, { name: 'BED', bays: 1, ent: true }, { name: 'LIV', bays: 2, full: true }, { name: 'BED', bays: nb - 4 }];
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
            if (run.b < 0) mid = run.K;
            if (run.a < 0) mid = 0;
            const halves = [[0, mid, hs[0], false], [mid, run.K, hs[1], true]];
            for (const [i0, i1, h, high] of halves) {
              const nb = i1 - i0;
              if (nb <= 0) continue;
              /** @type {{ name: string, bays: number, ent: boolean, entHigh: boolean, full: boolean, hall?: boolean }[]} */
              const specs = [];
              // A den is one bay, as in real plans; dining may take two.
              for (let b = 0; b < nb;) {
                const name = !front ? 'BED' : b === 0 ? 'DIN' : specs.some(sp => sp.name === 'DEN') ? 'BED' : 'DEN';
                const w = name === 'DEN' ? 1 : nb - b >= 3 ? 2 : nb - b;
                specs.push({ name, bays: w, ent: false, entHigh: high, full: name === 'DIN' });
                b += w;
              }
              if (high) specs.reverse();
              // The back bedrooms share a hall that turns the corner to the side hall.
              if (!front) for (const sp of specs) sp.hall = true;
              lay(h, run, i0, specs, front ? (high ? 'high' : 'low') : null);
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
            lay(h, run, 0, specs, 'high');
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
      // Whether side j of q runs along rect o for at least a door's width.
      const touch = (q, j, o) => {
        const L = j % 2 ? Math.min(q[2], o[2]) - Math.max(q[0], o[0]) : Math.min(q[3], o[3]) - Math.max(q[1], o[1]);
        const at = j === 0 ? Math.abs(o[2] - q[0]) : j === 1 ? Math.abs(o[3] - q[1]) : j === 2 ? Math.abs(o[0] - q[2]) : Math.abs(o[1] - q[3]);
        return at < 0.01 && L >= 1.0;
      };
      // A large bedroom gives an inner strip to an ensuite or a dressing room.
      // wing: the bedroom's wing; a cut never takes the side the wing is on.
      const ensuite = (q, cap, second, wing, h) => {
        // A side that meets a hall, a foyer or the great room keeps the door.
        const doorSide = (q, j) => h.rooms.some(o => ['HAL', 'ENT', 'LIV', 'DIN'].includes(o.name) && touch(q, j, o.rect));
        let best = null;
        for (let j = 0; j < 4; j++) {
          if (glassEdge(q, j) || doorSide(q, j)) continue;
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
          // A second cut never meets the glass: a den there would open only to the bedroom.
          if (second && (lo || hi)) continue;
          if (across - d < 2.8) continue;
          // The bedroom keeps its door: it must still meet a passage it met before.
          const bed1 = [...q];
          if (j === 0) bed1[0] += d; else if (j === 1) bed1[1] += d; else if (j === 2) bed1[2] -= d; else bed1[3] -= d;
          const meets = r => [0, 1, 2, 3].some(i => h.rooms.some(o => ['HAL', 'ENT', 'LIV', 'DIN'].includes(o.name) && touch(r, i, o.rect)));
          if (meets(q) && !meets(bed1)) continue;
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
        // A home with an ensuite already takes a walk-in and the laundry instead.
        const own = !second && h.ensuite;
        if (!second) h.ensuite = true;
        const items = second ? [{ name: den ? 'DEN' : 'CL', w: len }]
          : own ? (len >= 2.6 && !h.wd ? [{ name: 'CL', w: 1.5, flex: 1 }, { name: 'W/D', w: 1.0, flex: 0.2 }] : [{ name: 'CL', w: len }])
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
        // A home with no bath carves one from the great room's inner corner, by the foyer.
        // A bedroom gives the corner when the great room cannot; the bath then opens onto the foyer.
        const donors = h.rooms.map((q, i) => i).filter(i => ['LIV', 'BED'].includes(h.rooms[i].name) && !h.rooms[i].cont && !h.rooms[i + 1]?.cont)
          .sort((a, b) => (h.rooms[a].name === 'LIV' ? 0 : 1) - (h.rooms[b].name === 'LIV' ? 0 : 1));
        for (const i of donors) {
          if (h.rooms.some(q => q.name === 'BA')) break;
          const q = h.rooms[i].rect;
          if (q[2] - q[0] >= 3.2 && q[3] - q[1] >= 3.2 && area(q) >= 15) {
            // An inner corner, where neither side is glass, that keeps the foyer's way in.
            const passes = h.rooms.filter(o => o.name === 'ENT' || o.name === 'HAL').map(o => o.rect);
            const meet = (x, y) => Math.max(...[0, 1, 2, 3].map(j => touch(x, j, y) ? 1 : 0));
            let done = false;
            for (const [sx, sz] of [[0, 1], [2, 1], [0, 3], [2, 3]]) for (const [bw, bd] of [[1.8, 2.2], [2.2, 1.8]]) {
              if (done || glassEdge(q, sx) || glassEdge(q, sz)) continue;
              const bx = sx === 0 ? [q[0], q[0] + bw] : [q[2] - bw, q[2]], bz = sz === 1 ? [q[1], q[1] + bd] : [q[3] - bd, q[3]];
              const main = sz === 1 ? [q[0], q[1] + bd, q[2], q[3]] : [q[0], q[1], q[2], q[3] - bd];
              const wing = sz === 1 ? (sx === 0 ? [q[0] + bw, q[1], q[2], q[1] + bd] : [q[0], q[1], q[2] - bw, q[1] + bd])
                : (sx === 0 ? [q[0] + bw, q[3] - bd, q[2], q[3]] : [q[0], q[3] - bd, q[2] - bw, q[3]]);
              const before = passes.some(p => meet(q, p)), after = passes.some(p => meet(main, p) || meet(wing, p));
              if (before && !after) continue;
              // The room left over stays a room, not a strip.
              if (Math.min(main[2] - main[0], main[3] - main[1]) < 2.4) continue;
              h.rooms.splice(i, 1, { ...h.rooms[i], rect: main }, { ...h.rooms[i], rect: wing, cont: true }, { name: 'BA', rect: [bx[0], bz[0], bx[1], bz[1]] });
              done = true;
            }
          }
        }
        // Last resort in a shallow band: the far end of the hall becomes the bath.
        if (!h.rooms.some(q => q.name === 'BA')) {
          const hs = h.rooms.filter(q => q.name === 'HAL');
          if (hs.length) hs[hs.length - 1].name = 'BA';
        }
        // Real plans keep a bedroom near 10 to 15 m2.
        const cap = Math.max(10, Math.min(0.8 * liv, h.pent ? 22 : 15));

        for (const second of [false, true]) {
          const out = [];
          for (let i = 0; i < h.rooms.length; i++) {
            const q = h.rooms[i], w = h.rooms[i + 1]?.cont ? h.rooms[i + 1] : null;
            if (q.cont) continue;
            const whole = area(q.rect) + (w ? area(w.rect) : 0);
            const cut = q.name === 'BED' && whole > cap * (second ? 1.15 : 1) ? ensuite(q.rect, cap, second, w?.rect, h) : null;
            if (!cut) { out.push(q); if (w) out.push(w); continue; }
            out.push({ ...q, rect: cut.bed });
            if (w) out.push(w);
            if (cut.niche) out.push({ name: 'BED', rect: cut.niche, cont: true });
            out.push(...cut.strip);
            if (cut.strip.some(x => x.name === 'W/D')) h.wd = true;
          }
          h.rooms = out;
        }
        // Every home has its laundry: a closet takes it when none was placed.
        if (!h.rooms.some(q => q.name === 'W/D')) { const c = h.rooms.find(q => q.name === 'CL' && !q.cont); if (c) c.name = 'W/D'; }
        // Halls side by side are one hall.
        for (let merged = true; merged;) {
          merged = false;
          const hs = h.rooms.filter(q => q.name === 'HAL' && !q.cont);
          for (const a of hs) for (const b of hs) if (a !== b && !merged) {
            const [p, q] = [a.rect, b.rect];
            const sideX = Math.abs(p[2] - q[0]) < E && Math.abs(p[1] - q[1]) < E && Math.abs(p[3] - q[3]) < E;
            const sideZ = Math.abs(p[3] - q[1]) < E && Math.abs(p[0] - q[0]) < E && Math.abs(p[2] - q[2]) < E;
            if (sideX || sideZ) { a.rect = [p[0], p[1], q[2], q[3]]; h.rooms.splice(h.rooms.indexOf(b), 1); merged = true; }
          }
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
      return { stack: si, plate: toWorld([0, 0, W, D]), notches: notches.map(toWorld), core: [core, ...(strip ? [[strip[0], 0, strip[1], dT]] : [])].map(toWorld), pent, corridor: corridor.map(toWorld), suites };
    };
    floors.push(floorPlan(false, dense), floorPlan(true, 0));
  });
  return floors;
}

// What a wall run of a given length can hold, by room, in metres.
// Sizes follow the real suite plans: a queen bed with two side tables, a 2.4 m galley.
const FITS = {
  LIV: [['kitchen', 2.4], ['sofa', 2.2], ['media', 1.8], ['shelf', 1.0]],
  DIN: [['sideboard', 1.6], ['shelf', 1.0]],
  DEN: [['sofa', 2.0], ['desk', 1.2], ['shelf', 1.0]],
  BED: [['bed', 2.6], ['bed-small', 2.0], ['wardrobe', 1.2], ['desk', 1.0], ['dresser', 0.9]],
  BA: [['tub', 1.5], ['vanity', 0.9], ['toilet', 0.7]],
  'W/D': [['washer', 0.7]],
  CL: [['rail', 0.9]],
  ENT: [['coats', 0.9], ['bench', 0.7]],
  HAL: [['console', 0.9]],
};
// Which neighbour a room opens into, best first.
const OPENS = {
  ENT: ['LIV', 'HAL', 'DIN'], BED: ['HAL', 'ENT', 'LIV', 'DEN', 'DIN'], DEN: ['LIV', 'HAL', 'ENT', 'DIN'],
  BA: ['HAL', 'ENT', 'LIV', 'BED'], CL: ['BED', 'HAL', 'ENT', 'DEN', 'LIV', 'CL'], 'W/D': ['ENT', 'HAL', 'LIV', 'BA', 'DIN'],
  HAL: ['ENT', 'LIV', 'DIN', 'HAL'], DIN: ['LIV'],
};
// A door leaf and its frame.
const DOOR = 0.9;

/**
 * The walls of every room of one floor: each solid run, its length and what it can hold.
 * A run ends at glass, at a doorway or at an open side between a room and its wing.
 * floor: one entry of vanUnits. Returns per suite, per room (wings folded in).
 * @param {any} floor
 */
export function vanWalls(floor) {
  const [X0, Z0, X1, Z1] = floor.plate, e = 0.06;
  const outside = (x, z) => x < X0 || x > X1 || z < Z0 || z > Z1 || floor.notches.some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
  const inRect = (q, x, z) => x > q[0] && x < q[2] && z > q[1] && z < q[3];
  // A side as a segment: its two ends and the outward step.
  const sideOf = (q, j) => j === 0 ? [[q[0], q[1]], [q[0], q[3]], [-1, 0]] : j === 1 ? [[q[0], q[1]], [q[2], q[1]], [0, -1]]
    : j === 2 ? [[q[2], q[1]], [q[2], q[3]], [1, 0]] : [[q[0], q[3]], [q[2], q[3]], [0, 1]];
  // The shared stretch of two touching rects, or null.
  const shared = (a, b) => {
    if (Math.abs(a[2] - b[0]) < 0.01 || Math.abs(b[2] - a[0]) < 0.01) {
      const z0 = Math.max(a[1], b[1]), z1 = Math.min(a[3], b[3]), x = Math.abs(a[2] - b[0]) < 0.01 ? a[2] : a[0];
      return z1 - z0 > 0.01 ? [[x, z0], [x, z1]] : null;
    }
    if (Math.abs(a[3] - b[1]) < 0.01 || Math.abs(b[3] - a[1]) < 0.01) {
      const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[2], b[2]), z = Math.abs(a[3] - b[1]) < 0.01 ? a[3] : a[1];
      return x1 - x0 > 0.01 ? [[x0, z], [x1, z]] : null;
    }
    return null;
  };
  const len = s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
  // Distance from a point to the plate's edge: doors sit toward the core.
  const depth = ([x, z]) => Math.min(x - X0, X1 - x, z - Z0, Z1 - z);
  return floor.suites.map(su => {
    // Rooms with their wings folded in.
    const rooms = [];
    su.rooms.forEach(q => { if (q.cont) rooms[rooms.length - 1].parts.push(q.rect); else rooms.push({ name: q.name, parts: [q.rect], doors: [], open: [] }); });
    const partsOf = r => r.parts;
    // Doorways: each room opens into its best neighbour; an entry also meets the corridor.
    for (const r of rooms) {
      if (r.name === 'LIV') continue;
      const pick = (cands, w) => {
        let best = null;
        for (const o of cands) for (const a of partsOf(r)) for (const b of o.parts) {
          const s = shared(a, b);
          if (s && len(s) >= w + 0.2 && (!best || len(s) > len(best.s))) best = { o, s };
        }
        return best;
      };
      const place = (s, w) => {
        // The leaf sits 0.1 m in from the end nearer the core.
        const far = depth(s[0]) > depth(s[1]) ? 0 : 1, d = [s[1 - far][0] - s[far][0], s[1 - far][1] - s[far][1]], l = len(s);
        const u = [d[0] / l, d[1] / l], p0 = [s[far][0] + u[0] * 0.1, s[far][1] + u[1] * 0.1];
        return [p0, [p0[0] + u[0] * w, p0[1] + u[1] * w]];
      };
      if (r.name === 'ENT') {
        // The corridor may be several rects along one side: walk the side in steps.
        let best = null;
        for (const a of partsOf(r)) for (let j = 0; j < 4; j++) {
          const [p, q, n] = sideOf(a, j), l = len([p, q]), steps = Math.max(1, Math.round(l / 0.05));
          let run = null;
          for (let i = 0; i <= steps; i++) {
            const t = (i + 0.5) / steps, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
            const hit = i < steps && floor.corridor.some(c => inRect(c, x + n[0] * e, z + n[1] * e));
            if (hit) { const p1 = [p[0] + (q[0] - p[0]) * (i + 1) / steps, p[1] + (q[1] - p[1]) * (i + 1) / steps]; run = run ? [run[0], p1] : [[p[0] + (q[0] - p[0]) * i / steps, p[1] + (q[1] - p[1]) * i / steps], p1]; }
            else { if (run && len(run) >= 1.1 && (!best || len(run) > len(best))) best = run; run = null; }
          }
        }
        if (best) r.doors.push({ to: 'corridor', at: place(best, 1.0) });
      }
      // Halls and foyers are passages: they open into every passage beside them.
      const passage = r.name === 'HAL' || r.name === 'ENT';
      for (const name of OPENS[r.name] ?? []) {
        const hit = pick(rooms.filter(o => o !== r && o.name === name && !o.doors.some(d => d.peer === r)), DOOR);
        if (!hit) continue;
        // Halls, dining and the entry meet the living room as open passages.
        const wide = (name === 'LIV' || name === 'DIN') && (r.name === 'HAL' || r.name === 'DIN' || r.name === 'ENT');
        const at = wide ? hit.s : place(hit.s, DOOR);
        r.doors.push({ to: name, at, wide, peer: hit.o });
        hit.o.doors.push({ to: r.name, at, wide, mirror: true, peer: r });
        if (!passage) break;
      }
    }
    // Wall runs: the sides of every part, less glass, doorways and the open side to a wing.
    for (const r of rooms) {
      r.walls = [];
      for (const q of r.parts) for (let j = 0; j < 4; j++) {
        const [a, b, n] = sideOf(q, j), l = len([a, b]), steps = Math.max(1, Math.round(l / 0.05));
        let run = null;
        const close = () => { if (run && run.len > 0.3) r.walls.push(run); run = null; };
        for (let i = 0; i < steps; i++) {
          const t = (i + 0.5) / steps, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, ox = x + n[0] * e, oz = z + n[1] * e;
          const glass = outside(ox, oz), wing = r.parts.some(p => p !== q && inRect(p, ox, oz));
          const door = r.doors.some(d => {
            const s = d.at, sl = len(s);
            if (sl < 1e-6) return false;
            const u = ((x - s[0][0]) * (s[1][0] - s[0][0]) + (z - s[0][1]) * (s[1][1] - s[0][1])) / (sl * sl);
            const px = s[0][0] + (s[1][0] - s[0][0]) * u, pz = s[0][1] + (s[1][1] - s[0][1]) * u;
            return u >= -0.01 && u <= 1.01 && Math.hypot(px - x, pz - z) < 0.02;
          });
          if (glass || wing || door) { close(); continue; }
          const p0 = [a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps], p1 = [a[0] + (b[0] - a[0]) * (i + 1) / steps, a[1] + (b[1] - a[1]) * (i + 1) / steps];
          if (!run) run = { side: j, a: p0, b: p1, len: 0, n };
          run.b = p1; run.len = len([run.a, run.b]);
        }
        close();
      }
      // Each run lists what fits; the room then gives its main pieces a run each.
      for (const w of r.walls) w.fits = (FITS[r.name] ?? []).filter(([, m]) => w.len >= m).map(([k]) => k);
      const free = [...r.walls].sort((p, q) => q.len - p.len);
      const take = (k) => { const w = free.find(x => x.fits.includes(k) && !x.use); if (w) w.use = k; return w; };
      if (r.name === 'LIV') {
        // The kitchen takes a run away from the glass; the sofa faces the media wall.
        const back = free.filter(w => w.fits.includes('kitchen') && !w.use).sort((p, q) => depth(q.a) + depth(q.b) - depth(p.a) - depth(p.b))[0];
        if (back) back.use = 'kitchen';
        const sofa = take('sofa');
        if (sofa) {
          const opp = free.find(w => !w.use && w.fits.includes('media') && w.n[0] === -sofa.n[0] && w.n[1] === -sofa.n[1]);
          if (opp) opp.use = 'media';
        }
        take('shelf');
      } else if (r.name === 'BED') { if (!take('bed')) take('bed-small'); take('wardrobe'); take('dresser'); }
      else if (r.name === 'DEN') { take('desk'); take('sofa'); }
      else if (r.name === 'BA') { take('tub'); take('vanity'); take('toilet'); }
      else for (const [k] of FITS[r.name] ?? []) take(k);
    }
    return { type: su.type, rooms };
  });
}
