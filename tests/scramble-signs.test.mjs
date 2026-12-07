// Scramble crossing: signs stand on Ginza's street walls, facing the street.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Surface } from '../scramble/src/city/surface.ts';
import { Blocks } from '../scramble/src/city/pavement.ts';
import { BLADE, findSigns, SCREEN } from '../scramble/src/city/signplace.ts';

const site = JSON.parse(readFileSync(new URL('../scramble/sites/ginza.json', import.meta.url), 'utf8'));
const surface = new Surface();
for (const r of site.roads) {
  const p = [];
  for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i] * site.unit, r[i + 1] * site.unit]);
  surface.add(p, r[0] * site.unit / 2);
}
const view = [Math.SQRT1_2, Math.SQRT1_2];
const signs = findSigns(site, surface, 14, 48, view);
const blocks = new Blocks(site);

test('Ginza gets a few screens and many blade signs', () => {
  const screens = signs.filter(s => s.kind === SCREEN).length, blades = signs.filter(s => s.kind === BLADE).length;
  assert.ok(screens >= 3 && screens <= 6, `screens ${screens}`);
  assert.ok(blades > 30, `blades ${blades}`);
});

test('each sign faces out of its building, towards a road', () => {
  for (const s of signs) {
    assert.ok(Math.abs(Math.hypot(s.nx, s.nz) - 1) < 1e-6);
    assert.ok(!blocks.has(s.x + s.nx * 0.5, s.z + s.nz * 0.5), 'the front is inside a building');
    assert.ok(blocks.has(s.x - s.nx * 0.5, s.z - s.nz * 0.5), 'no wall behind');
    assert.ok(s.y1 > s.y0 && s.y0 >= 3, 'height');
  }
});

test('screens face the Iso eye', () => {
  for (const s of signs.filter(s => s.kind === SCREEN)) assert.ok(s.nx * view[0] + s.nz * view[1] > 0.25);
});
