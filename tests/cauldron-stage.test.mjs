// Soup cauldron, three.js build: the stage maths match today's toy.
// Run: node --test tests/cauldron-stage.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { fitCamera, soupR, legEnds, POT } from '../cauldron/src/scene/stage.ts';

const near = (a, b, e = 1e-2) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

// The numbers come from today's fit(), run in node on 2026-11-29.
test('fit matches today', () => {
  for (const [w, h, f, x, y] of [[1280, 720, 2494.402, 640, 412.165], [390, 844, 1391.509, 195, 459.73],
    [1920, 1080, 3741.603, 960, 618.247], [800, 800, 2501.419, 400, 442.782]]) {
    const c = fitCamera(w, h);
    near(c.focal, f); near(c.ppx, x); near(c.ppy, y);
  }
});

test('soup radius at rest', () => near(soupR(0), 1.104 * Math.sqrt(1 - (0.48 / 1.131) ** 2), 1e-9));

test('legs reach the ground', () => near(legEnds(1).b[1], POT.GROUND + 0.04, 1e-9));
