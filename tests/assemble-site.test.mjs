import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleSite, LOCAL_ONLY, MOVED_PAGES, planSite, PUBLIC_NESTED_HTML, PUBLIC_PARTS } from '../tools/assemble-site.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

function fixture() {
  const folder = mkdtempSync(join(tmpdir(), 'stim-assemble-'));
  const write = (path, text = path) => {
    const file = join(folder, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  write('index.html', '<title>Fixture</title>\n<main>Menu</main>\n');
  write('series.json', '{}\n');
  write('.nojekyll', '');
  write('toys.json', JSON.stringify(Object.fromEntries(['alpha', 'drone', 'eastvan', 'observatory', 'sonder', 'tvtree', 'missing'].map((id) => [id, {}]))));
  write('alpha/index.html', '<title>Alpha</title>');
  write('alpha/dist/main.js', 'export const ok = true;');
  write('alpha/looks.html', 'private');
  write('alpha/src/private.js', 'private');
  write('alpha/dev/index.html', 'private');
  write('alpha/protos/private.js', 'private');
  write('alpha/archive/private.js', 'private');
  write('alpha/stages/private.js', 'private');
  write('alpha/README.md', 'private');
  write('alpha/types.ts', 'private');
  write('alpha/tsconfig.json', '{}');
  write('drone/index.html', 'Zena');
  write('drone/zd1000/wash/index.html', 'Wash');
  write('drone/zd1000/wash/bake-test.html', 'private');
  write('eastvan/index.html', 'East Van');
  write('eastvan/postcard/index.html', 'Postcards');
  write('eastvan/postcard/real/index.html', 'private');
  write('observatory/index.html', 'Observatory');
  write('observatory/sim.html', 'Simulator');
  write('observatory/scope.html', 'private');
  write('sonder/index.html', 'Sonder');
  write('sonder/next.html', 'Next');
  write('sonder/webgl.html', 'WebGL');
  write('sonder/plan.html', 'Plan');
  write('sonder/viewer.html', 'Viewer');
  write('tvtree/index.html', 'TV tree');
  write('tvtree/channels.html', 'Channels');
  write('tvtree/lab.html', 'private');
  write('accesslab/index.html', 'private');
  write('solarloop/index.html', 'private');
  write('credits/index.html', 'Credits');
  write('shared/stim.js', 'export {};');
  write('shared/stim.ts', 'private');
  write('shared/fontflip.js', 'private');
  write('shared/loops/sheet.html', 'private');
  write('shared/notes.md', 'private');
  return folder;
}

test('fixture assembly copies only public routes and source-free assets', () => {
  const source = fixture();
  const destination = join(source, '_site');
  try {
    const manifest = assembleSite({ root: source, destination, updatesRunner: () => '{"alpha":123}\n' });
    assert.ok(manifest.includes('alpha/index.html'));
    assert.ok(manifest.includes('alpha/dist/main.js'));
    for (const path of PUBLIC_NESTED_HTML) assert.ok(manifest.includes(path), path);
    for (const path of [
      'alpha/looks.html', 'alpha/src/private.js', 'alpha/dev/index.html', 'alpha/protos/private.js',
      'alpha/archive/private.js', 'alpha/stages/private.js', 'alpha/README.md', 'alpha/types.ts',
      'alpha/tsconfig.json', 'drone/zd1000/wash/bake-test.html', 'eastvan/postcard/real/index.html', 'observatory/scope.html',
      'tvtree/lab.html', 'accesslab/index.html', 'solarloop/index.html', 'missing/index.html',
      'shared/stim.ts', 'shared/fontflip.js', 'shared/loops/sheet.html', 'shared/notes.md',
    ]) assert.equal(existsSync(join(destination, path)), false, path);
    for (const path of ['index.html', 'series.json', '.nojekyll', 'updates.json', 'credits/index.html', 'shared/stim.js']) {
      assert.equal(existsSync(join(destination, path)), true, path);
    }
    assert.equal(readFileSync(join(destination, 'updates.json'), 'utf8'), '{"alpha":123}\n');
    assert.match(readFileSync(join(destination, 'index.html'), 'utf8'), /^<!doctype html>\n<html lang="en">\n<meta name="viewport"/);
    assert.match(readFileSync(join(destination, 'index.html'), 'utf8'), /<main>Menu<\/main>/);

    writeFileSync(join(destination, 'stale.txt'), 'stale');
    assembleSite({ root: source, destination, updatesRunner: () => '{}\n' });
    assert.equal(existsSync(join(destination, 'stale.txt')), false);
    assert.throws(() => assembleSite({ root: source, destination: source }), /Destination must be external/);
    assert.throws(() => assembleSite({ root: source, destination: join(source, 'shared') }), /Destination must be external/);
    assert.ok(existsSync(join(source, 'shared', 'stim.js')));
  } finally {
    rmSync(source, { recursive: true, force: true });
  }
});

test('real manifest includes every existing toy and only public top-level folders', () => {
  const { entries, skippedToys } = planSite(root);
  const files = new Set(entries.map((entry) => entry.relativePath));
  const toys = JSON.parse(readFileSync(join(root, 'toys.json'), 'utf8'));
  const existing = new Set();
  for (const id of Object.keys(toys)) {
    if (LOCAL_ONLY.has(id)) {
      assert.ok(![...files].some((path) => path.startsWith(`${id}/`) && !PUBLIC_PARTS.some((part) => path.startsWith(`${part}/`))), `${id} stays off the site`);
      continue;
    }
    if (existsSync(join(root, id, 'index.html'))) {
      existing.add(id);
      assert.ok(files.has(`${id}/index.html`), `${id} root page`);
    } else assert.ok(skippedToys.includes(id), `${id} is explicitly skipped`);
  }
  for (const path of PUBLIC_NESTED_HTML) {
    if (existsSync(join(root, path))) assert.ok(files.has(path), path);
  }
  for (const path of ['index.html', 'toys.json', 'series.json', 'updates.json', '.nojekyll', 'credits/index.html', 'shared/signal.css']) {
    assert.ok(files.has(path), path);
  }

  const allowedTop = new Set(['index.html', 'toys.json', 'series.json', 'updates.json', '.nojekyll', 'credits', 'shared', ...PUBLIC_PARTS.map(part => part.split('/')[0]), ...existing, ...MOVED_PAGES.map(path => path.split('/')[0])]);
  for (const path of MOVED_PAGES) assert.ok(files.has(path), path);
  for (const path of files) {
    const top = path.split('/')[0];
    assert.ok(allowedTop.has(top), `unexpected top-level route: ${path}`);
    assert.ok(!path.endsWith('.md') && !path.endsWith('.ts') && !path.endsWith('tsconfig.json'), path);
    assert.ok(!path.split('/').some((part) => ['src', 'node_modules'].includes(part)), path);
    assert.notEqual(path, 'shared/fontflip.js');
    assert.notEqual(path, 'shared/loops/sheet.html');
    if (existing.has(top) || PUBLIC_PARTS.some((part) => path.startsWith(`${part}/`))) {
      assert.ok(!path.split('/').some((part) => ['archive', 'protos', 'dev', 'stages'].includes(part)), path);
      if (path.endsWith('.html')) assert.ok(path === `${top}/index.html` || PUBLIC_NESTED_HTML.includes(path), path);
    }
  }
});
