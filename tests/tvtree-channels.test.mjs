// TV tree: the new and classic channel libraries keep one shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as NEW from '../tvtree/channels.js';
import * as OLD from '../tvtree/channels-classic.js';

const LIBS = { new: NEW, classic: OLD };

test('both libraries export the same names', () => {
  assert.deepEqual(Object.keys(NEW).sort(), Object.keys(OLD).sort());
});

test('both libraries list the same programmes', () => {
  assert.deepEqual(NEW.NAMES, OLD.NAMES);
  assert.equal(NEW.NCH, OLD.NCH);
  assert.equal(NEW.SNOW, NEW.NCH - 1);
});

for (const [name, L] of Object.entries(LIBS)) {
  // Static has a light but calls up no big picture.
  test(`${name}: every channel has a light, every programme a big picture`, () => {
    assert.equal(L.CH_LIGHT.length, L.NCH);
    assert.equal(L.BIG_OF.length, L.SNOW);
    for (const c of L.CH_LIGHT) {
      assert.equal(c.length, 3);
      for (const v of c) assert.ok(v >= 0 && v <= 1);
    }
  });

  test(`${name}: each group draws its own channels`, () => {
    assert.equal(L.GROUPS.length, Math.ceil(L.SNOW / L.GROUP));
    L.GROUPS.forEach((code, g) => {
      const body = code.slice(code.indexOf('vec3 channel(int ch'));
      const seen = [...body.matchAll(/if \(ch == (\d+)\) return (\w+)\(/g)];
      const want = [];
      for (let ch = g * L.GROUP; ch < Math.min((g + 1) * L.GROUP, L.SNOW); ch++) want.push(ch);
      assert.deepEqual(seen.map(m => +m[1]), want);
      // Each called programme is defined in the group or the shared library.
      for (const [, , fn] of seen) assert.ok(new RegExp(`vec3 ${fn}\\(`).test(code + L.LIB + L.BIG), `${fn} in group ${g}`);
      assert.match(body, /return chSnow\(uv, t\);\s*\}/);
    });
  });

  // A reserved word as a name fails the whole group's compile.
  test(`${name}: no GLSL reserved word names a variable`, () => {
    const words = 'out|in|inout|input|output|sample|filter|common|partition|active|smooth|flat|centroid|patch|half|fixed|superp|noise|sizeof|cast|namespace|using|class|union|enum|typedef|template|this|goto|inline|volatile|public|static|extern|external|interface|long|short|double|unsigned|resource';
    const decl = new RegExp(`(?:\\b(?:float|int|bool|vec[234]|ivec[234]|mat[234])\\s+|,\\s*)(${words})\\s*[=,;)]`, 'g');
    for (const code of [L.LIB, L.BIG, ...L.GROUPS]) assert.deepEqual([...code.matchAll(decl)].map(m => m[1]), []);
  });

  test(`${name}: static draws with the first group`, () => {
    assert.equal(L.groupOf(L.SNOW), 0);
    assert.equal(L.groupOf(L.GROUP), 1);
  });
}
