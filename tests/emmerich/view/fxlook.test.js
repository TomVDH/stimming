import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fxLook, LOOK_DEFAULTS, LOOK_GROUPS, setLook, lookValues, lookDiff, DRAMATIC_FLASH, FIRE_LIGHT, ENVELOPES, envAt } from '../../../emmerich/src/view/fxlook.js';

const envelopeDefaults = (id) => ENVELOPES[id].map((k) => LOOK_DEFAULTS[k]);

test('look defaults are the old constants', () => {
  assert.equal(LOOK_DEFAULTS.blastIntensity, 18);
  assert.equal(LOOK_DEFAULTS.ringWidth, 0.78);
  assert.equal(LOOK_DEFAULTS.meteorIntensity, 1.6e5);
  assert.equal(LOOK_DEFAULTS.bloomThreshold, 0.9);
  // Every new effect is off by default.
  for (const k of ['flare', 'ghosts', 'flareWarmth', 'fireFollow', 'fireFlicker', 'groundGlow', 'fireLights']) assert.equal(LOOK_DEFAULTS[k], 0, k);
});

test('every field has one group, and numbers carry a range', () => {
  const keys = LOOK_GROUPS.flatMap((g) => g.fields.map(([k]) => k));
  assert.equal(new Set(keys).size, keys.length);
  for (const g of LOOK_GROUPS) for (const [k, , v, min, max, step] of g.fields) {
    if (typeof v === 'string') assert.match(v, /^#[0-9A-F]{6}$/, k);
    else assert.ok(min <= v && v <= max && step > 0, k);
  }
});

test('setLook and lookDiff report only changed fields', () => {
  assert.deepEqual(lookDiff(), {});
  setLook('flare', 0.5);
  setLook('ringColour', '#112233');
  assert.deepEqual(lookDiff(), { flare: 0.5, ringColour: '#112233' });
  assert.equal(fxLook.flare.value, 0.5);
  setLook('flare', 0);
  setLook('ringColour', LOOK_DEFAULTS.ringColour);
  assert.deepEqual(lookDiff(), {});
  assert.equal(lookValues().ringColour, LOOK_DEFAULTS.ringColour);
  assert.throws(() => setLook('nope', 1));
});

test('presets name only rig fields', () => {
  for (const k of [...Object.keys(DRAMATIC_FLASH), ...Object.keys(FIRE_LIGHT)]) assert.ok(k in LOOK_DEFAULTS, k);
});

test('envelopes at their defaults give the old curves exactly', () => {
  for (const t of [0, 0.01, 0.1, 0.35, 1, 2.5, 7]) {
    assert.equal(envAt(t, envelopeDefaults('blastLight'), 1.3), Math.exp(-t / 0.35) + 0.22 * Math.exp(-t / 3) * 1.3);
    assert.equal(envAt(t, envelopeDefaults('wash')), Math.exp(-t / 0.1) + 0.3 * Math.exp(-t / 0.9));
    assert.equal(envAt(t, envelopeDefaults('glow')), Math.exp(-t / 0.25) + 0.3 * Math.exp(-t / 1.5));
    // The flare parts start on the glow's curve.
    assert.equal(envAt(t, envelopeDefaults('streak')), envAt(t, envelopeDefaults('glow')));
    // The fire light gate stays at 1 until it is given a fade.
    assert.equal(envAt(t, envelopeDefaults('fireLight')), 1);
  }
});

test('delay, rise and hold shape the start', () => {
  const E = [0.5, 0.2, 0.3, 1, 0, 1];
  assert.equal(envAt(0.4, E), 0);
  assert.ok(Math.abs(envAt(0.6, E) - 0.5) < 1e-12);
  assert.equal(envAt(0.8, E), 1);
  assert.equal(envAt(0.9, E), 1);
  assert.ok(Math.abs(envAt(2, E) - Math.exp(-1)) < 1e-12);
});

test('every envelope names six rig fields', () => {
  for (const [id, keys] of Object.entries(ENVELOPES)) {
    assert.equal(keys.length, 6, id);
    for (const k of keys) assert.ok(k in LOOK_DEFAULTS, k);
  }
  assert.equal(LOOK_DEFAULTS.hazeStrength, 0);
});
