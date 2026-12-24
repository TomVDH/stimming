// Rose window's ray-traced light: its WGSL room holds the same field as the GLSL one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import cathedral from '../rosewindow/rooms/cathedral.js';
import cafe from '../rosewindow/rooms/cafe.js';
import { fxPreset } from '../shared/fx-presets.js';
import { RAYGI_FX } from '../shared/raygi-fx.js';

const bare = s => s.replace(/\/\/.*$/gm, '').replace(/\bvec[234]f?/g, '');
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
const consts = src => Object.fromEntries([...bare(src).matchAll(/^const\s+(?:float |int )?\s*([^;]+);/gm)].flatMap(m => m[1].split(/,\s*(?=\w+ = )/)).map(c => c.split(' = ')).map(([k, v]) => [k, numbers(v)]));

// The functions that WGSL cannot write the same way: the mirrors' fold is in its own part.
const APART = ['fold', 'mirrorAt', 'wickAt'];
for (const [room, least] of [[cathedral, 13], [cafe, 22]]) {
  const { SCENE, ALBEDO, FAR, MIRROR = '', MIRRORS } = await room.wgsl();
  test(`${room.id}: each function of the field has the same numbers in both languages`, () => {
    const glsl = bodies(room.scene, /^(?:float|bool)?\s*(\w+)\([^)]*\) *(?=\{)/gm), wgsl = bodies(SCENE, /fn (\w+)\([^)]*\) -> [\w<>]* *(?=\{)/g);
    const names = Object.keys(glsl).filter(k => k in wgsl);
    assert.ok(names.length >= least, `${names.length} functions`);
    for (const name of names) assert.deepEqual(wgsl[name], glsl[name], name);
    for (const name of ['map', 'mapRoom', 'glassEdge']) assert.ok(names.includes(name), name);
    // Every function that map() may need has its copy.
    assert.deepEqual(Object.keys(glsl).filter(k => !(k in wgsl) && !APART.includes(k)), []);
  });
  test(`${room.id}: the shared measures are the same`, () => {
    const a = consts(room.scene), b = consts(SCENE);
    for (const [k, v] of Object.entries(b)) assert.deepEqual(v, a[k], k);
    assert.ok(Object.keys(b).length >= 11);
  });
  test(`${room.id}: no WGSL statement declares two values`, () => {
    for (const line of (SCENE + ALBEDO + MIRROR).split('\n')) assert.ok(!/^\s*(let|var)\b[^;]*;\s*(let|var)\b/.test(line) && !/\b(let|var) \w+ = [^;()]*, \w+ = /.test(line), line);
    assert.ok(FAR >= 40);
  });
  test(`${room.id}: a room with mirrors tells the rays about them`, () => {
    assert.equal(/int MIRRORS = 0/.test(room.scene), !MIRRORS);
    if (MIRRORS) for (const name of ['giFold', 'giTurn', 'giPass']) assert.ok(MIRROR.includes(`fn ${name}(`), name);
  });
}
test('the preset and the rooms stay inside the knobs', () => {
  for (const [k, v] of [fxPreset('rosewindow', 'raygi'), cathedral.rays, cafe.rays].flatMap(o => Object.entries(o ?? {}))) {
    const [, , lo, hi] = RAYGI_FX.rows.find(r => r[0] === k);
    assert.ok(v >= lo && v <= hi, k);
  }
});
