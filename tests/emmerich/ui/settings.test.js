import { test } from 'node:test';
import assert from 'node:assert/strict';
import defaults from '../../../emmerich/src/config/defaults.json' with { type: 'json' };
import { SETTINGS, GROUPS, byKey, flatten, unflatten, diff, visible, baseOf, resolveTier, bootTable, saveTable, TIER_NAMES } from '../../../emmerich/src/ui/settings.js';
import { TIERS, TIER_IDS } from '../../../emmerich/src/engine/quality.js';

// defaults.json, with the Aqua rows' own defaults for rows it lacks.
const base = baseOf(defaults);
const inSection = (id) => SETTINGS.filter((s) => s.section === id).map((s) => s.key);

test('every setting has a default and every default has a setting', () => {
  const keys = Object.keys(base).sort();
  assert.deepEqual(keys, SETTINGS.map((s) => s.key).sort());
});

test('every default sits inside its range or choice list', () => {
  for (const s of SETTINGS) {
    const v = base[s.key];
    if (s.type === 'range') assert.ok(v >= s.min && v <= s.max, `${s.key} = ${v} outside ${s.min}..${s.max}`);
    else assert.ok(s.options.some(([o]) => o === v), `${s.key} = ${v} not a choice`);
  }
});

test('every setting belongs to a known section in a known group', () => {
  const sections = GROUPS.flatMap((g) => g.sections.map((x) => x.id));
  for (const s of SETTINGS) assert.ok(sections.includes(s.section), `${s.key} in unknown section ${s.section}`);
});

test('every setting reads and applies; no placeholder rows remain', () => {
  for (const s of SETTINGS) {
    assert.equal(typeof s.read, 'function', s.key);
    assert.equal(typeof s.apply, 'function', s.key);
    assert.ok(!('future' in s), `${s.key} is a placeholder`);
  }
});

test('every section holds at least one setting', () => {
  for (const g of GROUPS) for (const sec of g.sections) assert.ok(inSection(sec.id).length > 0, `${g.id}/${sec.id} is empty`);
});

test('camera holds the mode and its lens rows only', () => {
  assert.deepEqual(inSection('camera'), ['camera.mode', 'camera.band', 'camera.bokeh', 'camera.crop', 'camera.cropSize']);
});

test('image holds exposure and the post effects', () => {
  assert.deepEqual(inSection('image').sort(), ['camera.ao', 'camera.bloom', 'camera.edge', 'camera.edgeWidth', 'camera.saturation', 'camera.vignette', 'light.exposure']);
});

test('quality holds every speed trade-off', () => {
  assert.deepEqual(inSection('quality'), ['quality.tier', 'quality.resolution', 'water.resolution', 'effects.rate', 'quality.frameCap', 'quality.unfocused']);
});

test('water spray sits with the other particle knobs', () => {
  assert.equal(byKey['water.spray'].section, 'effects');
});

test('focus band and blur show only in tilt-shift mode', () => {
  for (const key of ['camera.band', 'camera.bokeh']) {
    assert.equal(visible(byKey[key], { ...base, 'camera.mode': 'tiltshift' }), true, key);
    assert.equal(visible(byKey[key], { ...base, 'camera.mode': 'iso' }), false, key);
    assert.equal(visible(byKey[key], { ...base, 'camera.mode': 'default' }), false, key);
  }
});

test('crop shows in iso mode; crop size also needs the square crop', () => {
  const iso = { ...base, 'camera.mode': 'iso' };
  assert.equal(visible(byKey['camera.crop'], iso), true);
  assert.equal(visible(byKey['camera.crop'], { ...base, 'camera.mode': 'tiltshift' }), false);
  assert.equal(visible(byKey['camera.cropSize'], { ...iso, 'camera.crop': 'on' }), true);
  assert.equal(visible(byKey['camera.cropSize'], { ...iso, 'camera.crop': 'off' }), false);
  assert.equal(visible(byKey['camera.cropSize'], { ...base, 'camera.mode': 'default', 'camera.crop': 'on' }), false);
});

test('clarity shows only for glass water', () => {
  assert.equal(visible(byKey['water.clarity'], { ...base, 'water.look': 'glass' }), true);
  assert.equal(visible(byKey['water.clarity'], { ...base, 'water.look': 'classic' }), false);
});

test('a setting with no rule always shows', () => {
  assert.equal(visible(byKey['water.swell'], base), true);
});

test('every show rule names a choice setting and one of its options', () => {
  for (const s of SETTINGS) {
    for (const [k, v] of Object.entries(s.when ?? {})) {
      const p = byKey[k];
      for (const one of [v].flat()) assert.ok(p && p.type === 'choice' && p.options.some(([o]) => o === one), `${s.key} needs ${k} = ${one}`);
    }
  }
});

test('a dependent row follows its parent or another dependent row', () => {
  for (const sec of GROUPS.flatMap((g) => g.sections)) {
    const list = SETTINGS.filter((s) => s.section === sec.id);
    list.forEach((s, i) => {
      // The water mode gates whole sections; only the other rules need a parent nearby.
      const rule = { ...s.when };
      delete rule['water.mode'];
      if (!Object.keys(rule).length) return;
      const prev = list[i - 1];
      assert.ok(prev && (prev.key in rule || Object.keys(prev.when ?? {}).some((k) => k !== 'water.mode')), `${s.key} is far from its parent`);
    });
  }
});

test('labels fit one line beside a slider', () => {
  for (const s of SETTINGS) assert.ok(s.label.length <= 14, `${s.key} label "${s.label}" is too long`);
});

test('JSON round-trips and diff lists only changes', () => {
  assert.deepEqual(unflatten(flatten(defaults)), defaults);
  assert.deepEqual(diff({ ...base, 'camera.bokeh': 6 }, base), { 'camera.bokeh': 6 });
});

test('the tier comes from the address, then the saved pick, then the default', () => {
  assert.equal(base['quality.tier'], 'high');
  assert.equal(resolveTier({ query: 'low', saved: 'xp' }), 'low');
  assert.equal(resolveTier({ query: null, saved: 'xp' }), 'xp');
  assert.equal(resolveTier({ query: 'bogus', saved: 'medium' }), 'medium');
  assert.equal(resolveTier({ query: 'ultra', saved: 'nope' }), 'high');
  assert.equal(resolveTier({}), 'high');
  assert.equal(resolveTier({ query: 'nope', fallback: null }), null);
});

test('the Tier row applies a known tier and keeps the current one for an unknown tier', () => {
  const seen = [];
  const app = { pipeline: { tier: 'medium' }, setTier: (t) => seen.push(t) };
  for (const v of ['xp', 'bogus', 'constructor', null]) byKey['quality.tier'].apply(app, v);
  assert.deepEqual(seen, ['xp', 'medium', 'medium', 'medium']);
});

test('the Tier row lists the engine tiers by short name', () => {
  assert.deepEqual(byKey['quality.tier'].options, TIERS.map((t) => [t.id, t.short]));
  assert.deepEqual(TIER_NAMES, TIER_IDS);
});

test('boot applies the address tier over the saved and default tiers', () => {
  const table = bootTable(base, { 'quality.tier': 'xp', 'camera.bokeh': 6 }, { 'quality.tier': 'low' });
  assert.equal(table['quality.tier'], 'low');
  assert.equal(table['camera.bokeh'], 6);
  assert.equal(bootTable(base, { 'quality.tier': 'xp' })['quality.tier'], 'xp');
  assert.equal(bootTable(base, {})['quality.tier'], 'high');
});

test('a save never stores the address tier', () => {
  const now = { ...base, 'quality.tier': 'low', 'camera.bokeh': 6 };
  const pins = { 'quality.tier': 'low' };
  assert.deepEqual(saveTable(now, base, {}, pins), { 'camera.bokeh': 6 });
  assert.deepEqual(saveTable(now, base, { 'quality.tier': 'xp' }, pins), { 'camera.bokeh': 6, 'quality.tier': 'xp' });
  assert.deepEqual(saveTable(now, base, {}, {}), { 'camera.bokeh': 6, 'quality.tier': 'low' });
});
