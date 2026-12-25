import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// three r187 throws when compute(count) meets a dispatch size, and every drop passes one.
test('particle kernels carry no count of their own', () => {
  const src = readFileSync(new URL('../../../emmerich/src/view/particles.js', import.meta.url), 'utf8');
  assert.equal((src.match(/\.computeKernel\(\)/g) ?? []).length, 3);
  assert.doesNotMatch(src, /\}\)\(\)\.compute\(/);
});
