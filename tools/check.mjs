// Type checks the site and every TypeScript toy with tsc --noEmit.
// Run: node tools/check.mjs   (or npm run check)
import { spawnSync } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Node starts the compiler, because Windows cannot start the .bin shim.
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');

// A toy is TypeScript when it has src/main.ts and tsconfig.json.
const toys = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules')
  .map((d) => d.name)
  .filter((name) => existsSync(join(root, name, 'src', 'main.ts')))
  .filter((name) => existsSync(join(root, name, 'tsconfig.json')))
  .sort();

const projects = ['tsconfig.json', 'shared/menu/tsconfig.json', 'shared/tsconfig.json', 'shaderbench/scenes/tsconfig.json', ...toys.map((t) => `${t}/tsconfig.json`)];
const failed = [];
for (const p of projects) {
  const r = spawnSync(process.execPath, [tsc, '--noEmit', '-p', p], { cwd: root, stdio: 'inherit' });
  console.log(`${r.status === 0 ? 'ok  ' : 'FAIL'} ${p}`);
  if (r.status !== 0) failed.push(p);
}
// A failed project gives a non-zero exit.
if (failed.length) {
  console.log(`${failed.length} of ${projects.length} failed: ${failed.join(', ')}`);
  process.exit(1);
}
console.log(`${projects.length} projects, 0 errors`);
