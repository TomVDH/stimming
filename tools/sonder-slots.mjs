// Sonder: measures floor plans and furniture slots, and draws plan sheets.
// Run: node tools/sonder-slots.mjs        prints the tables of docs/plans/sonder-slots.md
// Run: node tools/sonder-slots.mjs --svg  writes docs/plans/sonder-slots-<kind>.svg
import { writeFileSync } from 'node:fs';
import { VAN_TOWERS, VAN_DENSE, vanLayout, vanPlans, makeVanTower } from '../shared/megacity/vancouver.js';
import { vanUnits } from '../shared/megacity/vanunits.js';
import { SETS } from '../shared/megacity/near/sets.js';
import { rng } from '../shared/megacity/models.js';

const SEEDS = 200, BALCONY_SEEDS = 20, SHEET_SEED = 3, VARIANTS = 4;
const KINDS = Object.keys(VAN_TOWERS);
const USE = { LIV: 1, BED: 2, KIT: 3, DIN: 4, DEN: 5 };
const useOf = name => USE[name] ?? 5;
const ZC = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const EPS = 0.05;

/* ---------- small helpers ---------- */
const areaOf = q => (q[2] - q[0]) * (q[3] - q[1]);
const inter = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
// The length of edge two rectangles share.
const shared = (a, b) => {
  const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), z = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  if (Math.abs(x) < 0.3 && z > 0) return z;
  if (Math.abs(z) < 0.3 && x > 0) return x;
  return x > 0 && z > 0 ? Math.max(x, z) : 0;
};
const f1 = v => v.toFixed(1);
const pct = (a, b) => (b ? (100 * a / b).toFixed(a && a / b < 0.1 ? 1 : 0) : '0') + '%';
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
const span = a => a.length ? `${f1(Math.min(...a))} to ${f1(Math.max(...a))}` : '';
const median = a => [...a].sort((p, q) => p - q)[a.length >> 1];

/* ---------- one tower, decoded as the shader reads it ---------- */
// Every floor plan of every stack, with its rooms and the windows that look into each.
function tower(kind, seed) {
  const L = vanLayout(kind, seed), out = vanPlans(L, seed), shell = out.shell;
  // The same variants as vanPlans: dense plans first.
  const units = Array.from({ length: VARIANTS }, (_, v) => vanUnits(L, seed + v * 101, VAN_DENSE[Math.round(v * (VAN_DENSE.length - 1) / (VARIANTS - 1))]));
  const plans = [], holes = [];
  L.stacks.forEach((st, si) => {
    const y0 = L.podiumH + st.f0 * 3;
    const X0 = st.cx - st.w / 2, X1 = st.cx + st.w / 2, Z0 = st.cz - st.d / 2, Z1 = st.cz + st.d / 2;
    const faces = L.faces.filter(f => Math.abs(f.origin.y - y0) < 0.01 && !f.podium && f.origin.x > X0 - 0.01 && f.origin.x < X1 + 0.01 && f.origin.z > Z0 - 0.01 && f.origin.z < Z1 + 0.01);
    const lays = out.layouts.filter(l => l.stack === si);
    lays.forEach((lay, v) => {
      const unit = units[lay.pent ? 0 : v].find(u => u.stack === si && u.pent === lay.pent);
      // Rooms in the order vanPlans lists them; a tail is its room's wing.
      const rooms = [], flat = [];
      unit.suites.forEach((s, home) => s.rooms.forEach(q => {
        const rect = lay.rects[flat.length];
        if (q.cont) { const r = rooms[rooms.length - 1]; r.wing = rect; r.rawWing = q.rect; flat.push(r); return; }
        const r = { name: q.name, home, rect, wing: null, raw: q.rect, windows: [], suite: s };
        rooms.push(r); flat.push(r);
      }));
      const plan = { kind, seed, stack: si, v, pent: lay.pent, unit, rooms, rects: lay.rects, flat, faces, floors: [] };
      for (let f = 0; f < st.floors; f++) {
        const top = f >= st.floors - 2 && !L.stacks.some(o => o !== st && o.f0 >= st.f0 + st.floors);
        const h = (st.f0 + f) / Math.max(1, L.floors - 1), pickV = Math.round(Math.min(1, Math.max(0, h + (rng(seed * 977 + si * 131 + f * 17)() - 0.5) * 0.6)) * (VARIANTS - 1));
        if (top === lay.pent && (lay.pent || pickV === v)) plan.floors.push(f);
      }
      plans.push(plan);
      // Windows are the same on every floor of a plan, so one floor stands for all.
      const f = plan.floors[0];
      if (f === undefined) return;
      for (const face of faces) if (f < face.floors) face.cols.forEach((col, i) => {
        const g = face.col0 + i, k = (f * L.cols + g) * 4, turn = ((Math.round(face.rotY / (Math.PI / 2)) % 4) + 4) % 4;
        const px = face.origin.x + face.tangent.x * col.at - face.normal.x * 0.05, pz = face.origin.z + face.tangent.z * col.at - face.normal.z * 0.05;
        const j = lay.rects.findIndex(q => px > q[0] && px < q[2] && pz > q[1] && pz < q[3]);
        const win = { turn, col, face, wall: col.kind === 'wall' };
        if (j < 0) { holes.push({ plan, win }); return; }
        const code = out[k + 2], packed = out[k + 3], s = k * 2;
        Object.assign(win, {
          owner: packed % 1024, door: Math.floor(packed / 4194304), use: Math.floor((code % 256) / 32),
          sill: code >= 256, flags: shell[s + 7], packA: shell[s + 5], packB: shell[s + 6],
        });
        flat[j].windows.push(win);
      });
    });
  });
  return { L, out, plans, holes };
}

// The room's own box: x from its left wall, z 0 at the front glass.
function frameOf(room) {
  const w = room.windows.find(q => !q.wall) ?? room.windows[0];
  if (!w) return null;
  const F = (w.turn + w.flags % 4) % 4, zc = ZC[F], xc = [zc[1], -zc[0]], q = room.rect;
  const ua = q[0] * xc[0] + q[1] * xc[1], ub = q[2] * xc[0] + q[3] * xc[1];
  const va = q[0] * zc[0] + q[1] * zc[1], vb = q[2] * zc[0] + q[3] * zc[1];
  const u0 = Math.min(ua, ub), v1 = Math.max(va, vb), width = Math.abs(ub - ua), deep = Math.abs(vb - va);
  const gL = [w.packA % 128, Math.floor(w.packA / 128) % 128].map(v => v / 8);
  const gR = [Math.floor(w.packA / 16384), w.packB % 128].map(v => v / 8);
  const gF = [Math.floor(w.packB / 128) % 128, Math.floor(w.packB / 16384)].map(v => v / 8);
  return {
    F, width, deep, W: width - 0.24, depth: deep - 0.12, glassL: gL[1] > 0, glassR: gR[1] > 0, gL, gR, gF,
    door: w.door, use: w.use,
    // Room frame to world.
    world: (x, z) => [xc[0] * (u0 + x) + zc[0] * (v1 + z), xc[1] * (u0 + x) + zc[1] * (v1 + z)],
    // World to room frame, for a box.
    local: r => {
      const xs = [], zs = [];
      for (const [a, b] of [[r[0], r[1]], [r[2], r[3]]]) { xs.push(a * xc[0] + b * xc[1] - u0); zs.push(a * zc[0] + b * zc[1] - v1); }
      return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    },
  };
}

/* ---------- the furniture, as placed before near/layout.js ---------- */
// Boxes of one set, unclipped: [x0, x1, y0, y1, z0, z1].
function setBoxes(row, at, W, depth, mirror) {
  const mir = mirror ? -1 : 1, out = [];
  for (const b of SETS[row]) {
    const fx0 = (b[8] ?? 0) * W, fx1 = (b[9] ?? 0) * W, anchor = b[7] ?? 0;
    const z = anchor < 0.5 ? at[2] : anchor < 1.5 ? -depth : 0;
    if (b[6] > 99) {
      const cx = at[0] + mir * (b[0] + fx0), cy = at[1] + b[2], cz = z + b[4], r = b[1];
      out.push([cx - r, cx + r, cy - r, cy + r, cz - r, cz + r]);
    } else {
      const a = at[0] + mir * (b[0] + fx0), c = at[0] + mir * (b[1] + fx1);
      out.push([Math.min(a, c), Math.max(a, c), at[1] + b[2], at[1] + b[3], z + b[4], z + b[5]]);
    }
  }
  return out;
}
const SLOT_ROWS = shelf => Array.from({ length: 8 }, (_, i) => shelf * 8 + i);
// The pieces a layout puts in a room, for one choice of side s.
function layout(name, fr, s) {
  const { W, depth } = fr, X0 = 0.12, X1 = fr.width - 0.12, cx = fr.width / 2, rmZ0 = -depth;
  const len = Math.min(2.1, depth - 1.3), zc = Math.max(rmZ0 + len * 0.5 + 0.15, Math.min(-len * 0.5 - 0.6, -depth * 0.55));
  const walls = !(fr.glassL && fr.glassR);
  const pieces = [];
  const put = (slot, row, x, y, z, mirror = false) => pieces.push({ slot, boxes: setBoxes(row, [x, y, z], W, depth, mirror), rows: null });
  const wall = (slot, side, z, row) => put(slot, row, side < 0 ? X0 : X1, 0, z, side > 0);
  const pick = (slot, x, y, z, shelf) => pieces.push({ slot, rows: SLOT_ROWS(shelf).map(r => setBoxes(r, [x, y, z], W, depth, false)), boxes: null });
  if (name === 'tv') {
    if (W > 2.5 && walls) { wall('TV', s, zc, 77); wall('sofa', -s, zc, 75); put('low table', 76, cx, 0, zc); }
    else put('TV and sofa', 78, cx, 0, 0);
  } else if (name === 'kitchen') {
    put('counter', 79, cx, 0, 0);
    if (depth > 4.2 && W > 3) put('island', 81, cx, 0, 0);
  } else if (name === 'bed') {
    const bz = Math.max(rmZ0 + 1.3, Math.min(-1.5, zc));
    wall('bed', s, bz, 83);
    if (walls && W > 3) pick('bedside', s < 0 ? X1 - 0.28 : X0 + 0.28, 0, Math.max(rmZ0 + 1.6, Math.min(-1.3, bz + 0.5)), 3);
  } else if (name === 'living') {
    wall('sofa', s, zc, 75);
    if (walls) wall('armchair', -s, -1.4, 84);
    put('low table', 76, cx, 0, zc);
    pick('table top', cx, 0.4, zc, 2);
    if (W > 4.2) wall('bookcase', s, 0, 85);
  } else if (name === 'dining') {
    put('dining table', 86, cx, 0, zc);
    pick('table top', cx, 0.76, zc, 2);
  } else if (name === 'study') { wall('study desk', s, zc, 87); wall('bookcase', s, 0, 85); }
  else wall('computer desk', s, zc, 88);
  pick('window corner', s < 0 ? X1 - 0.36 : X0 + 0.36, 0, -0.5, 0);
  if (name !== 'kitchen' && W > 2.6) pick('back corner', s < 0 ? X0 + 0.3 : X1 - 0.3, 0, rmZ0 + 0.28, 1);
  return pieces;
}
// The layouts a use can take, with their share among rooms of that use.
function layoutsFor(use, walls) {
  if (use === 3) return [['kitchen', 1]];
  if (use === 2) return [['bed', 1]];
  if (use === 4) return [['dining', 1]];
  const desk = k => walls ? [['study', 0.3 * k], ['computer', 0.7 * k]] : [['study', k]];
  if (use === 5) return desk(1);
  // Living rooms: 15% of lights are TV light.
  return [['tv', 0.15], ['living', 0.85 * 0.78], ['dining', 0.85 * 0.1], ...desk(0.85 * 0.12)];
}
// The sides s can take, with their chance.
function sides(fr) {
  const forced = v => {
    let s = v;
    if (s < 0 && fr.glassL && !fr.glassR) s = 1;
    if (s > 0 && fr.glassR && !fr.glassL) s = -1;
    if (fr.door === 1 && !fr.glassR) s = 1;
    if (fr.door === 2 && !fr.glassL) s = -1;
    return s;
  };
  return [[forced(-1), 0.5], [forced(1), 0.5]];
}
// The back wall's doorway, or null.
function doorway(fr, name, s) {
  const can = fr.door === 3 || (s > 0 ? fr.door === 1 : fr.door === 2);
  if (name === 'kitchen' || fr.W <= 2.6 || !can) return null;
  const dw = fr.use === 1 ? Math.max(0.9, Math.min(2, fr.W - 2.6)) : 0.9, e = s < 0 ? fr.width - 0.12 - 0.3 : 0.12 + 0.3 + dw;
  return [e - dw, e];
}
const hit = (a, b, min = 0.03) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > min && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > min && Math.min(a[5], b[5]) - Math.max(a[4], b[4]) > min;

/* ---------- measure ---------- */
function measure() {
  const out = {};
  for (const kind of KINDS) {
    const M = out[kind] = {
      plans: 0, floors: 0, suites: {}, rooms: {}, sig: {}, problems: {}, perUse: {}, geo: {}, win: {}, winAll: 0, holes: 0,
      overlapFloors: 0, overlapMax: 0, anyFloors: 0, anyMax: 0, rawOverlap: 0, homes: 0, homesBad: 0, clash: {}, gate: {},
    };
    const bad = (key, n = 1) => { M.problems[key] = (M.problems[key] ?? 0) + n; };
    for (let seed = 1; seed <= SEEDS; seed++) {
      const T = tower(kind, seed);
      for (const plan of T.plans) {
        const weight = plan.floors.length;
        if (!weight) continue;
        M.plans++;
        M.floors += weight;
        // Suites and rooms, as vanUnits draws them.
        for (const s of plan.unit.suites) {
          const t = M.suites[s.type] ??= { n: 0, area: [], sig: {} };
          t.n++;
          t.area.push(s.area);
          const names = s.rooms.filter(q => !q.cont).map(q => q.name).sort().join(' ');
          t.sig[names] = (t.sig[names] ?? 0) + 1;
        }
        // Overlaps between homes, in the snapped rooms the shader draws.
        let worst = 0, any = 0;
        for (let i = 0; i < plan.rects.length; i++) for (let j = i + 1; j < plan.rects.length; j++) {
          const a = plan.flat[i], b = plan.flat[j];
          if (a === b) continue;
          const v = inter(plan.rects[i], plan.rects[j]);
          any = Math.max(any, v);
          if (a.home !== b.home) worst = Math.max(worst, v);
        }
        if (any > 0.05) M.anyFloors += weight;
        M.anyMax = Math.max(M.anyMax, any);
        if (worst > 0.05) M.overlapFloors += weight;
        M.overlapMax = Math.max(M.overlapMax, worst);
        const rawQ = plan.unit.suites.flatMap((s, home) => s.rooms.map(q => [q.rect, home]));
        if (rawQ.some(([a, h], i) => rawQ.some(([b, k], j) => j > i && h !== k && inter(a, b) > 0.05))) M.rawOverlap += weight;
        const corridor = plan.unit.corridor;
        for (let home = 0; home < plan.unit.suites.length; home++) {
          const rs = plan.rooms.filter(r => r.home === home), type = plan.unit.suites[home].type;
          M.homes++;
          const touch = (a, b) => Math.max(...[a.raw, a.rawWing].filter(Boolean).flatMap(p => [b.raw, b.rawWing].filter(Boolean).map(q => shared(p, q))));
          const day = rs.filter(r => r.name === 'LIV' || r.name === 'DIN');
          const ent = rs.filter(r => r.name === 'ENT');
          let flawed = false;
          const flaw = k => { bad(k); flawed = true; };
          if (!ent.some(e => corridor.some(c => shared(e.raw, c) > 0.8))) flaw('home whose entry does not meet the corridor');
          if (!rs.some(r => r.name === 'BA')) flaw('home with no bathroom');
          if (!rs.some(r => r.name === 'KIT' || r.name === 'LIV' && r.suite.rooms.some(q => q.name === 'LIV' && q.open))) flaw('home with no kitchen');
          if (rs.some(r => r.name === 'KIT' && !day.some(d => touch(r, d) > 0.8))) flaw('kitchen with no open edge to a living or dining room');
          // Walk from the entry without passing through a bedroom or a bathroom.
          const seen = new Set(ent), queue = [...ent];
          while (queue.length) {
            const a = queue.shift();
            if (a.name === 'BED' || a.name === 'BA') continue;
            for (const b of rs) if (!seen.has(b) && touch(a, b) > 0.8) { seen.add(b); queue.push(b); }
          }
          for (const r of rs) if (!seen.has(r)) flaw(`${r.name} reached only through a bedroom or bathroom`);
          if (flawed) M.homesBad++;
          if (type === 'penthouse' && !rs.some(r => r.name === 'DIN' || r.name === 'LIV' && r.suite.rooms.some(q => q.open))) bad('penthouse home with no dining room');
        }
        for (const r of plan.rooms) {
          const parts = [r.rect, r.wing].filter(Boolean), area = parts.reduce((a, q) => a + areaOf(q), 0);
          const fr = frameOf(r);
          const w = r.rect[2] - r.rect[0], d = r.rect[3] - r.rect[1], short = Math.min(w, d), long = Math.max(w, d);
          const R = M.rooms[r.name] ??= { n: 0, short: [], long: [], area: [], glass: 0, wing: 0 };
          R.n++; R.short.push(short); R.long.push(long); R.area.push(area);
          if (r.wing) R.wing++;
          if (fr) R.glass++;
          const min = { LIV: 10, BED: 7, BA: 3, KIT: 4, DIN: 7, DEN: 3 }[r.name];
          if (short < 0.3) bad(`${r.name} under 0.3 m wide`);
          else if (short < 1.5 && ['LIV', 'BED', 'KIT', 'DIN', 'BA'].includes(r.name)) bad(`${r.name} under 1.5 m wide`);
          if (min && area < min) bad(`${r.name} under ${min} m²`);
          if ((r.name === 'LIV' || r.name === 'BED') && short < 2.4) bad(`${r.name} narrower than 2.4 m`);
          if ((r.name === 'LIV' || r.name === 'BED') && long / short > 2.5) bad(`${r.name} longer than 2.5 times its width`);
          // A closet counts when it shares a wall with the bedroom.
          if (r.name === 'BED' && !plan.rooms.some(c => c.home === r.home && c.name === 'CL' && shared(c.raw, r.raw) > 0.8)) bad('BED with no closet beside it');
          if (r.name === 'BED' && !fr) bad('BED with no window');
          if (r.name === 'LIV' && !fr) bad('LIV with no window');
          if (r.name === 'BA' && fr) bad('BA behind glass');
          if (!fr) continue;
          // What the shader draws in it.
          const use = fr.use;
          const G = M.geo[use] ??= { n: 0, W: [], depth: [], names: {} };
          G.n++; G.W.push(fr.W); G.depth.push(fr.depth); G.names[r.name] = (G.names[r.name] ?? 0) + 1;
          M.winAll += r.windows.length;
          M.win[r.name] = (M.win[r.name] ?? 0) + r.windows.length;
          const walls = !(fr.glassL && fr.glassR);
          const gate = (key, ok) => { const g = M.gate[key] ??= [0, 0]; g[1]++; if (ok) g[0]++; };
          const k = use === 3 ? 'kitchen' : 'other';
          gate('one side wall glass', fr.glassL !== fr.glassR);
          gate('both side walls glass', !walls);
          if (use !== 3) gate('a doorway can show', sides(fr).some(([s]) => doorway(fr, 'x', s)));
          if (use === 1) {
            gate('TV on a side wall', fr.W > 2.5 && walls);
            gate('armchair', walls);
            gate('bookcase beside the sofa', fr.W > 4.2);
            gate('rare finds', fr.W > 2.4 && fr.depth > 3.2);
            gate('monitor wall or dust sheets', fr.W > 2.8 && fr.depth > 3.2);
          }
          if (use === 2) gate('bedside piece', walls && fr.W > 3);
          if (use === 3) gate('island', fr.depth > 4.2 && fr.W > 3);
          if (k === 'other') gate('back corner piece', fr.W > 2.6);
          // Collisions, weighted by layout share and side.
          for (const [name, share] of layoutsFor(use, walls)) for (const [s, half] of sides(fr)) {
            const P = layout(name, fr, s), dr = doorway(fr, name, s), p = share * half;
            const C = (M.clash[name] ??= { rooms: 0, pairs: {} });
            C.rooms += p;
            const note = (key, v) => { if (v > 0) C.pairs[key] = (C.pairs[key] ?? 0) + p * v; };
            const boxesOf = q => q.boxes ? [q.boxes] : q.rows;
            const meet = (a, b) => { let n = 0, all = 0; for (const x of boxesOf(a)) for (const y of boxesOf(b)) { all++; if (x.some(i => y.some(j => hit(i, j)))) n++; } return n / all; };
            for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) note(`${P[i].slot} into ${P[j].slot}`, meet(P[i], P[j]));
            const X0 = 0.12, X1 = fr.width - 0.12;
            for (const q of P) {
              const sets = boxesOf(q);
              // Cut by a wall or the glass by more than 0.2 m.
              note(`${q.slot} cut by a wall or the glass`, sets.filter(b => b.some(c => c[0] < X0 - 0.2 || c[1] > X1 + 0.2 || c[4] < -fr.depth - 0.2 || c[5] > 0.15)).length / sets.length);
              if (dr) note(`${q.slot} in front of the doorway`, sets.filter(b => b.some(c => hit(c, [dr[0], dr[1], 0, 2.05, -fr.depth, -fr.depth + 0.5], 0.1))).length / sets.length);
              // A tall thing before the back wall covers the picture's height.
              if (name !== 'kitchen') note(`${q.slot} tall at the back wall`, sets.filter(b => b.some(c => c[4] < -fr.depth + 0.6 && c[3] > 1.4)).length / sets.length);
            }
          }
        }
      }
      for (const h of T.holes) M.holes++;
    }
  }
  return out;
}

/* ---------- balconies ---------- */
function balconies() {
  const out = {};
  for (const kind of KINDS) {
    const B = out[kind] = { towers: 0, face: 0, nook: 0, width: [], nookW: [], free: 0, wrap: 0 };
    for (let seed = 1; seed <= BALCONY_SEEDS; seed++) {
      const geos = [], t = makeVanTower(x => (geos.push(x), x), kind, seed);
      B.towers++;
      for (const b of t.balconies) {
        if (b.face < 0) { B.nook++; B.nookW.push(b.width); } else { B.face++; B.width.push(b.width); if (b.free) B.free++; }
      }
      for (const g of geos) g.dispose?.();
    }
  }
  return out;
}

/* ---------- report ---------- */
function report() {
  const M = measure(), lines = [], say = s => lines.push(s);
  const LABEL = k => VAN_TOWERS[k].label;
  say(`Seeds 1 to ${SEEDS} per tower kind.`);
  say('\n### Plans and homes\n');
  say(table(['Tower', 'Plans', 'Floors', 'Homes per plan', 'Homes with a layout fault', 'Floors with any two rooms overlapping', 'Largest', 'Floors with two homes overlapping', 'Largest', 'Floors that overlap before the snap'],
    KINDS.map(k => { const m = M[k]; return [LABEL(k), m.plans, m.floors, f1(m.homes / m.plans), pct(m.homesBad, m.homes), pct(m.anyFloors, m.floors), `${f1(m.anyMax)} m²`, pct(m.overlapFloors, m.floors), `${f1(m.overlapMax)} m²`, pct(m.rawOverlap, m.floors)]; })));
  say('\n### Suite types\n');
  say(table(['Tower', 'Type', 'Count', 'Share', 'Area m² (least, median, most)', 'Room sets (share)'],
    KINDS.flatMap(k => { const m = M[k], all = Object.values(m.suites).reduce((a, t) => a + t.n, 0); return Object.entries(m.suites).sort((a, b) => b[1].n - a[1].n).map(([type, t]) => [LABEL(k), type, t.n, pct(t.n, all), `${f1(Math.min(...t.area))}, ${f1(median(t.area))}, ${f1(Math.max(...t.area))}`, Object.entries(t.sig).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, n]) => `${s} (${pct(n, t.n)})`).join('; ')]); })));
  say('\n### Rooms (all towers)\n');
  const names = [...new Set(KINDS.flatMap(k => Object.keys(M[k].rooms)))];
  say(table(['Room', 'Count', 'Short side m', 'Long side m', 'Area m² (least, median, most)', 'Has a window', 'Wraps a notch', 'Lit windows share'],
    names.map(n => {
      const rs = KINDS.map(k => M[k].rooms[n]).filter(Boolean), all = key => rs.flatMap(r => r[key]), count = rs.reduce((a, r) => a + r.n, 0), area = all('area');
      const win = KINDS.reduce((a, k) => a + (M[k].win[n] ?? 0), 0), winAll = KINDS.reduce((a, k) => a + M[k].winAll, 0);
      return [n, count, span(all('short')), span(all('long')), `${f1(Math.min(...area))}, ${f1(median(area))}, ${f1(Math.max(...area))}`, pct(rs.reduce((a, r) => a + r.glass, 0), count), pct(rs.reduce((a, r) => a + r.wing, 0), count), pct(win, winAll)];
    })));
  say('\n### Faults (counts over all plans)\n');
  const faults = [...new Set(KINDS.flatMap(k => Object.keys(M[k].problems)))].sort();
  say(table(['Fault', ...KINDS.map(LABEL), 'All'], [
    ...faults.map(f => [f, ...KINDS.map(k => M[k].problems[f] ?? 0), KINDS.reduce((a, k) => a + (M[k].problems[f] ?? 0), 0)]),
    ['windows that hit no room (drawn as a shop)', ...KINDS.map(k => M[k].holes), KINDS.reduce((a, k) => a + M[k].holes, 0)],
    ['homes in all', ...KINDS.map(k => M[k].homes), KINDS.reduce((a, k) => a + M[k].homes, 0)],
  ]));
  say('\n### What the shader is told (rooms with a window)\n');
  const uses = { 1: 'living (1)', 2: 'bed (2)', 3: 'kitchen (3)', 4: 'dining (4)', 5: 'study (5)' };
  say(table(['Use', 'Rooms', 'Width inside m', 'Depth m', 'Plan rooms in it'], Object.keys(uses).map(u => {
    const gs = KINDS.map(k => M[k].geo[u]).filter(Boolean), nm = {};
    for (const g of gs) for (const [n, c] of Object.entries(g.names)) nm[n] = (nm[n] ?? 0) + c;
    const count = gs.reduce((a, g) => a + g.n, 0);
    return [uses[u], count, span(gs.flatMap(g => g.W)), span(gs.flatMap(g => g.depth)), Object.entries(nm).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n} ${pct(c, count)}`).join(', ')];
  })));
  say('\n### Slot gates (share of rooms where the size and glass rules allow the slot)\n');
  const gates = [...new Set(KINDS.flatMap(k => Object.keys(M[k].gate)))];
  say(table(['Gate', ...KINDS.map(LABEL), 'All'], gates.map(g => {
    const sum = KINDS.reduce((a, k) => { const v = M[k].gate[g] ?? [0, 0]; return [a[0] + v[0], a[1] + v[1]]; }, [0, 0]);
    return [g, ...KINDS.map(k => pct(...(M[k].gate[g] ?? [0, 0]))), `${pct(...sum)} of ${sum[1]}`];
  })));
  say('\n### Collisions (share of rooms with that layout)\n');
  const layoutsSeen = [...new Set(KINDS.flatMap(k => Object.keys(M[k].clash)))];
  const rows = [];
  for (const name of layoutsSeen) {
    const rooms = KINDS.reduce((a, k) => a + (M[k].clash[name]?.rooms ?? 0), 0), pairs = {};
    for (const k of KINDS) for (const [p, v] of Object.entries(M[k].clash[name]?.pairs ?? {})) pairs[p] = (pairs[p] ?? 0) + v;
    for (const [p, v] of Object.entries(pairs).sort((a, b) => b[1] - a[1])) if (v / rooms >= 0.02) rows.push([name, p, pct(v, rooms), Math.round(v)]);
  }
  say(table(['Layout', 'Collision', 'Share', 'Rooms (expected)'], rows));
  say(`\n### Balconies (seeds 1 to ${BALCONY_SEEDS}, each kind's own floor count)\n`);
  const B = balconies();
  say(table(['Tower', 'Face balconies per tower', 'Width m', 'Start with a shared corner', 'Corner nooks per tower', 'Nook width m'],
    KINDS.map(k => { const b = B[k]; return [LABEL(k), f1(b.face / b.towers), span(b.width), pct(b.free, b.face), f1(b.nook / b.towers), span(b.nookW)]; })));
  console.log(lines.join('\n'));
}

/* ---------- plan sheets ---------- */
const S = 34, PAD = 30, GAP = 46;
const HUE = { LIV: 40, DIN: 25, BED: 215, KIT: 120, DEN: 280, BA: 190, ENT: 60, HAL: 75, CL: 160, 'W/D': 330 };
const MARKS = [
  ['F', 'floor furniture (footprint)', '#7a4a1e'], ['S', 'slot pick, one of eight', '#1e6b4a'], ['L', 'light fixture place', '#d08a00'],
  ['A', 'wall art or feature wall', '#8a2d8a'], ['O', 'odd piece card by the back wall', '#444'], ['D', 'doorway', '#c0392b'],
  ['T', 'sill things by the glass', '#2b7fd0'], ['P', 'person', '#111'], ['B', 'balcony, with its places', '#2f8f9d'],
];
function sheet(kind) {
  const T = tower(kind, SHEET_SEED), spec = VAN_TOWERS[kind], geos = [];
  const t = makeVanTower(x => (geos.push(x), x), kind, SHEET_SEED);
  // One typical plan and the penthouse of each stack that has one.
  const show = [];
  T.L.stacks.forEach((st, si) => {
    for (const pent of [false, true]) {
      const p = T.plans.find(q => q.stack === si && q.pent === pent && q.floors.length);
      if (p) show.push(p);
    }
  });
  let x = PAD, body = '', maxH = 0;
  const top = 96;
  for (const plan of show) {
    const u = plan.unit, [X0, Z0, X1, Z1] = u.plate, m = 1.9 * S;
    const ox = x + m, oy = top + m;
    const px = v => +(ox + (v - X0) * S).toFixed(1), py = v => +(oy + (v - Z0) * S).toFixed(1);
    const rect = (q, a) => `<rect x="${px(q[0])}" y="${py(q[1])}" width="${((q[2] - q[0]) * S).toFixed(1)}" height="${((q[3] - q[1]) * S).toFixed(1)}" ${a}/>`;
    const text = (vx, vz, s, a = '', size = 10) => `<text x="${px(vx)}" y="${py(vz)}" text-anchor="middle" font-size="${size}" ${a}>${s}</text>`;
    let g = `<text x="${ox}" y="${top - 14}" font-size="15" font-weight="700">${plan.pent ? 'Penthouse' : 'Typical floor'}${T.L.stacks.length > 1 ? `, stack ${plan.stack + 1}` : ''}: ${u.suites.length} homes</text>`;
    g += rect(u.plate, 'fill="#fbfaf7" stroke="#bbb"');
    for (const q of u.corridor) g += rect(q, 'fill="#f0ede4"');
    for (const q of u.core) g += rect(q, 'fill="url(#hatch)" stroke="#555"');
    for (const r of plan.rooms) for (const q of [r.rect, r.wing].filter(Boolean)) g += rect(q, `fill="hsl(${HUE[r.name]} 45% 90%)" stroke="#777" stroke-width="1"`);
    // A wing and its room are one space: no line between them, and the wing shows the name.
    for (const r of plan.rooms.filter(q => q.wing)) {
      const a = r.rect, b = r.wing, e = 0.01, fill = `hsl(${HUE[r.name]} 45% 90%)`;
      const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[2], b[2]), z0 = Math.max(a[1], b[1]), z1 = Math.min(a[3], b[3]);
      if (x1 - x0 > e && Math.abs(z1 - z0) < e) g += `<line x1="${px(x0 + 0.05)}" y1="${py(z0)}" x2="${px(x1 - 0.05)}" y2="${py(z0)}" stroke="${fill}" stroke-width="2"/>`;
      if (z1 - z0 > e && Math.abs(x1 - x0) < e) g += `<line x1="${px(x0)}" y1="${py(z0 + 0.05)}" x2="${px(x0)}" y2="${py(z1 - 0.05)}" stroke="${fill}" stroke-width="2"/>`;
      g += text((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, `${r.name} wing`, 'fill="#777"', 9);
    }
    for (let home = 0; home < u.suites.length; home++) for (const r of plan.rooms.filter(q => q.home === home)) {
      for (const q of [r.rect, r.wing].filter(Boolean)) {
        // A thick edge where this home meets another or the corridor.
        const others = plan.rooms.filter(o => o.home !== home).flatMap(o => [o.rect, o.wing].filter(Boolean)).concat(u.corridor);
        for (const [a, b, c, d] of [[q[0], q[1], q[2], q[1]], [q[0], q[3], q[2], q[3]], [q[0], q[1], q[0], q[3]], [q[2], q[1], q[2], q[3]]])
          if (others.some(o => shared([a, b, c, d], o) > 0.5)) g += `<line x1="${px(a)}" y1="${py(b)}" x2="${px(c)}" y2="${py(d)}" stroke="#111" stroke-width="3"/>`;
      }
    }
    // Overlaps between homes, in red.
    for (let i = 0; i < plan.rects.length; i++) for (let j = i + 1; j < plan.rects.length; j++) {
      const a = plan.rects[i], b = plan.rects[j];
      if (plan.flat[i].home !== plan.flat[j].home && inter(a, b) > 0.05) g += rect([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])], 'fill="#e02020" fill-opacity="0.75"');
    }
    for (const r of plan.rooms) {
      const fr = frameOf(r), cx = (r.rect[0] + r.rect[2]) / 2, cz = (r.rect[1] + r.rect[3]) / 2;
      const w = r.rect[2] - r.rect[0], d = r.rect[3] - r.rect[1];
      if (!fr) { g += text(cx, cz, r.name, 'fill="#333"', 10) + text(cx, cz + 0.35, `${f1(w)} x ${f1(d)}`, 'fill="#777"', 8); continue; }
      const use = fr.use, walls = !(fr.glassL && fr.glassR);
      const name = use === 3 ? 'kitchen' : use === 2 ? 'bed' : use === 4 ? 'dining' : use === 5 ? (walls ? 'computer' : 'study') : 'living';
      const [s] = sides(fr)[0];
      const box = (b, fill, extra = '') => {
        const a = fr.world(Math.max(0.12, b[0]), Math.max(-fr.depth, b[4])), c = fr.world(Math.min(fr.width - 0.12, b[1]), Math.min(-0.05, b[5]));
        return rect([Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[0], c[0]), Math.max(a[1], c[1])], `fill="${fill}" ${extra}`);
      };
      const dot = (lx, lz, ch, colour, rad = 6.5) => {
        const [wx, wz] = fr.world(lx, lz);
        return `<circle cx="${px(wx)}" cy="${py(wz)}" r="${rad}" fill="#fff" stroke="${colour}" stroke-width="1.4"/><text x="${px(wx)}" y="${+py(wz) + 3}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${colour}">${ch}</text>`;
      };
      const seg = (a, b, colour, w2 = 4, dash = '') => { const p = fr.world(...a), q = fr.world(...b); return `<line x1="${px(p[0])}" y1="${py(p[1])}" x2="${px(q[0])}" y2="${py(q[1])}" stroke="${colour}" stroke-width="${w2}" ${dash}/>`; };
      for (const piece of layout(name, fr, s)) {
        if (piece.boxes) for (const b of piece.boxes) { if (b[1] > 0.12 && b[0] < fr.width - 0.12 && b[5] > -fr.depth && b[4] < -0.05) g += box(b, '#7a4a1e', 'fill-opacity="0.28" stroke="#7a4a1e" stroke-width="0.6"'); }
        else {
          const all = piece.rows.flat(), lx = (Math.min(...all.map(b => b[0])) + Math.max(...all.map(b => b[1]))) / 2, lz = (Math.min(...all.map(b => b[4])) + Math.max(...all.map(b => b[5]))) / 2;
          g += dot(Math.max(0.2, Math.min(fr.width - 0.2, lx)), Math.max(-fr.depth + 0.2, Math.min(-0.2, lz)), 'S', '#1e6b4a');
        }
      }
      // Art and feature walls hang on the back wall only.
      const dr = doorway(fr, name, s);
      const artX = dr ? (dr[0] - 0.12 > fr.width - 0.12 - dr[1] ? (0.12 + dr[0]) / 2 : (fr.width - 0.12 + dr[1]) / 2) : fr.width / 2;
      if (use !== 0) g += seg([Math.max(0.15, artX - 0.6), -fr.depth + 0.06], [Math.min(fr.width - 0.15, artX + 0.6), -fr.depth + 0.06], '#8a2d8a', 4) + dot(artX, -fr.depth + 0.28, 'A', '#8a2d8a', 5.5);
      if (dr) g += seg([dr[0], -fr.depth], [dr[1], -fr.depth], '#c0392b', 6) + dot((dr[0] + dr[1]) / 2, -fr.depth + 0.28, 'D', '#c0392b', 5.5);
      else if (name !== 'kitchen' && (use === 1 || use === 2)) g += dot(fr.width / 2 + 0.55, -fr.depth * 0.5 - 0.5, 'O', '#444');
      g += dot(fr.width / 2 - 0.55, -fr.depth * 0.62, 'L', '#d08a00');
      g += dot(fr.width / 2, -0.95, 'P', '#111', 5.5);
      // Sill things stand by the glass, one spot a window.
      for (const q of r.windows) if (!q.wall && q.turn === fr.F) {
        const at = fr.local([q.face.origin.x + q.face.tangent.x * q.col.at, q.face.origin.z + q.face.tangent.z * q.col.at, q.face.origin.x + q.face.tangent.x * q.col.at, q.face.origin.z + q.face.tangent.z * q.col.at]);
        g += dot(Math.max(0.2, Math.min(fr.width - 0.2, at[0])), -0.22, 'T', '#2b7fd0', 5);
      }
      for (const [on, run, wallX] of [[fr.glassL, fr.gL, 0], [fr.glassR, fr.gR, fr.width]]) if (on) g += seg([wallX, -run[0]], [wallX, -run[0] - run[1]], '#2b7fd0', 3);
      if (fr.gF[1] > 0) g += seg([fr.gF[0], 0], [Math.min(fr.width, fr.gF[0] + fr.gF[1]), 0], '#2b7fd0', 3);
      const label = fr.world(fr.width / 2, -fr.depth * 0.36);
      g += text(label[0], label[1], use === 5 && r.name !== 'DEN' ? `${r.name} as study` : r.name, 'font-weight="700" fill="#111" stroke="#fff" stroke-width="3" paint-order="stroke"', 11);
      g += text(label[0], label[1] + 0.32, `${f1(fr.width)} x ${f1(fr.deep)}`, 'fill="#333" stroke="#fff" stroke-width="2.5" paint-order="stroke"', 8.5);
    }
    // Balconies of one floor, out from the faces and in the notches.
    const y0 = T.L.podiumH + T.L.stacks[plan.stack].f0 * 3;
    for (const b of t.balconies.filter(q => q.floor === 1 && Math.abs(q.at.y - y0 - 3.13) < 0.05 && q.at.x > X0 - 2 && q.at.x < X1 + 2 && q.at.z > Z0 - 2 && q.at.z < Z1 + 2)) {
      if (b.face < 0) { g += rect([b.at.x - b.width / 2, b.at.z - b.width / 2, b.at.x + b.width / 2, b.at.z + b.width / 2], 'fill="#2f8f9d" fill-opacity="0.15" stroke="#2f8f9d"') + text(b.at.x, b.at.z + 0.1, 'B nook', 'fill="#14606b"', 9); continue; }
      const n = b.normal, tx = n.z, tz = -n.x, c = [b.at.x + n.x * 0, b.at.z + n.z * 0];
      const at = (a, o) => [c[0] + tx * a + n.x * o, c[1] + tz * a + n.z * o];
      const pts = [at(-b.width / 2, -0.7), at(b.width / 2, -0.7), at(b.width / 2, 0.7), at(-b.width / 2, 0.7)];
      g += `<polygon points="${pts.map(p => `${px(p[0])},${py(p[1])}`).join(' ')}" fill="#2f8f9d" fill-opacity="0.15" stroke="#2f8f9d"/>`;
      const lo = -b.width / 2 + 0.2 + (b.free ?? 0), hi = b.width / 2 - 0.2, want = Math.min(3, Math.max(1, Math.floor((hi - lo) / 1.8)));
      for (let k = 0; k < want; k++) { const p = at(lo + (k + 0.5) * (hi - lo) / want, 0); g += text(p[0], p[1] + 0.12, 'B', 'fill="#14606b" font-weight="700"', 10); }
    }
    body += g;
    const w = (X1 - X0) * S + 2 * m;
    x += w + GAP;
    maxH = Math.max(maxH, (Z1 - Z0) * S + 2 * m);
  }
  const W = Math.ceil(Math.max(x - GAP + PAD, 1100)), H = Math.ceil(top + maxH + 130);
  const key = MARKS.map(([ch, label, colour], i) => {
    const kx = PAD + 14 + (i % 5) * 210, ky = H - 78 + Math.floor(i / 5) * 24;
    return `<circle cx="${kx}" cy="${ky}" r="7" fill="#fff" stroke="${colour}" stroke-width="1.6"/><text x="${kx}" y="${ky + 3}" text-anchor="middle" font-size="9" font-weight="700" fill="${colour}">${ch}</text><text x="${kx + 14}" y="${ky + 4}" font-size="11">${label}</text>`;
  }).join('') + `<text x="${PAD}" y="${H - 20}" font-size="11" fill="#444">Thick black: home boundary. Blue: glass. Red fill: two homes overlap. Hatch: core. Front of the tower at the bottom. Room sizes in metres.</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, sans-serif">`
    + `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#d6d6d6"/><line x1="0" y1="0" x2="0" y2="6" stroke="#8c8c8c" stroke-width="1.4"/></pattern></defs>`
    + `<rect width="100%" height="100%" fill="#fff"/><text x="${PAD}" y="34" font-size="21" font-weight="700">Sonder slots: ${spec.label} tower (seed ${SHEET_SEED}, plate ${spec.w} x ${spec.d} m)</text>`
    + `<text x="${PAD}" y="54" font-size="11" fill="#555">Furniture is drawn for one side choice and the usual layout of each room. A lit room picks its own.</text>`
    + body + key + '</svg>\n';
  const file = `docs/plans/sonder-slots-${kind}.svg`;
  writeFileSync(new URL(`../${file}`, import.meta.url), svg);
  console.log(`wrote ${file} (${W} x ${H})`);
}

if (process.argv.includes('--svg')) for (const kind of KINDS) sheet(kind);
else report();
