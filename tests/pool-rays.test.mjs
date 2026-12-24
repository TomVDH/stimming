// Caustic pool's ray-traced light: its WGSL pool is the pool that the view draws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../pool/src/${p}`, import.meta.url), 'utf8');
const view = read('main.ts'), rays = read('rays.ts');
const bare = s => s.replace(/\/\/.*$/gm, '').replace(/\b(?:vec[234]f?|mat\w+)/g, '');
// Every number but 0, in rising order: select() and if put them in another order.
function numbers(src, head) {
  const s = bare(src);
  let i = s.indexOf('{', s.indexOf(head)), n = 0, end = i;
  assert.ok(s.includes(head), head);
  do { if (s[end] === '{') n++; else if (s[end] === '}') n--; end++; } while (n);
  return [...new Set((s.slice(i, end).match(/(?<![\w.])\d+\.?\d*/g) ?? []).map(Number).filter(Boolean))].sort((a, b) => a - b);
}

test('the pool has the same edge in both languages', () => {
  assert.deepEqual(numbers(rays, 'fn poolSd(').filter(n => n !== 1.5), numbers(view, 'float poolSd(').filter(n => n !== 1));
});
test('the lamps fall off the same way', () => {
  assert.deepEqual(numbers(rays, 'fn lampFall(').filter(n => ![1e-4, 0.19, 1, 4].includes(n)), numbers(view, 'float lampFall(').filter(n => ![1e-4, 1, 4].includes(n)));
  assert.equal(rays.match(/-0\.19\b/g).length, 3);
  assert.match(view, /LAMPY = -0\.19,/);
});
test('the water takes the same light from a ray as from the view', () => {
  const [, sig] = view.match(/SIG = vec3\(([^)]+)\)/), [, absorb] = view.match(/absorb: \[([^\]]+)\]/);
  assert.equal(absorb, sig);
});
test('the colours of the thrown things come from the view', () => {
  for (const [, k] of rays.match(/const names = \[([^\]]+)\]/)[1].matchAll(/'(\w+)'/g)) assert.match(view, new RegExp(`\\n  ${k}: linFit\\(`));
});
test('the map has room for every thing', () => {
  assert.equal(rays.match(/THINGS = (\d+)/)[1], view.match(/NOB = (\d+)/)[1]);
});
