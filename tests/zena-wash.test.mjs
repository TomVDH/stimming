// Zena Wash: the wall, the drone's moves and the jet footprint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALL, toUV, toXY, partAt, rayToWall } from '../drone/zd1000/wash/layout.js';
import { scorePanes, renewPanes, BAYS, FLOORS, SAMPLES } from '../drone/zd1000/wash/panes.js';

test('pane chimes once at 97%, even across repeated reads', () => {
  const times = new Float32Array(2), hits = [];
  const pixels = new Uint8Array(2 * SAMPLES * 4).fill(255);
  pixels.fill(0, 0, 248 * 4);
  pixels.fill(0, SAMPLES * 4, (SAMPLES + 249) * 4);
  for (const now of [0, 1]) scorePanes(pixels, times, now, i => hits.push(i));
  assert.deepEqual(hits, [1]);
  assert.equal(times[1], 1);
});

test('descending below zero then climbing clears only recycled floors', () => {
  const times = new Float32Array(BAYS * FLOORS).fill(1);
  renewPanes(times, 0, -1);
  assert.equal(times.filter(Boolean).length, BAYS * (FLOORS - 1));
  assert.equal(times.at(-1), 0);
  times.fill(1);
  renewPanes(times, -1, 1);
  assert.equal(times[0], 0);
  assert.equal(times.at(-1), 0);
  assert.equal(times[BAYS], 1);
});

test('a return trip restores only completed bays on the same floor', () => {
  const times = new Float32Array(BAYS * FLOORS);
  const history = new Map([[-1, (1 << 2) | (1 << 9)]]);
  renewPanes(times, 0, -1, history);
  assert.equal(times.at(-8), 1);
  assert.equal(times.at(-1), 1);
  assert.equal(times.filter(Boolean).length, 2);
  renewPanes(times, -1, 0, history);
  assert.ok(times.every(v => !v));
});

const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

test('toUV and toXY round-trip', () => {
  const [x, y] = toXY(...toUV(7.5, 12));
  assert.ok(near(x, 7.5) && near(y, 12));
  assert.deepEqual(toUV(WALL.w, WALL.h), [1, 1]);
});

test('partAt names the parts', () => {
  assert.equal(partAt(1.5, 2), 'glass');
  assert.equal(partAt(1.5, WALL.floor + 0.5), 'spandrel');
  assert.equal(partAt(3, 2), 'mullion');
  // Glass runs the whole width: no plain bay.
  assert.equal(partAt(25.5, WALL.sill + 1), 'glass');
});

test('panes are 3 m square under a 1.4 m spandrel, and every floor repeats on both sides of zero', () => {
  assert.equal(WALL.bay, 3);
  assert.ok(near(WALL.floor - WALL.sill, 3));
  assert.ok(near(WALL.h / WALL.floor, 8));
  for (const y of [-40, -2, 2, 75]) assert.equal(partAt(1.5, y + 1), partAt(1.5, y + 1 + WALL.floor));
});

test('rayToWall hits and misses', () => {
  const h = rayToWall([5, 5, 2.5], [0, 0, -1]);
  assert.ok(h && near(h.x, 5) && near(h.y, 5) && near(h.t, 2.5));
  assert.equal(rayToWall([5, 5, 2.5], [0, 0, 1]), null);
  assert.equal(rayToWall([5, 5, 2.5], [-1, 0, -0.01]), null);
});

import { createPilot } from '../drone/zd1000/wash/pilot.js';

// Steps a pilot for a time; returns the last pose and the top speed.
function run(p, secs, { spraying = false, t0 = 0 } = {}) {
  const dt = 1 / 60;
  let pose, top = 0;
  for (let i = 0; i < Math.round(secs / dt); i++) {
    pose = p.step(dt, t0 + i * dt, spraying);
    top = Math.max(top, pose.speed);
  }
  return { pose, top };
}

test('pilot reaches its target', () => {
  const p = createPilot({ still: true });
  p.aim(10, 10);
  const { pose } = run(p, 8);
  assert.ok(Math.abs(pose.x - 10) < 0.01 && Math.abs(pose.y - 10) < 0.01, `${pose.x}, ${pose.y}`);
});

test('pilot caps its speed', () => {
  const p = createPilot({ still: true });
  p.aim(0, 0);
  const { top } = run(p, 4);
  assert.ok(top <= 2.5 + 1e-6, String(top));
  assert.ok(top > 2.4, 'it reaches the cap on a long move');
});

test('pilot clamps targets to the wall sides; height has no limit', () => {
  const p = createPilot({ still: true });
  p.aim(-5, 40);
  const { pose } = run(p, 30);
  // The jet must reach each side of the wall (review, 2026-12-18).
  assert.ok(Math.abs(pose.x - 0.3) < 0.01 && Math.abs(pose.y - 40) < 0.01, `${pose.x}, ${pose.y}`);
  p.aim(99, -10);
  const b = run(p, 40).pose;
  assert.ok(Math.abs(b.x - (WALL.w - 0.3)) < 0.01 && Math.abs(b.y + 10) < 0.01, `${b.x}, ${b.y}`);
});

test('pilot says when it has reached its target', () => {
  const p = createPilot({ still: true });
  p.aim(5, 15);
  assert.equal(p.near(0.3), false);
  run(p, 8);
  assert.equal(p.near(0.3), true);
});

test('pilot clamps distance', () => {
  const p = createPilot({ still: true });
  p.setDist(0.2);
  assert.ok(Math.abs(run(p, 5).pose.z - 1.5) < 0.01);
  p.setDist(9);
  assert.ok(Math.abs(run(p, 5).pose.z - 7) < 0.01);
});

test('kick pushes back and returns', () => {
  const p = createPilot({ still: true });
  run(p, 2);
  p.kick();
  const early = run(p, 0.3).pose.z;
  assert.ok(early > 5.05, String(early));
  assert.ok(Math.abs(run(p, 2).pose.z - 5) < 0.01);
});

test('reduced motion holds still at rest', () => {
  const p = createPilot({ still: true });
  // The spray approach settles first; then nothing moves.
  const a = run(p, 10, { spraying: true }).pose, b = run(p, 1.3, { spraying: true, t0: 10 }).pose;
  assert.ok(Math.abs(a.y - b.y) < 1e-6 && Math.abs(a.z - b.z) < 1e-6);
});

import { footprint, fanAngle, substeps } from '../drone/zd1000/wash/fan.js';

// Angles of a line: a and a + PI are the same.
const sameLine = (a, b) => Math.abs(Math.sin(a - b)) < 1e-9;

test('narrower nozzles trade coverage for more cleaning power', () => {
  const tips = ['pencil', 'turbo', 'fan', 'wide'].map(tip => footprint(4, tip));
  for (let i = 1; i < tips.length; i++) {
    assert.ok(tips[i].half > tips[i - 1].half);
    assert.ok(tips[i].rate < tips[i - 1].rate);
  }
});

test('footprint widens and weakens with distance', () => {
  const a = footprint(1.2), b = footprint(5);
  assert.ok(b.half > a.half && b.sig > a.sig);
  assert.ok(b.rate < a.rate);
  for (const d of [0.1, 1.2, 2.5, 5]) assert.ok(footprint(d).rate <= 1500);
});

test('fan lies across travel', () => {
  assert.ok(sameLine(fanAngle(0, 1, 0), Math.PI / 2));
  assert.ok(sameLine(fanAngle(0, 0, 1), 0));
  const a = fanAngle(0, -1, 0);
  assert.ok(a >= 0 && a < Math.PI);
});

test('fan angle holds when still', () => {
  assert.equal(fanAngle(1.1, 0, 0), 1.1);
  assert.equal(fanAngle(1.1, 5e-5, 0), 1.1);
});

test('substeps cover a fast move', () => {
  const pts = substeps([0, 0], [0.1, 0], 0.005);
  let prev = [0, 0];
  for (const q of pts) {
    assert.ok(Math.hypot(q[0] - prev[0], q[1] - prev[1]) <= 0.005 + 1e-12);
    prev = q;
  }
  assert.deepEqual(pts.at(-1), [0.1, 0]);
  assert.equal(substeps([0, 0], [1, 0], 0.005).length, 40);
  assert.equal(substeps([0.3, 0.3], [0.3, 0.3], 0.005).length, 1);
});

import { dragToWall } from '../drone/zd1000/wash/layout.js';

test('dragToWall turns pointer pixels into wall metres', () => {
  // fov 50, 8.5 m to the wall, 800 px tall: 100 px is about 0.991 m.
  const [dx, dy] = dragToWall(100, -50, 50, 8.5, 800);
  const m = 2 * Math.tan(25 * Math.PI / 180) * 8.5 / 800;
  assert.ok(Math.abs(dx - 100 * m) < 1e-9);
  // Screen y runs down; wall y runs up.
  assert.ok(Math.abs(dy - 50 * m) < 1e-9);
});

import { easeAngle } from '../drone/zd1000/wash/fan.js';

test('easeAngle turns the fan the short way, as a line', () => {
  // 0.1 and PI - 0.1 are 0.2 apart as lines: the ease crosses 0, not PI / 2.
  const a = easeAngle(0.1, Math.PI - 0.1, 0.5);
  assert.ok(sameLine(a, 0), String(a));
  assert.ok(a >= 0 && a < Math.PI);
  assert.ok(sameLine(easeAngle(1, 1.4, 1), 1.4));
  assert.equal(easeAngle(1, 1.4, 0), 1);
});

import { ledgeBelow, nearestDrip, PART_GLSL } from '../drone/zd1000/wash/layout.js';

test('ledge below a window, above and under zero', () => {
  const { sill, floor } = WALL;
  assert.ok(near(ledgeBelow(1.5, sill + 2), sill));
  assert.ok(near(ledgeBelow(1.5, floor + sill + 0.2), floor + sill));
  assert.ok(near(ledgeBelow(1.5, 0.5), sill - floor));
});

test('every bay has its ledge, the last one too', () => {
  assert.ok(near(ledgeBelow(28.5, WALL.sill + 1), WALL.sill));
});

test('nearestDrip picks the closest mullion line', () => {
  assert.equal(nearestDrip(1.4), 0);
  assert.equal(nearestDrip(1.6), 3);
});

test('PART_GLSL carries the wall numbers', () => {
  for (const n of ['4.4', '3.0', '1.4']) assert.ok(PART_GLSL.includes(n), n);
  assert.match(PART_GLSL, /float wallPart\(vec2 p\)/);
  assert.match(PART_GLSL, /float ledgeDist\(vec2 p\)/);
});

import { createRivulets } from '../drone/zd1000/wash/rivulets.js';

// A seeded random, so each run is the same.
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const steps = (r, secs, each) => { for (let i = 0; i < Math.round(secs * 60); i++) { r.step(1 / 60); each?.(); } };

test('rivulet runs down', () => {
  const r = createRivulets({ rnd: seeded() });
  r.spawn(0.75, 2.5, 0.5);
  steps(r, 0.5);
  assert.ok(r.heads[0].y < 2.5);
});

test('rivulet holds at a ledge, then pours at a mullion', () => {
  const r = createRivulets({ rnd: seeded() });
  r.spawn(0.6, WALL.sill + 0.3, 0.5);
  let left = null;
  steps(r, 3, () => { const h = r.heads[0]; if (!left && h && h.y < WALL.sill) left = { x: h.x }; });
  assert.ok(left, 'it left the ledge');
  assert.ok(Math.abs(left.x) < 0.05 || Math.abs(left.x - 3) < 0.05, String(left.x));
});

test('rivulet dies when its water runs out', () => {
  const r = createRivulets({ rnd: seeded() });
  r.spawn(25, 0.5, 0.5);
  steps(r, 3);
  assert.equal(r.heads.length, 1);
  steps(r, 1.5);
  assert.equal(r.heads.length, 0);
});

test('rivulets cap at 40', () => {
  const r = createRivulets({ rnd: seeded() });
  for (let i = 0; i < 100; i++) r.spawn(10, 20, 0.5);
  assert.equal(r.heads.length, 40);
});

import { createPatch } from '../drone/zd1000/wash/patch.js';

test('patch maps wall to uv and back', () => {
  const p = createPatch();
  p.follow(12, 9);
  const [u, v] = p.toUV(13, 10);
  const [x, y] = p.fromUV(u, v);
  assert.ok(near(x, 13, 1e-9) && near(y, 10, 1e-9));
  const r = p.rect();
  assert.ok(near(r[0], p.x0 / WALL.w) && near(r[3], (p.y0 + p.size) / WALL.h));
});

test('patch recentres with hysteresis and snaps to texels', () => {
  const p = createPatch();
  assert.equal(p.follow(15, 15), true);
  assert.equal(p.follow(16, 15), false);
  assert.equal(p.follow(17.5, 15), true);
  // A move is whole texels of every patch map, 512 to 2048: no resampling blur.
  for (const n of [512, 1024, 2048]) {
    const k = p.x0 / (p.size / n);
    assert.ok(Math.abs(k - Math.round(k)) < 1e-9, `${n}: ${k}`);
  }
});

import { edgeDrift } from '../drone/zd1000/wash/layout.js';
import { softCap } from '../drone/zd1000/wash/pilot.js';

test('a held pointer near an edge drifts the drone that way', () => {
  assert.deepEqual(edgeDrift(500, 400, 1000, 800), [0, 0]);
  const [r] = edgeDrift(1000, 400, 1000, 800);
  assert.ok(near(r, 1), String(r));
  const [, up] = edgeDrift(500, 0, 1000, 800);
  assert.ok(near(up, 1), 'top edge drifts up');
  const [l, dn] = edgeDrift(-50, 900, 1000, 800);
  assert.ok(near(l, -1) && near(dn, -1), 'past the edge clamps');
  const [half] = edgeDrift(1000 - 60, 400, 1000, 800);
  assert.ok(half > 0 && half < 1, String(half));
});

test('speed eases into the cap with no kink', () => {
  assert.equal(softCap(1, 2.5), 1);
  assert.ok(softCap(2.4, 2.5) < 2.4);
  assert.ok(softCap(50, 2.5) <= 2.5);
  let prev = 0;
  for (let s = 0; s < 6; s += 0.01) { const c = softCap(s, 2.5); assert.ok(c >= prev - 1e-12); prev = c; }
});

import { hoseCurve } from '../drone/zd1000/wash/tether.js';
import { fanCorners } from '../drone/zd1000/wash/fan.js';

test('hose ends at the cart and the drone', () => {
  const pts = hoseCurve([15, 1, 5], [10, 12, 2.5], 1.5, 0, 32);
  assert.equal(pts.length, 32);
  assert.deepEqual(pts[0], [15, 1, 5]);
  assert.deepEqual(pts[31], [10, 12, 2.5]);
});

test('hose sags below its chord and sways at the middle', () => {
  const a = [15, 1, 5], b = [10, 12, 2.5];
  const pts = hoseCurve(a, b, 1.5, 0, 33);
  const m = pts[16];
  assert.ok(m[1] < (a[1] + b[1]) / 2 - 1.4, String(m[1]));
  const s = hoseCurve([0, -28, 1], [0, 0, 0], 0, 0.5, 33);
  assert.ok(near(s[16][0], 0.5, 1e-9), String(s[16][0]));
});

import { baseFor, ringBoxes } from '../drone/zd1000/wash/layout.js';

test('the ring holds the drone two floors clear of its ends', () => {
  const F = WALL.floor;
  assert.equal(baseFor(4.5 * F, 0), 0);
  assert.ok(near(baseFor(6.2 * F, 0), 1 * F));
  assert.ok(near(baseFor(1.5 * F, 0), -1 * F));
  // Rows only step past the hysteresis: back one floor keeps the base.
  assert.equal(baseFor(5.5 * F, F), F);
  assert.ok(near(baseFor(-30.5 * F, 0), -33 * F));
});

test('a patch box across the ring seam splits in two', () => {
  assert.deepEqual(ringBoxes([0.1, 0.2, 0.4, 0.5]), [[0.1, 0.2, 0.4, 0.5]]);
  const b = ringBoxes([0.1, 0.9, 0.4, 1.2]);
  assert.equal(b.length, 2);
  assert.ok(near(b[0][1], 0.9, 1e-9) && near(b[1][3], 0.2, 1e-9));
  assert.ok(near(ringBoxes([0, -0.25, 1, 0.05])[0][1], 0.75, 1e-9));
});

test('fan sheet spans the footprint at the wall', () => {
  const c = fanCorners([5, 5, 2.5], [5, 4.7, 0], 0, 0.3);
  assert.equal(c.length, 12);
  // Wall corners: indices 1 and 2, half each way along the fan.
  assert.ok(near(c[3], 4.7) && near(c[6], 5.3) && near(c[5], 0.01) && near(c[8], 0.01));
  assert.ok(near(c[0], 4.99) && near(c[9], 5.01));
});

import { frameBoxes } from '../drone/zd1000/wash/layout.js';

test('frame has a mullion per bay line across the range it is asked for', () => {
  const f = frameBoxes();
  const vert = f.filter(b => b.y1 - b.y0 > 5);
  assert.equal(vert.length, WALL.w / WALL.bay + 1);
  assert.ok(f.every(b => b.x1 <= WALL.w + 1e-9 && b.d > 0 && b.d <= 0.25));
  const wide = frameBoxes(0, 1, -6, WALL.w + 6).filter(b => b.y1 - b.y0 > 1);
  assert.equal(wide.length, (WALL.w + 12) / WALL.bay + 1);
});

test('a deep ledge tops each sill, and a thin transom runs on each floor line', () => {
  const hor = frameBoxes().filter(b => b.x1 - b.x0 > 5);
  for (let y = WALL.sill + 0.5; y < WALL.h; y += WALL.floor) {
    const s = ledgeBelow(1, y);
    assert.ok(hor.some(b => near(b.y1, s) && b.d >= 0.15), `ledge ${s}`);
    const f = s - WALL.sill;
    assert.ok(hor.some(b => near((b.y0 + b.y1) / 2, f) && b.d < 0.1), `floor line ${f}`);
  }
});

import { ROOM } from '../drone/zd1000/wash/layout.js';

test('the baked room fits one floor', () => {
  assert.ok(near(ROOM.sill + ROOM.glassH + 0.32, WALL.floor));
  assert.equal(ROOM.glassW, 3 * WALL.bay);
});

test('a flick coasts the drone on and it settles', () => {
  const p = createPilot({ still: true });
  run(p, 3);
  const x0 = p.target.x;
  p.fling(3, 0);
  run(p, 0.5);
  const mid = p.target.x;
  assert.ok(mid - x0 > 0.5, `coasting: ${mid - x0}`);
  run(p, 4);
  const end = p.target.x;
  run(p, 2);
  assert.ok(Math.abs(p.target.x - end) < 1e-3, 'the coast stops');
  assert.ok(end - x0 < 3, `friction: ${end - x0}`);
  p.fling(3, 0);
  p.hold();
  const held = p.target.x;
  run(p, 1);
  assert.equal(p.target.x, held, 'a press holds the coast');
});

test('the drone banks into a sideways start', () => {
  const p = createPilot({ still: true });
  run(p, 2);
  p.aim(p.target.x + 5, p.target.y);
  const { pose } = run(p, 0.15);
  assert.ok(pose.roll < -0.03, String(pose.roll));
  assert.ok(Number.isFinite(pose.ax), 'pose carries acceleration');
});

test('an uneven stream of drag events gives a smooth flight', () => {
  // A steady 1.8 m/s drag whose events land 0, 1 or 2 per frame, as a real mouse does.
  const p = createPilot({ still: true });
  run(p, 2);
  const dt = 1 / 60, pattern = [2, 0, 1, 2, 0, 0, 2, 1, 1, 0, 2, 1];
  const xs = [], rolls = [];
  for (let i = 0; i < 180; i++) {
    for (let k = 0; k < pattern[i % pattern.length]; k++) p.nudge(1.8 * dt / 1, 0);
    const pose = p.step(dt, i * dt, false);
    xs.push(pose.x); rolls.push(pose.roll);
  }
  // Second differences of position are acceleration per frame; a jitter shows as spikes.
  let jerk = 0, wob = 0;
  for (let i = 60; i < 178; i++) {
    const a0 = xs[i] - 2 * xs[i - 1] + xs[i - 2], a1 = xs[i + 1] - 2 * xs[i] + xs[i - 1];
    jerk = Math.max(jerk, Math.abs(a1 - a0) / (dt * dt * dt));
    wob = Math.max(wob, Math.abs(rolls[i] - rolls[i - 1]));
  }
  assert.ok(jerk < 25, `jerk ${jerk.toFixed(1)} m/s^3`);
  assert.ok(wob < 0.002, `roll step ${wob.toFixed(4)} rad`);
});

test('the drone hovers back from the glass and eases in while it sprays', () => {
  const p = createPilot({ still: true });
  const idle = run(p, 3).pose.z;
  assert.ok(idle >= 4.8, `idle at ${idle.toFixed(2)} m`);
  // The approach is slow: a quarter second in, it has barely moved.
  const early = run(p, 0.25, { spraying: true }).pose.z;
  assert.ok(idle - early < 0.15, `moved ${(idle - early).toFixed(2)} m in 0.25 s`);
  const close = run(p, 4, { spraying: true }).pose.z;
  assert.ok(idle - close > 1.0, `only ${(idle - close).toFixed(2)} m closer`);
  // It backs off again once the jet stops.
  const back = run(p, 5).pose.z;
  assert.ok(Math.abs(back - idle) < 0.1, `rests at ${back.toFixed(2)} m`);
});

import { aimDir, deadZone } from '../drone/zd1000/wash/layout.js';

test('aimDir points the nozzle at the wall point inside the cone', () => {
  const d = aimDir([10, 10, 4], [11, 9, 0], 0.7);
  assert.ok(near(Math.hypot(...d), 1, 1e-9));
  // The ray from the nozzle meets the wall at the point.
  const t = -4 / d[2];
  assert.ok(near(10 + d[0] * t, 11, 1e-9) && near(10 + d[1] * t, 9, 1e-9));
});

test('aimDir clamps a far point to the cone edge', () => {
  const d = aimDir([10, 10, 4], [40, 10, 0], 0.7);
  assert.ok(near(Math.acos(-d[2]), 0.7, 1e-9));
  assert.ok(d[0] > 0 && near(d[1], 0, 1e-9));
  assert.deepEqual(aimDir([10, 10, 4], [10, 10, 0], 0.7), [0, 0, -1]);
});

test('deadZone keeps the frame still until the drone nears its edge', () => {
  assert.equal(deadZone(5, 6, 2), 5);
  assert.equal(deadZone(5, 8, 2), 6);
  assert.equal(deadZone(5, 1, 2), 3);
});

import { heavyStep } from '../drone/zd1000/wash/layout.js';

test('heavyStep lags a jump, overshoots a little, then settles on the goal', () => {
  const s = { x: 0, y: 0, vx: 0, vy: 0 };
  heavyStep(s, [2, 0], 1 / 60);
  assert.ok(s.x < 0.1, 'it lags at the start');
  let peak = 0;
  for (let i = 0; i < 240; i++) { heavyStep(s, [2, 0], 1 / 60); peak = Math.max(peak, s.x); }
  assert.ok(peak > 2.02 && peak < 2.3, `overshoot ${peak.toFixed(3)}`);
  assert.ok(near(s.x, 2, 0.01) && near(s.y, 0, 1e-9));
});

test('heavyStep caps the swing speed', () => {
  const s = { x: 0, y: 0, vx: 0, vy: 0 };
  let top = 0;
  for (let i = 0; i < 120; i++) { heavyStep(s, [100, 0], 1 / 60); top = Math.max(top, Math.hypot(s.vx, s.vy)); }
  assert.ok(top <= 14 + 1e-9, `top ${top}`);
});
