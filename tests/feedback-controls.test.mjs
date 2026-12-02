import test from 'node:test';
import assert from 'node:assert/strict';
import { blankControls, upgradeControls, validateControls } from '../accesslab/control-schema.js';
import { toYAML } from '../accesslab/yaml.js';
import { inspectBar } from '../shared/control-inspect.js';
import {
  collapseCleanEdits,
  controlBucket,
  controlRowState,
  countControlEdits,
  diffLiveInspect,
  slugifyOptionValue,
} from '../accesslab/panels/feedback-controls.js';

test('schema 3 adds empty control observations and sparse edits', () => {
  const upgraded = upgradeControls(undefined);
  assert.deepEqual(upgraded, blankControls());
  upgraded.edits.panel.helpQuip = '';
  assert.equal(upgraded.edits.panel.helpQuip, '');
  const errors = [];
  validateControls('test', upgraded, (id, message) => errors.push(`${id}: ${message}`));
  assert.deepEqual(errors, []);
});

test('control validation rejects bad rows and accepts complete replacements', () => {
  const controls = blankControls();
  controls.edits.index = [{ kind: 'gesture', id: 'orbit', location: 'canvas', label: 'Orbit' }];
  controls.edits.panel.entries = [{ input: 'drag', label: 'Orbit' }];
  const errors = [];
  validateControls('test', controls, (id, message) => errors.push(message));
  assert.deepEqual(errors, []);
  controls.edits.index[0].kind = 'unknown';
  validateControls('test', controls, (id, message) => errors.push(message));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /kind/);
});

test('deletion markers survive validation and YAML export', () => {
  const controls = blankControls();
  controls.edits.index = [{ kind: 'setting', id: 'motion', location: 'settings', label: 'Motion', delete: true }];
  controls.edits.panel.entries = [{ input: 'drag', label: 'Orbit', delete: true }];
  const errors = [];
  validateControls('test', controls, (id, message) => errors.push(message));
  assert.deepEqual(errors, []);
  assert.equal(toYAML({ controls }).match(/delete: true/g)?.length, 2);
  controls.edits.index[0].delete = 'yes';
  validateControls('test', controls, (id, message) => errors.push(message));
  assert.match(errors[0], /deletion marker/);
});

test('YAML prunes empty observations but preserves an empty helper edit', () => {
  const text = toYAML({ feedback: { summary: '', controls: blankControls() } });
  assert.doesNotMatch(text, /summary|index|panel|edits/);
  const edited = toYAML({ feedback: { controls: { edits: { panel: { helpQuip: '', entries: [] } } } } });
  assert.match(edited, /helpQuip: ""/);
  assert.match(edited, /entries: \[\]/);
});

test('Signal inspection serializes computed labels, options, system rows and help fallback', () => {
  const spec = {
    choice: { label: 'Mode', options: [{ value: 'a', label: 'A', key: '1' }, { value: 'b', label: 'B' }] },
    actions: [{ verb: 'star', label: '<svg></svg><span>Sun</span>', key: 'S', onPress() {} }],
    slider: { label: 'Zoom' },
    settings: [{ type: 'choice', id: 'motion', label: 'Motion', group: 'Picture', value: 'calm', options: [{ value: 'calm', label: 'Calm' }] }],
    quality: true,
    reset() {},
    keys: [['drag', 'Turn']],
  };
  const result = inspectBar(spec, verb => verb === 'star' ? '<svg></svg><span>Vega</span>' : undefined, 'Choose a star.', true);
  const star = result.index.find(x => x.id === 'star');
  assert.equal(star.label, 'Star');
  assert.equal(star.value, 'Vega');
  assert.equal(result.index.find(x => x.id === 'motion').options[0].label, 'Calm');
  assert.ok(result.index.some(x => x.id === 'sound'));
  assert.ok(result.index.some(x => x.id === 'quality'));
  assert.deepEqual(result.panel.entries, [
    { input: 'drag', label: 'Turn' },
    { input: 'S', label: 'sun' },
    { input: '1', label: 'a' },
  ]);
  assert.equal(result.panel.helpQuip, 'Choose a star.');
  assert.doesNotThrow(() => JSON.stringify(result));
});

test('control buckets group settings-sheet system rows with settings and chrome with system', () => {
  assert.equal(controlBucket({ location: 'bar', id: 'mode' }), 'bar');
  assert.equal(controlBucket({ location: 'canvas', id: 'orbit' }), 'bar');
  assert.equal(controlBucket({ location: 'settings', id: 'motion' }), 'settings');
  assert.equal(controlBucket({ location: 'system', id: 'quality' }), 'settings');
  assert.equal(controlBucket({ location: 'system', id: 'reset' }), 'settings');
  assert.equal(controlBucket({ location: 'system', id: 'sound' }), 'system');
  assert.equal(controlBucket({ location: 'system', id: 'how-to' }), 'system');
});

test('control diffing tracks edits, collapses clean clones back to null, and checks live drift', () => {
  const rec = { controls: blankControls() };
  const baseRow = { kind: 'action', id: 'pulse', location: 'bar', label: 'Pulse', key: 'P' };
  const baseEntry = { input: 'P', label: 'pulse' };
  rec.controls.observed = { source: 'signal', captured: '2026-12-01', index: [baseRow], panel: { helpQuip: 'Tap.', entries: [baseEntry] } };
  rec.controls.edits.index = [structuredClone(baseRow)];
  rec.controls.edits.index[0].label = 'Glow';
  assert.equal(controlRowState(baseRow, rec.controls.edits.index[0]), 'edited');
  assert.equal(countControlEdits(rec), 1);

  rec.controls.edits.index[0].label = 'Pulse';
  collapseCleanEdits(rec);
  assert.equal(rec.controls.edits.index, null);
  assert.equal(countControlEdits(rec), 0);

  assert.equal(diffLiveInspect(rec.controls.observed, { index: [baseRow], panel: { helpQuip: 'Tap.', entries: [baseEntry] } }), false);
  assert.equal(diffLiveInspect(rec.controls.observed, { index: [{ ...baseRow, label: 'Spark' }], panel: { helpQuip: 'Tap.', entries: [baseEntry] } }), true);
  assert.equal(slugifyOptionValue('Deep Blue 2'), 'deep-blue-2');
});
