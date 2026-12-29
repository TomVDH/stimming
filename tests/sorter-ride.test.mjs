// The Ride: one box from its trailer to its van, with no jump, and a smooth camera that sees it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHUTES, FEED, LOOP, SCAN_BACK, SPEEDS, life, place, spot, supplyX } from '../sorter/src/hub/flow.ts';
import { KINDS } from '../sorter/src/hub/goods.ts';
import { bodyAt, stock } from '../sorter/src/hub/yard.ts';
import { vanAt, vanPose } from '../sorter/src/hub/bays.ts';
import { PARCELS, boxAt, calmAt, goodTrip, shownOf, tripEye, tripOf } from '../sorter/src/hub/trip.ts';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
let seed = 0.37;
const rnd = () => (seed = (seed * 9301 + 0.49297) % 1);
const picked = [];
for (let run = 4000, l = -1; run < 12000; run += 617) { const t = goodTrip(run, l, rnd); l = t.p.l; picked.push(t); }
const some = PARCELS.filter((_, i) => i % 211 === 0).map(p => tripOf(p, 4000 + life(p, 0)));

test('a picked box is about to leave its trailer, and its trip to a van is short', () => {
  picked.forEach((t, i) => {
    assert.ok(t.hold && !CHUTES[t.p.l][t.p.chute].drop);
    assert.equal(t.scenes.map(s => s.id).join(), 'belt,swap,lane,load,van');
    // Four minutes at the middle pace.
    assert.ok(shownOf(t) / SPEEDS.busy < 240, `${shownOf(t)} m`);
    if (i) assert.notEqual(t.p.l, picked[i - 1].p.l);
  });
});

test('the scenes come in order and never overlap', () => {
  for (const t of [...picked, ...some]) t.scenes.forEach((s, i) => {
    assert.ok(s.to - s.from > 3, `${s.id} is ${s.to - s.from} m`);
    if (i) assert.ok(s.from >= t.scenes[i - 1].to);
  });
});

test('the box is the one on the belts, then the one in the cage', () => {
  const a = spot(), b = spot();
  for (const t of [...picked, ...some]) {
    for (let m = 1 - t.all; m < t.foot; m += 7.3) {
      place(t.p, t.zero + m, a); boxAt(t, m, b);
      assert.ok(a.shown && b.shown && Math.hypot(a.x - b.x, a.z - b.z) < 1e-6 && Math.abs(b.y - a.y - KINDS[t.kind].h / 2) < 1e-6);
    }
    if (!t.hold) continue;
    const { s, b: body, j, born } = t.hold;
    // The cage counts this box as its next one when it lands.
    assert.equal(stock(s, body, t.zero + t.foot + 0.59), j);
    assert.equal(stock(s, body, t.zero + t.foot + 0.61), j + 1);
    for (const m of [born + s.lift + 9, born + s.depart - 1, born + s.depart + 30]) {
      bodyAt(s, body, t.zero + m, a); boxAt(t, m, b);
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.7 && b.y > a.y + 0.2 && b.y < a.y + 1.8);
    }
  }
});

test('the box never jumps in a scene, and it ends in its van', () => {
  const a = spot(), b = spot(), van = vanPose();
  for (const t of [...picked, ...some]) {
    for (const s of t.scenes) {
      boxAt(t, s.from, a);
      for (let m = s.from + 0.05; m < s.to; m += 0.05) {
        boxAt(t, m, b);
        // A box that falls is faster than a belt.
        assert.ok(far(a, b) < 0.05 * (m > t.foot && s.id === 'belt' ? 4 : 2), `${s.id} jumps ${far(a, b).toFixed(2)} m at ${m.toFixed(1)}`);
        Object.assign(a, b);
      }
    }
    if (!t.hold) continue;
    vanAt(t.hold.s.bay, t.hold.v, t.zero + t.scenes[4].to, van);
    assert.ok(van.shown && Math.hypot(van.x - a.x, van.z - a.z) < 3, 'the box is not in the van');
  }
});

test('the eye moves softly and keeps the box in the picture', () => {
  const eye = [0, 0, 0], look = [0, 0, 0], was = [0, 0, 0], a = spot(), step = 0.1;
  for (const t of [...picked, ...some]) for (const s of t.scenes) {
    let last = null, turn = null;
    for (let m = s.from; m < s.to; m += step) {
      tripEye(t, s.id, m, eye, look);
      boxAt(t, m, a);
      const to = look.map((v, i) => v - eye[i]), long = Math.hypot(...to), box = [a.x - eye[0], a.y - eye[1], a.z - eye[2]], away = Math.hypot(...box);
      const tag = `${s.id} at ${(m - s.from).toFixed(1)} of ${(s.to - s.from).toFixed(0)}, loop ${t.p.l}`;
      const off = Math.acos(Math.min(1, (to[0] * box[0] + to[1] * box[1] + to[2] * box[2]) / long / away));
      assert.ok(off < 0.42, `the box is ${off.toFixed(2)} off the middle: ${tag}`);
      assert.ok(away > 1.5 && (s.id === 'van' || away < 9.5), `the eye is ${away.toFixed(1)} m away: ${tag}`);
      if (last) {
        const go = Math.hypot(...eye.map((v, i) => v - was[i]));
        assert.ok(go < step * 1.6, `the eye goes ${(go / step).toFixed(2)} m a metre: ${tag}`);
        const bend = Math.acos(Math.min(1, to.reduce((sum, v, i) => sum + v / long * turn[i], 0)));
        assert.ok(bend < step * 0.42, `the view turns ${(bend / step).toFixed(2)} a metre: ${tag}`);
      }
      last = true; turn = to.map(v => v / long);
      eye.forEach((v, i) => { was[i] = v; });
    }
  }
});

test('the eye clears the booms, the tunnel and the boxes below it', () => {
  const eye = [0, 0, 0], look = [0, 0, 0];
  for (const t of [...picked, ...some]) for (let m = t.scenes[0].from; m < t.scenes[0].to; m += 0.3) {
    tripEye(t, 'belt', m, eye, look);
    // No collector or boom reaches higher than this, away from the box's own door.
    if (eye[0] < -58 && eye[2] > boxAt(t, -t.all, spot()).z + 9 && eye[2] < 14) assert.ok(eye[1] > 4.7, `the eye is ${eye[1].toFixed(2)} m high`);
    // The tunnel's lamps hang 1.7 m over the belt.
    if (Math.abs(eye[0] - supplyX(t.p.l)) < 1.2 && Math.abs(eye[2] - FEED[t.p.l].turn + SCAN_BACK) < 1.6) assert.ok(eye[1] < LOOP.y + 1.4 && Math.abs(eye[0] - supplyX(t.p.l)) < 0.05, `the eye is ${eye.map(v => v.toFixed(2))} in the tunnel`);
    if (eye[0] > -40) assert.ok(eye[1] > LOOP.y + 1 && eye[1] < LOOP.y + 2.6 || !t.hold);
  }
});

test('a calm eye stands still and still sees the box', () => {
  const eye = [0, 0, 0], look = [0, 0, 0], a = spot();
  let seen = 0, all = 0;
  for (const t of picked) for (const s of t.scenes) {
    const places = new Set();
    for (let m = s.from; m < s.to; m += 0.5) {
      const [stand, aim] = calmAt(s, m);
      places.add(stand);
      tripEye(t, s.id, aim, eye, look);
      const to = [...look];
      tripEye(t, s.id, stand, eye, look);
      boxAt(t, m, a);
      const u = to.map((v, i) => v - eye[i]), v = [a.x - eye[0], a.y - eye[1], a.z - eye[2]];
      all++;
      if ((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v) > Math.cos(0.45)) seen++;
    }
    assert.ok(places.size <= Math.ceil((s.to - s.from) / 8));
  }
  assert.ok(seen / all > 0.85, `${(seen / all).toFixed(2)} seen`);
});
