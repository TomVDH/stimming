// Deep Field: the zoom's followers, stops and frames.
// Run: node --test tests/deepfield-zoom.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { follow, frameAt, glideAt, createZoom, CLOSE, LONG, WIDE, FULL, OUT, EDGE, MIRROR, BEYOND } from '../deepfield/src/view/zoom.ts';

const stops = { long: { at: [8, 0, 0], hw: 1.4 }, wide: { at: [3, 0, 0], hw: 6.5 }, full: { at: [0, 0, 0], hw: 17.5 } };

test('a firm follower never passes its target', () => {
  let x = 0, v = 0;
  for (let i = 0; i < 400; i++) {
    [x, v] = follow(x, 1, v, 0.44, 1 / 60, true);
    assert.ok(x <= 1 + 1e-12);
  }
  assert.ok(Math.abs(x - 1) < 1e-3);
});

test('the glide eases in and out and ends on its target', () => {
  assert.deepEqual(glideAt(0), [0, 0]);
  assert.equal(glideAt(1)[0], 1);
  assert.equal(glideAt(0.5)[0], 0.5);
});

test('each stop frames its own aim and width; x32 is 32 times the full view', () => {
  assert.deepEqual(frameAt(LONG, stops), stops.long);
  assert.deepEqual(frameAt(WIDE, stops), stops.wide);
  assert.deepEqual(frameAt(FULL, stops), stops.full);
  const out = frameAt(OUT, stops);
  assert.deepEqual(out.at, [0, 0, 0]);
  assert.ok(Math.abs(out.hw / stops.full.hw - 32) < 1e-9);
});

test('the width grows in step with z between stops', () => {
  let last = 0;
  for (let z = 0; z <= OUT; z += 0.05) {
    const hw = frameAt(z, stops).hw;
    assert.ok(hw > last);
    last = hw;
  }
});

test('L steps long lens to full, full to wide, wide to long lens', () => {
  const zoom = createZoom({ calm: () => true });
  zoom.springTo(LONG);
  zoom.toggleLens();
  assert.equal(zoom.cam.z, FULL);
  zoom.toggleLens();
  assert.equal(zoom.cam.z, WIDE);
  zoom.toggleLens();
  assert.equal(zoom.cam.z, LONG);
});

test('the full view catches a zoom that crosses it', () => {
  let t = 0;
  const zoom = createZoom({ calm: () => true, now: () => t, later: () => 0, cancel: () => {} });
  zoom.springTo(OUT - 1);
  t += 1000;
  zoom.zoomBy(-4);
  assert.equal(zoom.cam.z, FULL);
});

test('x32, the edge and the mirrors catch the way out; a push goes on only where the object allows', () => {
  let t = 0;
  const zoom = createZoom({ calm: () => true, now: () => t, later: () => 0, cancel: () => {} });
  zoom.springTo(OUT);
  t += 1000;
  zoom.zoomBy(2);
  assert.equal(zoom.cam.z, OUT);
  let far = BEYOND;
  const web = createZoom({ calm: () => true, max: () => far, now: () => t, later: () => 0, cancel: () => {} });
  web.springTo(OUT - 1);
  t += 1000;
  web.zoomBy(2);
  assert.equal(web.cam.z, OUT);
  // Fresh pushes go on past x32; the edge catches them.
  for (let i = 0; i < 6 && web.cam.z < EDGE; i++) { t += 1000; web.zoomBy(1); }
  assert.equal(web.cam.z, EDGE);
  // The mirrors catch the next pushes; one more goes on beyond.
  for (let i = 0; i < 8 && web.cam.z < MIRROR; i++) { t += 1000; web.zoomBy(1); }
  assert.equal(web.cam.z, MIRROR);
  t += 1000;
  web.zoomBy(1);
  assert.ok(web.cam.z > MIRROR && web.cam.z <= BEYOND);
  far = OUT;
  web.springTo(EDGE);
  assert.equal(web.cam.z, OUT);
});

test('past the long lens the width halves per step, down to four times closer', () => {
  const f = frameAt(CLOSE, stops);
  assert.deepEqual(f.at, stops.long.at);
  assert.ok(Math.abs(stops.long.hw / f.hw - 4) < 1e-9);
});

test('the long lens catches the way in; a fresh push goes on, no closer than CLOSE', () => {
  let t = 0;
  const zoom = createZoom({ calm: () => true, now: () => t, later: () => 0, cancel: () => {} });
  zoom.springTo(WIDE);
  t += 1000;
  zoom.zoomBy(-2);
  assert.equal(zoom.cam.z, LONG);
  for (let i = 0; i < 12; i++) { t += 1000; zoom.zoomBy(-1); }
  assert.equal(zoom.cam.z, CLOSE);
});
