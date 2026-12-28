import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS, SECTIONS, FOOTER, allItems, kindOf, whenIds } from '../../../emmerich/src/view/aqua/panel-schema.js';

const items = [...allItems(), { item: FOOTER, section: 'footer', sub: null }];
const where = ({ section, sub }) => (sub ? `${section} / ${sub}` : section);
const hinted = (h) => typeof h === 'string' && h.trim().length > 0 && h !== 'null';

test('the Aqua panel has its sections in order, each on a tab', () => {
  assert.deepEqual(SECTIONS.map((s) => `${s.tab}: ${s.title}`), ['view: Scene', 'view: Image',
    'sky: Now', 'sky: Rotation', 'sky: Sea state', 'sky: Wind', 'sky: Rain and snow', 'sky: Fog', 'sky: Sky and sun',
    'water: Waves', 'water: Foam and spray', 'water: Water', 'water: Caustics', 'water: Edge', 'water: Impacts', 'water: Live GPU sea',
    'actors: MV Tallybot', 'actors: Akula', 'actors: Life', 'actors: Triggers', 'actors: KS Vlootzak', 'sound: Sound']);
  assert.deepEqual(TABS.map(([id]) => id), ['view', 'sky', 'water', 'actors', 'sound']);
});

test('every when rule reads a real control', () => {
  const ids = new Set();
  for (const { item } of items) for (const x of [item, ...(item.buttons ?? [])]) if (x.id) ids.add(x.id);
  const bad = [];
  for (const { item } of items) {
    for (const x of [item, ...(item.buttons ?? [])]) for (const id of whenIds(x.when)) if (!ids.has(id)) bad.push(`${x.id}: ${id}`);
  }
  assert.deepEqual(bad, []);
});

test('every control and button has a plain hint', () => {
  const missing = [];
  for (const it of items) {
    const { item } = it;
    const kind = kindOf(item);
    if (kind === 'buttons') {
      for (const b of item.buttons) if (!hinted(b.hint)) missing.push(`${where(it)}: ${b.id ?? b.label}`);
    } else if (kind === 'note') {
      // A note with an id is a live readout, so it explains itself in a hint.
      if (item.id && !hinted(item.hint)) missing.push(`${where(it)}: ${item.id}`);
    } else {
      if (!hinted(item.hint)) missing.push(`${where(it)}: ${item.id}`);
      if (item.button && !hinted(item.button.hint)) missing.push(`${where(it)}: ${item.button.id}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('ids are unique across the panel', () => {
  const ids = [];
  for (const { item } of items) {
    if (item.id) ids.push(item.id);
    if (item.button?.id) ids.push(item.button.id);
    for (const b of item.buttons ?? []) if (b.id) ids.push(b.id);
  }
  const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(twice, []);
  assert.ok(ids.length > 80, `only ${ids.length} ids`);
});

test('ranges hold their value, selects hold theirs', () => {
  for (const it of items) {
    const { item } = it;
    const kind = kindOf(item);
    if (kind === 'range') {
      assert.ok(item.min < item.max, `${item.id}: min below max`);
      assert.ok(item.step > 0, `${item.id}: step above 0`);
      assert.ok(item.value >= item.min && item.value <= item.max, `${item.id}: value in range`);
    }
    if (kind === 'select') {
      assert.ok(item.options.some(([v]) => v === item.value), `${item.id}: value is an option`);
      assert.equal(new Set(item.options.map(([v]) => v)).size, item.options.length, `${item.id}: options unique`);
    }
  }
});

test('mode-only controls name a real mode', () => {
  for (const { item } of items) {
    for (const x of [item, ...(item.buttons ?? [])]) if (x.only) assert.ok(['open', 'slice', 'toy'].includes(x.only), x.id ?? x.label);
  }
});
