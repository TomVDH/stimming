import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitAt } from '../shared/signal-doors.js';

const css = readFileSync('shared/signal.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// Every rule for the Bar v5 How to play sheet: [selector, body].
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(m => [m[1].trim(), m[2]])
  .filter(([sel]) => sel.includes('[data-v5]') && /\.sg-how|\.v5-hg/.test(sel));

test('How to play never sets up a sideways strip', () => {
  assert.ok(rules.length);
  for (const [sel, body] of rules)
    assert.doesNotMatch(body, /overflow-x|scroll-snap|grid-auto-flow:\s*column|grid-auto-columns|display:\s*flex/, sel);
  const js = readFileSync('shared/signal-doors.js', 'utf8');
  const help = js.slice(js.indexOf('function helpGroups'), js.indexOf('function settingsGroups'));
  assert.doesNotMatch(help, /scrollLeft|'wheel'/);
});

test('How to play holds two columns at most, and one fits the narrowest phone', () => {
  const cols = rules.flatMap(([, body]) => [...body.matchAll(/columns:\s*(\d+) (\d+)px/g)]);
  assert.equal(cols.length, 2);
  for (const [, count, width] of cols) {
    assert.equal(+count, 2);
    // A 320 px stage less the stage pads (2 x 12) and the sheet pads (2 x 16).
    assert.ok(+width <= 320 - 24 - 32);
  }
});

test('Groups and rows stay whole, and long keycap runs wrap', () => {
  assert.ok(rules.some(([sel, body]) => /\.v5-hg, \.sg-how-row/.test(sel) && /break-inside:\s*avoid/.test(body)));
  assert.ok(rules.some(([sel, body]) => /\.sg-input$/.test(sel) && /flex-wrap:\s*wrap/.test(body)));
});

test('Settings never sets up a sideways strip', () => {
  const own = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /\[data-v5\].*(\.sg-rows\[data-v5g\]|\.v5-sg|\.v5-col)/.test(m[1]));
  assert.ok(own.length);
  for (const [, sel, body] of own) assert.doesNotMatch(body, /overflow-x|min-width:\s*[1-9]|[; ]width:\s*\d+px/, sel);
  assert.ok(own.some(([, sel, body]) => /\[data-v5g\]/.test(sel) && /flex-wrap:\s*wrap/.test(body)));
  assert.doesNotMatch(readFileSync('shared/signal-doors.js', 'utf8'), /'wheel'/);
});

test('Settings groups split into two balanced columns, in order', () => {
  // Wind map: Map, Time, Lines, Chart, each with its head.
  assert.equal(splitAt([5, 2, 4, 2]), 2);
  assert.equal(splitAt([6, 1, 1]), 1);
  // One group, or one that shows, keeps one column.
  assert.equal(splitAt([6]), 0);
  assert.equal(splitAt([0, 4]), 0);
  assert.equal(splitAt([]), 0);
  // A hidden first group never leaves a column empty.
  assert.equal(splitAt([0, 4, 1]), 2);
});
