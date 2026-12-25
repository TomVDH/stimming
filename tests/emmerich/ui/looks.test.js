import { test } from 'node:test';
import assert from 'node:assert/strict';
import defaults from '../../../emmerich/src/config/defaults.json' with { type: 'json' };
import { byKey, flatten } from '../../../emmerich/src/ui/settings.js';
import { LOOKS, LOOK_KEYS, lookOf, lookValues } from '../../../emmerich/src/ui/looks.js';

test('every look sets every look key inside its range', () => {
  for (const l of LOOKS) for (const k of LOOK_KEYS) {
    const s = byKey[k], v = l.values[k];
    if (s.type === 'range') assert.ok(v >= s.min && v <= s.max, `${l.id} ${k} = ${v}`);
    else assert.ok(s.options.some(([o]) => o === v), `${l.id} ${k} = ${v}`);
  }
});

test('the village opens on the first look', () => {
  const base = flatten(defaults);
  assert.equal(lookOf(base), LOOKS[0].id);
  for (const k of LOOK_KEYS) assert.equal(base[k], LOOKS[0].values[k], k);
});

test('the hour slider keeps the look; another knob leaves it', () => {
  const v = { ...lookValues('golden') };
  assert.equal(lookOf({ ...v, 'light.hour': 6 }), 'golden');
  assert.equal(lookOf({ ...v, 'light.sun': 0.01 }), '');
});

test("Last light keeps Tom's tuned values", () => {
  assert.deepEqual({ ...lookValues('last-light') }, {
    'light.hour': 17.9, 'light.sun': 1.42, 'light.fill': 0, 'light.cloudShadows': 2.42, 'light.shadowDepth': 0.8, 'light.shadowColour': 'neutral',
    'light.exposure': 1, 'camera.saturation': 1.3, 'camera.bloom': 0.35, 'camera.vignette': 0.2, 'night.lampLight': 0.25,
  });
});
