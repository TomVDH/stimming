// Assemble the public GitHub Pages site. Local dev keeps every route.
// Run: node tools/assemble-site.mjs _site
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PUBLIC_NESTED_HTML = [
  'drone/zd1000/wash/index.html',
  'eastvan/postcard/index.html',
  'observatory/sim.html',
  'sonder/next.html',
  'sonder/webgl.html',
  'sonder/plan.html',
  'sonder/viewer.html',
  'tvtree/channels.html',
];

// Old addresses that send the visitor on. Their folders hold no toy.
export const MOVED_PAGES = ['broadway/index.html'];

const ROOT_FILES = ['toys.json', 'series.json', '.nojekyll'];
const SITE_FOLDERS = ['credits', 'shared'];
const SOURCE_DIRS = new Set(['src', 'node_modules']);
const TOY_DEV_DIRS = new Set(['archive', 'protos', 'dev', 'stages']);
// Toys that run on a local server only: their folders never reach the site.
export const LOCAL_ONLY = new Set(['emmerich', 'eastvan']);
// The public toys that stand inside a local-only folder.
export const PUBLIC_PARTS = ['eastvan/postcard'];
const INDEX_PREFIX = '<!doctype html>\n<html lang="en">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n';
const isFile = (path) => existsSync(path) && statSync(path).isFile();

function sourceAllowed(relativePath, kind) {
  const parts = relativePath.split('/');
  const name = parts.at(-1);
  if (name.endsWith('.md') || name.endsWith('.ts') || name === 'tsconfig.json') return false;
  if (parts.some((part) => SOURCE_DIRS.has(part))) return false;
  if (kind === 'toy' && parts.some((part) => TOY_DEV_DIRS.has(part))) return false;
  if (relativePath === 'shared/fontflip.js' || relativePath === 'shared/loops/sheet.html') return false;
  if (kind === 'toy' && name.endsWith('.html')) {
    return parts.length === 2 && name === 'index.html' || PUBLIC_NESTED_HTML.includes(relativePath);
  }
  return true;
}

/** Return the complete public manifest without copying it. */
export function planSite(root) {
  root = resolve(root);
  const entries = new Map();
  const add = (relativePath, source, kind = 'copy') => entries.set(relativePath, { relativePath, source, kind });

  add('index.html', join(root, 'index.html'), 'index');
  add('updates.json', null, 'updates');
  for (const name of ROOT_FILES) {
    const source = join(root, name);
    if (isFile(source)) add(name, source);
  }

  const skippedToys = [];
  const toys = JSON.parse(readFileSync(join(root, 'toys.json'), 'utf8'));
  const walk = (sourceFolder, publicFolder, kind) => {
    for (const entry of readdirSync(sourceFolder, { withFileTypes: true })) {
      const source = join(sourceFolder, entry.name);
      const relativePath = publicFolder ? `${publicFolder}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (SOURCE_DIRS.has(entry.name) || kind === 'toy' && TOY_DEV_DIRS.has(entry.name)) continue;
        walk(source, relativePath, kind);
      } else if (entry.isFile() && sourceAllowed(relativePath, kind)) {
        add(relativePath, source);
      }
    }
  };

  for (const id of Object.keys(toys).sort()) {
    const folder = join(root, id);
    if (LOCAL_ONLY.has(id)) continue;
    if (!isFile(join(folder, 'index.html'))) { skippedToys.push(id); continue; }
    walk(folder, id, 'toy');
  }
  for (const part of PUBLIC_PARTS) if (existsSync(join(root, part))) walk(join(root, part), part, 'toy');
  for (const page of MOVED_PAGES) if (isFile(join(root, page))) add(page, join(root, page));
  for (const folder of SITE_FOLDERS) {
    if (existsSync(join(root, folder))) walk(join(root, folder), folder, folder);
  }

  return { entries: [...entries.values()].sort((a, b) => a.relativePath.localeCompare(b.relativePath)), skippedToys };
}

function updatesFromGit(root) {
  return execFileSync('python3', ['tools/updates.py'], { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

/** Copy the public manifest and return its relative paths. */
export function assembleSite({ root, destination, updatesRunner = updatesFromGit }) {
  root = resolve(root);
  destination = resolve(destination);
  const rootInsideDestination = relative(destination, root);
  const destinationInsideRoot = relative(root, destination);
  const contained = destination === root || rootInsideDestination && !rootInsideDestination.startsWith(`..${sep}`) && rootInsideDestination !== '..' && !isAbsolute(rootInsideDestination);
  const inside = destinationInsideRoot && !destinationInsideRoot.startsWith(`..${sep}`) && destinationInsideRoot !== '..' && !isAbsolute(destinationInsideRoot);
  if (contained || inside && destinationInsideRoot !== '_site') {
    throw new Error('Destination must be external or the top-level _site folder');
  }

  const { entries, skippedToys } = planSite(root);
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  for (const entry of entries) {
    const output = join(destination, entry.relativePath);
    mkdirSync(dirname(output), { recursive: true });
    if (entry.kind === 'updates') writeFileSync(output, updatesRunner(root));
    else if (entry.kind === 'index') writeFileSync(output, INDEX_PREFIX + readFileSync(entry.source, 'utf8'));
    else copyFileSync(entry.source, output);
  }
  if (skippedToys.length) console.log(`Skipped toy keys without folders: ${skippedToys.join(', ')}`);
  return entries.map((entry) => entry.relativePath);
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const destination = resolve(process.cwd(), process.argv[2] || '_site');
  const files = assembleSite({ root, destination });
  console.log(`Assembled ${files.length} public files in ${destination}`);
  console.log(readdirSync(destination).sort().join('\n'));
}
