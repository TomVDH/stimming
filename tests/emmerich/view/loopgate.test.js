import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPacer, createLoopGate, frameDelta } from '../../../emmerich/src/view/loopgate.js';

// Counts frames that run over `ms` at a display rate of `hz`.
function runs(pacer, hz, cap, ms = 10000, jitter = 0) {
  let n = 0;
  for (let i = 0, t = 0; t < ms; i++, t = (i * 1000) / hz + (i % 2 ? jitter : -jitter)) if (pacer.due(t, cap)) n++;
  return n;
}

test('no cap runs every frame', () => {
  assert.equal(runs(createPacer(), 164, 0, 1000), 164);
});

test('a 60 cap holds 60 fps on a 164 Hz display', () => {
  const n = runs(createPacer(), 164, 60);
  assert.ok(Math.abs(n - 600) <= 2, `ran ${n} frames in 10 s`);
});

test('a 120 cap holds 120 fps on a 164 Hz display', () => {
  const n = runs(createPacer(), 164, 120);
  assert.ok(Math.abs(n - 1200) <= 2, `ran ${n} frames in 10 s`);
});

test('a 60 cap on a jittery 60 Hz display drops no frames', () => {
  const n = runs(createPacer(), 60, 60, 10000, 0.8);
  assert.ok(n >= 598, `ran ${n} frames in 10 s`);
});

test('a cap above the display rate runs every frame', () => {
  assert.equal(runs(createPacer(), 60, 120, 1000), 60);
});

test('a long stall restarts the cadence with no burst', () => {
  const p = createPacer();
  p.due(0, 60);
  assert.equal(p.due(500, 60), true);
  assert.equal(p.due(506, 60), false);
  assert.equal(p.due(512, 60), false);
  assert.equal(p.due(517, 60), true);
});

test('frameDelta clamps a long frame and zeroes a resumed one', () => {
  assert.equal(frameDelta(0.016, false), 0.016);
  assert.equal(frameDelta(5, false), 1 / 15);
  assert.equal(frameDelta(5, true), 0);
  assert.equal(frameDelta(-0.002, false), 0);
});

test('a hidden page pauses, then the first frame back reports resumed', () => {
  const g = createLoopGate();
  assert.deepEqual(g.frame(0), { run: true, resumed: false });
  g.setHidden(true);
  assert.equal(g.frame(16).run, false);
  g.setHidden(false);
  assert.deepEqual(g.frame(9000), { run: true, resumed: true });
  assert.deepEqual(g.frame(9016), { run: true, resumed: false });
});

test('the sim clock steps no more than one frame across a pause', () => {
  const g = createLoopGate();
  let sim = 0, last = 0;
  for (const t of [0, 16, 32]) { const f = g.frame(t); if (f.run) { sim += frameDelta((t - last) / 1000, f.resumed); last = t; } }
  g.setHidden(true);
  for (const t of [48, 64, 1000]) { const f = g.frame(t); if (f.run) { sim += frameDelta((t - last) / 1000, f.resumed); last = t; } }
  g.setHidden(false);
  for (const t of [60000, 60016]) { const f = g.frame(t); if (f.run) { sim += frameDelta((t - last) / 1000, f.resumed); last = t; } }
  assert.ok(Math.abs(sim - 0.048) < 1e-9, `sim advanced ${sim} s`);
});

test('a blurred window pauses only when asked', () => {
  const g = createLoopGate();
  g.setBlurred(true);
  assert.equal(g.frame(0).run, true);
  g.pauseOnBlur = true;
  assert.equal(g.frame(16).run, false);
  g.setBlurred(false);
  assert.deepEqual(g.frame(32), { run: true, resumed: true });
});

test('attach follows visibility and focus events', () => {
  const ev = () => { const h = {}; return { h, addEventListener: (k, f) => { h[k] = f; }, removeEventListener: (k) => { delete h[k]; } }; };
  const win = ev(), doc = { ...ev(), hidden: false, hasFocus: () => true };
  doc.addEventListener = (k, f) => { doc.h[k] = f; };
  doc.removeEventListener = (k) => { delete doc.h[k]; };
  const g = createLoopGate({ pauseOnBlur: true });
  const undo = g.attach(win, doc);
  assert.equal(g.paused, false);
  doc.hidden = true; doc.h.visibilitychange();
  assert.equal(g.paused, true);
  doc.hidden = false; doc.h.visibilitychange();
  win.h.blur();
  assert.equal(g.paused, true);
  win.h.focus();
  assert.equal(g.paused, false);
  undo();
  assert.deepEqual(Object.keys(win.h), []);
});

test('a drifting village holds 30 fps, and a lower cap would still win', () => {
  const g = createLoopGate({ cap: 60 });
  g.drift = true;
  let n = 0;
  for (let i = 0; i < 1200; i++) if (g.frame((i * 1000) / 120).run) n++;
  assert.ok(Math.abs(n - 300) <= 2, `ran ${n} frames in 10 s`);
  g.drift = false;
  assert.equal(g.cap, 60);
});

test('sleep pauses, and the first frame after it steps no time', () => {
  const g = createLoopGate();
  assert.equal(g.frame(0).run, true);
  g.setAsleep(true);
  assert.equal(g.paused, true);
  g.setAsleep(false);
  assert.deepEqual(g.frame(60000), { run: true, resumed: true });
  assert.deepEqual(g.frame(60016), { run: true, resumed: false });
});
