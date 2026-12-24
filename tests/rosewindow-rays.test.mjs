// Rose window's ray-traced light: its WGSL room holds the same field as the GLSL one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import cathedral from '../rosewindow/rooms/cathedral.js';
import cafe from '../rosewindow/rooms/cafe.js';
import { fxPreset } from '../shared/fx-presets.js';
import { RAYGI_FX } from '../shared/raygi-fx.js';

const { SCENE, ALBEDO, FAR } = await cathedral.wgsl();
const bare = s => s.replace(/\/\/.*$/gm, '').replace(/vec[234]f?|sdBox2/g, '');
// Every number but 0, in rising order: select() and ?: put them in another order.
const numbers = s => (s.match(/(?<![\w.])\d+\.?\d*/g) ?? []).map(Number).filter(Boolean).sort((a, b) => a - b);
function bodies(src, head) {
  const out = {}, s = bare(src);
  for (const m of s.matchAll(head)) {
    let i = s.indexOf('{', m.index), n = 0, end = i;
    do { if (s[end] === '{') n++; else if (s[end] === '}') n--; end++; } while (n);
    out[m[1]] = numbers(s.slice(i, end));
  }
  return out;
}
const consts = src => Object.fromEntries([...bare(src).matchAll(/const (?:float |int )?\s*(\w+) = ([^;]+);/g)].map(m => [m[1], numbers(m[2])]));

test('each function of the field has the same numbers in both languages', () => {
  const glsl = bodies(cathedral.scene, /(?:float|3) (\w+)\([^)]*\) *(?=\{)/g), wgsl = bodies(SCENE, /fn (\w+)\([^)]*\) -> \w* *(?=\{)/g);
  for (const name of ['sdOct', 'sdPier', 'sdArcade', 'sdWall', 'sdPew', 'sdPews', 'candleTop', 'sdWax', 'sdIron', 'sdSconces', 'mapRoom', 'map', 'glassEdge']) {
    assert.ok(glsl[name] && wgsl[name], name);
    assert.deepEqual(wgsl[name], glsl[name], name);
  }
});
test('the shared measures are the same', () => {
  const a = consts(cathedral.scene), b = consts(SCENE);
  for (const [k, v] of Object.entries(b)) assert.deepEqual(v, a[k], k);
  assert.ok(Object.keys(b).length >= 12);
});
test('no WGSL statement declares two values', () => {
  for (const line of (SCENE + ALBEDO).split('\n')) assert.ok((line.match(/\blet\b|\bvar\b/g) ?? []).length <= 1 || line.includes('{'), line);
  assert.ok(FAR >= 50);
});
test('the café keeps the probes until it has its own WGSL', () => assert.equal(cafe.wgsl, undefined));
test('the preset stays inside the knobs', () => {
  for (const [k, v] of Object.entries(fxPreset('rosewindow', 'raygi'))) {
    const [, , lo, hi] = RAYGI_FX.rows.find(r => r[0] === k);
    assert.ok(v >= lo && v <= hi, k);
  }
});
