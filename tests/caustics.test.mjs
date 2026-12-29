// Shared caustics: the ray maths that the shader and the figure follow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAUSTICS_FX, csEta, csFocus, csRay } from '../shared/caustics-fx.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

test('red bends least and blue most; no dispersion gives one index', () => {
  const [r, g, b] = csEta(CAUSTICS_FX.defaults);
  assert.ok(r > g && g > b);
  near(g, 0.75);
  const same = csEta({ ior: 1.5, disp: 0 });
  assert.equal(new Set(same).size, 1);
  assert.ok(csEta({ ior: 1, disp: 0.1 })[0] <= 1, 'an index over 1 would throw the light back');
});

test('a ray through flat water follows Snell\u2019s law', () => {
  const light = unit([0.6, 1, -0.3]), r = csRay(light, [0, 0], 0.75);
  near(Math.hypot(...r), 1);
  assert.ok(r[1] < 0, 'it goes down');
  near(Math.hypot(r[0], r[2]), 0.75 * Math.hypot(light[0], light[2]));
});

test('an index of 1 does not bend the light, whatever the slope', () => {
  const light = unit([0.2, 1, 0.4]);
  csRay(light, [0.5, -0.3], 1).forEach((x, i) => near(x, -light[i]));
});

test('rays from both sides of a crest meet at the focus', () => {
  // A crest's left side slopes up along x.
  const slope = 0.04, len = 0.8, eta = 0.75, x = -len / 200;
  const s = -slope * Math.sin(2 * Math.PI * x / len), r = csRay([0, 1, 0], [s, 0], eta);
  assert.ok(r[0] > 0, 'the ray turns toward the crest');
  near(-x / (r[0] / -r[1]), csFocus(slope, len, eta), csFocus(slope, len, eta) * 0.01);
});
