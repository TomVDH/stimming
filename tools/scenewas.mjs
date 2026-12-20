// Builds an earlier version of an FX lab scene from git, for the scene page's Version switch.
// Usage: node tools/scenewas.mjs [scene]
// Each version becomes one file, fxlab/scenes/was/<scene>-<commit>.js, git-ignored.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'fxlab/scenes/was');
/** Each scene's versions, oldest first: a label, a commit and the scene's maker. */
const VERSIONS = {
  albedo: [['Start', 'bf650234e', 'makeAlbedo'], ['Previous', 'e7b5d1bd1', 'makeAlbedo']],
};

const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 });
const only = process.argv[2], list = {};
mkdirSync(OUT, { recursive: true });
for (const [scene, versions] of Object.entries(VERSIONS)) {
  if (only && only !== scene) continue;
  list[scene] = [];
  for (const [name, commit, make] of versions) {
    const file = `${scene}-${commit}.js`, out = join(OUT, file);
    if (!existsSync(out)) {
      try { git('cat-file', '-e', `${commit}^{commit}`); } catch { console.warn(`scenewas: ${commit} is not in this clone; ${scene} ${name} left out`); continue; }
      const dir = mkdtempSync(join(tmpdir(), 'scenewas-'));
      try {
        const tar = git('archive', '--format=tar', commit, ':(glob)shared/**/*.js', ':(glob)shared/**/*.ts', 'fxlab/scenes', 'albedo/src');
        execFileSync('tar', ['-xf', '-', '-C', '.'], { cwd: dir, input: tar, maxBuffer: 1 << 28 });
        await build({
          entryPoints: [join(dir, `fxlab/scenes/${scene}.ts`)], outfile: out, bundle: true, format: 'esm', target: 'es2022', logLevel: 'error',
          external: ['three', 'three/*'],
          plugins: [{
            name: 'siblings',
            setup(b) {
              // Sources import built names: x.js stands for x.ts.
              b.onResolve({ filter: /^\.\.?\/.*\.js$/ }, a => {
                const js = resolve(a.resolveDir, a.path), ts = js.replace(/\.js$/, '.ts');
                // The build copies the toy's island beside the scenes.
                const island = join(dir, 'albedo/src/island.ts');
                return { path: existsSync(ts) ? ts : existsSync(js) ? js : js.endsWith('island.js') ? island : js };
              });
            },
          }],
          // The file sits one folder deeper than its source did.
          define: { 'import.meta.url': '__WAS_URL' }, banner: { js: `const __WAS_URL = new URL('../x.js', import.meta.url).href;` },
        });
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
    list[scene].push({ name, file, make });
  }
}
writeFileSync(join(OUT, 'versions.json'), JSON.stringify(list));
console.log(readdirSync(OUT).join('\n'));
