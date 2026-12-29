// Split check: proves that a split of a toy's src/ moved code word for word.
// Usage: node tools/splitcmp.mjs <toy-id> [--base <git-ref>] [--src <folder>]
// Guide: docs/reference/split-tool.md. Exit code 0 means the split is clean.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative, dirname, resolve, sep } from 'node:path';
import ts from 'typescript';
import { graphProblems } from './splitlib.mjs';

const args = process.argv.slice(2);
const id = args[0];
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'HEAD';
if (!id) { console.error('usage: node tools/splitcmp.mjs <toy-id> [--base <git-ref>] [--src <folder>]'); process.exit(1); }
const root = process.cwd();
// --src reads the new files from another folder, for a trial split.
const srcDir = args.includes('--src') ? resolve(args[args.indexOf('--src') + 1]) : join(root, id, 'src');
const isCode = (f) => (f.endsWith('.ts') && !f.endsWith('.d.ts')) || f.endsWith('.glsl');

// Reads the old files from git and the new files from disk.
const oldFiles = new Map();
const listed = execFileSync('git', ['ls-tree', '-r', '--name-only', base, `${id}/src`], { encoding: 'utf8' }).split('\n').filter(f => f && isCode(f));
for (const f of listed) oldFiles.set(f.slice(id.length + 5), execFileSync('git', ['show', `${base}:${f}`], { encoding: 'utf8', maxBuffer: 64 << 20 }));
const newFiles = new Map();
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (isCode(n)) newFiles.set(relative(srcDir, p).split(sep).join('/'), readFileSync(p, 'utf8')); } };
if (existsSync(srcDir)) walk(srcDir);

// Finds the state object: state.ts exports one const object literal.
let stateName = null; let stateProps = new Map();
const errors = [];
const stateSrc = newFiles.get('state.ts');
// TypeScript's own transpile keeps every name; esbuild renames shadowed names.
const strip = (code) => ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, removeComments: true, verbatimModuleSyntax: false, isolatedModules: true } }).outputText;
if (stateSrc && !oldFiles.has('state.ts')) {
  const js = ts.createSourceFile('state.js', strip(stateSrc), ts.ScriptTarget.ES2022, true);
  for (const st of js.statements) {
    if (!ts.isVariableStatement(st)) continue;
    for (const d of st.declarationList.declarations) {
      if (d.initializer && ts.isObjectLiteralExpression(d.initializer) && ts.isIdentifier(d.name)) {
        stateName = d.name.text;
        for (const p of d.initializer.properties) {
          if (ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) stateProps.set(p.name.text, p.initializer.getText(js));
          else errors.push(`state.ts: property ${p.getText(js).slice(0, 60)} is not a plain name: value pair`);
        }
      }
    }
  }
  if (!stateName) errors.push('state.ts: no exported const object literal');
}
if (stateName) for (const [f, code] of oldFiles) if (new RegExp(`\\b${stateName}\\b`).test(code)) errors.push(`the old ${f} already uses the name ${stateName}: pick another state name`);

// A plain string value compares by its text, so a .glsl file matches its old template string.
const plainString = (n) => n && (ts.isNoSubstitutionTemplateLiteral(n) || ts.isStringLiteral(n));
// A shorthand property { x } becomes { x: <state>.x }: both read the same.
const unState = (s) => stateName ? s.replace(new RegExp(`\\b([A-Za-z_$][\\w$]*): ${stateName}\\.\\1\\b`, 'g'), (m, p) => (stateProps.has(p) ? p : m)).replace(new RegExp(`\\b${stateName}\\.([A-Za-z_$][\\w$]*)\\b`, 'g'), (m, p) => (stateProps.has(p) ? p : m)) : s;
const undef = (s) => s === undefined || s === 'void 0' || s === 'undefined';

// Reads one file: its declarations by name, its run-time steps in order, its local imports.
function scan(path, code, side) {
  const out = { decls: new Map(), seq: [], imports: [] };
  if (path.endsWith('.glsl')) return out;
  const js = ts.createSourceFile(path + '.js', strip(code), ts.ScriptTarget.ES2022, true);
  const text = (n) => unState(n.getText(js)).replace(/^export\s+(default\s+)?/, '');
  for (const st of js.statements) {
    if (ts.isImportDeclaration(st)) {
      const spec = st.moduleSpecifier.text;
      if (spec.startsWith('.')) {
        const target = relative(srcDir, resolve(srcDir, dirname(path), spec)).split(sep).join('/').replace(/\.js$/, '.ts');
        out.imports.push(target);
        const def = st.importClause?.name?.text;
        if (def && spec.endsWith('.glsl')) {
          const glsl = (side === 'new' ? newFiles : oldFiles).get(target);
          if (glsl !== undefined) out.decls.set(def, `${def} = ${JSON.stringify(glsl)}`);
        }
      }
      continue;
    }
    if (ts.isExportDeclaration(st)) continue;
    if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name) { out.decls.set(st.name.text, text(st)); continue; }
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        const name = d.name.getText(js);
        const init = d.initializer ? (plainString(d.initializer) ? JSON.stringify(d.initializer.text) : unState(d.initializer.getText(js))) : 'void 0';
        out.decls.set(name, `${name} = ${init}`);
        out.seq.push(`decl ${name}`);
      }
      continue;
    }
    // A state write in main stands for the old declaration, at the same place.
    if (stateName && ts.isExpressionStatement(st) && ts.isBinaryExpression(st.expression) && st.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const l = st.expression.left;
      // A write to a name the old file did not declare stays a run-time step.
      // Only the first write of a placeholder stands for the declaration.
      if (side === 'new' && ts.isPropertyAccessExpression(l) && ts.isIdentifier(l.expression) && l.expression.text === stateName && stateProps.has(l.name.text) && undef(stateProps.get(l.name.text)) && !out.assigned?.has(l.name.text) && olds.get(path)?.decls.has(l.name.text)) {
        const name = l.name.text, r = st.expression.right;
        out.decls.set(name, `${name} = ${plainString(r) ? JSON.stringify(r.text) : unState(r.getText(js))}`);
        out.seq.push(`decl ${name}`);
        out.assigned = (out.assigned || new Set()).add(name);
        continue;
      }
    }
    out.seq.push('run ' + text(st));
  }
  return out;
}

const olds = new Map([...oldFiles].map(([f, c]) => [f, scan(f, c, 'old')]));
const news = new Map([...newFiles].filter(([f]) => f !== 'state.ts' || oldFiles.has('state.ts')).map(([f, c]) => [f, scan(f, c, 'new')]));

// State properties count as declarations, unless main writes them at run time.
const assignedInMain = news.get('main.ts')?.assigned || new Set();
const stateDecls = new Map();
for (const [p, v] of stateProps) {
  const js = ts.createSourceFile('v.js', `(${v})`, ts.ScriptTarget.ES2022, true);
  const e = js.statements[0].expression.expression;
  const val = plainString(e) ? JSON.stringify(e.text) : unState(v);
  if (assignedInMain.has(p)) { if (!undef(val) && val !== 'null') errors.push(`state.ts: ${p} has a value and main also writes it; keep one`); continue; }
  // A let with no value reads as void 0; state.ts writes undefined.
  stateDecls.set(p, `${p} = ${val === 'undefined' ? 'void 0' : val}`);
}

// Every old declaration must exist in the new files as often, with the same text.
// Two files may each hold a helper with one name, as before the split.
const oldDecl = new Map(); const newDecl = new Map();
const add = (m, n, f, t) => { if (!m.has(n)) m.set(n, []); m.get(n).push({ f, t }); };
for (const [f, s] of olds) for (const [n, t] of s.decls) add(oldDecl, n, f, t);
for (const [f, s] of news) for (const [n, t] of s.decls) add(newDecl, n, f, t);
for (const [n, t] of stateDecls) { if (newDecl.has(n)) errors.push(`${n} is a state property and a declaration in ${newDecl.get(n)[0].f}`); add(newDecl, n, 'state.ts', t); }
const firstDiff = (a, b) => { const x = a.split('\n'), y = b.split('\n'); for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return `line ${i + 1}:\n      old: ${(x[i] ?? '(none)').trim().slice(0, 140)}\n      new: ${(y[i] ?? '(none)').trim().slice(0, 140)}`; return ''; };
let same = 0, total = 0;
for (const [n, os] of oldDecl) {
  total += os.length;
  const ns = newDecl.get(n) || [];
  if (!ns.length) { errors.push(`missing: ${n} (was in ${os.map(o => o.f).join(', ')})`); continue; }
  if (ns.length > os.length) errors.push(`${n} is declared ${ns.length} times (${ns.map(m => m.f).join(', ')}); it was ${os.length}`);
  const left = [...ns];
  for (const o of os) {
    const k = left.findIndex(m => m.t === o.t);
    if (k >= 0) { left.splice(k, 1); same++; }
    else if (left.length) { const m = left.shift(); errors.push(`changed: ${n} (now in ${m.f}) ${firstDiff(o.t, m.t)}`); }
    else errors.push(`missing: ${n} (was in ${o.f})`);
  }
}
for (const [n, ms] of newDecl) if (!oldDecl.has(n)) errors.push(`new name: ${n} in ${ms.map(m => m.f).join(', ')}`);

// Run-time steps keep their file and their order; new files hold none.
for (const [f, s] of news) {
  const o = olds.get(f);
  const runs = s.seq.filter(x => x.startsWith('run '));
  if (!o) { if (runs.length) errors.push(`${f} is a new file with ${runs.length} run-time statements; only main.ts runs code at load. First: ${runs[0].slice(4, 100)}`); continue; }
  const keep = new Set(s.seq);
  const want = o.seq.filter(x => x.startsWith('run ') || keep.has(x));
  const got = s.seq.filter(x => x.startsWith('run ') || o.seq.includes(x));
  for (let i = 0; i < Math.max(want.length, got.length); i++) {
    if (want[i] !== got[i]) { errors.push(`${f}: run-time order differs at step ${i + 1}:\n      old: ${(want[i] ?? '(none)').slice(0, 140)}\n      new: ${(got[i] ?? '(none)').slice(0, 140)}`); break; }
  }
}
for (const f of olds.keys()) if (!news.has(f) && !newFiles.has(f)) errors.push(`file gone: ${f}`);

// No value is read at load before its file runs.
errors.push(...graphProblems(srcDir, newFiles));

console.log(`splitcmp ${id}: base ${base}; ${oldFiles.size} old files, ${newFiles.size} new files; ${same} of ${total} declarations the same${stateName ? `; state object ${stateName} (${stateProps.size} properties)` : ''}`);
if (errors.length) { console.log(`${errors.length} problems:`); for (const e of errors) console.log('  - ' + e); process.exit(1); }
console.log('clean');
