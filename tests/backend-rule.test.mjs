// Every page that makes a WebGPURenderer takes the backend rule of shared/backend.ts.
// WebGPU froze Zen on Windows, and pages that skipped the rule broke there again (stimming-n4iu, stimming-zc7w).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
// These have no WebGL2 path: the GPU's compute draws them. A new page never joins this list to pass.
const GPU_ONLY = new Set([
  'catapult/src/main.ts', 'cooling/src/spike-fire3d.ts', 'drone/zd1000/wash/main.js', 'fire/src/main.ts', 'galaxy/index.html', 'ink/src/main.ts', 'jethover/bench.js', 'jethover/main.js', 'spark/src/main.ts',
  'shaderbench/firebench.js', 'shaderbench/jetbench.js', 'shaderbench/nukebench.js', 'shaderbench/probebench.js', 'shaderbench/surgebench.js',
]);
// Gas giant tries WebGPU on every browser by choice (stimming-92ro) and keeps its raw WebGL2 build as the way back.
const BY_CHOICE = new Set(['gasgiant/src/three.ts']);
// Trials with their own flags. No toy loads them.
const TRIAL = /^(docs|tests|lab|tools)\/|^sonder\/gpu\/lab-|^jethover\/stages\/|\/spikes\/|\/dist\//;

test('no page skips the backend rule', () => {
  const files = execFileSync('git', ['ls-files', '*.js', '*.ts', '*.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(f => f && !TRIAL.test(f));
  const skips = [];
  for (const f of files) {
    let text;
    try { text = readFileSync(new URL(f, ROOT), 'utf8'); } catch { continue; }
    if (!/new [\w.]*WebGPURenderer\(/.test(text) || GPU_ONLY.has(f) || BY_CHOICE.has(f)) continue;
    // The bench page gives each card its backend. Emmerich's app.js passes the rule in.
    const at = f === 'emmerich/src/view/renderer.js' ? readFileSync(new URL('emmerich/src/app.js', ROOT), 'utf8') : text;
    if (!/startRenderer\(|forceGL\(|ctx\.backend === 'webgl2'|ctx\.backend !== 'webgl2'/.test(at)) skips.push(f);
  }
  assert.deepEqual(skips, [], 'use startRenderer() or forceGL() of shared/backend.ts');
});
