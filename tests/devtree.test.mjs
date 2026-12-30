// The Dev sheet's tree (shared/devtree.ts): flat Dev rows sorted into system, module and section.
import test from 'node:test';
import assert from 'node:assert/strict';
import { devTree, devFind, DEV_SYSTEMS, SCENE, MORE } from '../shared/devtree.js';
import { fxRows } from '../shared/fxrows.js';
import { moduleRows } from '../shared/devrows.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { FILM_FX } from '../shared/film.js';
import { CRT_FX } from '../shared/crt-fx.js';

const none = () => {};
const rowsOf = fx => fxRows(fx, { ...fx.defaults }, none);
const own = (id, group) => ({ id, group, label: id, type: 'toggle' });
const names = nodes => nodes.map(n => n.name);
/** Every row of a node, in the tree's order. */
const flat = n => [...n.rows, ...n.children.flatMap(flat)];

test('a toy with own groups only: no Scene line, and the groups in the order of their first row', () => {
  const t = devTree([own('a'), own('h', 'Camera'), own('x', 'Light'), own('turn', 'Camera')]);
  assert.deepEqual(t.loose.map(r => r.id), ['a']);
  assert.deepEqual(names(t.nodes), ['Camera', 'Light']);
  assert.deepEqual(t.nodes[0].rows.map(r => r.id), ['h', 'turn']);
  assert.equal(t.nodes[0].count, 2);
});

test('a toy names a group once: a row with no group joins the toy\'s group above it', () => {
  const rows = [own('a'), own('door', 'Street'), own('gate'), ...rowsOf(CLOUDDECK_FX), own('leave'), own('lamp', 'Light'), own('fade')];
  const t = devTree(rows), scene = t.nodes.find(n => n.name === SCENE);
  assert.deepEqual(t.loose.map(r => r.id), ['a'], 'only a row above every group stays loose');
  assert.deepEqual(scene.children.map(c => [c.name, c.rows.map(r => r.id)]), [['Street', ['door', 'gate', 'leave']], ['Light', ['lamp', 'fade']]]);
  // The search knows the joined group too.
  assert.deepEqual(devFind(rows, 'street').map(r => r.id), ['door', 'gate', 'leave']);
});

test('two modules of a system show the system; the drivers give its root rows', () => {
  const rows = [own('h', 'Camera'), ...rowsOf(WEATHER_FX), ...rowsOf(PRECIP_FX), ...rowsOf(DAYTIME_FX), ...rowsOf(CLOUDDECK_FX)];
  const t = devTree(rows);
  assert.deepEqual(names(t.nodes), [SCENE, 'Sky and weather']);
  const sys = t.nodes[1];
  assert.equal(sys.kind, 'system');
  assert.ok(sys.rows.length && sys.rows.every(r => /^(weather|daytime)\./.test(r.id)));
  assert.deepEqual(sys.children.map(c => c.id), ['clouddeck', 'precip']);
  assert.equal(sys.children[0].name, CLOUDDECK_FX.group);
  assert.deepEqual(names(sys.children[0].children), CLOUDDECK_FX.sections.map(s => s[0]).filter(n => sys.children[0].children.some(c => c.name === n)));
  assert.ok(sys.children[0].children.every(c => c.kind === 'section'));
});

test('one module of a system stands at the top level, with no system line', () => {
  const t = devTree([...rowsOf(CLOUDDECK_FX)]);
  assert.deepEqual(t.nodes.map(n => [n.kind, n.id]), [['module', 'clouddeck']]);
});

test('a driver alone keeps its own line', () => {
  const t = devTree(rowsOf(WEATHER_FX));
  assert.deepEqual(t.nodes.map(n => [n.kind, n.id]), [['module', 'weather']]);
});

test('a module has one home: the first system that lists it', () => {
  for (const s of DEV_SYSTEMS) for (const id of new Set([...s.modules, ...(s.order ?? [])])) {
    const first = DEV_SYSTEMS.find(x => [...x.modules, ...(x.order ?? [])].includes(id));
    if (s.drivers.includes(id) || first === s) continue;
    // Sea is in Sky and weather and in Sea: the first one has it.
    const t = devTree([own(`${id}.a`, 'X'), ...s.modules.filter(m => m !== id && !s.drivers.includes(m)).slice(0, 2).map(m => own(`${m}.a`, m))]);
    assert.ok(!t.nodes.some(n => n.id === s.id && n.children.some(c => c.id === id)), `${id} shows under ${s.id}`);
  }
});

test('a pass of the picture chain counts as a module of it', () => {
  const t = devTree([...rowsOf(FILM_FX), ...moduleRows('glow', {}, none)]);
  assert.deepEqual(names(t.nodes), ['Picture chain']);
  assert.deepEqual(t.nodes[0].children.map(c => c.id).sort(), ['film', 'glow']);
});

test('a module in no system goes to More effects, last', () => {
  const t = devTree([...rowsOf(CRT_FX), own('h', 'Camera'), ...rowsOf(CLOUDDECK_FX)]);
  // One module alone needs no line above it.
  assert.deepEqual(names(t.nodes), [SCENE, CLOUDDECK_FX.group, CRT_FX.group]);
  const two = devTree([...rowsOf(CRT_FX), ...rowsOf(CLOUDDECK_FX), ...moduleRows('photon2d', {}, none)]);
  assert.deepEqual(names(two.nodes), [CLOUDDECK_FX.group, MORE]);
  assert.deepEqual(two.nodes[1].children.map(c => c.id), ['crt', 'photon2d']);
});

test('a dotted id with an unknown prefix stays the toy\'s own row', () => {
  const t = devTree([own('v1.2', undefined), own('cam.fov', 'Camera')]);
  assert.deepEqual(names(t.nodes), ['Camera']);
  assert.deepEqual(t.loose.map(r => r.id), ['v1.2']);
});

test('no row is lost or doubled, and each count is the sum of its rows', () => {
  const rows = [own('a'), own('h', 'Camera'), ...rowsOf(WEATHER_FX), ...rowsOf(DAYTIME_FX), ...rowsOf(CLOUDDECK_FX), ...rowsOf(PRECIP_FX), ...rowsOf(FILM_FX), ...rowsOf(CRT_FX)];
  const t = devTree(rows), out = [...t.loose, ...t.nodes.flatMap(flat)];
  assert.equal(out.length, rows.length);
  assert.equal(new Set(out).size, rows.length);
  for (const n of t.nodes) assert.equal(n.count, flat(n).length);
  const ids = t.nodes.flatMap(function all(n) { return [n.id, ...n.children.flatMap(all)]; });
  assert.equal(new Set(ids).size, ids.length, 'a node id stands twice');
});

test('a row from a front carries its start value: the toy\'s own, else the value it gives', async () => {
  const { fxStart, fxValues } = await import('../shared/fxrows.js');
  const key = CLOUDDECK_FX.rows[0][0], def = CLOUDDECK_FX.defaults[key];
  // A toy's own value is its start: it did not come from a stored row.
  const moved = fxRows(CLOUDDECK_FX, { ...CLOUDDECK_FX.defaults, [key]: def + 1 }, none).find(r => r.id === `clouddeck.${key}`);
  assert.equal(moved.start, def + 1);
  assert.equal(moved.value, def + 1);
  const own = fxRows(CLOUDDECK_FX, { ...CLOUDDECK_FX.defaults }, none, { start: { [key]: 7 } }).find(r => r.id === `clouddeck.${key}`);
  assert.equal(own.start, 7);
  // fxValues() keeps the start of the object it gives: the default, then the preset.
  const v = fxValues(CLOUDDECK_FX, 'albedo'), start = fxStart(CLOUDDECK_FX, 'albedo');
  for (const r of fxRows(CLOUDDECK_FX, v, none)) assert.equal(r.start, start[r.id.split('.')[1]], r.id);
});

test('a search looks in the label, the module and the section, and every word counts', () => {
  const rows = [own('h', 'Camera'), { ...own('d', 'Dépôt'), label: 'Lamp' }, ...rowsOf(CLOUDDECK_FX), ...rowsOf(PRECIP_FX)];
  const ids = q => devFind(rows, q)?.map(r => r.id);
  assert.equal(devFind(rows, '  '), null);
  assert.deepEqual(ids('CAMERA'), ['h']);
  assert.deepEqual(ids('depot lamp'), ['d']);
  assert.deepEqual(ids('camera lamp'), []);
  assert.deepEqual(ids(CLOUDDECK_FX.group), rowsOf(CLOUDDECK_FX).map(r => r.id));
  const [section, keys] = CLOUDDECK_FX.sections[0];
  assert.deepEqual(new Set(ids(`${CLOUDDECK_FX.group} ${section}`).filter(id => keys.includes(id.split('.')[1]))).size, keys.filter(k => CLOUDDECK_FX.rows.some(r => r[0] === k)).length);
});
