// Port check: proves each <id>/src/**/*.ts equals its old <id>/**/*.js after type stripping.
// Usage: node tools/portcmp.mjs <toy-id> [--base <git-ref>]
// Import paths compare by the file they name, so a moved file may gain ../ or .ts.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, relative, sep, posix } from 'node:path';
import ts from 'typescript';

const args = process.argv.slice(2);
const id = args[0];
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'HEAD';
if (!id) { console.error('usage: node tools/portcmp.mjs <toy-id> [--base <git-ref>]'); process.exit(1); }
const root = process.cwd();
const src = join(root, id, 'src');
const strip = (code) => ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, removeComments: true, verbatimModuleSyntax: true } }).outputText;

// Rewrites each relative import path to the repo path it names, without its extension.
const norm = (code, fileRel) => code.replace(/(from\s*|import\s*\(\s*|import\s+)(['"])(\.{1,2}\/[^'"]+)\2/g, (m, pre, q, spec) => {
  let p = posix.normalize(posix.join(posix.dirname(fileRel), spec)).replace(/\.(ts|js)$/, '');
  p = p.replace(new RegExp(`^${id}/src/`), `${id}/`);
  return `${pre}${q}@/${p}${q}`;
});

const files = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.ts') && !n.endsWith('.d.ts')) files.push(relative(root, p).split(sep).join('/')); } };
if (existsSync(src)) walk(src);
let same = 0; const bad = [];
for (const f of files) {
  const oldRel = f.replace(`${id}/src/`, `${id}/`).replace(/\.ts$/, '.js');
  let old;
  try { old = execFileSync('git', ['show', `${base}:${oldRel}`], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { bad.push(`${f}: no ${oldRel} at ${base}`); continue; }
  const a = norm(strip(old), oldRel).split('\n'), b = norm(strip(readFileSync(join(root, f), 'utf8')), f).split('\n');
  const i = a.findIndex((l, k) => l !== b[k]);
  if (i < 0 && a.length === b.length) { same++; continue; }
  const k = i < 0 ? Math.min(a.length, b.length) : i;
  bad.push(`${f}: differs at stripped line ${k + 1}\n      old: ${(a[k] ?? '(none)').trim().slice(0, 140)}\n      new: ${(b[k] ?? '(none)').trim().slice(0, 140)}`);
}
console.log(`portcmp ${id}: ${same} of ${files.length} files the same`);
if (bad.length) { for (const x of bad) console.log('  - ' + x); process.exit(1); }
console.log('clean');
