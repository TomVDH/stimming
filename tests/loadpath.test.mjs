// The load path guard: five source rules for each shelf toy.
// Run: node --test tests/loadpath.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadScope } from '../loadbench/scope.js';
import { RULES, RULE_NAMES, borrowedToys, prepare, stripJsComments } from './loadpath-rules.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const SKIP = new Set(['dist', 'archive', 'protos', 'dev', 'stages', 'node_modules']);

const ok = (rule, html, files = []) => RULES[rule](prepare(html, files));

test('comments are stripped but urls in strings stay', () => {
  assert.equal(stripJsComments(`a('https://x.y'); // gone\n/* gone */ b`), `a('https://x.y'); \n b`);
});

test('mark: any alias, or toyLoad', () => {
  assert.equal(ok('mark', '<script type="module">loadStage("first-frame")</script>'), true);
  assert.equal(ok('mark', '<p></p>', ['const t = toyLoad({})']), true);
  assert.equal(ok('mark', '<p></p>', ['stage("libs")']), false);
  assert.equal(ok('mark', '<script>// stage("first-frame")\n</script>', ['/* mark("first-frame") */']), false);
});

const MAP = '<script type="importmap">{"imports":{"three":"https://c/three.js"}}</script>';
const PRE = '<link rel="modulepreload" href="https://c/three.js">';
const MOD = '<script type="module">go()</script>';

test('importmap-head: the map comes first', () => {
  assert.equal(ok('importmap-head', MAP + PRE + MOD), true);
  assert.equal(ok('importmap-head', MOD), true);
  assert.equal(ok('importmap-head', PRE + MAP), false);
  assert.equal(ok('importmap-head', MOD + MAP), false);
  assert.equal(ok('importmap-head', '<!-- ' + MAP + ' -->' + PRE + MOD), true);
});

test('preload-three: the mapped file is preloaded', () => {
  assert.equal(ok('preload-three', MAP + PRE), true);
  assert.equal(ok('preload-three', MAP + '<link rel="modulepreload" href="other.js">'), false);
  assert.equal(ok('preload-three', MAP), false);
  assert.equal(ok('preload-three', '<p></p>'), true);
  assert.equal(ok('preload-three', MAP + '<!-- ' + PRE + ' -->'), false);
});

test('async-compile: three, raw WebGL2, or neither', () => {
  assert.equal(ok('async-compile', MAP, ['await r.compileAsync(s, c)']), true);
  assert.equal(ok('async-compile', '<p></p>', ["import * as T from 'three';", 'r.compileAsync(s)']), true);
  assert.equal(ok('async-compile', MAP, ['r.render(s, c)']), false);
  assert.equal(ok('async-compile', MAP, ['// r.compileAsync(s)']), false);
  assert.equal(ok('async-compile', '<p></p>', ["c.getContext('webgl2')", 'gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)']), true);
  assert.equal(ok('async-compile', '<p></p>', ["import { x } from '../shared/gl.js'", 'x.linked(p)']), true);
  assert.equal(ok('async-compile', '<p></p>', ["c.getContext('webgl2')"]), false);
  assert.equal(ok('async-compile', '<p></p>', ['draw2d()']), true);
});

test('a malformed importmap throws', () => {
  assert.throws(() => ok('importmap-head', '<script type="importmap">{ "imports": </script>'), /not valid JSON/);
});

test('fail-line: an element with class fail', () => {
  assert.equal(ok('fail-line', '<p class="fail" hidden>x</p>'), true);
  assert.equal(ok('fail-line', '<p class="note fail">x</p>'), true);
  assert.equal(ok('fail-line', '<p class="failed">x</p>'), false);
  assert.equal(ok('fail-line', '<!-- <p class="fail"> -->'), false);
});

test('borrowedToys: modules loaded from another toy', () => {
  const ids = new Set(['trainride', 'benelux']);
  const html = '<script type="module" src="../trainride/dist/main.js"></script>'
    + '<script src="../shared/stim.js"></script><script src="../nope/a.js"></script>';
  assert.deepEqual(borrowedToys(html, ids, 'benelux'), ['trainride']);
  assert.deepEqual(borrowedToys(prepare(`<!-- ${html} -->`).html, ids, 'benelux'), []);
  assert.deepEqual(borrowedToys(html, ids, 'trainride'), []);
  const css = '<link rel="stylesheet" href="../trainride/tray.css">';
  assert.deepEqual(borrowedToys(css, ids, 'benelux'), []);
  assert.deepEqual(borrowedToys('<link rel="modulepreload" href="../trainride/dist/a.js">', ids, 'benelux'), ['trainride']);
});

// A toy's own source files, with generated and archived trees left out.
function sourceFiles(dir) {
  const out = [];
  const names = readdirSync(dir, { withFileTypes: true });
  for (const e of names) {
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) out.push(...sourceFiles(join(dir, e.name)));
    } else if (/\.(js|ts)$/.test(e.name) && !e.name.endsWith('.d.ts')) {
      if (e.name.endsWith('.js') && names.some(o => o.name === e.name.replace(/\.js$/, '.ts'))) continue;
      out.push(join(dir, e.name));
    }
  }
  return out;
}

const toys = JSON.parse(readFileSync(join(root, 'toys.json'), 'utf8'));
const toyIds = new Set(Object.keys(toys));
const scope = loadScope(toys, id => existsSync(join(root, id, 'index.html'))).map(r => r.id);
const exempt = JSON.parse(readFileSync(join(root, 'docs/perf/exempt.json'), 'utf8'));

test('exempt.json has the five rules in order, each list sorted', () => {
  assert.deepEqual(Object.keys(exempt), RULE_NAMES);
  for (const rule of RULE_NAMES) assert.deepEqual(exempt[rule], [...new Set(exempt[rule])].sort(), `${rule} is not sorted or has a duplicate`);
});

test('every toy on the shelves holds the load rules, or is exempt', () => {
  const holds = Object.fromEntries(RULE_NAMES.map(r => [r, new Set()]));
  for (const id of scope) {
    const html = readFileSync(join(root, id, 'index.html'), 'utf8');
    const dirs = [id, ...borrowedToys(prepare(html).html, toyIds, id)];
    const page = prepare(html, dirs.flatMap(d => sourceFiles(join(root, d))).map(f => readFileSync(f, 'utf8')));
    for (const rule of RULE_NAMES) {
      try {
        if (RULES[rule](page)) holds[rule].add(id);
      } catch (e) {
        throw new Error(`${id} (${rule}): ${e.message}`);
      }
    }
  }
  const problems = [];
  for (const rule of RULE_NAMES) {
    const lines = [];
    for (const id of scope) if (!holds[rule].has(id) && !exempt[rule]?.includes(id)) lines.push(`${id} breaks ${rule}`);
    for (const id of exempt[rule] ?? []) if (!scope.includes(id) || holds[rule].has(id)) lines.push(`remove ${id} from ${rule}`);
    if (lines.length) problems.push(`[${rule}]\n${lines.map(l => '  ' + l).join('\n')}`);
  }
  assert.equal(problems.length, 0, `\n${problems.join('\n')}\n`);
});
