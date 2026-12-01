// Minifies the assembled site: JS, CSS, and inline scripts and styles in HTML.
// It also removes HTML comments. It changes only the copy in the given folder.
// Run: node tools/minify.mjs [folder]   (default _site)
// Run: node tools/minify.mjs [folder] --dry   (report only, write nothing)
import * as esbuild from 'esbuild';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const dir = args.find((a) => !a.startsWith('--')) ?? '_site';

const base = { minify: true, target: 'es2022', legalComments: 'none', charset: 'utf8' };
// Some modules read function names, for example to build worker source.
// keepNames adds global helpers, so classic scripts go without it.
const esm = { ...base, keepNames: true, format: 'esm' };

// A static import or export line makes the code a module.
const isModule = (code) => /^\s*(import\s*[\w{*'"]|export\s)/m.test(code);

// A classic script keeps its top-level names: other scripts read them as globals.
async function minifyJs(code, module) {
  try {
    return (await esbuild.transform(code, module ? esm : base)).code;
  } catch (err) {
    // Top-level await fails as a classic script: try again as a module.
    if (module) throw err;
    return (await esbuild.transform(code, esm)).code;
  }
}

const minifyCss = async (code) => (await esbuild.transform(code, { ...base, loader: 'css' })).code;

// Only these script types hold JavaScript.
const jsType = (type) => !type || /^(module|text\/javascript|application\/javascript)$/i.test(type);

const typeOf = (attrs) => /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1] ?? '';

async function minifyHtml(html) {
  const parts = [];
  // Raw-text elements stay whole; comments outside them go.
  const re = /<(script|style|pre|textarea)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<!--(?!\[if)[\s\S]*?-->/gi;
  let last = 0;
  for (const m of html.matchAll(re)) {
    parts.push(html.slice(last, m.index));
    last = m.index + m[0].length;
    const [whole, tag, attrs, body] = m;
    if (!tag) continue;
    const name = tag.toLowerCase();
    let out = body;
    if (name === 'script' && !/\bsrc\s*=/i.test(attrs) && body.trim() && jsType(typeOf(attrs))) {
      out = (await minifyJs(body, typeOf(attrs).toLowerCase() === 'module')).trim();
    } else if (name === 'style' && body.trim()) {
      out = (await minifyCss(body)).trim();
    } else {
      parts.push(whole);
      continue;
    }
    parts.push(`<${tag}${attrs}>${out}</${tag}>`);
  }
  parts.push(html.slice(last));
  return parts.join('');
}

function* walk(folder) {
  for (const e of readdirSync(folder, { withFileTypes: true })) {
    const p = join(folder, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

let files = 0;
let before = 0;
let after = 0;
const failed = [];

for (const path of walk(dir)) {
  if (/\.min\.(js|css)$/.test(path)) continue;
  const ext = /\.(m?js|css|html)$/.exec(path)?.[1];
  if (!ext) continue;
  const src = readFileSync(path, 'utf8');
  let out;
  try {
    if (ext === 'css') out = await minifyCss(src);
    else if (ext === 'html') out = await minifyHtml(src);
    else out = await minifyJs(src, ext === 'mjs' || isModule(src));
  } catch (err) {
    // A failed file ships as it is.
    failed.push(`${relative(dir, path)}: ${String(err.message).split('\n')[0]}`);
    continue;
  }
  if (out.length >= src.length) continue;
  files++;
  before += Buffer.byteLength(src);
  after += Buffer.byteLength(out);
  if (!dry) writeFileSync(path, out);
}

const mb = (n) => (n / 1048576).toFixed(2) + ' MB';
console.log(`Minified ${files} files: ${mb(before)} -> ${mb(after)}${dry ? ' (dry run)' : ''}`);
if (failed.length) console.log(`Kept as is (${failed.length}):\n  ` + failed.join('\n  '));
