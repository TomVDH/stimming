import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, OBJECTS } from '../deepfield/src/objects.ts';
import { site, spinAt, lightAt, flashGuard, LIFE, LIMIT } from '../deepfield/src/events/nova.ts';
import { FULL, LONG } from '../deepfield/src/view/zoom.ts';

const hit = (id, x, z, zoom = FULL) =>
  site(byId(id).spec, zoom, { x, y: 100, z }, { x: 0, y: -1, z: 0 });

test('the centre answers on each galaxy, never on the web or beyond full', () => {
  for (const { id, spec } of OBJECTS) {
    assert.equal(!!hit(id, 0, 0), spec.kind !== 'web', id);
    assert.equal(hit(id, 0, 0, FULL + 0.1), null);
    assert.equal(hit(id, spec.stops.full.hw * 1.1, 0), null);
    if (spec.kind !== 'web') assert.ok(Math.abs(spinAt(spec, spec.rhl) - 1) < 1e-12);
  }
});

test('an edge-on galaxy catches the ray in its plane and bulge', () => {
  const g = byId('sombrero').spec;
  const point = (x, y) => site(g, LONG, { x, y, z: 30 }, { x: 0, y: 0, z: -1 });
  assert.equal(point(7, 0).z, 0);
  assert.ok(point(0, 2));
  assert.equal(point(7, 2), null);
  assert.equal(site(g, FULL, { x: 0, y: 0, z: 30 }, { x: 0, y: 0, z: 1 }), null);
});

test('ring galaxies have a gap; the Cartwheel has an offset and inner ring', () => {
  assert.equal(hit('hoag', 9, 0), null);
  assert.ok(hit('hoag', 15, 0));
  assert.ok(hit('cartwheel', -29, 1.5));
  assert.ok(hit('cartwheel', 5.5, 0));
  assert.equal(hit('cartwheel', 14, 0), null);
});

test('light rises gently, the echo follows and both fade out', () => {
  const at = t => lightAt(t, false);
  assert.equal(at(0).star, 0);
  assert.ok(at(0.3).star < 0.5);
  assert.equal(at(0.3).echo, 0);
  assert.equal(at(1).star, 1);
  assert.ok(at(4).echo > 0 && at(4).radius > at(1).radius);
  assert.equal(lightAt(1, true).star, 0.7);
  assert.ok(at(12).star < 0.1);
  assert.equal(at(LIFE).star + at(LIFE).echo, 0);
});

test('a rolling second admits three starts, and a full pool admits none', () => {
  const admit = flashGuard();
  assert.equal(admit(0, LIMIT), false);
  assert.deepEqual([100, 500, 950, 1000, 1099, 1100, 1200].map(t => admit(t, 0)),
    [true, true, true, false, false, true, false]);
});
