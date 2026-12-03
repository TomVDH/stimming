import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('global shell and menu enable :focus-visible ring in --focus without !important suppression', () => {
  for (const file of ['shared/stim.css', 'index.html']) {
    const src = readFileSync(file, 'utf8');
    assert.doesNotMatch(src, /:focus,\s*:focus-visible\s*\{\s*outline:\s*none\s*!important;\s*\}/);
    assert.match(src, /:focus\s*\{\s*outline:\s*none;\s*\}/);
    assert.match(src, /:focus-visible\s*\{\s*outline:\s*2px solid var\(--focus\);\s*outline-offset:\s*2px;\s*\}/);
  }
});

test('Signal Stim keeps ink bar focus without rings while guarding pressed states and .stage', () => {
  const stim = readFileSync('shared/stim.css', 'utf8');
  assert.match(stim, /\.stage:focus-visible\s*\{\s*outline:\s*none;\s*\}/);

  const signal = readFileSync('shared/signal.css', 'utf8');
  assert.match(signal, /\.sg-btn:focus-visible\s*\{\s*outline:\s*none;\s*\}/);
  assert.match(signal, /:is\(\.sg-opt,\s*\.sg-seg \.sg-btn,\s*\.sg-act\)\[aria-pressed="true"\]:focus-visible/);
  assert.match(signal, /\.sg-slider input:focus-visible\s*\{\s*outline:\s*none;\s*\}/);

  const dial = readFileSync('shared/menu/dial.css', 'utf8');
  assert.match(dial, /\.sm-card-ic > a\.toy:focus-visible\s*\{\s*outline:\s*none;\s*\}/);
});
