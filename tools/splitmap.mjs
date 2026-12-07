// Split map: lists each top-level part of a toy's main.ts and its move phase.
// Usage: node tools/splitmap.mjs <toy-id> [--json] [--src <folder>]
// Guide: docs/guides/split-toy.md.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

const [id, ...flags] = process.argv.slice(2);
if (!id) { console.error('usage: node tools/splitmap.mjs <toy-id> [--json]'); process.exit(1); }
// --src reads main.ts from another folder, for a trial split.
const srcAt = flags.indexOf('--src');
const file = srcAt >= 0 ? join(resolve(flags[srcAt + 1]), 'main.ts') : join(process.cwd(), id, 'src', 'main.ts');
const text = readFileSync(file, 'utf8');

// One program with one file is enough to resolve names inside the file.
const host = ts.createCompilerHost({ noLib: true, noResolve: true });
const read = host.getSourceFile;
host.getSourceFile = (f, v) => (f === file ? ts.createSourceFile(f, text, v, true) : read(f, v));
const program = ts.createProgram([file], { noLib: true, noResolve: true, target: ts.ScriptTarget.ES2022 }, host);
const sf = program.getSourceFile(file);
const checker = program.getTypeChecker();
const lineOf = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;

// These names read the page or the clock, so a value that calls them stays in main.
const LIVE = new Set(['document', 'window', 'location', 'localStorage', 'sessionStorage', 'navigator', 'performance', 'matchMedia', 'fetch', 'Date', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'addEventListener', 'getComputedStyle', 'innerWidth', 'innerHeight', 'devicePixelRatio', 'queueMicrotask', 'Worker', 'Image', 'Audio', 'AudioContext', 'OffscreenCanvas']);

// Collects the top-level statements and the names they declare.
const items = [];
const symOwner = new Map();
let section = '(top)';
const banner = /^\s*(\/\*|\/\/)\s*[-=]{3,}\s*(.*?)\s*[-=]{3,}\s*(\*\/)?\s*$/;
for (const st of sf.statements) {
  for (const r of ts.getLeadingCommentRanges(text, st.pos) || []) {
    const m = text.slice(r.pos, r.end).match(banner);
    if (m && m[2] && !/^end\b/i.test(m[2])) section = m[2];
  }
  const it = { idx: items.length, section, start: lineOf(st.getStart(sf)), end: lineOf(st.end), names: [], kind: 'run', node: st };
  if (ts.isImportDeclaration(st)) it.kind = 'import';
  else if (ts.isFunctionDeclaration(st) && st.name) { it.kind = 'function'; it.names.push(st.name.text); }
  else if (ts.isClassDeclaration(st) && st.name) { it.kind = 'class'; it.names.push(st.name.text); }
  else if (ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) { it.kind = 'type'; it.names.push(st.name.text); }
  else if (ts.isVariableStatement(st)) {
    const isLet = !(st.declarationList.flags & ts.NodeFlags.Const);
    it.kind = isLet ? 'let' : 'const';
    for (const d of st.declarationList.declarations) {
      const add = (n) => { if (ts.isIdentifier(n)) it.names.push(n.text); else n.elements?.forEach(e => e.name && add(e.name)); };
      add(d.name);
    }
  }
  it.lines = it.end - it.start + 1;
  items.push(it);
  if (it.kind === 'run' || it.kind === 'import') continue;
  const decls = ts.isVariableStatement(st) ? st.declarationList.declarations : [st];
  for (const d of decls) {
    const collect = (n) => {
      if (ts.isIdentifier(n)) { const s = checker.getSymbolAtLocation(n); if (s) symOwner.set(s, it); }
      else n.elements?.forEach(e => e.name && collect(e.name));
    };
    if (d.name) collect(d.name);
  }
}

// Finds the top-level items each item reads, and the lets it reassigns.
const assignOps = new Set([ts.SyntaxKind.EqualsToken, ts.SyntaxKind.PlusEqualsToken, ts.SyntaxKind.MinusEqualsToken, ts.SyntaxKind.AsteriskEqualsToken, ts.SyntaxKind.SlashEqualsToken, ts.SyntaxKind.PercentEqualsToken, ts.SyntaxKind.BarBarEqualsToken, ts.SyntaxKind.AmpersandAmpersandEqualsToken, ts.SyntaxKind.QuestionQuestionEqualsToken, ts.SyntaxKind.BarEqualsToken, ts.SyntaxKind.AmpersandEqualsToken, ts.SyntaxKind.CaretEqualsToken, ts.SyntaxKind.LessThanLessThanEqualsToken, ts.SyntaxKind.GreaterThanGreaterThanEqualsToken, ts.SyntaxKind.AsteriskAsteriskEqualsToken]);
const targets = (n, out) => {
  if (ts.isIdentifier(n)) out.push(n);
  else if (ts.isArrayLiteralExpression(n)) n.elements.forEach(e => targets(e, out));
  else if (ts.isObjectLiteralExpression(n)) n.properties.forEach(p => targets(ts.isShorthandPropertyAssignment(p) ? p.name : p.initializer ?? p, out));
  else if (ts.isParenthesizedExpression(n)) targets(n.expression, out);
};
for (const it of items) {
  it.deps = new Set(); it.writes = new Set(); it.wrote = new Set(); it.live = new Set();
  if (it.kind === 'import') continue;
  const visit = (n) => {
    if (ts.isIdentifier(n)) {
      const s = ts.isShorthandPropertyAssignment(n.parent) && n.parent.name === n ? checker.getShorthandAssignmentValueSymbol(n.parent) : checker.getSymbolAtLocation(n);
      const o = s && symOwner.get(s);
      if (o && o !== it) it.deps.add(o.idx);
      if (!s && LIVE.has(n.text)) it.live.add(n.text);
    }
    if (ts.isBinaryExpression(n) && assignOps.has(n.operatorToken.kind)) {
      const ids = []; targets(n.left, ids);
      for (const i of ids) { const o = symOwner.get(checker.getSymbolAtLocation(i)); if (o && o.kind === 'let' && o !== it) { it.writes.add(o.idx); it.wrote.add(i.text); } }
    }
    if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken) && ts.isIdentifier(n.operand)) {
      const o = symOwner.get(checker.getSymbolAtLocation(n.operand)); if (o && o.kind === 'let' && o !== it) { it.writes.add(o.idx); it.wrote.add(n.operand.text); }
    }
    ts.forEachChild(n, visit);
  };
  visit(it.node);
}

// Finds the top-level items a value reads at load, outside any function body.
for (const it of items) {
  it.loads = new Set();
  if (it.kind !== 'const' && it.kind !== 'let' && it.kind !== 'class') continue;
  const visit = (n) => {
    if (ts.isFunctionLike(n)) return;
    if (ts.isClassLike(n) && n !== it.node) { n.heritageClauses?.forEach(visit); return; }
    if (ts.isClassLike(n)) {
      n.heritageClauses?.forEach(visit);
      for (const m of n.members) if (ts.isPropertyDeclaration(m) && m.modifiers?.some(x => x.kind === ts.SyntaxKind.StaticKeyword) && m.initializer) visit(m.initializer);
      return;
    }
    if (ts.isIdentifier(n)) { const o = symOwner.get(checker.getSymbolAtLocation(n)); if (o && o !== it) it.loads.add(o.idx); }
    ts.forEachChild(n, visit);
  };
  if (it.kind === 'class') visit(it.node); else it.node.declarationList.declarations.forEach(d => d.initializer && visit(d.initializer));
}

// A function is load-safe when calling it reads no page, clock or random value.
const usesRandom = (it) => /\bMath\.random\b/.test(it.node.getText(sf));
// A const that holds an arrow function counts as a function.
const fnLike = (it) => it.kind === 'function' || it.kind === 'class' || (it.kind === 'const' && it.node.declarationList.declarations.length === 1 && !!it.node.declarationList.declarations[0].initializer && (ts.isArrowFunction(it.node.declarationList.declarations[0].initializer) || ts.isFunctionExpression(it.node.declarationList.declarations[0].initializer)));
const loadSafe = new Set(items.filter(it => fnLike(it) && !it.live.size && !usesRandom(it)).map(it => it.idx));
for (let changed = true; changed;) {
  changed = false;
  for (const i of [...loadSafe]) {
    if ([...items[i].deps].some(d => fnLike(items[d]) && !loadSafe.has(d))) { loadSafe.delete(i); changed = true; }
  }
}
const topItem = (n) => { const s = ts.isIdentifier(n) && checker.getSymbolAtLocation(n); return s && symOwner.get(s); };
// These methods only build or reshape a new value.
const SAFE_METHOD = /^(map|filter|flatMap|flat|concat|slice|join|reduce|fill|split|repeat|replace|replaceAll|trim|toFixed|padStart|padEnd|clone|copy|multiplyScalar|addScalar|normalize|set|setHSL|setRGB|setScalar|setXYZ|setStyle|lerp|lerpColors|translate|rotateX|rotateY|rotateZ|scale|applyMatrix4|computeVertexNormals|computeBoundingBox|computeBoundingSphere|setAttribute|setIndex|toNonIndexed|makeRotationX|makeRotationY|makeRotationZ|makeTranslation|makeScale|compose|setFromEuler|setFromAxisAngle|keys|values|entries|from|of|includes|indexOf|sort|reverse|toString|charCodeAt|fromCharCode)$/;
// These three.js classes touch the page or the GPU when built.
const LIVE_NEW = /^THREE\.(WebGLRenderer|WebGPURenderer|AudioListener|Audio|PositionalAudio|AudioLoader|TextureLoader|FileLoader|ImageLoader|CubeTextureLoader|VideoTexture)$/;

// A const is static when its value runs nothing at load that reads the page, the clock or a random value.
function isStatic(n) {
  if (!n) return true;
  if (ts.isAsExpression(n) || ts.isSatisfiesExpression?.(n) || ts.isParenthesizedExpression(n) || ts.isNonNullExpression(n) || ts.isTypeAssertionExpression?.(n)) return isStatic(n.expression);
  if (ts.isLiteralExpression(n) || n.kind === ts.SyntaxKind.TrueKeyword || n.kind === ts.SyntaxKind.FalseKeyword || n.kind === ts.SyntaxKind.NullKeyword || ts.isNoSubstitutionTemplateLiteral(n)) return true;
  if (ts.isIdentifier(n)) {
    // A let or a run-time const has no value yet when a module loads.
    const top = topItem(n);
    if (top && (top.kind === 'let' || (top.kind === 'const' && !top.static))) return false;
    return !LIVE.has(n.text);
  }
  if (ts.isTemplateExpression(n)) return n.templateSpans.every(s => isStatic(s.expression));
  if (ts.isArrowFunction(n) || ts.isFunctionExpression(n)) return true;
  if (ts.isArrayLiteralExpression(n)) return n.elements.every(e => ts.isSpreadElement(e) ? isStatic(e.expression) : isStatic(e));
  if (ts.isObjectLiteralExpression(n)) return n.properties.every(p => ts.isPropertyAssignment(p) ? isStatic(p.initializer) && (!ts.isComputedPropertyName(p.name) || isStatic(p.name.expression)) : ts.isShorthandPropertyAssignment(p) || ts.isMethodDeclaration(p) || ts.isGetAccessor(p) || ts.isSetAccessor(p) || (ts.isSpreadAssignment(p) && isStatic(p.expression)));
  if (ts.isPrefixUnaryExpression(n)) return isStatic(n.operand);
  if (ts.isBinaryExpression(n)) return !assignOps.has(n.operatorToken.kind) && isStatic(n.left) && isStatic(n.right);
  if (ts.isConditionalExpression(n)) return isStatic(n.condition) && isStatic(n.whenTrue) && isStatic(n.whenFalse);
  if (ts.isPropertyAccessExpression(n)) return isStatic(n.expression);
  if (ts.isElementAccessExpression(n)) return isStatic(n.expression) && isStatic(n.argumentExpression);
  // Pure maths and fixed value objects are safe at load.
  if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
    const e = n.expression, callee = e.getText(sf);
    if (/Math\.random/.test(callee)) return false;
    const args = (n.arguments || []).every(a => ts.isSpreadElement(a) ? isStatic(a.expression) : isStatic(a));
    if (!args) return false;
    if (/^Math\.\w+$|^Object\.(freeze|fromEntries|entries|keys|values|assign)$|^Array\.(from|of)$|^Number$|^String$|^Boolean$|^JSON\.(parse|stringify)$|^String\.fromCharCode$/.test(callee)) return true;
    if (ts.isNewExpression(n)) {
      if (/^(Map|Set|WeakMap|Array|Float32Array|Float64Array|Uint8Array|Uint8ClampedArray|Uint16Array|Uint32Array|Int8Array|Int16Array|Int32Array)$/.test(callee)) return true;
      if (/^THREE\.\w+$/.test(callee)) return !LIVE_NEW.test(callee);
    }
    const top = topItem(e);
    if (top) return pureFn.has(top.idx);
    // The shell's colour helpers are pure maths.
    if (ts.isIdentifier(e) && /^(oklchLinear|oklchRgb|linFit|css)$/.test(e.text)) {
      const d = checker.getSymbolAtLocation(e)?.declarations?.[0];
      if (d && ts.isImportSpecifier(d)) return true;
    }
    if (ts.isPropertyAccessExpression(e)) return SAFE_METHOD.test(e.name.text) && isStatic(e.expression);
    return false;
  }
  return false;
}
// A pure function reads no let and no run-time const, so a module can call it at load.
// Static values and pure functions depend on each other: repeat until neither changes.
let pureFn = new Set(loadSafe);
for (const it of items) if (it.kind === 'const' || it.kind === 'let') it.static = true;
for (let changed = true; changed;) {
  changed = false;
  pureFn = new Set(loadSafe);
  for (let c2 = true; c2;) {
    c2 = false;
    for (const i of [...pureFn]) {
      if ([...items[i].deps].some(d => { const o = items[d]; return o.kind === 'let' || (o.kind === 'const' && !fnLike(o) && !o.static) || (fnLike(o) && !pureFn.has(d)); })) { pureFn.delete(i); c2 = true; }
    }
  }
  for (const it of items) {
    if (it.kind !== 'const' && it.kind !== 'let') continue;
    const st = it.node.declarationList.declarations.every(d => isStatic(d.initializer)) && it.live.size === 0;
    if (st !== it.static) { it.static = st; changed = true; }
  }
}

// Phase 1 moves a part that reads only phase 1 parts and imports.
// Phase 2 moves a part once the lets and the run-time consts live on the state object.
const byIdx = (i) => items[i];
const movable1 = new Set(items.filter(it => it.kind === 'function' || it.kind === 'class' || it.kind === 'type' || (it.kind === 'const' && it.static)).map(it => it.idx));
for (let changed = true; changed;) {
  changed = false;
  for (const i of [...movable1]) {
    const it = byIdx(i);
    if ([...it.deps].some(d => !movable1.has(d)) || it.writes.size) { movable1.delete(i); changed = true; }
  }
}
for (const it of items) {
  if (it.kind === 'import') it.phase = '-';
  else if (movable1.has(it.idx)) it.phase = '1';
  else if (it.kind === 'function' || it.kind === 'class' || it.kind === 'type' || (it.kind === 'const' && it.static)) it.phase = '2';
  else if (it.kind === 'let' || it.kind === 'const') it.phase = 'S';
  else it.phase = 'main';
}

// Names what keeps a part out of phase 1.
for (const it of items) {
  if (it.phase !== '2') continue;
  const why = new Set();
  for (const d of it.deps) { const o = byIdx(d); if (!movable1.has(d)) why.add(o.kind === 'let' ? `let ${o.names[0]}` : o.phase === 'S' ? `run-time ${o.names[0]}` : `${o.names[0] || 'main'}`); }
  for (const w of it.writes) why.add(`writes ${byIdx(w).names[0]}`);
  it.why = [...why].slice(0, 6).join(', ') + (why.size > 6 ? ', ...' : '');
}

const total = text.split('\n').length;
const sum = (p) => items.filter(it => it.phase === p).reduce((a, it) => a + it.lines, 0);
if (flags.includes('--json')) {
  console.log(JSON.stringify({ id, total, items: items.map(({ node, deps, writes, wrote, live, loads, ...r }) => ({ ...r, deps: [...deps].map(d => byIdx(d).names[0]), depIdx: [...deps], loadIdx: [...loads], writes: [...wrote], live: [...live] })) }, null, 1));
} else {
  console.log(`# Split map: ${id}/src/main.ts (${total} lines)\n`);
  console.log(`| Phase | Lines | Means |\n|---|---|---|`);
  console.log(`| 1 | ${sum('1')} | Moves now: reads only phase 1 parts and imports |`);
  console.log(`| 2 | ${sum('2')} | Moves after its lets and run-time values go on the state object |`);
  console.log(`| S | ${sum('S')} | A let or a run-time value: goes on the state object in phase 2 |`);
  console.log(`| main | ${sum('main')} | A statement that runs at load: stays in main.ts, in order |`);
  console.log(`| - | ${sum('-')} | Imports |\n`);
  let cur = null;
  for (const it of items) {
    if (it.kind === 'import') continue;
    if (it.section !== cur) { cur = it.section; console.log(`\n## ${cur}\n\n| Lines | Kind | Names | Phase | Held by |\n|---|---|---|---|---|`); }
    const names = it.names.length ? it.names.map(n => '`' + n + '`').join(', ') : '(statement)';
    console.log(`| ${it.start}-${it.end} | ${it.kind}${it.kind === 'const' && !it.static ? ' (run-time)' : ''} | ${names} | ${it.phase} | ${it.why || (it.live.size ? 'reads ' + [...it.live].join(', ') : '')} |`);
  }
}
