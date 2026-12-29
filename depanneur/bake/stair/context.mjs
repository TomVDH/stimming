// Writes the set round the stair for Blender. Run from the repo root:
// node depanneur/bake/stair/context.mjs <folder>
// It runs the toy's own scene code in Node, on a stand-in page.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module'; import { join, resolve } from 'node:path'; import { spawnSync } from 'node:child_process';
const root = process.cwd(), here = import.meta.dirname, to = resolve(process.argv[2]), run = join(to, 'context.run.mjs'), esbuild = createRequire(join(root, 'package.json'))('esbuild');
await esbuild.build({ entryPoints: [join(here, 'context.ts')], outfile: run, bundle: true, format: 'esm', platform: 'node', nodePaths: [join(root, 'node_modules')], logLevel: 'error',
  alias: { '@dep': join(root, 'depanneur/src') },
  plugins: [{ name: 'net', setup(b) { b.onResolve({ filter: /^https:/ }, a => ({ path: a.path, namespace: 'net' })); b.onLoad({ filter: /.*/, namespace: 'net' }, () => ({ contents: readFileSync(join(here, 'net.cjs'), 'utf8'), loader: 'js' })); } }],
  banner: { js: `const __any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:k===Symbol.iterator?function*(){}:k==='width'||k==='height'?64:__any(),set:()=>true,apply:()=>__any(),construct:()=>__any(),has:()=>true});for(const k of ['document','window','localStorage','sessionStorage','matchMedia','location','addEventListener','removeEventListener','Image','HTMLElement','HTMLCanvasElement','ImageData','MutationObserver','ResizeObserver','IntersectionObserver','getComputedStyle','requestAnimationFrame','customElements','self','CSS'])try{Object.defineProperty(globalThis,k,{value:__any(),configurable:true,writable:true})}catch{};` } });
const r = spawnSync(process.execPath, [run, to], { encoding: 'utf8' }); 
console.log(r.stdout);
if (r.status) { console.error(r.stderr); process.exit(1); }
