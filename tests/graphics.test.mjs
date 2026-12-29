// The Advanced graphics switches: one set for every toy with costly light.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAPHICS, makeGraphics, rowOf } from '../shared/graphics.ts';
import { LEVEL, LIGHTING } from '../shared/diorama/level.ts';

const store = map => ({ getItem: k => map[k] ?? null });
const pageOf = rows => { const all = new Map(rows.map(r => [r.id, { value: r.value, disabled: false, set(v) { this.value = v; } }])); return { all, setting: id => all.get(id) }; };

test('a toy shows only the switches that it has, in the one order', () => {
  const G = makeGraphics({ toy: 'x', base: { rays: true, gi: false }, apply() {}, store: store({}) });
  assert.deepEqual(G.rows.map(r => [r.id, r.label, r.value]), [['gfx-gi', 'Global illumination', false], ['gfx-rays', 'Ray tracing', true]]);
  for (const { label, hint } of Object.values(GRAPHICS)) assert.ok(label.length <= 24 && hint.length <= 100);
});

test('a saved choice wins over the level, and a new level sets them all again', () => {
  const seen = [], G = makeGraphics({ toy: 'x', base: LIGHTING.medium, apply: f => seen.push(f), store: store({ 'stimming.x.gfx-ao': '0' }) }), page = pageOf(G.rows);
  G.mount(page);
  assert.equal(G.now.ao, false);
  G.preset(LIGHTING.high);
  assert.deepEqual(seen.at(-1), { gi: true, ao: true, rays: true, ssr: true });
  assert.equal(page.setting(rowOf('ao')).value, true);
  // Ray tracing takes the place of the screen reflections.
  assert.equal(page.setting(rowOf('ssr')).disabled, true);
  G.rows.find(r => r.id === rowOf('rays')).onToggle(false);
  assert.equal(page.setting(rowOf('ssr')).disabled, false);
  assert.equal(seen.at(-1).rays, false);
});

test('the diorama kit follows the switches, and the level where none is set', () => {
  assert.equal(LEVEL.has('ao'), false);
  LEVEL.set('medium');
  assert.deepEqual(['gi', 'ao', 'rays', 'ssr'].map(k => LEVEL.has(k)), [false, true, false, true]);
  LEVEL.light = { gi: true, ao: false };
  assert.deepEqual(['gi', 'ao', 'rays', 'ssr'].map(k => LEVEL.has(k)), [true, false, false, true]);
  LEVEL.light = null;
  LEVEL.set(null);
});
