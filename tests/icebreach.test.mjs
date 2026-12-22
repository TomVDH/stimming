import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceWatch, extension, ON_WATCH, watchPose } from '../icebreach/watch.js';
import { fieldGeometries, makeField } from '../icebreach/ice.js';

test('A dive from any point clears both crew before the hatch shuts', () => {
  for (const dt of [1 / 120, 1 / 30, 0.05]) {
    for (const start of [0.7, 1.9, 3.2, 4.4, 5.6, ON_WATCH]) {
      let t = start;
      for (let i = 0; i < Math.ceil(3 / dt) && t > 0; i++) {
        const p = watchPose(t);
        if (p.first || p.second) assert.equal(p.lid, 1);
        if (p.second) assert.ok(p.forward > 0.5);
        if (p.lamp) assert.ok(p.first > 0.95);
        t = advanceWatch(t, dt, true, false);
      }
      assert.equal(t, 0);
      assert.equal(watchPose(t).lid, 0);
      for (let i = 0; i < 6; i++) assert.equal(extension(i, t), 0);
    }
  }
});

test('Surface reverses a recall and reduced motion reaches each safe endpoint', () => {
  const t = advanceWatch(ON_WATCH, 1.1, true, false);
  const resumed = advanceWatch(t, 0.05, false, false);
  assert.ok(resumed > t && resumed < ON_WATCH);
  assert.equal(advanceWatch(t, 0, false, true), ON_WATCH);
  assert.equal(advanceWatch(t, 0, true, true), 0);
  const p = watchPose(ON_WATCH);
  assert.equal(p.glasses, 1);
  assert.equal(p.lamp, 1);
  for (let i = 0; i < 6; i++) assert.equal(extension(i, ON_WATCH), 1);
});

test('Matching fracture edges leave no holes before the breach', () => {
  for (const seed of [7, 53, 7683]) {
    const field = makeField(2.6, seed);
    const pieces = fieldGeometries(field);
    const edges = new Map();
    pieces.forEach((geo, i) => {
      const { aHome, aCrack } = geo.attributes;
      const point = n => `${aHome.getX(n)},${aHome.getY(n)}`;
      for (let n = 0; n < aHome.count; n += 12) {
        if (aCrack.getZ(n) === 999) continue;
        const edge = [point(n + 1), point(n + 2)].sort().join(':');
        assert.notEqual(edges.get(edge), i);
        if (edges.has(edge)) edges.delete(edge);
        else edges.set(edge, i);
      }
      geo.dispose();
    });
    assert.equal(edges.size, 0);
  }
});
