import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMarkdown, scanQueryFlags } from '../tools/query-flags.mjs';

test('scanQueryFlags extracts real URL query flags and ignores Map/Set lookups and dev sub-folders', () => {
  const dir = mkdtempSync(join(tmpdir(), 'qf-'));
  try {
    writeFileSync(join(dir, 'index.html'), '<script>const q = new URLSearchParams(location.search); q.has("all"); q.has("lab");</script>');
    mkdirSync(join(dir, 'shared'));
    writeFileSync(join(dir, 'shared', 'fontflip.js'), '// fontflip helper');
    writeFileSync(join(dir, 'shared', 'stim.ts'), 'new URLSearchParams(location.search).has("qa");');

    mkdirSync(join(dir, 'demo'));
    writeFileSync(join(dir, 'demo', 'index.html'), `
      const store = new Map(), ext = new Set(), held = new Set();
      store.get('fakeStoreKey');
      ext.has('EXT_color_buffer_float');
      held.has('ArrowLeft');
      const qs = new URLSearchParams(location.search);
      const a = qs.get('view');
      const b = new URLSearchParams(location.search).has('qa');
    `);
    mkdirSync(join(dir, 'demo', 'archive'));
    writeFileSync(join(dir, 'demo', 'archive', 'old.html'), 'new URLSearchParams(location.search).has("archivedOnly");');

    mkdirSync(join(dir, 'qaonly'));
    writeFileSync(join(dir, 'qaonly', 'index.html'), 'if (new URLSearchParams(location.search).has("qa")) {}');

    mkdirSync(join(dir, '.worktrees', 'feature'), { recursive: true });
    writeFileSync(join(dir, '.worktrees', 'feature', 'index.html'), 'new URLSearchParams(location.search).has("hiddenCheckout");');

    const report = scanQueryFlags(dir);
    assert.deepEqual(report.menu, ['all', 'lab']);
    assert.deepEqual(report.shared, ['fontflip', 'qa', 'reg']);
    assert.deepEqual(report.customToys, [['demo', ['qa', 'view']]]);
    assert.deepEqual(report.qaOnlyToys, ['qaonly']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('docs/query-flags.md matches scanner output and uses no em dashes', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const doc = readFileSync(join(root, 'docs', 'query-flags.md'), 'utf8');
  const expected = renderMarkdown(scanQueryFlags(root));
  assert.equal(doc, expected);
  assert.equal(doc.includes('\u2014'), false);
});
