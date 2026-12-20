import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Vector3 } from 'three';
import { BALCONY } from '../shared/megacity/near/balcony.js';
import { patchTower } from '../sonder/sheet-patch.js';

const url = new URL('../shared/megacity/vancouver.js', import.meta.url), dir = mkdtempSync(join(tmpdir(), 'balcony-'));
const src = patchTower(readFileSync(url, 'utf8')).replace(/from '([^']+)'/g, (_, p) => `from '${p.startsWith('.') ? new URL(p, url).href : import.meta.resolve(p)}'`);
writeFileSync(join(dir, 'tower.mjs'), src);
const { balconyDecor } = await import(pathToFileURL(join(dir, 'tower.mjs')).href);
rmSync(dir, { recursive: true });

// The builder's leaf ball warns about its index on each call.
console.warn = () => {};
const draw = (show, version, seed) => balconyDecor(o => o, [{ at: new Vector3(), normal: new Vector3(0, 0, 1), width: 3.2, face: -1, floor: 0, col0: 0, cols: 1, mid: 0, pitch: 1.5, show, version }], seed);

test('every balcony piece stays on the balcony, in its own width, and inside its vertex budget', () => {
  const faults = [], all = [];
  for (const [name, { size, kinds }] of Object.entries(BALCONY)) kinds.forEach((label, v) => {
    let most = 0;
    for (let seed = 1; seed <= 12; seed++) for (const m of draw(name, v, seed)) {
      if (m.name !== 'decor' && m.name !== 'bulbs') continue;
      const p = m.geometry.attributes.position;
      if (m.name === 'decor') most = Math.max(most, p.count);
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
        if (!(x >= -size[0] - 0.04 && x <= size[1] + 0.04 && y >= -0.02 && y <= 2.8 && z >= -0.74 && z <= 0.86)) { faults.push(`${name} ${v} ${label}: ${[x, y, z].map(q => q.toFixed(2))}`); break; }
      }
      const n = m.geometry.attributes.normal.array;
      if (n.some(Number.isNaN)) faults.push(`${name} ${v} ${label}: a normal is not a number`);
    }
    all.push([label, most]);
    if (most > 6000) faults.push(`${name} ${v} ${label}: ${most} vertices`);
  });
  if (process.env.SIZES) console.log(all.sort((a, b) => b[1] - a[1]).map(a => a.join(' ')).join('\n'), '\nmean', all.reduce((s, a) => s + a[1], 0) / all.length);
  assert.deepEqual([...new Set(faults)], []);
});
