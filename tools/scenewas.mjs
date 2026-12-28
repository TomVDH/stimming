// Builds earlier Shader bench scenes and toy renderers from git, for local comparison.
// Usage: node tools/scenewas.mjs [scene]
// The bundles and the toy pages stay in shaderbench/scenes/was/, git-ignored.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'shaderbench/scenes/was');
const changed = statSync(new URL(import.meta.url)).mtimeMs;
/** Each scene's versions, oldest first: a label, a commit and the scene's maker. */
const VERSIONS = {
  albedo: [
    ['Start', 'bf650234e', 'makeAlbedo'],
    ['Previous', 'da6fe5cbd', 'makeAlbedo'],
    ['First clouds', 'aa1f5365e', 'makeAlbedo'],
    ['Cloud deck', '93a38bb6d', 'makeAlbedo'],
    ['Airplane', 'c60781813', 'makeAlbedo'],
    ['Shared weather', '5d6eb9610', 'makeAlbedo'],
  ],
};
// Toy entries use the original page and renderer with the local shell.
const TOYS = {
  albedo: [
    ['First volume', 'f94d6feb6'],
    ['Cloud shadows', '20f5bb5a8'],
    ['Soft edges', '794beb1c7'],
    ['Blue shade', '5a445d5ac'],
    ['Denoised', '0eb6f64df'],
    ['Tone curve', '76904b001'],
    ['Quay', '3dde2f41b'],
    ['Lab sky', 'fb3c71586'],
  ],
};

const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 });
// A commit from before 2026-12-24 keeps the bench in fxlab/.
const benchOf = commit => (git('ls-tree', '--name-only', commit, 'shaderbench').length ? 'shaderbench' : 'fxlab');
const only = process.argv[2], list = {};
mkdirSync(OUT, { recursive: true });
for (const [scene, versions] of Object.entries(VERSIONS)) {
  if (only && only !== scene) continue;
  const toys = [];
  list[scene] = [];
  for (const [name, commit, make] of [...versions, ...(TOYS[scene] ?? [])]) {
    const file = `${make ? '' : 'toy-'}${scene}-${commit}.js`, out = join(OUT, file);
    try { git('cat-file', '-e', `${commit}^{commit}`); } catch { console.warn(`scenewas: ${commit} is not in this clone; ${scene} ${name} left out`); continue; }
    if (!existsSync(out) || statSync(out).mtimeMs < changed) {
      const dir = mkdtempSync(join(tmpdir(), 'scenewas-')), bench = benchOf(commit);
      try {
        const tar = git('archive', '--format=tar', commit, ':(glob)shared/**/*.js', ':(glob)shared/**/*.ts', 'albedo/src', ...(make ? [`${bench}/scenes`] : []));
        execFileSync('tar', ['-xf', '-', '-C', '.'], { cwd: dir, input: tar, maxBuffer: 1 << 28 });
        await build({
          entryPoints: [join(dir, make ? `${bench}/scenes/${scene}.ts` : `${scene}/src/main.ts`)], outfile: out, bundle: true, format: 'esm', target: 'es2022', logLevel: 'error',
          packages: 'external', loader: { '.glsl': 'text' },
          plugins: [{
            name: 'siblings',
            setup(b) {
              // Sources import built names: x.js stands for x.ts.
              b.onResolve({ filter: /^\.\.?\/.*\.js$/ }, a => {
                const js = resolve(a.resolveDir, a.path), ts = js.replace(/\.js$/, '.ts');
                if (!make && js.endsWith('/shared/stim.js')) return { path: './shell.js', external: true };
                if (!make && js.endsWith('/shared/intro.js')) return { path: '../../../shared/intro.js', external: true };
                // The build copies the toy's island beside the scenes.
                const island = join(dir, 'albedo/src/island.ts');
                return { path: existsSync(ts) ? ts : existsSync(js) ? js : js.endsWith('island.js') ? island : js };
              });
            },
          }],
          // Scene URLs point at the island map. Toy FX URLs point at shared textures.
          define: { 'import.meta.url': '__WAS_URL' }, banner: { js: `const __WAS_URL = new URL('${make ? '../' : '../../../shared/'}x.js', import.meta.url).href;` },
        });
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
    if (make) list[scene].push({ name, file, make });
    else toys.push({ name, file: file.replace('.js', '.html'), commit });
  }
  if (!toys.length) continue;
  list[`${scene}Toy`] = toys;
  writeFileSync(join(OUT, 'shell.js'), `import { initPage as init } from '../../../shared/stim.js';
export * from '../../../shared/stim.js';
export const initPage = options => init({ ...options, home: new URL('../../../index.html', import.meta.url).href });
`);
  for (const { file, commit } of toys) {
    // Resolve the map, fonts and shell as on the toy page. Keep its old controls.
    const links = toys.map(t => `<option value="${t.file}"${t.file === file ? ' selected' : ''}>${t.name}</option>`).join('');
    const html = git('show', `${commit}:${scene}/index.html`).toString()
      .replace('<head>', `<head><base href="../../../${scene}/"><meta name="robots" content="noindex">`)
      .replace('./dist/main.js', `../shaderbench/scenes/was/${file.replace('.html', '.js')}`)
      .replace('</body>', `<select aria-label="Toy version" style="position:fixed;top:12px;left:12px;z-index:1000;font:600 13px var(--slab);padding:6px">
      <option value="">Now</option>${links}</select>
      <script type="module">
        const pick = document.querySelector('[aria-label="Toy version"]');
        pick.onchange = () => location.href = pick.value ? '../shaderbench/scenes/was/' + pick.value : './?dev';
      </script></body>`);
    writeFileSync(join(OUT, file), html);
  }
}
writeFileSync(join(OUT, 'versions.json'), JSON.stringify(list));
console.log(readdirSync(OUT).join('\n'));
