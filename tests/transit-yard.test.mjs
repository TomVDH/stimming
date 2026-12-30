import test from 'node:test';
import assert from 'node:assert/strict';
import { STATION } from '../transit/src/dims.ts';
import { longOf, makeRail, onTrack } from '../transit/src/rail.ts';
import { PARK, ROUTES, SIGNALS, SWITCHES } from '../transit/src/switches.ts';
import { BEHIND, onSiding, REAR, THIRD } from '../transit/src/yard.ts';
import { poseOn } from '../shared/trafficsim.js';
import { TRAINS } from '../shared/vehicles/sizes.ts';

const DT = 1 / 30, [, , T3, T4, T5] = STATION.tracks, WIDE = 2.9, spot = () => ({ x: 0, z: 0, dx: 1, dz: 0 });
const SHUNTER = TRAINS.shunter.cars[0].long, COACH = TRAINS.ic.cars[2].long;
/** The middle line of all that stands or drives on tracks 3 to 5 and the siding, one list each. */
function lines(R) {
  const out = [];
  for (const a of R.all) if (a.track.kind !== 'tram' && a.track.kind !== 'sub' && a.state !== 'away') {
    const list = [];
    for (let d = 0; d <= a.long; d += 1) list.push(onTrack(a.track, a.u - d, spot()));
    out.push(list);
  }
  const { s, coach } = R.shunter, list = [];
  for (let d = s + SHUNTER / 2, end = coach ? s - BEHIND - COACH / 2 : s - SHUNTER / 2; d >= end; d -= 1) list.push(onSiding(d, spot()));
  out.push(list);
  return out;
}

test('an hour: no train meets another, and none passes a switch that lies wrong', () => {
  const R = makeRail(), { cross, siding } = R.blades, counts = { take: 0, give: 0, back: 0, thrown: 0 }, doubles = R.all.find(a => a.track.kind === 'double');
  let longest = 0, work = 0, near = Infinity;
  for (let i = 0; i < 3600 / DT; i++) {
    const was = { third: R.ic.third, turned: doubles.turned, cross: cross.at, siding: siding.at, state: R.ic.state, u: R.ic.u, long: R.ic.long };
    R.step(DT);
    const name = `at ${(i * DT).toFixed(1)} s`;
    if (was.third !== R.ic.third) {
      counts[R.ic.third ? 'give' : 'take']++;
      assert.equal(R.ic.state, 'stand', name);
      // The third coach keeps its place when it changes hands.
      const held = onSiding(R.shunter.s - BEHIND, spot()), own = onTrack(R.ic.track, R.ic.u - longOf('ic') - THIRD + COACH / 2, spot());
      assert.ok(Math.hypot(held.x - own.x, held.z - own.z) < 0.01, `${name}: ${held.x} and ${own.x}`);
    }
    if (R.ic.state !== 'stand' && was.state !== 'away') assert.ok(R.ic.third === was.third && !R.shunter.coach === R.ic.third, name);
    if (doubles.turned && !was.turned) counts.back++;
    work = R.shunter.busy ? work + DT : 0;
    longest = Math.max(longest, work);
    for (const [b, before, ways] of [[cross, was.cross, SWITCHES.slice(0, 2)], [siding, was.siding, SWITCHES.slice(2)]]) {
      if (b.at !== before) counts.thrown++;
      if (i % 3 && b.at === before) continue;
      for (const line of lines(R)) for (const w of ways) for (const [k, p] of line.entries()) {
        // The blades lie from the tips on, over 6 m.
        const u = (p.x - w.x) * w.dir;
        if (Math.abs(p.z - w.z) > 0.5 || u < -1 || u > 6) continue;
        assert.ok(b.at === before, `${name}: the blades at ${w.x} move under a train`);
        const turns = line.some(q => { const v = (q.x - w.x) * w.dir; return v > 15 && v < 30 && Math.abs(q.z - w.z) > 0.6; });
        const ahead = line.some(q => { const v = (q.x - w.x) * w.dir; return v > 15 && v < 30; });
        if (ahead) assert.equal(b.at, turns ? 1 : 0, `${name}: the switch at ${w.x} lies wrong, ${k}`);
      }
    }
    if (i % 6) continue;
    const all = lines(R);
    all.forEach((a, m) => all.slice(m + 1).forEach(b => {
      const x0 = Math.max(Math.min(...[a[0].x, a.at(-1).x]), Math.min(...[b[0].x, b.at(-1).x])) - 4;
      const x1 = Math.min(Math.max(...[a[0].x, a.at(-1).x]), Math.max(...[b[0].x, b.at(-1).x])) + 4;
      if (x1 < x0 || Math.min(...a.slice(0, 1).map(p => Math.abs(p.z - b[0].z))) > 13) return;
      for (const p of a) if (p.x > x0 && p.x < x1) for (const q of b) if (Math.abs(q.x - p.x) < 4) near = Math.min(near, Math.hypot(p.x - q.x, p.z - q.z) + (Math.abs(p.z - q.z) < 0.02 ? WIDE : 0));
    }));
    assert.ok(near > WIDE, `${name}: ${near.toFixed(2)} m`);
  }
  assert.ok(Math.abs(counts.take - counts.give) <= 1 && counts.take > 8, JSON.stringify(counts));
  assert.ok(counts.back > 15, JSON.stringify(counts));
  assert.ok(longest < 130, `the shunter works ${longest.toFixed(0)} s`);
});

test('the IC with three coaches stands short of the switch, and its first coaches always stop at the same place', () => {
  const R = makeRail();
  assert.ok(R.ic.third && R.ic.state === 'stand');
  assert.ok(Math.abs(onTrack(R.ic.track, R.ic.u - R.ic.long, spot()).x - REAR) < 1e-6 && REAR < ROUTES.siding.x0 - 4);
  const at = new Set();
  for (let i = 0; i < 1200 / DT; i++) { const was = R.ic.state; R.step(DT); if (was === 'in' && R.ic.state === 'stand') at.add(R.ic.u.toFixed(1)); }
  assert.equal(at.size, 1, [...at].join());
});

test('the coach in the siding, and the shunter alone, keep clear of tracks 3 and 4', () => {
  for (const [s, half] of [[PARK, SHUNTER / 2], [PARK + THIRD - BEHIND, COACH / 2]]) for (const u of [-half, half]) for (const n of [-1.43, 1.43]) {
    const p = onSiding(s, spot()), z = p.z + u * p.dz + n * p.dx;
    for (const track of [T3, T4]) assert.ok(Math.abs(z - track) > 1.45 + 0.3, `${s}: ${Math.abs(z - track).toFixed(2)}`);
  }
});

test('each signal stands clear of the trains, and is green only while the way is set', () => {
  for (const [id, { x, z }] of Object.entries(SIGNALS)) {
    for (const track of STATION.tracks) assert.ok(Math.abs(z - track) > 1.45 + 0.25, `${id} and the track at ${track}`);
    for (const r of Object.values(ROUTES)) for (let s = 0; s < r.way.long; s += 0.5) { const p = poseOn(r.way, s, spot()); assert.ok(Math.hypot(p.x - x, p.z - z) > 1.45 + 0.25, `${id} and a route at ${s}`); }
  }
  const R = makeRail(), seen = {};
  for (let i = 0; i < 900 / DT; i++) {
    R.step(DT);
    const g = R.signals();
    for (const id in g) if (g[id]) seen[id] = (seen[id] ?? 0) + DT;
    assert.ok(!(g.track4 && R.blades.cross.at) && !(g.track3 && g.siding), `at ${(i * DT).toFixed(1)} s`);
  }
  assert.deepEqual(Object.keys(seen).sort(), Object.keys(SIGNALS).sort());
  for (const id in seen) assert.ok(seen[id] > 3, `${id}: ${seen[id].toFixed(1)} s`);
});
