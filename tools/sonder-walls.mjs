// Sonder wall slots: every solid wall run of every room, what it can hold, and how homes connect.
// Run: node tools/sonder-walls.mjs [seeds]. Prints markdown for docs/plans/sonder-slots.md.
import { VAN_TOWERS, vanLayout, VAN_DENSE } from '../shared/megacity/vancouver.js';
import { vanUnits, vanWalls } from '../shared/megacity/vanunits.js';

const SEEDS = +(process.argv[2] ?? 40);
// A path from the front door may pass only through these rooms.
const PASS = new Set(['ENT', 'HAL', 'LIV', 'DIN']);
const ORDER = ['LIV', 'DIN', 'BED', 'DEN', 'BA', 'CL', 'W/D', 'ENT', 'HAL'];
const rooms = {}, uses = {}, fits = {}, reach = { homes: 0, bad: 0, rooms: {} };
const q = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN;
const span = a => { a.sort((x, y) => x - y); return a.length ? `${q(a, 0.1).toFixed(1)}, ${q(a, 0.5).toFixed(1)}, ${q(a, 0.9).toFixed(1)}` : ''; };

for (const kind of Object.keys(VAN_TOWERS)) for (let seed = 1; seed <= SEEDS; seed++) {
  const L = vanLayout(kind, seed);
  for (const dense of VAN_DENSE) for (const f of vanUnits(L, seed, dense)) {
    if (f.pent && dense !== VAN_DENSE[0]) continue;
    for (const su of vanWalls(f)) {
      const R = su.rooms;
      reach.homes++;
      // Rooms reached from the front door through passages only.
      const st = R.findIndex(r => r.doors.some(d => d.to === 'corridor'));
      const seen = new Set(st >= 0 ? [st] : []), todo = st >= 0 ? [st] : [];
      while (todo.length) { const i = todo.shift(); if (!PASS.has(R[i].name)) continue; for (const d of R[i].doors) { const j = R.indexOf(d.peer); if (j >= 0 && !seen.has(j)) { seen.add(j); todo.push(j); } } }
      let bad = false;
      R.forEach((r, i) => {
        // Baths, closets and laundry may open off a reached room, through each other.
        let ok = seen.has(i);
        const SVC = ['BA', 'CL', 'W/D'];
        if (!ok && SVC.includes(r.name)) {
          const vis = new Set([i]), st2 = [i];
          while (st2.length && !ok) for (const d of R[st2.pop()].doors) {
            const j = R.indexOf(d.peer);
            if (j < 0 || vis.has(j)) continue;
            if (seen.has(j)) { ok = true; break; }
            if (SVC.includes(R[j].name)) { vis.add(j); st2.push(j); }
          }
        }
        const k = reach.rooms[r.name] ??= { n: 0, bad: 0 };
        k.n++; if (!ok) { k.bad++; bad = true; }
        const o = rooms[r.name] ??= { n: 0, runs: [], doors: [] };
        o.n++; o.doors.push(r.doors.length);
        for (const w of r.walls) {
          o.runs.push(w.len);
          if (w.use) (uses[`${r.name} ${w.use}`] ??= []).push(w.len);
          for (const k2 of w.fits) { const key = `${r.name} ${k2}`; fits[key] = (fits[key] ?? 0) + 1; }
        }
        // Rooms where each main piece found a wall.
        for (const k2 of new Set(r.walls.filter(w => w.use).map(w => w.use))) { const key = `${r.name} has ${k2}`; fits[key] = (fits[key] ?? 0) + 1; }
      });
      if (bad) reach.bad++;
    }
  }
}

const out = [];
out.push(`Seeds 1 to ${SEEDS} per tower kind, all four floor variants and the penthouse.`, '');
out.push('### Wall runs by room', '', '| Room | Rooms | Solid runs per room | Run length m (p10, median, p90) | Doorways per room |', '|---|---|---|---|---|');
for (const n of ORDER) { const o = rooms[n]; if (!o) continue; out.push(`| ${n} | ${o.n} | ${(o.runs.length / o.n).toFixed(1)} | ${span(o.runs)} | ${(o.doors.reduce((a, b) => a + b, 0) / o.n).toFixed(1)} |`); }
out.push('', '### Wall slots (the run each main piece takes)', '', '| Room | Piece | Needs m | Rooms with it | Run length m (p10, median, p90) |', '|---|---|---|---|---|');
const NEED = { kitchen: 2.4, sofa: 2.2, media: 1.8, shelf: 1.0, sideboard: 1.6, bed: 2.6, 'bed-small': 2.0, wardrobe: 1.2, desk: 1.2, dresser: 0.9, tub: 1.5, vanity: 0.9, toilet: 0.7, washer: 0.7, rail: 0.9, coats: 0.9, bench: 0.7, console: 0.9 };
for (const n of ORDER) for (const [key, a] of Object.entries(uses).filter(([k]) => k.startsWith(n + ' ')).sort((x, y) => y[1].length - x[1].length)) {
  const piece = key.slice(n.length + 1);
  out.push(`| ${n} | ${piece} | ${NEED[piece] ?? ''} | ${(100 * a.length / rooms[n].n).toFixed(0)}% | ${span(a)} |`);
}
out.push('', '### Circulation', '', `Homes where every room is reached from the front door through the foyer, halls and the great room (baths, closets and laundry may open off a bedroom): ${(100 * (1 - reach.bad / reach.homes)).toFixed(0)}% of ${reach.homes}.`, '');
out.push('| Room | Reached badly |', '|---|---|');
for (const n of ORDER) { const k = reach.rooms[n]; if (k) out.push(`| ${n} | ${(100 * k.bad / k.n).toFixed(1)}% |`); }
console.log(out.join('\n'));
