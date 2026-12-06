// @ts-check
// How to play check: each toy's help rows against its bar spec.
// It reads every toy in toys.json with the TypeScript parser.
// Usage: node tools/helpcheck.mjs [id ...] [--strict]
// --strict exits 1 on a finding. Without it the check only reports.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
/** @type {typeof import('typescript')} */
const ts = require('typescript');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The shell's pointer words: `POINTER_WORD` in shared/stim.ts.
const POINTER = /^(right-drag|right-click|two-finger|long-press|double-click|double-tap|click|tap|drag|hold|release|scroll|pinch|press|swipe|circle|move)\b/i;
const NAMED = new Set(['space', 'enter', 'esc', 'escape', 'shift', 'backspace', 'delete', 'tab', 'arrows', 'ctrl', 'alt', 'cmd', 'home', 'end']);
const ALIAS = /** @type {Record<string, string>} */ ({ space: ' ', spacebar: ' ', esc: 'escape', return: 'enter' });

/** @param {string} k */
const norm = k => { k = k.toLowerCase(); return ALIAS[k] ?? k; };

// One help word gives its keys. Ranges such as 1-8 and a-z open up.
/** @param {string} word */
function keysOf(word) {
  const out = new Set();
  for (const tok of word.toLowerCase().split(/[\s+/,]+/)) {
    if (!tok) continue;
    const m = tok.match(/^([a-z0-9])-([a-z0-9])$/);
    if (m) {
      const [a, b] = [m[1].charCodeAt(0), m[2].charCodeAt(0)].sort((x, y) => x - y);
      for (let c = a; c <= b; c++) out.add(String.fromCharCode(c));
      if (m[2] === '0') for (let c = 1; c <= 9; c++) out.add(String(c));
    } else out.add(norm(tok));
  }
  return out;
}

// A word is a key word when each token is a key, an arrow, a named key or a pointer word.
/** @param {string} word */
const isKeyWord = word => word.split(/[\s+/,]+/).filter(Boolean).every(t =>
  POINTER.test(t) || t.length === 1 || /^[a-z0-9]-[a-z0-9]$/i.test(t) || /^[←→↑↓]+$/.test(t) || NAMED.has(t.toLowerCase()));

/** @param {string} file */
function scripts(file) {
  const text = fs.readFileSync(file, 'utf8');
  if (!file.endsWith('.html')) return [text];
  return [...text.matchAll(/<script(?![^>]*importmap)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
}

/** @param {string} dir */
function toyFiles(dir) {
  /** @type {string[]} */
  const out = [];
  const walk = (/** @type {string} */ d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (!/^(dist|node_modules|qa|archive)$/.test(f.name)) walk(p); }
      else if (/\.(m?js|ts|html)$/.test(f.name) && !/\.d\.ts$/.test(f.name) && !/^(spike-|probe-|lab\.html)/.test(f.name)) out.push(p);
    }
  };
  walk(dir);
  return out;
}

/** @param {import('typescript').Node} n @returns {unknown} */
function literal(n) {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isNumericLiteral(n)) return Number(n.text);
  if (n.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (ts.isArrayLiteralExpression(n)) return n.elements.map(literal);
  if (ts.isParenthesizedExpression(n)) return literal(n.expression);
  if (ts.isObjectLiteralExpression(n)) {
    /** @type {Record<string, unknown>} */
    const o = {};
    for (const p of n.properties) {
      if (ts.isPropertyAssignment(p)) o[p.name.getText().replace(/['"]/g, '')] = literal(p.initializer);
      // A shorthand property names a value built in code.
      else if (ts.isShorthandPropertyAssignment(p)) o[p.name.getText()] = undefined;
    }
    return o;
  }
  // A value built in code stays unknown.
  return undefined;
}

// The `bar` object of the first initPage call in the toy's files.
/** @param {string} id */
function barSpec(id) {
  for (const file of toyFiles(path.join(ROOT, id))) {
    for (const src of scripts(file)) {
      if (!src.includes('initPage')) continue;
      const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
      /** @type {Record<string, unknown> | null} */
      let found = null;
      const visit = (/** @type {import('typescript').Node} */ n) => {
        if (found) return;
        if (ts.isCallExpression(n) && /(^|\.)initPage$/.test(n.expression.getText()) && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0])) {
          for (const p of n.arguments[0].properties)
            if (ts.isPropertyAssignment(p) && p.name.getText() === 'bar' && ts.isObjectLiteralExpression(p.initializer))
              found = /** @type {Record<string, unknown>} */ (literal(p.initializer));
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
      if (found) return { file: path.relative(ROOT, file), bar: /** @type {Record<string, any>} */ (found) };
    }
  }
  return null;
}

/** @param {string} id @param {Record<string, any>} bar */
function check(id, bar) {
  /** @type {string[]} */
  const notes = [];
  if (!Array.isArray(bar.help)) {
    notes.push('help' in bar ? 'help built in code: not checked' : 'no help rows');
    return notes;
  }
  const rows = bar.help.filter(r => Array.isArray(r) && typeof r[0] === 'string');
  /** @type {Set<string>} */
  const listed = new Set();
  for (const [word] of rows) {
    if (!POINTER.test(word)) keysOf(word).forEach(k => listed.add(k));
    if (POINTER.test(word) && /^\S+\s+([A-Z0-9]|space|enter)$/i.test(word) && !/\s(fast|slow|up|down|again)$/i.test(word))
      notes.push(`"${word}": a key after a pointer word draws as a pointer; give the key alone`);
    else if (!POINTER.test(word) && !isKeyWord(word))
      notes.push(`"${word}": not a pointer word or a key; it draws as a keycap and leaves on touch`);
    if (/^(tap|swipe)\b/i.test(word))
      notes.push(`"${word}": hidden on a desktop; write click or drag, the shell gives the touch word`);
  }
  const actions = Array.isArray(bar.actions) ? bar.actions.filter(a => a && typeof a.key === 'string') : [];
  for (const a of actions) if (!listed.has(norm(a.key))) notes.push(`action ${a.verb}: key ${a.key} is not in help`);
  const options = Array.isArray(bar.choice?.options) ? bar.choice.options.filter((/** @type {any} */ o) => o && typeof o.key === 'string') : [];
  const missing = options.filter((/** @type {any} */ o) => !listed.has(norm(o.key))).map((/** @type {any} */ o) => o.key);
  if (missing.length) notes.push(`choice keys ${missing.join(' ')} are not in help`);
  return notes;
}

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const toys = JSON.parse(fs.readFileSync(path.join(ROOT, 'toys.json'), 'utf8'));
const ids = args.filter(a => !a.startsWith('--'));
let count = 0;
for (const id of ids.length ? ids : Object.keys(toys)) {
  if (toys[id]?.archive || !fs.existsSync(path.join(ROOT, id))) continue;
  const spec = barSpec(id);
  if (!spec) continue;
  const notes = check(id, spec.bar);
  if (!notes.length) continue;
  count += notes.length;
  console.log(`${id} (${spec.file})`);
  for (const n of notes) console.log(`  ${n}`);
}
console.log(count ? `${count} findings` : 'Help covers every bar key.');
if (strict && count) process.exit(1);
