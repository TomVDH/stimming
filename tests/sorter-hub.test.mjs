// The hub's timetable: one box a carrier, no overlap, no jump, the right chute.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AFTER, AHEAD, DROPS, TAKE, SLOT, HAUL, DROP, CARRIERS, CHUTE, CHUTES, CROSS, DOORS, FEED, INDUCT, LAP, LOOP, LOOPS,
  PERIOD, PITCH, SLIDE, SLIDE_SPEED, TURNS, carrierAt, doorZ, doorsOf, feedLengths, life, lineOf, loopAt, parcel, place, spot,
} from '../sorter/src/hub/flow.ts';
import {
  FILL, IDLE, PARK, STATIONS, at, bodyAge, bodyAt, stock, tugAge, tugAt,
} from '../sorter/src/hub/yard.ts';
import {
  BAY, LOAD_AT, QUEUES, V, VAN, laneZ, loaderAt, vanAge, vanAt, vanPose, way,
} from '../sorter/src/hub/bays.ts';
import {
  LINES, SHIFT, SPIRAL, STEP, TIER, TIER_AHEAD, TIER_PITCH, TIER_SLOTS, TIER_X, placeTier, tierBox, tierLife, tierY,
} from '../sorter/src/hub/tiers.ts';
import { HAUL_BAND, HAUL_INKS, HUBS, KINDS, PILE, ROUTES, ZONES, tierBoxRoute, tierRoute, bayRoute, boxOf, dockRoute, fall, pile, read, routeOf } from '../sorter/src/hub/goods.ts';

const all = [];
for (let l = 0; l < LOOPS.length; l++) for (let c = 0; c < CARRIERS; c++) for (let t = 0; t < TURNS; t++) all.push(parcel(l, c, t));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

test('a lap closes on itself', () => {
  const a = loopAt(0, 0, spot()), b = loopAt(0, LAP - 1e-6, spot());
  assert.ok(far(a, b) < 1e-3);
  assert.ok(Math.abs(CARRIERS * PITCH - LAP) < 1e-9);
});

test('every life fits in its period', () => {
  for (const p of all) {
    assert.ok(feedLengths(p).all <= AHEAD, 'the feed chain is too long');
    assert.ok(p.ride + AFTER <= PERIOD - AHEAD, 'the ride is too long');
    // A chute stands past both induction lines.
    if (p.chute >= 0) assert.ok(p.ride >= 6);
  }
});

test('each door feeds the collector of its loop', () => {
  for (const p of all) {
    assert.equal(lineOf(p.door), p.l);
    assert.ok(p.door < DOORS && doorZ(p.door) <= FEED[p.l].turn - 14);
  }
});

test('a carrier holds one box at most', () => {
  for (const run of [0, 311.3, 977.7]) for (let l = 0; l < LOOPS.length; l++) for (let c = 0; c < CARRIERS; c++) {
    const on = [0, 1].map(t => parcel(l, c, t)).filter(p => p.chute >= 0 && life(p, run) >= 0 && life(p, run) <= p.ride);
    assert.ok(on.length <= 1);
  }
});

test('a box on the loop sits on its own carrier', () => {
  const a = spot(), b = spot();
  for (const p of all.filter((_, i) => i % 37 === 0)) {
    if (p.chute < 0) continue;
    const run = p.start + p.ride / 2;
    place(p, run, a); carrierAt(p.l, p.c, run, b);
    assert.ok(far(a, b) < 1e-6);
  }
});

test('a box never jumps while it shows', () => {
  const a = spot(), b = spot(), step = 0.05;
  for (const p of all.filter((_, i) => i % 97 === 0)) {
    if (p.chute < 0) continue;
    place(p, p.start - AHEAD, a);
    for (let t = -AHEAD + step; t < p.ride + AFTER; t += step) {
      place(p, p.start + t, b);
      // A box that falls into a trench is faster than a belt.
      const limit = b.y < CHUTE.low - 0.6 ? 4 : 2.2;
      if (a.shown && b.shown) assert.ok(far(a, b) < step * limit, `jump at ${t.toFixed(2)}`);
      Object.assign(a, b);
    }
  }
});

test('boxes keep apart on every belt and carrier', () => {
  for (const run of [0, 123.4, 700.1]) for (let l = 0; l < LOOPS.length; l++) {
    const shown = [];
    for (const p of all) {
      if (p.l !== l || p.chute < 0) continue;
      // Boxes at rest in a cage may touch.
      if (life(p, run) > p.ride + CROSS) continue;
      const s = place(p, run, spot());
      if (s.shown) shown.push(s);
    }
    shown.sort((a, b) => a.z - b.z);
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length && shown[j].z - shown[i].z < 0.7; j++) {
      assert.ok(far(shown[i], shown[j]) >= 0.69, `two boxes ${far(shown[i], shown[j]).toFixed(2)} m apart`);
    }
  }
});

test('a box ends at the foot of its own chute', () => {
  for (const p of all.filter((_, i) => i % 53 === 0)) {
    if (p.chute < 0) continue;
    const c = CHUTES[p.l][p.chute];
    const s = place(p, p.start + p.ride + CROSS + SLIDE / SLIDE_SPEED, spot());
    assert.ok(Math.abs(s.x - (c.x + c.out * (CHUTE.edge + CHUTE.run))) < 1e-6);
    assert.ok(Math.abs(s.y - CHUTE.low) < 1e-6 && Math.abs(s.z - c.z) < 1e-6);
    assert.equal(place(p, p.start + p.ride + AFTER + 0.1, spot()).shown, false);
  }
});

test('the loops and their chutes stay clear of each other', () => {
  for (let l = 1; l < LOOPS.length; l++) {
    const reach = CHUTE.edge + CHUTE.run + 1.2;
    assert.ok(LOOPS[l] - LOOPS[l - 1] - 2 * LOOP.r >= 2 * reach + 2, 'no aisle between two loops');
  }
});

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('a swap falls in a quiet gap of its chute', () => {
  for (const s of STATIONS) for (const o of s.offsets) {
    assert.ok(o > 1 && o < PERIOD - s.swap - 1, `a box lands during a swap at loop ${s.l} chute ${s.k}`);
  }
});

test('a tugger and both cages have time for their trips', () => {
  for (const s of STATIONS) {
    assert.ok(s.lead + s.outLen <= s.cycle, 'the tugger has two jobs at once');
    assert.ok(Math.abs(s.lift + s.waitB - s.cycle) < 1e-6 && s.depart > s.cycle + s.outLen + 3, 'a full cage has no time in staging');
    assert.ok(s.hide <= 2 * s.cycle - s.lead - PARK + 1e-6, 'a cage is in two places');
    assert.ok(s.dI > 1.1 && s.dO > 1.1);
  }
});

test('a staging lane holds one cage at a time', () => {
  const lanes = new Map();
  for (const s of STATIONS) {
    const key = `${s.bay},${s.lane}`;
    if (!lanes.has(key)) lanes.set(key, []);
    lanes.get(key).push(s);
  }
  for (const list of lanes.values()) {
    const { cycle } = list[0];
    const stays = list.map(s => ({ from: (s.t0 + s.cycle + s.outLen) % cycle, long: s.depart - s.cycle - s.outLen }));
    stays.forEach((a, i) => stays.forEach((b, k) => {
      if (i === k) return;
      const after = (((b.from - a.from) % cycle) + cycle) % cycle;
      assert.ok(after > a.long + 5, 'two cages in one lane');
    }));
  }
});

test('one cage stands at the chute, but for the swap', () => {
  for (const s of STATIONS.filter((_, i) => i % 41 === 0)) for (let t = 0; t < 2 * s.cycle; t += 7.3) {
    const here = [0, 1].filter(b => { const p = bodyAt(s, b, t, at()); return p.shown && flat(p, s) < 1e-6; });
    const u = tugAge(s, t);
    if (u < -s.swap || u >= 0) assert.equal(here.length, 1, `no cage at ${t}`);
    else assert.ok(here.length <= 1);
  }
});

test('a cage and a tugger never jump', () => {
  const step = 0.25;
  for (const s of STATIONS.filter((_, i) => i % 61 === 0)) {
    for (const where of [t => bodyAt(s, 0, t, at()), t => tugAt(s, t, at())]) {
      let a = where(0);
      for (let t = step; t < 2 * s.cycle; t += step) {
        const b = where(t);
        if (a.shown && b.shown) assert.ok(flat(a, b) < step * 1.5, `jump at ${t}`);
        a = b;
      }
    }
  }
});

test('a moving cage rides on its tugger', () => {
  for (const s of STATIONS.filter((_, i) => i % 29 === 0)) {
    // Body 0 comes in before its age zero; body 1 goes out after it.
    for (const u of [-s.lead + 3, -s.swap - 5, -0.5]) assert.ok(flat(bodyAt(s, 0, s.t0 + u, at()), tugAt(s, s.t0 + u, at())) < 1e-6);
    for (const u of [s.dO + 2, s.outLen * 0.5, s.outLen - 1]) assert.ok(flat(bodyAt(s, 1, s.t0 + u, at()), tugAt(s, s.t0 + u, at())) < 1e-6);
  }
});

test('a cage holds the boxes that came down its chute', () => {
  for (const s of STATIONS.filter((_, i) => i % 23 === 0)) {
    const landed = all.filter(p => p.l === s.l && p.chute === s.k).map(p => p.start + p.ride + DROP);
    for (const run of [4000, 5321.7, 9000.2]) {
      const b = bodyAge(s, 0, run) >= 0 && bodyAge(s, 0, run) < s.cycle ? 0 : 1;
      const age = bodyAge(s, b, run);
      if (age < 0 || age >= s.lift) continue;
      // Count every landing since this cage came to rest.
      let count = 0;
      for (const t of landed) {
        const first = Math.ceil((run - age - t) / PERIOD), last = Math.floor((run - t) / PERIOD);
        count += Math.max(0, last - first + 1);
      }
      assert.equal(stock(s, b, run), count);
    }
  }
});

test('a dropped box lands on the belt and leaves under the floor', () => {
  const hauled = all.filter(p => p.chute >= 0 && CHUTES[p.l][p.chute].drop);
  assert.ok(Math.abs(hauled.length / all.length - HAUL) < 0.05);
  for (const p of hauled.filter((_, i) => i % 7 === 0)) {
    const landed = p.start + p.ride + CROSS + SLIDE / SLIDE_SPEED + TAKE.fall;
    const s = place(p, landed, spot());
    assert.ok(Math.abs(s.y - TAKE.y) < 1e-6 && Math.abs(s.x - SLOT.x(p.l)) < 1e-6);
    // It shows as long as the slot is open above it.
    const open = s.z - SLOT.end;
    assert.equal(place(p, landed + open - 0.1, spot()).shown, true);
    assert.equal(place(p, landed + open + 1.1, spot()).shown, false);
  }
});

test('no cage stands at a drop chute', () => {
  assert.equal(DROPS.length, TAKE.count);
  assert.ok(STATIONS.every(s => !CHUTES[s.l][s.k].drop));
});

test('every cage stands on whole floor, clear of the trench and its rail', () => {
  const half = 0.54;
  for (const s of STATIONS) {
    const x = SLOT.x(s.l), z0 = SLOT.end - TAKE.cover, z1 = SLOT.top + 0.1;
    const overZ = s.z + half > z0 && s.z - half < z1;
    assert.ok(!(overZ && Math.abs(s.x - x) < TAKE.half + half), `loop ${s.l} chute ${s.k} hangs over the trench`);
    // The lanes beside the rail stay wide enough for a cage.
    for (const lane of [s.l1, s.l2]) assert.ok(Math.abs(lane - x) > TAKE.half + 0.08 + half, 'a lane touches the rail');
  }
});

// --- The vans ---
const vans = run => {
  const list = [];
  for (let b = 0; b < BAY.count; b++) for (const v of [0, 1]) {
    const p = vanAt(b, v, run, vanPose());
    if (p.shown) list.push({ ...p, b, v });
  }
  return list;
};
// The four corners of a van's body on the floor, with its mirrors.
const corners = p => [[-VAN.tail, -1], [-VAN.tail, 1], [VAN.long - VAN.tail, 1], [VAN.long - VAN.tail, -1]].map(([f, side]) => {
  const w = side * (VAN.wide / 2 + 0.1), s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  return [p.x + f * s + w * c, p.z + f * c - w * s];
});
const apart = (p, q) => {
  const A = corners(p), B = corners(q);
  for (const o of [p, q]) for (const [ax, az] of [[Math.sin(o.yaw), Math.cos(o.yaw)], [Math.cos(o.yaw), -Math.sin(o.yaw)]]) {
    const a = A.map(([x, z]) => x * ax + z * az), b = B.map(([x, z]) => x * ax + z * az);
    if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return true;
  }
  return false;
};

test('two vans never touch', () => {
  for (let run = 0; run < PERIOD; run += 1.1) {
    const list = vans(run);
    for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
      if (Math.hypot(list[i].x - list[k].x, list[i].z - list[k].z) > 8) continue;
      assert.ok(apart(list[i], list[k]), `vans at bays ${list[i].b} and ${list[k].b} touch at ${run.toFixed(1)}`);
    }
  }
});

test('a van drives smoothly and turns no tighter than its wheels allow', () => {
  const step = 0.1;
  for (const b of [0, 17, 44, 61]) {
    let a = vanAt(b, 0, 0, vanPose());
    for (let run = step; run < 2 * PERIOD; run += step) {
      const c = vanAt(b, 0, run, vanPose());
      if (a.shown && c.shown) {
        const gone = Math.hypot(a.x - c.x, a.z - c.z);
        assert.ok(gone <= V * step * 1.12, `a van jumps at ${run.toFixed(1)}`);
        assert.ok(Math.abs(a.yaw - c.yaw) <= gone / 5.5 + 1e-6, `a van spins at ${run.toFixed(1)}`);
      }
      a = c;
    }
  }
});

test('every full cage goes into a standing van, and the doors shut behind it', () => {
  for (const s of STATIONS) {
    const leave = s.t0 + s.depart;
    // The van that stands at the bay now.
    const v = [0, 1].find(i => { const t = vanAge(s.bay, i, leave); return t < 0 && -t < 1000; });
    assert.ok(v !== undefined, `no van for loop ${s.l} chute ${s.k}`);
    assert.ok(Math.abs(-vanAge(s.bay, v, leave) - LOAD_AT[s.lane]) < 1e-6);
    for (const u of [0, 10, 25]) assert.equal(vanAt(s.bay, v, leave + u, vanPose()).door, 1);
    const seat = bodyAt(s, 0, leave + 25, at()), van = vanAt(s.bay, v, leave + 25, vanPose());
    const dx = seat.x - van.x, dz = seat.z - van.z;
    const along = dx * Math.sin(van.yaw) + dz * Math.cos(van.yaw), side = dx * Math.cos(van.yaw) - dz * Math.sin(van.yaw);
    assert.ok(along - 0.54 > -VAN.tail && along + 0.54 < VAN.box - VAN.tail && Math.abs(side) + 0.54 < VAN.wide / 2, 'a cage sticks out of its van');
    assert.ok(Math.abs(seat.yaw - van.yaw) < 1e-6 && Math.abs(seat.y - VAN.floor) < 1e-6);
    // The cage shows until the doors are shut.
    const end = s.t0 + s.hide;
    assert.equal(bodyAt(s, 0, end - 0.1, at()).shown, true);
    assert.equal(bodyAt(s, 0, end + 0.1, at()).shown, false);
    assert.equal(vanAt(s.bay, v, end, vanPose()).door, 0);
  }
});

test('the loader carries each cage up the ramp', () => {
  for (const s of STATIONS.filter((_, i) => i % 9 === 0)) for (const u of [0.1, 4, 9, 16]) {
    const run = s.t0 + s.depart + u;
    const a = bodyAt(s, 0, run, at()), b = loaderAt(s.bay, run, way());
    assert.ok(flat(a, b) < 1e-6 && Math.abs(a.yaw - b.yaw) < 1e-6 && Math.abs(a.y - b.y) < 1e-6);
  }
});

test('a loader never jumps', () => {
  for (const b of [0, 13, 40]) {
    let a = loaderAt(b, 0, way());
    for (let run = 0.1; run < 3 * PERIOD; run += 0.1) {
      const c = loaderAt(b, run, way());
      assert.ok(flat(a, c) < 0.12, `jump at ${run.toFixed(1)}`);
      a = c;
    }
  }
});

test('no bay takes more cages than its van holds, and most vans leave full', () => {
  let sent = 0;
  for (const bay of QUEUES) for (const q of bay) sent += q.on.filter(Boolean).length / q.m;
  assert.ok(sent / (BAY.count * BAY.lanes) > 0.85);
  assert.ok(STATIONS.every(s => s.m * s.n <= 16 && s.m * s.n >= FILL / 2));
  assert.equal(STATIONS.length + IDLE.length, CHUTES.flat().filter(c => !c.drop).length);
});

test('a box carries the code of its own chute', () => {
  for (const p of all.filter(q => q.chute >= 0)) {
    const { code, band } = routeOf(p), text = read(code);
    assert.match(text, /^[A-Z]\d\d-\d\d$/);
    if (CHUTES[p.l][p.chute].drop) { assert.equal(text.slice(0, 3), `X0${p.l + 1}`); assert.equal(band, HAUL_BAND); }
  }
});

test('each chute has its own code, and its cage goes to the bay of that code', () => {
  const codes = ROUTES.flat().filter(r => r.code).map(r => r.code);
  assert.equal(new Set(codes).size, codes.length, 'two chutes share a code');
  assert.equal(codes.length, STATIONS.length + 3 * TAKE.count);
  for (const s of STATIONS) {
    const chute = ROUTES[s.l][s.k], bay = bayRoute(s.bay);
    assert.equal(read(chute.code).slice(0, 3), read(bay.code));
    assert.equal(chute.band, bay.band);
  }
  assert.equal(read(dockRoute(6).code), 'D07');
});

test('no two zones share a pair of inks, or a first ink', () => {
  const zones = [...ZONES.map(z => z.inks), HAUL_INKS], pairs = [...zones, ...HUBS.map(h => h.inks)];
  assert.equal(new Set(zones.map(p => p[0])).size, zones.length);
  assert.equal(new Set(pairs.map(p => p.join())).size, pairs.length);
  for (const [a, b] of pairs) assert.notEqual(a, b);
});

test('the six kinds of box come in their shares', () => {
  const count = KINDS.map(() => 0);
  for (const p of all) count[boxOf(p.l, p.c, p.turn).kind]++;
  assert.ok(Math.abs(KINDS.reduce((sum, k) => sum + k.share, 0) - 1) < 1e-9);
  KINDS.forEach((k, i) => assert.ok(Math.abs(count[i] / all.length - k.share) < 0.03, `kind ${i} has ${count[i]}`));
});

test('a cage holds the same boxes that came down its chute', () => {
  for (const s of STATIONS) {
    const sent = all.filter(p => p.l === s.l && p.chute === s.k);
    for (const p of sent) {
      const i = s.boxes.indexOf(p.c * 2 + p.turn), late = (s.t0 + s.offsets[i] - p.start - p.ride - DROP) / PERIOD;
      assert.ok(Math.abs(late - Math.round(late)) < 1e-6, 'the box lands at another time');
    }
    assert.equal(sent.length, s.boxes.length);
  }
});

test('no two boxes in a cage overlap, and the pile stays inside its rails', () => {
  let high = 0;
  for (const s of STATIONS) {
    const slots = pile(s), size = slots.map(t => KINDS[t.kind]);
    slots.forEach((a, i) => {
      assert.ok(Math.abs(a.x) + size[i].w / 2 <= PILE.half + 1e-9 && Math.abs(a.z) + size[i].d / 2 <= PILE.half + 1e-9, 'a box sticks out');
      high = Math.max(high, a.y + size[i].h / 2);
      for (let j = 0; j < i; j++) {
        const b = slots[j];
        const apart = Math.max(Math.abs(a.x - b.x) - (size[i].w + size[j].w) / 2, Math.abs(a.y - b.y) - (size[i].h + size[j].h) / 2, Math.abs(a.z - b.z) - (size[i].d + size[j].d) / 2);
        assert.ok(apart > -1e-9, 'two boxes overlap');
      }
    });
  }
  assert.ok(high <= PILE.top, `a pile is ${high.toFixed(2)} m high`);
});

test('a box falls from the foot of its chute into its slot', () => {
  const s = STATIONS[40], c = CHUTES[s.l][s.k];
  for (const slot of pile(s)) {
    const a = fall(slot, 0), b = fall(slot, 1);
    assert.ok(Math.abs(s.x + c.out * a.x - (c.x + c.out * (CHUTE.edge + CHUTE.run))) < 1e-9);
    assert.ok(Math.abs(a.y - KINDS[slot.kind].h / 2 - CHUTE.low) < 1e-9 && Math.abs(a.z) < 1e-9);
    assert.ok(Math.abs(b.x - slot.x) + Math.abs(b.y - slot.y) + Math.abs(b.z - slot.z) < 1e-9);
  }
});

// --- The upper tiers ---
const upper = LINES.map((_, l) => Array.from({ length: TIER_SLOTS }, (_v, i) => tierBox(l, i)).filter(Boolean));

test('every door feeds one collector, before its turn', () => {
  assert.equal([0, 1, 2, 3, 4].flatMap(doorsOf).length, DOORS);
  LINES.forEach((n, l) => {
    for (const door of doorsOf(LOOPS.length + l)) assert.ok(doorZ(door) < n.z - 12 && n.z - doorZ(door) + n.x + 84 < TIER_AHEAD);
  });
});

test('a tier box leaves its trailer, rides all its way and goes out at the far end', () => {
  for (const list of upper) for (const b of list.filter((_, i) => i % 23 === 0)) {
    let a = null, first = null, last = null, high = 0;
    const from = -TIER_AHEAD - b.slot * TIER_PITCH;
    for (let t = 0.01; t < PERIOD; t += 0.1) {
      const c = placeTier(b, from + t, spot());
      if (a?.shown && c.shown) assert.ok(far(a, c) < 0.135, `slot ${b.slot} jumps ${far(a, c).toFixed(2)} m at ${t.toFixed(1)}`);
      if (c.shown) { first ??= c; last = c; high = Math.max(high, c.y); }
      a = c;
    }
    const n = LINES[b.line];
    assert.ok(first.x < -83 && Math.abs(first.z - doorZ(b.door)) < 1e-9, 'it does not start in a trailer');
    assert.ok(Math.abs(high - n.top) < 1e-9);
    assert.ok(Math.abs(last.z - TIER.end) < 0.2 && Math.abs(last.y - tierY(n, b.tier)) < 1e-9 && last.x === n.side * TIER_X, 'it does not end on its tier');
  }
});

test('no two tier boxes touch', () => {
  for (const run of [0, 411.7, 903.2]) for (const list of upper) {
    const cells = new Map();
    for (const b of list) {
      const p = placeTier(b, run, spot());
      if (!p.shown) continue;
      const at = [p.x, p.y, p.z].map(v => Math.floor(v));
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        for (const q of cells.get(`${at[0] + i},${at[1] + j},${at[2] + k}`) ?? []) assert.ok(far(p, q.p) > 0.5, `slots ${b.slot} and ${q.b.slot} are ${far(p, q.p).toFixed(2)} m apart`);
      }
      const key = at.join();
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push({ p, b });
    }
  }
});

test('each tier holds the boxes of one hub only', () => {
  for (const list of upper) for (const b of list) {
    const p = placeTier(b, 700, spot()), n = LINES[b.line], r = tierBoxRoute(b);
    assert.equal(read(r.code).slice(0, 3), read(tierRoute(b.line, b.tier).code));
    assert.match(read(r.code), /^[NS]0[1-3]-0[1-8]$/);
    if (p.shown && tierLife(b, 700) > 0 && Math.abs(p.x) === TIER_X && p.y < n.top - 1) assert.equal(p.y, tierY(n, b.tier));
  }
});

test('a spiral is no steeper than a box can ride', () => {
  assert.ok(TIER.drop / STEP < 0.13);
  for (const n of LINES) assert.ok((n.top - n.y) / (2 * Math.PI * SPIRAL.r * n.turns) < 0.18);
  // A tower keeps clear of the next one and of the line beside it.
  for (const n of LINES) for (let k = 1; k < n.towers.length; k++) assert.ok(n.towers[k - 1] - n.towers[k] > 2 * SPIRAL.r + 2 * SHIFT.long);
});
