// Planetarium: the far worlds' stars, star colours and heat.
// Run: node --test tests/planetarium-far.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { STARS, balanced, blackbody, hue, starAngle } from '../planetarium/src/world/stars.ts';
import { hotTemp, penumbra, tempAt, thermalData } from '../planetarium/src/world/farmath.ts';

const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const DEG = Math.PI / 180;

test('balanced: the Sun is white; cooler is redder, hotter is bluer', () => {
  for (const c of balanced(5772)) near(c, 1, 1e-12);
  const red = hue(2400), blue = hue(9270);
  assert.ok(red[0] === 1 && red[1] < 0.5 && red[2] < 0.1, `${red}`);
  assert.ok(blue[2] === 1 && blue[0] < 0.6, `${blue}`);
});

test('blackbody: visible light rises steeply with temperature', () => {
  const y = t => blackbody(t)[1];
  assert.ok(y(5000) / y(2500) > 16);
});

test("starAngle: KELT-9 spans about 39 degrees from KELT-9b; the Sun about 0.53 from Earth", () => {
  near(2 * starAngle(STARS.kelt9, 0.03368) / DEG, 39, 0.5);
  near(2 * starAngle({ id: 'sun', name: 'Sun', tK: 5772, rSun: 1 }, 1) / DEG, 0.533, 0.002);
});

test("hotTemp: the disc's mean of the day side matches the given mean", () => {
  const hot = hotTemp(4600, 2400);
  // Integrate T⁴ μ over the day side, over the integral of μ.
  let num = 0, den = 0;
  for (let i = 0; i < 2000; i++) {
    const mu = (i + 0.5) / 2000;
    num += tempAt(mu, hot, 2400) ** 4 * mu; den += mu;
  }
  near((num / den) ** 0.25, 4600, 1);
  near(tempAt(0, hot, 2400), 2400, 1e-9);
  near(tempAt(-0.5, hot, 2400), 2400, 1e-9);
});

test('penumbra: smooth, zero below the band, the cosine above it', () => {
  const s = Math.sin(19.5 * DEG);
  assert.equal(penumbra(-s - 0.01, s), 0);
  assert.equal(penumbra(0.8, s), 0.8);
  near(penumbra(s, s), s, 1e-12);
  near(penumbra(0, s), s / 4, 1e-12);
  // The slope is continuous at the band's top edge.
  near((penumbra(s + 1e-6, s) - penumbra(s - 1e-6, s)) / 2e-6, 1, 1e-5);
});

test('thermalData: rows rise with temperature; alpha is 1', () => {
  const d = thermalData(1000, 6000, 64);
  assert.equal(d.length, 256);
  for (let i = 1; i < 64; i++) assert.ok(d[i * 4] > d[(i - 1) * 4]);
  assert.equal(d[3], 1);
});
