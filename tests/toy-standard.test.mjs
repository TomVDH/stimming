// The toy standard (docs/standards/code.md, controls.md), as far as a script can read it.
// It reads main-shelf toys: a version and no archive mark in toys.json.
// OWED lists today's faults. A fixed entry fails too, so each list only gets shorter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { DEV_ROWS } from '../shared/devrows.js';
import { onShelf } from '../tools/assemble-site.mjs';
import { classify } from '../tools/threeaudit.mjs';
import { OWED } from './toy-owed.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TOYS = JSON.parse(readFileSync(join(ROOT, 'toys.json'), 'utf8'));
// Postcards has no folder of its own.
const SHELF = Object.keys(TOYS).filter(id => onShelf(TOYS[id]) && existsSync(join(ROOT, id, 'index.html')));
const run = (tool, ...args) => execFileSync(process.execPath, [join(ROOT, tool), ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });

/** The toy's own source: no bundle, bake page, probe or built .js beside its .ts. */
function source(id) {
  const out = [];
  const walk = dir => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, f.name);
      if (f.isDirectory()) { if (!/^(dist|node_modules|bake|dev|qa|archive|protos|stages)$/.test(f.name)) walk(p); }
      else if (/\.(ts|js|mjs)$|^index\.html$/.test(f.name) && !/^(spike|probe)-/.test(f.name) && !(f.name.endsWith('.js') && existsSync(p.replace(/\.js$/, '.ts')))) out.push(readFileSync(p, 'utf8'));
    }
  };
  walk(join(ROOT, id));
  return out.join('\n');
}
const SOURCE = new Map(SHELF.map(id => [id, source(id)]));

/** The faults found and the faults owed must be the same list. */
function holds(name, found, fix) {
  const owed = new Set(OWED[name]), now = new Set(found);
  assert.deepEqual([...now].filter(x => !owed.has(x)), [], `New fault. ${fix}`);
  assert.deepEqual([...owed].filter(x => !now.has(x)), [], `Fixed: take it off OWED.${name} in tests/toy-owed.mjs`);
}

test('a three.js toy loads the pinned version', () => {
  const old = SHELF.filter(id => TOYS[id].tech?.tier === 'three' && classify(readFileSync(join(ROOT, id, 'index.html'), 'utf8')) !== 'r187');
  holds('three', old, 'Copy the importmap from docs/standards/code.md, Libraries.');
});

test('a toy is TypeScript', () => {
  holds('typescript', SHELF.filter(id => !existsSync(join(ROOT, id, 'src/main.ts'))), 'See docs/standards/typescript.md.');
});

test('a toy has a complete doc', () => {
  const heads = t => [...t.matchAll(/^## (.+)$/gm)].map(m => m[1].trim());
  const want = heads(readFileSync(join(ROOT, 'docs/toys/_template.md'), 'utf8')).filter(h => h !== 'Legacy build');
  const found = SHELF.filter(id => {
    const p = join(ROOT, `docs/toys/${id}.md`);
    if (!existsSync(p)) return true;
    const has = heads(readFileSync(p, 'utf8'));
    return want.some(h => !has.includes(h));
  });
  holds('doc', found, 'Give docs/toys/<id>.md every section of docs/toys/_template.md; an empty one says "None."');
});

test('a toy keeps no copy of a shared effect', () => {
  const hand = JSON.parse(run('tools/stackaudit.mjs', '--hand'));
  holds('copies', SHELF.flatMap(id => (hand[id] ?? []).map(m => `${id}: ${m}`)), 'Use the shared module (docs/build/finish-toy.md, step 4). A wrong hit: fix its pattern in tools/stackaudit.mjs.');
});

test('a toy loads through the shared preload', () => {
  holds('preload', SHELF.filter(id => !/\btoyLoad\(/.test(SOURCE.get(id))), 'Load through toyLoad() of shared/stim.js (docs/standards/code.md, Loading).');
});

test('help lists every key', () => {
  const out = run('tools/helpcheck.mjs').split('\n'), found = [];
  let id = '';
  for (const l of out) {
    const head = l.match(/^(\S+) \(/);
    if (head) id = head[1];
    else if (l.startsWith('  ') && !l.includes('not checked') && SHELF.includes(id)) found.push(`${id}: ${l.trim()}`);
  }
  holds('help', found, 'See docs/standards/controls.md, Help.');
});

test('Dev rows of a shared module come from its front', () => {
  const mods = Object.keys(DEV_ROWS).join('|'), hand = new RegExp(`\\bid:\\s*['"\`](${mods})\\.\\w+['"\`]`, 'g');
  holds('devRows', SHELF.flatMap(id => [...new Set([...SOURCE.get(id).matchAll(hand)].map(m => `${id}: ${m[1]}`))]), 'Use fxRows() or moduleRows() (docs/standards/controls.md, Dev menu).');
});
