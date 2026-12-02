import test from 'node:test';
import assert from 'node:assert/strict';
import { barCore } from '../shared/signal-core.js';

function harness(spec, initial = {}) {
  const storage = new Map(Object.entries(initial));
  const events = new Map();
  const listen = (name, fn) => events.set(name, [...(events.get(name) || []), fn]);
  const element = () => ({ classList: { add() {} }, append() {}, before() {}, addEventListener: listen });
  globalThis.document = { documentElement: element(), createElement: element, addEventListener: listen };
  globalThis.addEventListener = listen;
  globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) };
  const { ui } = barCore(element(), spec, { id: 'test' });
  const event = (name, properties = {}) => {
    const e = { key: '', target: { closest: () => null }, preventDefault() { this.defaultPrevented = true; }, ...properties };
    for (const fn of events.get(name) || []) fn(e);
    return e;
  };
  return { ui, storage, event };
}

test('stored choices and toggles restore without firing callbacks', () => {
  const calls = [];
  const { ui, storage } = harness({ settings: [
    { type: 'choice', id: 'mode', label: 'Mode', value: 'a', persist: true, options: [{ value: 'a' }, { value: 'b' }], onPick: v => calls.push(v) },
    { type: 'toggle', id: 'light', label: 'Light', value: false, persist: true, onToggle: v => calls.push(v) },
  ] }, { 'stimming.test.mode': 'b', 'stimming.test.light': '1' });
  assert.equal(ui.setting('mode').value, 'b');
  assert.equal(ui.setting('light').value, true);
  assert.deepEqual(calls, []);
  ui.setting('mode').set('invalid', true);
  assert.equal(ui.setting('mode').value, 'b');
  ui.setting('mode').set('a', true);
  ui.setting('light').set(false, true);
  assert.deepEqual(calls, ['a', false]);
  assert.equal(storage.get('stimming.test.light'), '0');
  assert.equal(ui.setting('absent'), null);
});

test('held actions release when disabled and ignore repeat keydown', () => {
  const calls = [];
  const { ui, event } = harness({ actions: [{ verb: 'hold', key: 'space', hold: true, onDown: () => calls.push('down'), onUp: () => calls.push('up') }] });
  const handle = ui.action('hold');
  event('keydown', { key: ' ', repeat: true });
  assert.deepEqual(calls, []);
  event('keydown', { key: ' ' });
  assert.equal(handle.held, true);
  handle.disabled = true;
  assert.equal(handle.held, false);
  event('keyup', { key: ' ' });
  assert.deepEqual(calls, ['down', 'up']);
  handle.label = 'Again'; handle.pressed = true; handle.hidden = true;
  assert.equal(handle.label, 'Again');
  assert.equal(handle.pressed, true);
  assert.equal(handle.hidden, true);
});

test('choice shortcuts respect disabled controls and typing fields', () => {
  const calls = [];
  const { ui, event } = harness({ choice: { label: 'Mode', options: [{ value: 'a' }, { value: 'b', key: 'b' }], onPick: v => calls.push(v) } });
  event('keydown', { key: 'b', target: { closest: () => ({}) } });
  assert.equal(ui.choice.value, 'a');
  ui.choice.disabled = true;
  event('keydown', { key: 'b' });
  assert.equal(ui.choice.value, 'a');
  ui.choice.disabled = false;
  event('keydown', { key: 'b' });
  assert.deepEqual(calls, ['b']);
});

test('bar UI exposes a current serializable control inspection', () => {
  const { ui } = harness({ actions: [{ verb: 'star', label: 'Sun', key: 'S' }], help: [['click', 'Flare']] });
  ui.applyToy({ name: 'Star Chart', helpQuip: 'Pick a star.' });
  ui.action('star').label = '<svg></svg><span>Vega</span>';
  const result = ui.inspect();
  assert.equal(result.index[0].label, 'Star');
  assert.equal(result.index[0].value, 'Vega');
  assert.equal(result.panel.helpQuip, 'Pick a star.');
  assert.deepEqual(result.panel.entries, [{ input: 'click', label: 'Flare' }]);
});
