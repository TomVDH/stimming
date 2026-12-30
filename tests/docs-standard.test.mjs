// The form of the rule files (docs/standards/agents.md, How a rule file is written).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(ROOT, f), 'utf8');
const md = dir => readdirSync(join(ROOT, dir)).filter(f => f.endsWith('.md')).map(f => `${dir}/${f}`);
const nested = readdirSync(ROOT, { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(join(ROOT, d.name, 'AGENTS.md'))).map(d => `${d.name}/AGENTS.md`);
const BUILD = md('docs/build'), START = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'];
// ADJUDANT.md is generated, so it is not held here.
const LOOK = ['DESIGN.md', 'docs/menu.md', 'docs/reference/bar.md', 'docs/reference/cursor-lab.md'];
const RULES = [...START, ...nested, ...md('docs/standards'), ...BUILD, ...LOOK];
// The menu's deal changes on these days: the dates are the rule.
const DATED = /^docs\/menu\.md:.*(2026-12-21|2027-01-01)/;
// A git-ignored output, and a file that a bean only proposes.
const ABSENT = new Set(['shaderbench/baked/index.json', 'shared/catalog/zoom.ts']);
const lines = f => read(f).trimEnd().split('\n');

test('a rule file holds no date and no quote', () => {
  const found = RULES.flatMap(f => lines(f).flatMap((l, i) => /\b20\d\d-\d\d-\d\d\b|\bTom(, 20|: ["“'])/.test(l) && !DATED.test(`${f}: ${l}`) ? [`${f}:${i + 1}`] : []));
  assert.deepEqual(found, [], 'Put the date and the reason in docs/decisions.md');
});

test('the start file and the build plans stay short', () => {
  assert.ok(lines('AGENTS.md').length < 100, 'AGENTS.md: under 100 lines');
  assert.deepEqual(BUILD.filter(f => lines(f).length > 150), [], 'a build plan: 150 lines at most');
  const long = lines('shared/AGENTS.md').filter(l => l.startsWith('| ') && l.length > 420).map(l => l.slice(0, 60));
  assert.deepEqual(long, [], 'shared/AGENTS.md: one line per module; long notes go in docs/reference/shared/');
});

test('AGENTS.md leads to every build plan and standard', () => {
  const start = read('AGENTS.md');
  assert.deepEqual([...BUILD, ...md('docs/standards')].filter(f => !start.includes(f)), []);
});

test('no start file or build plan sends an agent to an old plan for a rule', () => {
  const found = [...START, ...BUILD].flatMap(f => [...read(f).matchAll(/docs\/plans\/[\w-]+\.md/g)].map(m => `${f}: ${m[0]}`));
  assert.deepEqual(found.filter(x => !x.includes('planetarium-moon.md')), []);
});

test('every file that a rule file names exists', () => {
  const missing = [];
  for (const f of [...RULES, 'docs/decisions.md', ...md('docs/reference').filter(p => !/modules|shader-use/.test(p)), ...md('docs/reference/shared')]) {
    const text = read(f), here = dirname(f);
    const links = [...text.matchAll(/\]\((?!https?:|#)([^)#?\s]+)/g)].map(m => m[1]).map(p => relative(ROOT, join(ROOT, here, p)));
    for (const p of links) if (!existsSync(join(ROOT, p))) missing.push(`${f}: ${p}`);
    if (f.startsWith('docs/reference/shared/')) continue;
    const named = [...text.matchAll(/`((?:docs|shared|tools|tests|shaderbench|\.claude)\/[\w./-]+\.(?:md|ts|js|mjs|json|css|sh))`/g)].map(m => m[1]);
    // A built .js stands for its .ts source.
    for (const p of named) if (!ABSENT.has(p) && ![p, p.replace(/\.js$/, '.ts')].some(x => existsSync(join(ROOT, x)))) missing.push(`${f}: ${p}`);
  }
  assert.deepEqual(missing, []);
});

test('every note on a shared module is linked from shared/AGENTS.md', () => {
  const index = read('shared/AGENTS.md');
  assert.deepEqual(md('docs/reference/shared').filter(f => !index.includes(`(../${f})`)), []);
});
