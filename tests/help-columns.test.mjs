import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
