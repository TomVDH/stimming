// Tests for the View as stop 6 of the walk: its credits, and how the page opens it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const file = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const view = file('alley-view.js'), page = file('index.html');

test('the View shows the three credits that its data asks for', () => {
  const credits = view.match(/export const CREDITS = '(.*)';/)[1];
  for (const part of ['OpenStreetMap contributors (ODbL)', '© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018', 'provided under COPERNICUS by the European Union and ESA', 'Open Government Licence – Vancouver']) assert.ok(credits.includes(part), part);
  assert.ok(view.includes('${CREDITS}'));
});

test('the walk loads the View on the first visit only', () => {
  assert.ok(page.includes("import('./alley-view.js')"));
  assert.ok(!/^import .*alley-view/m.test(page));
  assert.ok(!page.includes('three/webgpu\''));
});

test('the View is stop 6, by its button, by key and by ?at=', () => {
  assert.ok(page.includes('data-v="view">View</button>'));
  assert.ok(page.includes('n === WALK.length + 1) goView()'));
  assert.ok(page.includes("at === 'view' || +at === WALK.length + 1"));
  assert.equal(page.match(/const WALK = \[(.*)\];/)[1].match(/'\w+'/g).length, 5);
});

test('one loop runs at a time', () => {
  assert.ok(page.includes('visible && !inView && now - lastInput < 60000'));
  assert.ok(view.includes('if (!shown) return;'));
});
