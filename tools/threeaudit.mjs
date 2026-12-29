// @ts-check
// Lists each page's three.js version and migration status.
// Usage: node tools/threeaudit.mjs [--json] [--shelf main|slate|lab|archive|page] [--todo]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const SHELVES = ['main', 'slate', 'lab', 'archive', 'page'];

/**
 * @typedef {object} AuditRow
 * @property {string} id
 * @property {string} name
 * @property {string} shelf
 * @property {string} techTier
 * @property {boolean} webgpu
 * @property {string} renderer
 * @property {string} version
 * @property {boolean} stale
 */

/**
 * Classifies the three.js versions in a page's importmaps.
 * @param {string} html
 * @returns {string}
 */
export function classify(html) {
  const versions = new Set();
  let mapped = false;
  for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    const tag = match[0].slice(0, match[0].indexOf('>') + 1);
    if (!/\btype\s*=\s*["']importmap["']/i.test(tag)) continue;
    const map = JSON.parse(match[1]);
    for (const target of Object.values(map.imports ?? {})) {
      if (typeof target !== 'string') continue;
      const version = target.match(/(?:^|\/)three@(0\.187|0\.186\.1|0\.170\.0)(?:[./]|$)/);
      if (!version) continue;
      mapped = true;
      versions.add(version[1] === '0.187' ? 'r187' : version[1] === '0.170.0' ? '0.170' : version[1]);
    }
  }
  if (versions.size > 1) return 'mixed';
  if (versions.size === 1) return [...versions][0];
  return mapped ? 'unknown' : 'none';
}

/**
 * Builds one audit row for every top-level page.
 * @param {string} [root]
 * @returns {AuditRow[]}
 */
export function rows(root = process.cwd()) {
  const toys = JSON.parse(readFileSync(join(root, 'toys.json'), 'utf8'));
  const pages = readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(join(root, entry.name, 'index.html')))
    .map(entry => entry.name);
  return [...new Set([...pages, ...Object.keys(toys)])]
    .map(id => {
      const toy = toys[id];
      const file = join(root, id, 'index.html');
      // A toys.json entry with no page yet is planned: it is born on the standard.
      const version = existsSync(file) ? classify(readFileSync(file, 'utf8')) : 'unbuilt';
      const techTier = toy?.tech?.tier ?? 'page';
      const webgpu = toy?.tech?.webgpu ?? false;
      const shelf = !toy ? 'page' : toy.archive ? 'archive' : toy.slate ? 'slate' : toy.stage ? 'lab' : 'main';
      const renderer = techTier !== 'three' ? 'raw' : webgpu ? 'webgpu' : 'webgl';
      return { id, name: toy?.name ?? id, shelf, techTier, webgpu, renderer, version, stale: !['none', 'unbuilt'].includes(version) && techTier !== 'three' };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** @param {AuditRow[]} list */
function printTable(list) {
  const headings = ['id', 'shelf', 'renderer', 'version', 'stale'];
  const cells = list.map(row => [row.id, row.shelf, row.renderer, row.version, row.stale ? 'stale' : '']);
  const widths = headings.map((heading, i) => Math.max(heading.length, ...cells.map(row => row[i].length)));
  const line = row => row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd();
  console.log(line(headings));
  console.log(widths.map(width => '-'.repeat(width)).join('  '));
  for (const row of cells) console.log(line(row));
}

/** @param {AuditRow[]} list */
function printSummary(list) {
  console.log('\nSummary (three.js toys)');
  for (const shelf of SHELVES) {
    const selected = list.filter(row => row.shelf === shelf && row.techTier === 'three');
    if (!selected.length) continue;
    const done = selected.filter(row => row.version === 'r187').length;
    const rest = selected.filter(row => !['r187', 'unbuilt'].includes(row.version));
    const counts = new Map();
    for (const row of rest) counts.set(row.version, (counts.get(row.version) ?? 0) + 1);
    const detail = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([version, count]) => `${version}: ${count}`).join(', ');
    console.log(`${shelf.padEnd(7)} r187: ${String(done).padStart(3)}${detail ? `  rest: ${detail}` : ''}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2);
    const json = args.includes('--json');
    const todo = args.includes('--todo');
    const shelfIndex = args.indexOf('--shelf');
    const shelf = shelfIndex === -1 ? null : args[shelfIndex + 1];
    if (shelfIndex !== -1 && !SHELVES.includes(shelf ?? '')) throw new Error('--shelf expects main, slate, lab, archive, or page');
    let list = rows();
    if (shelf) list = list.filter(row => row.shelf === shelf);
    if (todo) list = list.filter(row => row.techTier === 'three' && ['main', 'slate', 'lab'].includes(row.shelf) && !['r187', 'unbuilt'].includes(row.version));
    if (json) console.log(JSON.stringify(list, null, 2));
    else {
      printTable(list);
      if (!todo) printSummary(list);
      else console.log(`\n${list.length} toys to migrate`);
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
