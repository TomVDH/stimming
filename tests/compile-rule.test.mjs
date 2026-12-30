// Every page that makes a three.js renderer compiles its shaders before the first draw (docs/standards/code.md, Windows loads).
// A draw compiles them one by one, and on Windows the page stands still for a minute or more (stimming-zc7w).
// The test reads text only: it does not see a draw that comes before the compile, or a shader built twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
// These pages were here before the rule and do not compile ahead yet. The list only gets shorter: a new page never joins it.
const DEBT = new Set(`
ascent/index.html
ascent/looks.html
citylab/index.html
glasshouse/src/main.ts
greenwave/next/main.js
greenwave/src/main.ts
humpyard/main.js
nvg/src/main.ts
pop/index.html
salmonrun/src/setup.ts
shaderbench/bakedbench.js
shaderbench/billowsbench.js
shaderbench/bokehbench.js
shaderbench/explosionbench.js
shaderbench/farlightsbench.js
shaderbench/filmbench.js
shaderbench/firebench.js
shaderbench/fluid3dbench.js
shaderbench/gradebench.js
shaderbench/jetbench.js
shaderbench/lightbench.js
shaderbench/litterbench.js
shaderbench/noisebench.js
shaderbench/nukebench.js
shaderbench/nukes/engine.js
shaderbench/oceanbench.js
shaderbench/pollenbench.js
shaderbench/probebench.js
shaderbench/reflectprobebench.js
shaderbench/rushgpubench.js
shaderbench/scenes/card.ts
shaderbench/scenes/spike.ts
shaderbench/surfacesbench.js
shaderbench/surgebench.js
shaderbench/vehiclesbench.js
shaderbench/vehiclesgpu.js
shaderbench/waterbench.js
terrarium/garden.js
terrarium/probe.js
walker/src/main.ts
windfarm/blockout.html
windfarm/src/main.ts
`.trim().split(/\s+/));
// These make the renderer for another file, which compiles and draws.
const HOSTS = new Set(['shaderbench/page.js', 'shared/diorama/stage.ts']);
// Trials with their own flags. No toy loads them.
const TRIAL = /^(docs|tests|lab|tools)\/|^sonder\/gpu\/lab-|^jethover\/stages\/|\/spikes\/|\/dist\/|\/archive\//;
const MAKES = /new [\w.]*(WebGPURenderer|WebGLRenderer)\(|startRenderer\(/;
// boot() of shared/diorama and ready() of a shared module call compileAsync() for the page.
const AHEAD = /compileAsync\(|diorama\/boot|\b(sl|screen)\.ready\(\)|KHR_parallel_shader_compile/;
// These folders hold many pages, so each file answers for itself.
const ALONE = /^(shared|shaderbench)\//;

test('every page compiles its shaders before the first draw', () => {
  const files = execFileSync('git', ['ls-files', '*.js', '*.ts', '*.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(f => f && !TRIAL.test(f));
  const read = f => { try { return readFileSync(new URL(f, ROOT), 'utf8'); } catch { return ''; } };
  const makers = files.filter(f => !HOSTS.has(f) && MAKES.test(read(f)));
  const folders = new Map();
  const ahead = f => {
    if (ALONE.test(f)) return AHEAD.test(read(f));
    const at = f.split('/')[0];
    if (!folders.has(at)) folders.set(at, files.some(g => g.startsWith(`${at}/`) && AHEAD.test(read(g))));
    return folders.get(at);
  };
  const skips = makers.filter(f => !ahead(f));
  assert.deepEqual(skips.filter(f => !DEBT.has(f)), [], 'await compileAsync() before the first draw: docs/standards/code.md, Windows loads');
  assert.deepEqual([...DEBT].filter(f => !skips.includes(f)), [], 'these pages follow the rule now: take them off the list');
});
