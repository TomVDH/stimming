import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { AXIS, R, SUN } from '../gasgiant/src/world.ts';

const { outputFiles } = await build({
  entryPoints: ['gasgiant/src/orbit.ts'], bundle: true, write: false, format: 'esm',
});
const { approachView } = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

test('the opening frames the outer ring from the night side and keeps the probe in shot', () => {
  for (const aspect of [375/812, 812/375, 1280/800]) {
    const tx = Math.max(0.466, 0.554 * aspect);
    const tan = [tx, tx / aspect];
    const { cam, fwd, right, up } = approachView(0, tan, 0, 0, 0).exterior;
    assert.ok(dot(fwd, SUN) > 0.7);
    for (let i = 0; i < 180; i++) {
      const a = i * Math.PI / 90, r = 2.445 * R;
      const ray = [r*Math.cos(a) - cam[0], r*Math.sin(a)*AXIS[2] - R - cam[1], -r*Math.sin(a)*AXIS[1] - cam[2]];
      for (const axis of [right, up]) {
        assert.ok(Math.abs(dot(ray, axis)) < dot(ray, fwd) * dot(axis, axis));
      }
    }
    for (let i = 0; i < 100; i++) {
      const { exterior } = approachView(i/100, tan, 0, 0, 0);
      if (!exterior) break;
      const [x, y, distance] = exterior.probe;
      assert.ok(Math.abs(x) < 1 && Math.abs(y) < 1 && distance > 0);
    }
  }
});
