// Planetarium: the catalog kit's card numbers and the orbit mark's scale.
// Run: node --test tests/planetarium-card.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtRatio, compareLayout, MARK, span, elapsed } from '../shared/catalog/format.ts';
import { orbitRadius, PLANET_AU } from '../planetarium/src/ui/orbit.ts';
import { FACTS, CARD_ROWS } from '../planetarium/src/facts.ts';

const YEAR = 365.25 * 86400;

test('fmtRatio: two figures under 10, whole numbers past it', () => {
  assert.equal(fmtRatio(FACTS.saturn.compare), '9.4');
  assert.equal(fmtRatio(FACTS.moon.compare), '0.27');
  assert.equal(fmtRatio(109.2), '109');
  assert.equal(fmtRatio(2.5e6), '2.5 × 10⁶');
});

test('compareLayout: Saturn overflows, so it shows an arc in the full width', () => {
  const m = compareLayout(FACTS.saturn.compare);
  assert.equal(m.obj.arc, true);
  assert.equal(m.width, MARK.W);
  assert.equal(m.ref.r, MARK.SMALL);
});

test('compareLayout: the Moon fits beside a whole Earth disc', () => {
  const m = compareLayout(FACTS.moon.compare);
  assert.equal(m.obj.arc, false);
  assert.equal(m.ref.r, MARK.BIG);
  assert.ok(m.obj.r > 6 && m.obj.r < 7);
  assert.ok(m.obj.x > m.ref.x + m.ref.r);
});

test('span and elapsed say million and billion years in words', () => {
  assert.equal(span(30), '30 seconds');
  assert.equal(span(86400 * 3), '3 days');
  assert.equal(span(4.5e6 * YEAR), '4.5 million years');
  assert.equal(span(13.8e9 * YEAR), '13.8 billion years');
  assert.equal(elapsed(3725), '1 h 02 min');
  assert.equal(elapsed(2e6 * YEAR), '2 million years');
});

test('orbitRadius: Mercury innermost, Neptune outermost, log scale between', () => {
  const r = PLANET_AU.map(a => orbitRadius(a));
  assert.equal(r[0], 7);
  assert.equal(r[r.length - 1], 44);
  for (let i = 1; i < r.length; i++) assert.ok(r[i] > r[i - 1]);
  // On a log scale the gaps shrink outward past Jupiter.
  assert.ok(r[5] - r[4] < r[4] - r[3]);
});

test('every world in the tray has a fact with the card rows', () => {
  for (const id of ['earth', 'saturn', 'moon']) {
    const rows = new Map(FACTS[id].rows);
    for (const k of CARD_ROWS) assert.ok(rows.get(k), `${id} lacks ${k}`);
    assert.match(FACTS[id].wiki, /^https:\/\/en\.wikipedia\.org\/wiki\//);
  }
  assert.equal(FACTS.earth.compare, null);
});
