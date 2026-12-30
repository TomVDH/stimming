// Shared checks for the split tools: tools/splitmove.mjs and tools/splitcmp.mjs.
// Guide: docs/reference/split-tool.md.
import { dirname, resolve, relative, sep } from 'node:path';
import ts from 'typescript';

// Gives the src/ file that a relative import names, or null.
export function localTarget(srcDir, files, from, spec) {
  if (!spec.startsWith('.')) return null;
  const rel = relative(srcDir, resolve(srcDir, dirname(from), spec)).split(sep).join('/');
  if (rel.startsWith('..')) return null;
  const t = rel.replace(/\.js$/, '.ts');
  return files.has(t) ? t : files.has(rel + '.ts') ? rel + '.ts' : null;
}

// Collects the names a top-level statement reads at load.
// Reads inside a function body wait for a call, so they do not count.
function loadReads(st) {
  const out = new Set();
  const visit = (n) => {
    if (ts.isFunctionLike(n) && !ts.isClassStaticBlockDeclaration?.(n)) {
      // A function body runs later; a parameter default also waits for the call.
      return;
    }
    if (ts.isClassDeclaration(n) || ts.isClassExpression(n)) {
      n.heritageClauses?.forEach(visit);
      for (const m of n.members) {
        if (m.name && ts.isComputedPropertyName(m.name)) visit(m.name);
        const isStatic = m.modifiers?.some(x => x.kind === ts.SyntaxKind.StaticKeyword);
        if (ts.isPropertyDeclaration(m) && isStatic && m.initializer) visit(m.initializer);
        if (ts.isClassStaticBlockDeclaration?.(m)) ts.forEachChild(m.body, visit);
      }
      return;
    }
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      if (ts.isPropertyAccessExpression(p) && p.name === n) return;
      if (ts.isPropertyAssignment(p) && p.name === n) return;
      out.add(n.text);
    }
    if (ts.isTypeNode(n)) return;
    ts.forEachChild(n, visit);
  };
  if (ts.isVariableStatement(st)) st.declarationList.declarations.forEach(d => d.initializer && visit(d.initializer));
  else if (ts.isClassDeclaration(st)) visit(st);
  else if (ts.isExpressionStatement(st) || ts.isIfStatement(st) || ts.isForStatement(st) || ts.isForOfStatement(st)) visit(st);
  return out;
}

// Reads the import lines and the load-time reads of every file.
function scanGraph(srcDir, files) {
  const graph = new Map();
  const loadEdges = [];
  for (const [f, text] of files) {
    const sf = ts.createSourceFile(f, text, ts.ScriptTarget.ES2022, true);
    const bind = new Map();
    const targets = [];
    for (const st of sf.statements) {
      if (!ts.isImportDeclaration(st)) continue;
      const t = localTarget(srcDir, files, f, st.moduleSpecifier.text);
      if (!t) continue;
      const c = st.importClause;
      if (c?.isTypeOnly) continue;
      const nb = c?.namedBindings;
      const names = [];
      if (c?.name) names.push(c.name.text);
      if (nb && ts.isNamespaceImport(nb)) names.push(nb.name.text);
      if (nb && ts.isNamedImports(nb)) nb.elements.forEach(e => { if (!e.isTypeOnly) names.push(e.name.text); });
      if (!names.length && c) continue;
      targets.push(t);
      names.forEach(n => bind.set(n, t));
    }
    graph.set(f, targets);
    if (f === 'main.ts') continue;
    for (const st of sf.statements) for (const n of loadReads(st)) if (bind.has(n)) loadEdges.push({ f, t: bind.get(n), n });
  }
  return { graph, loadEdges };
}

// Gives the order in which the files run: a module runs after the modules it imports,
// and a module already on the way is skipped, as ES modules do.
function evalOrder(graph) {
  const order = new Map(); const state = new Map();
  const visit = (f) => { state.set(f, 1); for (const t of graph.get(f) || []) if (!state.has(t)) visit(t); state.set(f, 2); order.set(f, order.size); };
  visit('main.ts');
  for (const f of graph.keys()) if (!state.has(f)) visit(f);
  return order;
}

// Ranks the files so a file that reads another at load comes first in each import list.
// Then the read file runs first, even inside a cycle.
export function loadRank(srcDir, files) {
  const { loadEdges } = scanGraph(srcDir, files);
  const out = new Map(); for (const e of loadEdges) { if (!out.has(e.f)) out.set(e.f, new Set()); out.get(e.f).add(e.t); }
  const rank = new Map(); const seen = new Set();
  const post = [];
  const visit = (f) => { if (seen.has(f)) return; seen.add(f); for (const t of out.get(f) || []) visit(t); post.push(f); };
  [...files.keys()].sort().forEach(visit);
  post.reverse().forEach((f, i) => rank.set(f, i));
  return rank;
}

// Checks the import graph of the new files.
// A module reads another module at load only when that module runs first.
// A module reads a value of main.ts only inside a function.
export function graphProblems(srcDir, files) {
  const errors = [];
  const { graph, loadEdges } = scanGraph(srcDir, files);
  const order = evalOrder(graph);
  for (const e of loadEdges) if (e.t === 'main.ts' || !(order.get(e.t) < order.get(e.f))) errors.push(`${e.f} reads ${e.n} from ${e.t} at load, but ${e.t} runs later: put ${e.n} in ${e.f}, or move the part of ${e.f} that reads it`);
  return errors;
}
