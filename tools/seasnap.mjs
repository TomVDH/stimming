// Builds local snapshots of old seas for the Water card's version switch.
// Usage: node tools/seasnap.mjs 12 20 25
// Each snapshot is the tagged shared/, the bench and accesslab/ under _seas/v<N>/.
// A tag from before 2026-12-24 keeps the bench in fxlab/. A later tag has both: fxlab/ redirects to shaderbench/.
// _seas/ stays local: it is never committed or published.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import * as esbuild from 'esbuild';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const versions = process.argv.slice(2).map(Number).filter(Boolean);
if (!versions.length) { console.error('Usage: node tools/seasnap.mjs <version> ...'); process.exit(1); }

const walk = (dir, out = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
};

for (const v of versions) {
  const tag = `sea-v${v}`, dir = join(root, '_seas', `v${v}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  // git archive writes the tree as a tar stream; tar unpacks it in place.
  const has = execFileSync('git', ['ls-tree', '--name-only', tag, 'shaderbench'], { cwd: root }).length > 0;
  const tar = execFileSync('git', ['archive', tag, 'shared', 'fxlab', 'accesslab', ...(has ? ['shaderbench'] : [])], { cwd: root, maxBuffer: 1 << 30 });
  execFileSync('tar', ['-x'], { input: tar, cwd: dir });
  // The tag holds TypeScript sources only; the page loads their .js.
  const entries = walk(join(dir, 'shared')).filter(p => p.endsWith('.ts') && !p.endsWith('.d.ts'));
  await esbuild.build({ entryPoints: entries, outdir: dir, outbase: dir, bundle: false, format: 'esm', target: 'es2022', logLevel: 'error' });
  // A fixed bar leads back to the other versions.
  const page = join(dir, has ? 'shaderbench' : 'fxlab', 'index.html');
  if (existsSync(page)) {
    const links = versions.map(n => n === v ? `<b>v${n}</b>` : `<a style="color:#9cf" href="/_seas/v${n}/fxlab/?m=ocean">v${n}</a>`).join(' ');
    const bar = `<div style="position:fixed;left:8px;bottom:8px;z-index:99999;padding:6px 10px;background:#000c;color:#fff;font:12px/1.4 monospace;border-radius:4px">Sea ${links} <a style="color:#9cf" href="/shaderbench/?m=ocean">now</a></div>`;
    writeFileSync(page, readFileSync(page, 'utf8').replace('</body>', `${bar}\n</body>`));
  }
  console.log(`${tag}: ${entries.length} modules built in _seas/v${v}/`);
}
// The live card reads this list to draw its switch.
writeFileSync(join(root, '_seas', 'index.json'), JSON.stringify(readdirSync(join(root, '_seas')).filter(n => /^v\d+$/.test(n)).map(n => +n.slice(1)).sort((a, b) => a - b)));
