import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voiceFor } from '../../../emmerich/src/ui/voicemap.js';
import * as voices from '../../../emmerich/src/ui/voices.js';

test('each loud sim event has a voice that exists', () => {
  for (const e of [{ type: 'blast', a: 60 }, { type: 'rod.impact', a: 30 }, { type: 'shell.whistle', a: 1.5 }, { type: 'meteor.spotted', a: 100, tier: 'medium' }, { type: 'rod.streak', a: 0.7 },
    { type: 'jet.enter', a: 12 }, { type: 'tsunami.drawback', a: 1 }, { type: 'tsunami.surge', a: 1 }, { type: 'cow.thrown', a: 20 }, { type: 'church.collapsed', a: 4 }]) {
    const v = voiceFor(e);
    assert.equal(typeof voices[v[0]], 'function', e.type);
    assert.ok(v[2] > 0 && v[3] > 0 && v[3] <= 1, e.type);
  }
});

test('quiet events stay quiet', () => {
  for (const type of ['shell.fired', 'house.damaged', 'jet.exit', 'tsunami.over']) assert.equal(voiceFor({ type, a: 1 }), null, type);
});

test('a slower village stretches the fall, so the roar still ends on the hit', () => {
  const e = { type: 'meteor.spotted', a: 100, tier: 'medium' };
  assert.equal(voiceFor(e, 0.25)[1].seconds, 4 * voiceFor(e, 1)[1].seconds);
});
