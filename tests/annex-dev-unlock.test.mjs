import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toggleDevUrl } from '../shared/annex-content.js';

test('toggleDevUrl adds and removes ?dev cleanly while stripping hashes', () => {
  assert.deepEqual(toggleDevUrl('http://localhost:8000/pop/#about'), {
    url: 'http://localhost:8000/pop/?dev',
    dev: true,
  });
  assert.deepEqual(toggleDevUrl('http://localhost:8000/pop/?foo=1'), {
    url: 'http://localhost:8000/pop/?foo=1&dev',
    dev: true,
  });
  assert.deepEqual(toggleDevUrl('http://localhost:8000/pop/?foo=1&dev#top'), {
    url: 'http://localhost:8000/pop/?foo=1',
    dev: false,
  });
  assert.deepEqual(toggleDevUrl('http://localhost:8000/pop/?dev'), {
    url: 'http://localhost:8000/pop/',
    dev: false,
  });
});

test('annex and Dev popover wire 5-click unlock and Exit dev button', () => {
  const annexJs = readFileSync('shared/annex.js', 'utf8');
  assert.match(annexJs, /export \{ toggleDevUrl \}/);
  assert.match(annexJs, /now - devClicks\[0\] > 2000/);
  assert.match(annexJs, /devClicks\.length < 5/);
  assert.match(annexJs, /ax-dev-hit/);

  const annexCss = readFileSync('shared/annex.css', 'utf8');
  assert.match(annexCss, /\.ax-badge\.ax-dev-hit::after/);
  assert.match(annexCss, /prefers-reduced-motion: reduce[\s\S]*\.ax-dev-hit::after\s*\{\s*display:\s*none;\s*\}/);

  const signalTs = readFileSync('shared/signal.ts', 'utf8');
  assert.match(signalTs, /btn\('sg-word',\s*'Exit dev'\)/);
  assert.match(signalTs, /u\.searchParams\.delete\('dev'\)/);
});
