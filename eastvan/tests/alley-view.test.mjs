// Tests for the View as stop 6 of the walk: its credits, and how the page opens it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { CAMERA, SCENE, SURFACES, takeStored, viewRows } from '../view-dev.js';

const file = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const view = file('alley-view.js'), page = file('index.html');

test('the annex receives all three data sources and the stage stays clear', () => {
  assert.match(page, /<section class="about"/);
  assert.doesNotMatch(page, /id="credit"|setCredit\(|OpenStreetMap|Copernicus WorldDEM-30|City of Vancouver/);
  const { markdown } = JSON.parse(file('annex.json'));
  for (const url of ['https://www.openstreetmap.org/copyright', '../credits/#copernicus-dem', 'https://opendata.vancouver.ca/pages/licence/']) {
    assert.ok(markdown.includes(`](${url})`), url);
  }
  const name = JSON.parse(file('../toys.json')).eastvan.name;
  const rows = file('../credits/index.html').match(/<article class="cr">[\s\S]*?<\/article>/g)
    .filter(row => row.match(/<dt>Used in<\/dt><dd>([^<]*)/)?.[1].split(',').some(toy => toy.trim() === name));
  for (const source of ['OpenStreetMap', 'Copernicus WorldDEM-30', 'City of Vancouver Open Data']) {
    const row = rows.find(r => r.includes(`>${source}</a></h3>`));
    assert.ok(row, source);
    assert.match(row, /<dt>Licence<\/dt><dd><a href="https:\/\//);
  }
});

test('the walk loads the View on the first visit only', () => {
  assert.ok(page.includes("import(n === 1 ? './alley-view.js'"));
  assert.ok(!/^import .*alley-view/m.test(page));
  assert.ok(!page.includes('three/webgpu\''));
});

test('the View is stop 6, in the bar, by key and by ?at=', () => {
  assert.ok(page.includes("{ value: 'view', label: 'View', key: String(WALK.length + 1) }"));
  assert.ok(page.includes("at === 'view' || +at === WALK.length + 1"));
  assert.equal(page.match(/const WALK = \[(.*)\];/)[1].match(/'\w+'/g).length, 5);
});

test('each Dev row has its own name, a value in its range and a bag that takes it back', () => {
  const rows = viewRows(), ids = rows.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of rows) {
    assert.ok(r.label && r.group, r.id);
    if (r.type === 'slider') assert.ok(r.value >= r.min && r.value <= r.max, r.id);
  }
  const kept = { 'cam.lens': 60, 'scene.bins': false, 'surfaces.glint': 1.1 };
  takeStored({ setting: id => ({ value: kept[id] ?? rows.find(r => r.id === id).value }) }, rows);
  assert.deepEqual([CAMERA.lens, SCENE.bins, SURFACES.glint], [60, false, 1.1]);
});

test('the camera is the one of build.py, and each set of the scene stands in the packed file', () => {
  const raw = gunzipSync(readFileSync(new URL('../data/alley.bin.gz', import.meta.url))), head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)));
  assert.deepEqual([head.bearing, head.pitch, head.lens].map(v => +v.toFixed(2)), [293, 2, 28]);
  const sets = new Set([...head.still, ...head.plants, ...head.lines].map(p => p.set).filter(Boolean));
  assert.deepEqual([...sets, 'pickup', 'sedan'].sort(), Object.keys(SCENE).sort());
});

test('one loop runs at a time', () => {
  assert.ok(page.includes('visible && !inView && now - lastInput < 60000'));
  assert.ok(view.includes('if (!shown) return;'));
});

test('the credits page and the toy hold the two lines that the Copernicus licence asks for', () => {
  for (const text of [file('CREDITS.md'), file('../credits/index.html')]) {
    assert.ok(text.includes('produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014'));
    assert.ok(text.includes('do not incur any liability for any use of the Copernicus WorldDEM-30'));
  }
  assert.ok(file('../credits/index.html').includes('id="copernicus-dem"'));
});

test('at rest the View asks for no frame, and reduced motion stops all motion', () => {
  assert.ok(view.includes('const rest = () => renderer._animation.stop();'));
  assert.ok(view.includes('if (--left > 0 || run || held.size) queued = requestAnimationFrame(draw); else rest();'));
  assert.ok(view.includes('const live = () => !calm.matches && performance.now() < awake'));
});
