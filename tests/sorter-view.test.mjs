// The list of copies in view: no copy that shows may be left out while the list is in use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AHEAD, SHIFT, SLACK, TURN, View } from '../sorter/src/hub/view.ts';
import { STATIONS, bodyAge, bodyAt, tugAge, tugAt } from '../sorter/src/hub/yard.ts';
import { CARRIERS, LOOPS, carrierAt, hash, spot } from '../sorter/src/hub/flow.ts';
import { ALL, lengthOf, lineAt } from '../sorter/src/hub/mega.ts';
import { KINDS, fall, pile } from '../sorter/src/hub/goods.ts';

// A camera at a place, turned by yaw, then by pitch.
function eye([x, y, z], yaw, pitch, fov, aspect) {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), s = Math.sin(pitch), t = 1 / Math.tan(fov * Math.PI / 360);
  const right = [a, 0, -b], up = [b * s, c, a * s], back = [b * c, -s, a * c];
  return { right, up, back, at: [x, y, z], tall: t, wide: t / aspect,
    matrixWorld: { elements: [...right, 0, ...up, 0, ...back, 0, x, y, z, 1] }, projectionMatrix: { elements: [t / aspect, 0, 0, 0, 0, t] } };
}
const point = (e, u, v, far) => e.at.map((p, i) => p - e.back[i] * far + e.right[i] * u * far / e.wide + e.up[i] * v * far / e.tall);
const rnd = (i, k) => hash(i, k, 5) * 2 - 1;

test('a point in the picture is in view, and a point well outside is not', () => {
  const view = new View();
  for (let i = 0; i < 400; i++) {
    const e = eye([rnd(i, 1) * 50, 5, rnd(i, 2) * 200], rnd(i, 3) * 3, rnd(i, 4) * 1.2, 46, [0.46, 1.6, 2.2][i % 3]);
    view.aim(e);
    assert.ok(view.sees(...point(e, rnd(i, 5) * 0.999, rnd(i, 6) * 0.999, 1 + 200 * hash(i, 7, 5)), 0));
    assert.ok(!view.sees(...point(e, 1.05, 0, 100), 0) && !view.sees(...point(e, 0, -1.05, 100), 0));
    assert.ok(!view.sees(...point(e, 0, 0, -20), 1), 'behind the eye');
  }
});
test('a list made for one eye serves an eye that moved and turned a little', () => {
  const view = new View();
  for (let i = 0; i < 400; i++) {
    const at = [0, 5, 0], yaw = rnd(i, 1) * 3, pitch = rnd(i, 2) * 0.6, aspect = [0.46, 1.6, 2.2][i % 3];
    view.aim(eye(at, yaw, pitch, 50, aspect), 2 * TURN);
    const step = SHIFT / Math.sqrt(3), later = eye(at.map((p, k) => p + rnd(i, k + 8) * step), yaw + rnd(i, 3) * TURN * 0.7, pitch + rnd(i, 4) * TURN * 0.7, 50, aspect);
    assert.ok(view.sees(...point(later, Math.sign(rnd(i, 5)) * 0.999, Math.sign(rnd(i, 6)) * 0.999, 2 + 300 * hash(i, 7, 5)), SHIFT));
  }
});

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
test('no copy moves farther than the slack while a list is in use', () => {
  const a = { ...spot() }, b = { ...spot() }, most = SLACK - SHIFT + 1e-6;
  for (let i = 0; i < 6000; i++) {
    const s = STATIONS[i * 7 % STATIONS.length], run = hash(i, 1, 3) * 40000, next = run + hash(i, 2, 3) * AHEAD;
    for (const body of [0, 1]) {
      // A body that hides at the end of its trip starts again elsewhere.
      if (bodyAge(s, body, next) < bodyAge(s, body, run) || bodyAge(s, body, run) > s.hide) continue;
      bodyAt(s, body, run, a); bodyAt(s, body, next, b);
      assert.ok(far(a, b) <= most, `cage ${i}`);
    }
    if (tugAge(s, next) >= tugAge(s, run) && tugAge(s, run) <= s.outLen) { tugAt(s, run, a); tugAt(s, next, b); assert.ok(far(a, b) <= most, `tugger ${i}`); }
    carrierAt(i % LOOPS.length, i % CARRIERS, run, a); carrierAt(i % LOOPS.length, i % CARRIERS, next, b);
    assert.ok(far(a, b) <= most, `carrier ${i}`);
    const n = ALL[i % ALL.length], long = lengthOf(n);
    if (run % long + AHEAD < long) { lineAt(n, run, a); lineAt(n, next, b); assert.ok(far(a, b) <= most, `giant ${i}`); }
  }
});
test('each box of a cage stays inside the ball that stands for the cage', () => {
  for (const s of STATIONS) for (const slot of pile(s)) for (const g of [0, 0.5, 1]) {
    const p = fall(slot, g), k = KINDS[slot.kind];
    assert.ok(Math.hypot(p.x, p.y - 0.9, p.z) + Math.hypot(k.w, k.h, k.d) / 2 <= 1.6, `${s.l},${s.k}`);
  }
});
