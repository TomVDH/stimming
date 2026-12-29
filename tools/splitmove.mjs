// Split move: moves top-level parts of a toy's src/ files and rewrites the local imports.
// Usage:
//   node tools/splitmove.mjs <toy-id> <file.ts> <name> [<name> ...]   moves declarations to src/<file.ts>
//   node tools/splitmove.mjs <toy-id> --state <name> [<name> ...]     puts lets and run-time values on the state object
//   node tools/splitmove.mjs <toy-id> --plan <moves.json>              moves to many files: [{ "to": "x.ts", "names": [...] }]
//   node tools/splitmove.mjs <toy-id> --imports                        rewrites the local imports only
// Options: --src <folder> works on another folder; --dry prints and writes nothing.
// Guide: docs/reference/split-tool.md. Run tools/splitcmp.mjs after each move.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, relative, dirname, resolve, sep, posix } from 'node:path';
import ts from 'typescript';
import { graphProblems, loadRank } from './splitlib.mjs';

const argv = process.argv.slice(2);
const flag = (f) => { const i = argv.indexOf(f); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const has = (f) => { const i = argv.indexOf(f); if (i < 0) return false; argv.splice(i, 1); return true; };
const srcOpt = flag('--src');
const planOpt = flag('--plan');
const dry = has('--dry');
const stateMode = has('--state');
const importsOnly = has('--imports');
const [id, ...rest] = argv;
const usage = 'usage: node tools/splitmove.mjs <toy-id> (<file.ts> <name>... | --state <name>... | --imports) [--src <folder>] [--dry]';
if (!id || (!stateMode && !importsOnly && !planOpt && rest.length < 2) || (stateMode && !rest.length)) { console.error(usage); process.exit(1); }
const root = process.cwd();
const srcDir = srcOpt ? resolve(srcOpt) : join(root, id, 'src');
if (!existsSync(join(srcDir, 'main.ts'))) { console.error(`no main.ts in ${srcDir}`); process.exit(1); }
const fail = (msg) => { console.error('splitmove: ' + msg); console.error('Nothing was written.'); process.exit(1); };

// Reads every TypeScript file of the toy into memory.
const files = new Map();
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.ts') && !n.endsWith('.d.ts')) files.set(relative(srcDir, p).split(sep).join('/'), readFileSync(p, 'utf8')); } };
walk(srcDir);
const before = new Map(files);
const parse = (f, text) => ts.createSourceFile(f, text, ts.ScriptTarget.ES2022, true);

// Lists the names that one top-level statement declares.
function declNames(st) {
  if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) && st.name) return [st.name.text];
  if (ts.isVariableStatement(st)) {
    const out = [];
    const add = (n) => { if (ts.isIdentifier(n)) out.push(n.text); else n.elements?.forEach(e => e.name && add(e.name)); };
    st.declarationList.declarations.forEach(d => add(d.name));
    return out;
  }
  return [];
}
const isTypeDecl = (st) => ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st);
const isExported = (st) => !!st.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
const isLocalSpec = (f, spec) => {
  if (!spec.startsWith('.')) return null;
  const abs = resolve(srcDir, dirname(f), spec);
  const rel = relative(srcDir, abs).split(sep).join('/');
  if (rel.startsWith('..')) return null;
  const ts1 = rel.replace(/\.js$/, '.ts');
  return files.has(ts1) ? ts1 : files.has(rel + '.ts') ? rel + '.ts' : null;
};

// Finds the top-level declarations of every file.
function index() {
  const owner = new Map();
  for (const [f, text] of files) {
    const sf = parse(f, text);
    for (const st of sf.statements) for (const n of declNames(st)) {
      if (!owner.has(n)) owner.set(n, []);
      owner.get(n).push({ f, st, sf });
    }
  }
  return owner;
}

// Finds the names a file reads but does not declare.
// One program with one file resolves the names inside that file.
function unresolved(f, text) {
  const host = ts.createCompilerHost({ noLib: true, noResolve: true });
  const read = host.getSourceFile;
  const abs = join(srcDir, f);
  host.getSourceFile = (p, v) => (p === abs ? parse(abs, text) : read(p, v));
  const program = ts.createProgram([abs], { noLib: true, noResolve: true, target: ts.ScriptTarget.ES2022 }, host);
  const sf = program.getSourceFile(abs); const checker = program.getTypeChecker();
  const out = new Set();
  const skip = (n) => {
    const p = n.parent;
    if ((ts.isPropertyAccessExpression(p) || ts.isQualifiedName(p)) && (p.name === n || p.right === n)) return true;
    if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p) || ts.isMethodDeclaration(p) || ts.isMethodSignature(p) || ts.isGetAccessor(p) || ts.isSetAccessor(p) || ts.isEnumMember(p)) && p.name === n) return true;
    if (ts.isBindingElement(p) && p.propertyName === n) return true;
    if (ts.isLabeledStatement(p) || ts.isBreakOrContinueStatement(p) || ts.isMetaProperty(p)) return true;
    if (ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) return true;
    return false;
  };
  const visit = (n) => {
    if (ts.isIdentifier(n) && !skip(n)) {
      const s = ts.isShorthandPropertyAssignment(n.parent) && n.parent.name === n ? checker.getShorthandAssignmentValueSymbol(n.parent) : checker.getSymbolAtLocation(n);
      // An unknown type name gets a symbol with no declaration.
      if (!s || !s.declarations?.length) out.add(n.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

// Rewrites the local import lines of every file from what each file reads.
function fixImports(rank = null) {
  const owner = index();
  // Collects the outside imports, so a moved part keeps its library names.
  const outside = new Map();
  for (const [f, text] of files) {
    const sf = parse(f, text);
    for (const st of sf.statements) {
      if (!ts.isImportDeclaration(st) || isLocalSpec(f, st.moduleSpecifier.text) || !st.importClause) continue;
      // A relative path is kept from src/, so another folder can rebase it.
      const raw = st.moduleSpecifier.text; const isRel = raw.startsWith('.');
      const spec = isRel ? posix.normalize(posix.join(posix.dirname(f), raw)) : raw;
      const c = st.importClause; const typeOnly = c.isTypeOnly;
      if (c.name) outside.set(c.name.text, { spec, isRel, kind: 'default', typeOnly, name: c.name.text });
      const nb = c.namedBindings;
      if (nb && ts.isNamespaceImport(nb)) outside.set(nb.name.text, { spec, isRel, kind: 'ns', typeOnly, name: nb.name.text });
      if (nb && ts.isNamedImports(nb)) for (const e of nb.elements) outside.set(e.name.text, { spec, isRel, kind: 'named', typeOnly: typeOnly || e.isTypeOnly, name: e.name.text, prop: e.propertyName?.text });
    }
  }
  const exportsNeeded = new Set();
  const errors = [];
  for (const [f, text0] of files) {
    // Drops the old local import lines; they come back from the reads.
    let sf = parse(f, text0);
    const drop = sf.statements.filter(st => ts.isImportDeclaration(st) && isLocalSpec(f, st.moduleSpecifier.text));
    // Remembers where each name came from, so a twin helper keeps its source.
    const was = new Map();
    for (const st of drop) { const nb = st.importClause?.namedBindings; if (nb && ts.isNamedImports(nb)) nb.elements.forEach(e => was.set(e.name.text, isLocalSpec(f, st.moduleSpecifier.text))); }
    let text = text0;
    for (const st of [...drop].reverse()) {
      let end = st.end; if (text[end] === '\n') end++;
      text = text.slice(0, st.getStart(sf)) + text.slice(end);
    }
    const own = new Set(); sf = parse(f, text);
    for (const st of sf.statements) declNames(st).forEach(n => own.add(n));
    const imported = new Set();
    for (const st of sf.statements) if (ts.isImportDeclaration(st) && st.importClause) {
      const c = st.importClause; if (c.name) imported.add(c.name.text);
      const nb = c.namedBindings; if (nb && ts.isNamespaceImport(nb)) imported.add(nb.name.text);
      if (nb && ts.isNamedImports(nb)) nb.elements.forEach(e => imported.add(e.name.text));
    }
    const need = [...unresolved(f, text)].filter(n => !own.has(n) && !imported.has(n));
    const local = new Map(); const ext = new Map();
    for (const n of need) {
      let o = [...new Map((owner.get(n) || []).filter(x => x.f !== f).map(x => [x.f, x])).values()];
      if (o.length > 1 && o.some(x => x.f === was.get(n))) o = o.filter(x => x.f === was.get(n));
      const bare = (x) => x.st.getText(x.sf).replace(/^export\s+/, '');
      if (o.length > 1 && o.every(x => bare(x) === bare(o[0]))) o = [o.sort((a, b) => a.f.localeCompare(b.f))[0]];
      if (o.length > 1) { errors.push(`${f} reads ${n}, which ${o.map(x => x.f).join(' and ')} declare in different ways: tell Claude`); continue; }
      if (o.length === 1) {
        // A part in main.ts must be a let or a run-time value; a module reads it only inside functions.
        if (o[0].f === 'main.ts' && !ts.isVariableStatement(o[0].st)) { errors.push(`${f} reads ${n} from main.ts: move ${n} in the same step`); continue; }
        if (!local.has(o[0].f)) local.set(o[0].f, []);
        local.get(o[0].f).push((isTypeDecl(o[0].st) ? 'type ' : '') + n);
        if (!isExported(o[0].st)) exportsNeeded.add(o[0].f + '\u0000' + n);
        continue;
      }
      const x = outside.get(n);
      if (x) {
        let s = x.isRel ? posix.relative(posix.dirname(f), x.spec) : x.spec;
        if (x.isRel && !s.startsWith('.')) s = './' + s;
        if (!ext.has(s)) ext.set(s, []);
        ext.get(s).push(x);
      }
    }
    // Writes one import line per local file, after the outside imports.
    const lines = [];
    for (const [s, xs] of ext) {
      for (const x of xs.filter(x => x.kind !== 'named')) lines.push(`import ${x.typeOnly ? 'type ' : ''}${x.kind === 'ns' ? '* as ' : ''}${x.name} from '${s}';`);
      const named = xs.filter(x => x.kind === 'named');
      if (named.length) lines.push(`import { ${named.map(x => (x.typeOnly ? 'type ' : '') + (x.prop ? `${x.prop} as ${x.name}` : x.name)).join(', ')} } from '${s}';`);
    }
    const byRank = (a, b) => (rank ? (rank.get(a[0]) ?? 1e9) - (rank.get(b[0]) ?? 1e9) : 0) || a[0].localeCompare(b[0]);
    for (const [t, ns] of [...local].sort(byRank)) {
      let spec = posix.relative(posix.dirname(f), t); if (!spec.startsWith('.')) spec = './' + spec;
      ns.sort((a, b) => a.replace(/^type /, '').localeCompare(b.replace(/^type /, '')));
      lines.push(`import { ${ns.join(', ')} } from '${spec}';`);
    }
    sf = parse(f, text);
    const lastImport = [...sf.statements].filter(ts.isImportDeclaration).pop();
    const at = lastImport ? lastImport.end + (text[lastImport.end] === '\n' ? 1 : 0) : leadingHeaderEnd(text);
    if (lines.length) text = text.slice(0, at) + lines.join('\n') + '\n' + text.slice(at);
    files.set(f, text);
  }
  if (errors.length) fail('\n  - ' + errors.join('\n  - '));
  // Adds export to each declaration that another file now imports.
  const byFile = new Map();
  for (const k of exportsNeeded) { const [f, n] = k.split('\u0000'); if (!byFile.has(f)) byFile.set(f, new Set()); byFile.get(f).add(n); }
  for (const [f, ns] of byFile) {
    let text = files.get(f);
    const sf = parse(f, text);
    const starts = sf.statements.filter(st => !isExported(st) && declNames(st).some(n => ns.has(n))).map(st => st.getStart(sf)).sort((a, b) => b - a);
    for (const p of starts) text = text.slice(0, p) + 'export ' + text.slice(p);
    files.set(f, text);
  }
}
// Keeps a file's first comment block above its import lines.
function leadingHeaderEnd(text) {
  const m = text.match(/^(\s*(\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*\n))*/);
  return m ? m[0].length : 0;
}

// Checks the import graph with the same rule as tools/splitcmp.mjs.
function checkGraph() {
  const errors = graphProblems(srcDir, files);
  if (errors.length) fail('\n  - ' + errors.join('\n  - '));
}

// Cuts one statement with its own comments, and gives its text and range.
function cut(text, sf, st) {
  let start = st.getFullStart();
  while (text[start] === '\n' || text[start] === ' ' || text[start] === '\t' || text[start] === '\r') start++;
  if (start > st.getStart(sf)) start = st.getStart(sf);
  let end = st.end;
  const trail = ts.getTrailingCommentRanges(text, end);
  if (trail?.length) end = trail[trail.length - 1].end;
  if (text[end] === '\n') end++;
  return { start, end, body: text.slice(start, end), declAt: st.getStart(sf) - start };
}

/* ---------- move declarations to a file ---------- */
function move(moves) {
  const to = new Map();
  for (const { to: target, names } of moves) {
    if (!target.endsWith('.ts')) fail(`the target ${target} must end in .ts`);
    if (target === 'main.ts' || target === 'state.ts') fail(`move parts out of main.ts, not into ${target}; use --state for the state object`);
    for (const n of names) { if (to.has(n)) fail(`${n} is listed for two files`); to.set(n, target); }
  }
  const owner = index();
  const want = new Set(to.keys());
  const picks = new Map();
  for (const n of want) {
    const target = to.get(n);
    let os = owner.get(n);
    if (!os) fail(`no top-level ${n} in src/`);
    // A helper that a module also declares moves from main.ts.
    if (new Set(os.map(o => o.f)).size > 1 && os.some(o => o.f === 'main.ts')) os = os.filter(o => o.f === 'main.ts');
    // Overload lines of one function move together.
    const overloads = os.length > 1 && os.every(o => o.f === os[0].f && ts.isFunctionDeclaration(o.st));
    if (os.length > 1 && !overloads) fail(`${n} is declared in ${os.map(o => o.f).join(' and ')}: move one of them by hand`);
    if (overloads) for (const o of os.slice(1)) picks.set(o.st, { f: o.f, st: o.st, sf: o.sf, target });
    const { f, st, sf } = os[0];
    if (f === target) fail(`${n} is already in ${target}`);
    if (ts.isVariableStatement(st) && !(st.declarationList.flags & ts.NodeFlags.Const)) fail(`${n} is a let: put it on the state object first (--state ${n})`);
    const all = declNames(st);
    const missing = all.filter(x => !want.has(x));
    if (missing.length) fail(`${n} shares its line with ${missing.join(', ')}: move them together`);
    if (all.some(x => to.get(x) !== target)) fail(`${all.join(', ')} share one line: send them to one file`);
    picks.set(st, { f, st, sf, target });
  }
  // Cuts from the bottom up, so earlier positions stay true.
  const chunks = [];
  const byFile = new Map();
  for (const p of picks.values()) { if (!byFile.has(p.f)) byFile.set(p.f, []); byFile.get(p.f).push(p); }
  for (const [f, ps] of byFile) {
    let text = files.get(f);
    const sf = parse(f, text);
    ps.sort((a, b) => b.st.getStart(sf) - a.st.getStart(sf));
    for (const p of ps) {
      const c = cut(text, sf, p.st);
      let body = c.body;
      if (!isExported(p.st)) body = body.slice(0, c.declAt) + 'export ' + body.slice(c.declAt);
      chunks.push({ f, pos: c.start, body, target: p.target });
      text = text.slice(0, c.start) + text.slice(c.end);
    }
    files.set(f, text.replace(/\n{3,}/g, '\n\n'));
  }
  chunks.sort((a, b) => (a.f === b.f ? a.pos - b.pos : a.f.localeCompare(b.f)));
  for (const target of new Set(chunks.map(c => c.target))) {
    const add = chunks.filter(c => c.target === target).map(c => c.body.replace(/\n*$/, '\n')).join('');
    const old = files.get(target);
    files.set(target, old ? old.replace(/\n*$/, '\n\n') + add : add);
  }
}

/* ---------- put lets and run-time values on the state object ---------- */
// A value is plain when it holds only literals: it can sit in state.ts.
function plain(n) {
  if (!n) return true;
  if (ts.isNumericLiteral(n) || ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isBigIntLiteral(n)) return true;
  if (n.kind === ts.SyntaxKind.TrueKeyword || n.kind === ts.SyntaxKind.FalseKeyword || n.kind === ts.SyntaxKind.NullKeyword) return true;
  if (ts.isIdentifier(n)) return n.text === 'undefined' || n.text === 'Infinity' || n.text === 'NaN';
  if (ts.isPrefixUnaryExpression(n)) return plain(n.operand);
  if (ts.isArrayLiteralExpression(n)) return n.elements.every(plain);
  if (ts.isObjectLiteralExpression(n)) return n.properties.every(p => ts.isPropertyAssignment(p) && !ts.isComputedPropertyName(p.name) && plain(p.initializer));
  if (ts.isAsExpression(n) || ts.isParenthesizedExpression(n) || ts.isSatisfiesExpression?.(n)) return plain(n.expression);
  if (ts.isNewExpression(n)) return ts.isIdentifier(n.expression) && /^(Map|Set|WeakMap|WeakSet|Array|(Float|Int|Uint)(8|16|32|64)(Clamped)?Array)$/.test(n.expression.text) && (n.arguments || []).every(plain);
  return false;
}
const STATE_NAMES = ['st', 'state', 'game', 'live', 'toy', 'world', 'shared', 'vars', 'mem', 'box'];

function toState(names) {
  // Finds the state name: the one in state.ts, or the first free one.
  let stateName = null;
  if (files.has('state.ts')) {
    const m = files.get('state.ts').match(/export const (\w+)\s*=\s*\{/);
    if (!m) fail('state.ts holds no `export const <name> = {` object');
    stateName = m[1];
  } else {
    stateName = STATE_NAMES.find(n => ![...files.values()].some(t => new RegExp(`\\b${n}\\b`).test(t)));
    if (!stateName) fail('every state name is taken; add one to STATE_NAMES');
  }
  // A full program gives each value its type.
  const cfgPath = join(root, id, 'tsconfig.json');
  const cfg = ts.getParsedCommandLineOfConfigFile(cfgPath, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => fail(ts.flattenDiagnosticMessageText(d.messageText, '\n')) });
  const own = join(root, id, 'src') + sep;
  const roots = cfg.fileNames.filter(p => !p.startsWith(own)).concat([...files.keys()].map(f => join(srcDir, f)));
  const host = ts.createCompilerHost(cfg.options);
  const read = host.getSourceFile;
  host.getSourceFile = (p, v) => { const rel = relative(srcDir, p).split(sep).join('/'); return files.has(rel) && !rel.startsWith('..') ? parse(p, files.get(rel)) : read(p, v); };
  const program = ts.createProgram(roots, cfg.options, host);
  const checker = program.getTypeChecker();
  const mainAbs = join(srcDir, 'main.ts');
  const sf = program.getSourceFile(mainAbs);
  let text = files.get('main.ts');
  const want = new Set(names);
  const props = [];
  const syms = new Map();
  // Pass 1 finds the declarations and their symbols.
  const stmts = [];
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st)) continue;
    const ds = st.declarationList.declarations;
    if (!ds.some(d => ts.isIdentifier(d.name) && want.has(d.name.text))) continue;
    stmts.push(st);
    for (const d of ds) if (ts.isIdentifier(d.name) && want.has(d.name.text)) { want.delete(d.name.text); syms.set(checker.getSymbolAtLocation(d.name), d.name.text); }
  }
  if (want.size) fail(`no top-level let or const ${[...want].join(', ')} in main.ts`);
  // Pass 2 rewrites every read and write of the value to <state>.<name>.
  const refs = [];
  const visit = (node) => {
    if (ts.isIdentifier(node)) {
      const p = node.parent;
      const isDeclName = ts.isVariableDeclaration(p) && p.name === node;
      if (!isDeclName && !((ts.isPropertyAccessExpression(p) && p.name === node) || (ts.isPropertyAssignment(p) && p.name === node))) {
        const shorthand = ts.isShorthandPropertyAssignment(p) && p.name === node;
        const s = shorthand ? checker.getShorthandAssignmentValueSymbol(p) : checker.getSymbolAtLocation(node);
        const n = s && syms.get(s);
        if (n) refs.push({ start: node.getStart(sf), end: node.end, repl: shorthand ? `${n}: ${stateName}.${n}` : `${stateName}.${n}` });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  // Gives the text of a node with the rewrites inside it.
  const textOf = (node) => {
    const s0 = node.getStart(sf), e0 = node.end;
    let t = text.slice(s0, e0);
    for (const r of refs.filter(r => r.start >= s0 && r.end <= e0).sort((x, y) => y.start - x.start)) t = t.slice(0, r.start - s0) + r.repl + t.slice(r.end - s0);
    return t;
  };
  // Pass 3 replaces each declaration with its state write, or removes it.
  const edits = [];
  for (const st of stmts) {
    const ds = st.declarationList.declarations;
    const kw = st.declarationList.flags & ts.NodeFlags.Const ? 'const' : 'let';
    const comment = text.slice(st.getFullStart(), st.getStart(sf)).trim();
    const out = []; let group = []; const mine = [];
    const flush = () => { if (group.length) { out.push(`${kw} ${group.join(', ')};`); group = []; } };
    for (const d of ds) {
      if (!ts.isIdentifier(d.name) || !syms.has(checker.getSymbolAtLocation(d.name))) { group.push(textOf(d)); continue; }
      const n = d.name.text;
      let type = d.type ? d.type.getText(sf) : checker.typeToString(checker.getTypeAtLocation(d.name), d, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope);
      // A call to an imported function keeps its type by name, not spelled out.
      let core = d.initializer;
      while (core && (ts.isNonNullExpression(core) || ts.isParenthesizedExpression(core) || ts.isAwaitExpression(core))) core = core.expression;
      if (!d.type && core && ts.isCallExpression(core) && ts.isIdentifier(core.expression) && /[{(]/.test(type)) {
        const aw = ts.isAwaitExpression(d.initializer) || (ts.isNonNullExpression(d.initializer) && ts.isAwaitExpression(d.initializer.expression));
        type = `${aw ? 'Awaited<' : ''}ReturnType<typeof ${core.expression.text}>${aw ? '>' : ''}`;
        if (ts.isNonNullExpression(d.initializer)) type = `NonNullable<${type}>`;
      }
      if (/\bany\b/.test(type)) fail(`${n} has the type ${type}: give its declaration a type first`);
      const init = d.initializer;
      if (plain(init)) {
        const it = init ? init.getText(sf) : 'undefined';
        const lit = init && ((ts.isNumericLiteral(init) && type === 'number') || (ts.isStringLiteral(init) && type === 'string') || ((init.kind === ts.SyntaxKind.TrueKeyword || init.kind === ts.SyntaxKind.FalseKeyword) && type === 'boolean'));
        mine.push({ n, text: `${n}: ${lit || (init && ts.isAsExpression(init)) ? it : init ? `${it} as ${type}` : `undefined as unknown as ${type}`}` });
      } else {
        flush();
        out.push(`${stateName}.${n} = ${textOf(init)};`);
        mine.push({ n, text: `${n}: undefined as unknown as ${type}` });
      }
    }
    flush();
    // A comment goes with the value when the whole line leaves main.ts.
    if (!out.length && mine.length === 1 && comment) mine[0].comment = comment;
    props.push(...mine);
    const c = cut(text, sf, st);
    const keepComment = out.length && comment ? comment + '\n' : '';
    edits.push({ start: c.start, end: c.end, repl: out.length ? keepComment + out.join('\n') + '\n' : '' });
  }
  for (const r of refs) if (!edits.some(e => r.start >= e.start && r.end <= e.end)) edits.push(r);
  edits.sort((a, b) => b.start - a.start);
  for (let i = 1; i < edits.length; i++) if (edits[i].end > edits[i - 1].start) fail('two edits overlap: tell Claude, with the names you passed');
  for (const e of edits) text = text.slice(0, e.start) + e.repl + text.slice(e.end);
  files.set('main.ts', text);
  // Writes the properties into the state object.
  const body = props.map(p => (p.comment ? p.comment.split('\n').map(l => '  ' + l.trim()).join('\n') + '\n' : '') + `  ${p.text},`).join('\n');
  if (files.has('state.ts')) {
    const s = files.get('state.ts');
    const i = s.lastIndexOf('};');
    if (i < 0) fail('state.ts has no closing `};`');
    files.set('state.ts', s.slice(0, i) + body + '\n' + s.slice(i));
  } else {
    files.set('state.ts', `// Values that more than one module reads or writes.\nexport const ${stateName} = {\n${body}\n};\n`);
  }
}

if (stateMode) toState(rest);
else if (planOpt) move(JSON.parse(readFileSync(planOpt, 'utf8')));
else if (!importsOnly) move([{ to: rest[0], names: rest.slice(1) }]);
fixImports();
// A second pass orders each import list by the load-time reads.
fixImports(loadRank(srcDir, files));
checkGraph();

// Writes the files that changed.
const changed = [...files].filter(([f, t]) => before.get(f) !== t);
for (const [f, t] of changed) {
  console.log(`${before.has(f) ? 'changed' : 'new    '} src/${f}`);
  if (!dry) { mkdirSync(dirname(join(srcDir, f)), { recursive: true }); writeFileSync(join(srcDir, f), t); }
}
if (dry) console.log('(dry run: nothing written)');
else console.log(`Next: node tools/splitcmp.mjs ${id}${srcOpt ? ' --src ' + srcOpt : ''}, then npx tsc -p ${id}/tsconfig.json --noEmit`);
