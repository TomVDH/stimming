// tools/loadreport.mjs: states, causes, regressions, scoreboard and CLI exits.
// Run: node --test tests/loadreport.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLUMNS } from '../loadbench/probe.js';
import { loadScope } from '../loadbench/scope.js';
import { parseRun, stateOf, causeOf, regressions, scoreboard } from '../tools/loadreport.mjs';

const root = new URL('../', import.meta.url);
const cli = fileURLToPath(new URL('tools/loadreport.mjs', root));
const META = '# mode=cold date=2026-12-19 commit=abc123 cap=45000 gpu=ANGLE (NVIDIA, RTX 3070, D3D11)';

const row = o => ({ id: 'x', fail: 0, noisy: 0, ff: null, linkStart: null, linkEnd: null, link: 0, draw: 0, read: 0, tex: 0, block: 0, assetEnd: null, ...o });
const tsv = (rows, { meta = META, crlf = false } = {}) =>
  [meta, COLUMNS.join('\t'), ...rows.map(r => COLUMNS.map(k => r[k] ?? (k === 'noisy' ? 0 : '')).join('\t'))].join(crlf ? '\r\n' : '\n') + '\n';
const full = () => {
  const toys = JSON.parse(readFileSync(new URL('toys.json', root), 'utf8'));
  return loadScope(toys, id => existsSync(new URL(`${id}/index.html`, root)));
};
const dirs = [];
const temp = (name, text) => { const d = mkdtempSync(join(tmpdir(), 'lr-')); dirs.push(d); const p = join(d, name); writeFileSync(p, text); return p; };
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
const run = args => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('state: ff 3000 is target', () => assert.equal(stateOf(row({ ff: 3000 })), 'target'));
test('state: ff 3001 is pass', () => assert.equal(stateOf(row({ ff: 3001 })), 'pass'));
test('state: ff 5000 is pass', () => assert.equal(stateOf(row({ ff: 5000 })), 'pass'));
test('state: ff 5001 is slow', () => assert.equal(stateOf(row({ ff: 5001 })), 'slow'));
test('state: no ff is unmarked', () => assert.equal(stateOf(row({ ff: null })), 'unmarked'));
test('state: fail with ff is failed', () => assert.equal(stateOf(row({ fail: 1, ff: 900 })), 'failed'));
test('state: failed beats unmarked', () => assert.equal(stateOf(row({ fail: 1, ff: null })), 'failed'));
test('state: noisy at 9000 is noisy', () => assert.equal(stateOf(row({ noisy: 1, ff: 9000 })), 'noisy'));
test('state: noisy at 2500 is target', () => assert.equal(stateOf(row({ noisy: 1, ff: 2500 })), 'target'));
test('state: noisy without ff is unmarked', () => assert.equal(stateOf(row({ noisy: 1, ff: null })), 'unmarked'));

test('cause: a long link is shader', () => assert.equal(causeOf(row({ ff: 9000, linkStart: 500, linkEnd: 8000 })), 'shader'));
test('cause: draw and read is driver', () => assert.equal(causeOf(row({ ff: 9000, draw: 3000, read: 3000 })), 'driver'));
test('cause: a blocked thread is cpu', () => assert.equal(causeOf(row({ ff: 9000, block: 6000, link: 100, draw: 100, read: 100, tex: 200 })), 'cpu'));
test('cause: late assets is assets', () => assert.equal(causeOf(row({ ff: 9000, assetEnd: 7000 })), 'assets'));
test('cause: block minus driver time decides cpu', () => assert.notEqual(causeOf(row({ ff: 9000, block: 6000, tex: 5000 })), 'cpu'));
test('cause: link time alone over half is shader', () => assert.equal(causeOf(row({ ff: 9000, linkStart: 500, linkEnd: null, link: 6000, block: 6000 })), 'shader'));
test('cause: no ff has none', () => assert.equal(causeOf(row({ ff: null })), null));
test('cause: nothing else is network', () => assert.equal(causeOf(row({ ff: 9000 })), 'network'));
test('cause: target is ok', () => assert.equal(causeOf(row({ ff: 2000, block: 1900 })), 'ok'));

const map = (...rows) => new Map(rows.map(r => [r.id, r]));
test('regression: 4000 to 4900 is none', () => assert.deepEqual(regressions(map(row({ ff: 4000 })), map(row({ ff: 4900 }))), []));
test('regression: 4000 to 5100 is one', () => assert.deepEqual(regressions(map(row({ ff: 4000 })), map(row({ ff: 5100 }))), [{ id: 'x', from: 4000, to: 5100 }]));
test('regression: 400 to 900 is none', () => assert.deepEqual(regressions(map(row({ ff: 400 })), map(row({ ff: 900 }))), []));
test('regression: timed to unmarked has to null', () => assert.deepEqual(regressions(map(row({ ff: 4000 })), map(row({ ff: null }))), [{ id: 'x', from: 4000, to: null }]));
test('regression: timed to failed has to null', () => assert.deepEqual(regressions(map(row({ ff: 4000 })), map(row({ ff: 900, fail: 1 }))), [{ id: 'x', from: 4000, to: null }]));
test('regression: a noisy new row is never one', () => assert.deepEqual(regressions(map(row({ ff: 4000 })), map(row({ ff: 9000, noisy: 1 }))), []));
test('regression: a noisy new unmarked row is never one', () => assert.deepEqual(regressions(map(row({ ff: 4000 })), map(row({ ff: null, noisy: 1 }))), []));
test('regression: a noisy base row still compares', () => assert.deepEqual(regressions(map(row({ ff: 4000, noisy: 1 })), map(row({ ff: 6000 }))), [{ id: 'x', from: 4000, to: 6000 }]));
test('regression: an unmarked base row is none', () => assert.deepEqual(regressions(map(row({ ff: null })), map(row({ ff: 9000 }))), []));

test('parse: reads cells by name and meta with a long gpu', () => {
  const { meta, rows } = parseRun(tsv([{ id: 'a', cold: 1, ff: 542, fail: 0 }, { id: 'b', cold: 1 }]));
  assert.equal(meta.gpu, 'ANGLE (NVIDIA, RTX 3070, D3D11)');
  assert.equal(meta.mode, 'cold');
  assert.equal(meta.commit, 'abc123');
  assert.equal(rows.get('a').ff, 542);
  assert.equal(rows.get('b').ff, null);
  assert.equal(rows.get('a').id, 'a');
});
test('parse: CRLF lines read the same', () => {
  const { rows } = parseRun(tsv([{ id: 'a', ff: 10, noisy: 0 }], { crlf: true }));
  assert.equal(rows.get('a').noisy, 0);
});
test('parse: the last line of a toy stands', () => {
  const { rows } = parseRun(tsv([{ id: 'a', ff: 10 }, { id: 'a', ff: 20 }]));
  assert.equal(rows.get('a').ff, 20);
});
test('parse: later chunks with # and column lines are skipped', () => {
  const one = tsv([{ id: 'a', ff: 10 }]);
  const two = tsv([{ id: 'b', ff: 20 }], { meta: '# mode=warm date=x commit=y cap=1 gpu=other' });
  const { meta, rows } = parseRun(one + two);
  assert.equal(meta.mode, 'cold');
  assert.deepEqual([...rows.keys()], ['a', 'b']);
});
test('parse: a cut row makes the toy missing', () => {
  const text = tsv([{ id: 'a', ff: 10 }]) + 'b\t1\t55\n';
  assert.equal(parseRun(text).rows.has('b'), false);
});
test('parse: two chunks joined without a newline cut the last row', () => {
  const text = tsv([{ id: 'a', ff: 9000, noisy: 1 }]).trimEnd() + tsv([{ id: 'b', ff: 20, noisy: 0 }]);
  assert.equal(parseRun(text).rows.has('a'), false);
  assert.equal(parseRun(text).rows.get('b').ff, 20);
});
test('parse: a bad ff cell cuts the row', () => assert.equal(parseRun(tsv([{ id: 'a', ff: '12x', noisy: 0 }])).rows.has('a'), false));
test('parse: an empty noisy cell cuts the row', () => assert.equal(parseRun(tsv([{ id: 'a', ff: 12, noisy: '' }])).rows.has('a'), false));
test('parse: a row with extra cells is cut', () => assert.equal(parseRun(tsv([{ id: 'a', ff: 12, noisy: 0 }]).trimEnd() + '\t7\n').rows.has('a'), false));
test('parse: a cut last line drops an earlier row of the toy', () => {
  const text = tsv([{ id: 'a', ff: 10 }]) + 'a\t1\t5\n';
  assert.equal(parseRun(text).rows.has('a'), false);
});

const scope = [
  { id: 'a', shelf: 'main', tier: 'S', series: null },
  { id: 'b', shelf: 'main', tier: 'A', series: null },
  { id: 'c', shelf: 'slate', tier: null, series: null },
  { id: 'd', shelf: 'slate', tier: null, series: null },
  { id: 'e', shelf: 'main', tier: 'B', series: null },
];
const sample = () => {
  const { meta, rows } = parseRun(tsv([
    { id: 'a', cold: 1, ff: 2500 },
    { id: 'b', cold: 1, ff: 4000, linkStart: 100, linkEnd: 3500 },
    { id: 'c', cold: 1, ff: 9000, assetEnd: 8000 },
    { id: 'd', cold: 1, ff: null },
    { id: 'e', cold: 1, ff: 900, fail: 1 },
  ]));
  return scoreboard(meta, rows, scope, { c: 'stimming-zzzz' });
};
test('scoreboard: header, percents and the not-passing line', () => {
  const t = sample();
  assert.match(t, /commit=abc123/);
  assert.match(t, /Pass at 5 s: 40%/);
  assert.match(t, /Target at 3 s: 20%/);
  assert.match(t, /Noisy, unmarked and failed toys count as not passing\./);
});
test('scoreboard: percent rounds down', () => {
  const sc = Array.from({ length: 130 }, (_, i) => ({ id: `t${i}`, shelf: 'main', tier: null, series: null }));
  const rows = new Map(sc.map((t, i) => [t.id, row({ id: t.id, ff: i < 123 ? 2000 : 9000 })]));
  assert.match(scoreboard({ mode: 'cold' }, rows, sc, {}), /Pass at 5 s: 94%/);
});
test('scoreboard: summary counts state by shelf', () => {
  assert.match(sample(), /\| target \| 1 \| 0 \|/);
  assert.match(sample(), /\| failed \| 1 \| 0 \|/);
  assert.match(sample(), /\| unmarked \| 0 \| 1 \|/);
});
test('scoreboard: failed first, then unmarked, then slowest first, with bean', () => {
  const lines = sample().split('\n').filter(l => /^\| [a-e] \|/.test(l));
  assert.deepEqual(lines.map(l => l.split('|')[1].trim()), ['e', 'd', 'c', 'b', 'a']);
  assert.match(lines[2], /\| c \| - \| slate \| 9000 \| slow \| assets \| stimming-zzzz \|/);
  assert.match(lines[3], /\| b \| A \| main \| 4000 \| pass \| shader \| - \|/);
});

test('cli: a missing toy exits 1 and names it', () => {
  const [first, second] = full().map(s => s.id);
  const p = temp('r.tsv', tsv([{ id: first, cold: 1, ff: 500, noisy: 0 }]));
  const r = run([p]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /missing/);
  assert.ok(r.stderr.includes(second));
});
test('cli: busy PC with --write exits 1 and writes nothing', () => {
  const out = new URL('docs/perf/SCOREBOARD.md', root);
  const before = existsSync(out) ? readFileSync(out, 'utf8') : null;
  const ids = full().map(s => s.id);
  const rows = ids.map((id, i) => ({ id, cold: 1, ff: 1000, noisy: i < 10 ? 1 : 0 }));
  const r = run([temp('r.tsv', tsv(rows)), '--write']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /busy PC/);
  assert.ok(r.stderr.includes(ids[0]));
  assert.equal(existsSync(out) ? readFileSync(out, 'utf8') : null, before);
});
test('cli: --base with another mode exits 1', () => {
  const ids = full().map(s => s.id);
  const mk = meta => temp('r.tsv', tsv(ids.map(id => ({ id, cold: 1, ff: 1000 })), { meta }));
  const r = run([mk(META), '--base', mk(META.replace('mode=cold', 'mode=warm'))]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /mode/);
});
test('cli: a run with no mode exits 1', () => {
  const ids = full().map(s => s.id);
  const r = run([temp('r.tsv', tsv(ids.map(id => ({ id, cold: 1, ff: 1000, noisy: 0 })), { meta: '# date=x' }))]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /mode/);
});
test('cli: an empty base exits 1', () => {
  const ids = full().map(s => s.id);
  const r = run([temp('r.tsv', tsv(ids.map(id => ({ id, cold: 1, ff: 1000, noisy: 0 })))), '--base', temp('b.tsv', tsv([]))]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /base/);
});
test('cli: bad arguments exit 2', () => {
  assert.equal(run([]).status, 2);
  assert.equal(run(['x.tsv', '--nope']).status, 2);
  assert.equal(run(['x.tsv', '--base']).status, 2);
});
test('cli: a clean run exits 0 and a regression exits 1', () => {
  const ids = full().map(s => s.id);
  const mk = ff0 => temp('r.tsv', tsv(ids.map((id, i) => ({ id, cold: 1, ff: i === 0 ? ff0 : 1000 }))));
  assert.equal(run([mk(1000)]).status, 0);
  const r = run([mk(9000), '--base', mk(1000)]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, new RegExp(ids[0]));
});
