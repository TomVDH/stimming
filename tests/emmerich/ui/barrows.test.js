import { test } from 'node:test';
import assert from 'node:assert/strict';
import defaults from '../../../emmerich/src/config/defaults.json' with { type: 'json' };
import { SETTINGS, baseOf, byKey } from '../../../emmerich/src/ui/settings.js';
import { PLAYER, SPEED, ON_BAR, DEV_GROUPS, devKeys, sheetRows, syncRows, toRow, fromRow } from '../../../emmerich/src/ui/barrows.js';
import { rowId } from '../../../emmerich/src/ui/rowstore.js';

const base = baseOf(defaults);
const rows = (onSet = () => {}) => sheetRows({ peek: (k) => base[k], onSet });

test('every setting sits in one place exactly once', () => {
  const keys = [...PLAYER, ...SPEED, ...ON_BAR, ...DEV_GROUPS.flatMap(([g]) => devKeys(g))];
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual([...keys].sort(), SETTINGS.map((s) => s.key).sort());
});

test('the player sheet stays short and no Dev group is a long list', () => {
  assert.ok(PLAYER.length <= 5);
  for (const [g] of DEV_GROUPS) assert.ok(devKeys(g).length <= 16, `${g}: ${devKeys(g).length} rows`);
});

test('no row id holds a dot, which the shell reads as a shared module row', () => {
  const { settings, performance, dev } = rows();
  for (const r of [...settings, ...performance, ...dev]) assert.ok(!r.id.includes('.'), r.id);
  assert.equal(new Set([...settings, ...performance, ...dev].map((r) => r.id)).size, settings.length + performance.length + dev.length);
});

test('a choice goes to the shell as text and comes back as its own type', () => {
  for (const s of SETTINGS.filter((x) => x.type === 'choice')) for (const [v] of s.options) assert.equal(fromRow(s.key, toRow(s.key, v)), v, `${s.key} ${v}`);
  const got = [];
  const grid = rows((k, v) => got.push([k, v])).performance.find((r) => r.id === 'water-resolution');
  grid.onPick('8');
  assert.deepEqual(got, [['water.resolution', 8]]);
});

test('rows that need another choice show as off', () => {
  const handles = new Map(SETTINGS.map((s) => [rowId(s.key), { value: toRow(s.key, base[s.key]), disabled: false, set(v) { this.value = v; } }]));
  syncRows((id) => handles.get(id), { ...base, 'camera.mode': 'iso', 'light.sun': 0.5 });
  assert.equal(handles.get('camera-crop').disabled, false);
  assert.equal(handles.get('camera-bokeh').disabled, true);
  assert.equal(handles.get('light-sun').value, 0.5);
  assert.equal(byKey['camera.crop'].when['camera.mode'], 'iso');
});
