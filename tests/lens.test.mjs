import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SURFACES, ELEMENTS, STOP_X, FILM_X, FOCAL, EXT_MAX, STOPS, indexOf, paraxial, stopRadius, extension, distance, trace, sag } from '../lens/src/optics.ts';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not within ${tol} of ${b}`);

test('the patent data gives a 50 mm lens', () => {
  near(FOCAL, 50, 0.05, 'focal length');
  near(paraxial().bfd, 35.72, 0.02, 'back focus');
});

test('blue and red focus within 0.15 mm of yellow', () => {
  const d = paraxial(0.5876).bfd;
  for (const l of [0.4861, 0.6563]) near(paraxial(l).bfd, d, 0.15, `focus at ${l}`);
});

test('glass bends blue more than red', () => {
  for (let g = 0; g < 6; g++) assert.ok(indexOf(g, 0.486) > indexOf(g, 0.656));
  assert.equal(indexOf(-1), 1);
});

test('an f/2 beam from far away lands on one point of the film', () => {
  for (const h of [-12, -9, -6, -3, 3, 6, 9, 12]) {
    const p = trace(-40, h, 0, { stop: stopRadius(2) + 0.05 });
    assert.equal(p.end, 'film', `height ${h}`);
    near(p.y.at(-1), 0, 0.03, `height ${h} on the film`);
    assert.equal(p.x.at(-1), FILM_X);
    assert.equal(p.medium.length, p.x.length);
  }
});

test('the iris cuts outer rays when it closes', () => {
  assert.equal(trace(-40, 10, 0, { stop: stopRadius(2) }).end, 'film');
  assert.equal(trace(-40, 10, 0, { stop: stopRadius(8) }).end, 'iris');
  assert.equal(trace(-40, 1, 0, { stop: stopRadius(16) }).end, 'film');
  for (let i = 1; i < STOPS.length; i++) assert.ok(stopRadius(STOPS[i]) < stopRadius(STOPS[i - 1]));
});

test('a slanted beam lands off the axis, and some of it hits the barrel', () => {
  const a = -12 * Math.PI / 180;
  const ends = [];
  for (let h = -12; h <= 12; h += 2) {
    const p = trace(-40, h + 40 * Math.tan(-a), a, { stop: stopRadius(2) });
    ends.push(p.end);
    if (p.end === 'film') near(p.y.at(-1), FOCAL * Math.tan(a), 0.35, `slanted ray ${h}`);
  }
  assert.ok(ends.includes('film'));
  assert.ok(ends.some(e => e !== 'film'));
});

test('a near point comes to focus when the glass moves forward', () => {
  const s = 1000, ext = extension(s);
  near(distance(ext), s, 1e-6, 'distance');
  // The subject stands s in front of the lens's own middle.
  const x0 = SURFACES[0].x - ext - s + 30;
  const ys = [2, 4, 6].map(h => trace(x0, 0, Math.atan2(h, -x0), { shift: -ext, stop: stopRadius(2) }));
  for (const p of ys) { assert.equal(p.end, 'film'); near(p.y.at(-1), 0, 0.06, 'near focus'); }
  const soft = trace(x0, 0, Math.atan2(6, -x0), { stop: stopRadius(2) });
  assert.ok(Math.abs(soft.y.at(-1)) > 0.15, 'without the move it stays soft');
  assert.ok(EXT_MAX > ext);
});

test('every element has a real edge and no surfaces cross', () => {
  for (const e of ELEMENTS) {
    const at = r => SURFACES[e.back].x + sag(e.back, r) - SURFACES[e.front].x - sag(e.front, r);
    for (let r = 0; r <= e.edge; r += 0.5) assert.ok(at(r) > 0.8, `element at ${e.front}, radius ${r}: ${at(r)}`);
  }
  assert.ok(STOP_X > SURFACES[4].x + sag(4, 9) + 1 && STOP_X < SURFACES[5].x + sag(5, 8.7) - 1);
});
