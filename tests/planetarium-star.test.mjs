// Planetarium: a far world's star face: the Planck ramp, the rows and the rim.
// Run: node --test tests/planetarium-star.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { balanced, hue, STARS } from '../planetarium/src/world/stars.ts';
import { brightnessTemp, rampColour, rampData, H_MAX, N } from '../planetarium/src/world/star/planck.ts';
import { toneY } from '../planetarium/src/world/star/tone.ts';
import { NR, ROWS, regionsOf } from '../planetarium/src/world/star/rows.ts';
import { CAP, MM, REACH, chromoColour, heightMm, reachTan } from '../planetarium/src/world/star/rim.ts';
import { starAngle } from '../planetarium/src/world/stars.ts';

const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

test('the ramp: h = 1 takes the star\'s own colour', () => {
  for (const s of Object.values(STARS)) {
    near(brightnessTemp(1, s.tK), s.tK, s.tK * 0.002);
    const a = rampColour(1, s.tK), b = hue(s.tK), y = lum(b);
    for (let i = 0; i < 3; i++) near(a[i], b[i] / y, 0.01);
  }
});

test('the ramp: the temperature gives h times the light', () => {
  for (const h of [0.15, 0.5, 2]) {
    const t = brightnessTemp(h, 5850);
    near(lum(balanced(t)) / lum(balanced(5850)), h, h * 0.01);
  }
});

test('the ramp: darker is cooler and redder, brighter is bluer', () => {
  const limb = rampColour(0.4, 5850), spot = rampColour(0.15, 5850), core = rampColour(1, 5850);
  assert.ok(brightnessTemp(0.4, 5850) < 5000 && brightnessTemp(0.4, 5850) > 4000);
  assert.ok(limb[2] < core[2] && spot[2] < limb[2], `${limb} ${spot}`);
  assert.ok(rampColour(1.5, 5850)[0] < core[0]);
});

test('the ramp data: a colour row of luminance 1, then a tone row', () => {
  const d = rampData(9270);
  assert.equal(d.length, N * 2 * 4);
  for (let i = 1; i < N; i++) near(lum([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]), 1, 1e-6);
  assert.equal(H_MAX, 4);
  near(d[N * 4], 0, 1e-9);
  near(d[(2 * N - 1) * 4], 1, 1e-9);
});

test('the tone: Star Chart\'s Sun ramp, dark to white, rising', () => {
  near(toneY(0), 0, 1e-9);
  near(toneY(1), 1, 1e-9);
  for (let x = 0.01; x <= 1; x += 0.01) assert.ok(toneY(x) >= toneY(x - 0.01) - 1e-9, `${x}`);
  assert.ok(toneY(0.58) < 0.3 && toneY(0.96) > 0.85);
});

test('rows: every star has one; KELT-9 is smooth with no spots', () => {
  for (const id of Object.keys(STARS)) assert.ok(ROWS[id], id);
  assert.equal(ROWS.kelt9.cells, 0);
  assert.equal(ROWS.kelt9.spots, 0);
  assert.ok(ROWS.kelt9.day < 2);
});

test('regions: in the belts 5 to 35 degrees, axes on the surface, no more than NR', () => {
  for (const id of Object.keys(STARS)) {
    const rs = regionsOf(id, ROWS[id]);
    assert.ok(rs.length <= NR);
    for (const g of rs) {
      const lat = Math.asin(g.c[1]) * 180 / Math.PI;
      assert.ok(Math.abs(lat) >= 5 - 1e-9 && Math.abs(lat) <= 35 + 1e-9, `${id} ${lat}`);
      near(g.c[0] * g.e[0] + g.c[1] * g.e[1] + g.c[2] * g.e[2], 0, 1e-9);
      near(Math.hypot(...g.e), 1, 1e-9);
    }
  }
  assert.deepEqual(regionsOf('tres2', ROWS.tres2), regionsOf('tres2', ROWS.tres2));
});

test('the rim: the limb is height 0; the billboard reaches the corona\'s end', () => {
  // TrES-2 from TrES-2b, 0.03568 AU out.
  const s = STARS.tres2, sinA = Math.sin(starAngle(s, 0.03568));
  near(heightMm(Math.asin(sinA), sinA, s.rSun), 0, 1e-6);
  const reach = Math.atan(reachTan(sinA, s.rSun));
  near(heightMm(reach, sinA, s.rSun), REACH, 1e-6);
  assert.ok(reach > Math.asin(sinA));
  // A star wider than the reach allows stops at the cap.
  near(reachTan(0.9, 1), Math.tan(CAP), 1e-9);
  assert.equal(MM, 696);
});

test('the chromosphere: H-alpha pink-red, its luminance 1', () => {
  const c = chromoColour();
  near(lum(c), 1, 1e-9);
  assert.ok(c[0] > c[2] && c[2] > c[1] && c[1] >= 0, `${c}`);
});

test('rows: the cool weight is Star Chart\'s; KELT-9 has no chromosphere', () => {
  assert.equal(ROWS.tres2.coolW, 1.15);
  assert.equal(ROWS.kelt9.disk2[1], 0);
  for (const id of Object.keys(STARS)) assert.ok(ROWS[id].disk[2] > 0, id);
});
