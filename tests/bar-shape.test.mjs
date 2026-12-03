import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Signal Stim defaults right-of-// buttons to squircles with diamond fallback', () => {
  const css = readFileSync('shared/signal.css', 'utf8');
  assert.match(css, /--sg-squircle:\s*polygon\(/);
  assert.match(css, /\.sg-ui \.sg-bar \.sg-read \.sg-btn::before\s*\{[^}]*clip-path:\s*var\(--sg-squircle\)/);
  assert.match(css, /\.sg-ui \.sg-bar :is\(\.sg-sys, \.sg-read\) \.sg-btn::after\s*\{[^}]*clip-path:\s*var\(--sg-squircle\)/);
  assert.match(css, /\.sg-ui\[data-bar-shape="diamond"\] \.sg-bar \.sg-read \.sg-btn::before\s*\{[^}]*rotate:\s*45deg;\s*clip-path:\s*none/);
  assert.match(css, /\.sg-ui\[data-bar-shape="diamond"\] \.sg-bar :is\(\.sg-sys, \.sg-read\) \.sg-btn::after\s*\{[^}]*clip-path:\s*polygon\(50% 0, 100% 50%, 50% 100%, 0 50%\)/);

  const ts = readFileSync('shared/signal.ts', 'utf8');
  const js = readFileSync('shared/signal.js', 'utf8');
  for (const src of [ts, js]) {
    assert.match(src, /barParams\.has\(['"]diamond['"]\)\s*\|\|\s*barParams\.get\(['"]barshape['"]\)\s*===\s*['"]diamond['"]/);
    assert.match(src, /dataset\.barShape\s*=\s*['"]diamond['"]/);
  }
});

test('Bar v3 icons match bar text --edge var(--ink) dark stroke casing', () => {
  const css = readFileSync('shared/signal.css', 'utf8');
  assert.doesNotMatch(css, /drop-shadow\(0\.5px/);
  assert.match(css, /\.sg-ui \.sg-bar \.sg-cap\s*\{\s*-webkit-text-stroke:\s*var\(--edge\) var\(--ink\);/);
  assert.match(css, /\.sg-ui \.sg-bar \.sg-btn svg \.sg-case[\s\S]*stroke:\s*var\(--ink\);\s*stroke-width:\s*calc\(1\.75px \+ var\(--edge\)\);\s*fill:\s*none;\s*vector-effect:\s*non-scaling-stroke;/);

  const ts = readFileSync('shared/signal.ts', 'utf8');
  const js = readFileSync('shared/signal.js', 'utf8');
  for (const src of [ts, js]) {
    assert.match(src, /sg-case/);
    assert.match(src, /svg\.prepend\(g\)/);
  }
});
