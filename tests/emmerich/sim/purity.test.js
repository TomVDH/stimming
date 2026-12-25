// Purity gate for src/sim and src/geom.
// Sim code must run in Node and the browser with identical results.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../../emmerich/', import.meta.url);

const BANNED_ALL = [/from\s+['"]three/, /Math\.random/, /\bDate\b/, /\bperformance\./, /\bwindow\./, /\bdocument\./];
// Raw transcendentals can differ between engines; sim uses fmath.js.
const BANNED_SIM = [/Math\.(sin|cos|exp|pow|atan2|log)\(/, /[\w)\]]\s*\*\*\s*[\w(]/];

function jsFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...jsFiles(path));
    else if (name.endsWith('.js')) out.push(path);
  }
  return out;
}

export function violations(source, patterns) {
  const hits = [];
  source.split('\n').forEach((line, i) => {
    for (const re of patterns) if (re.test(line)) hits.push({ line: i + 1, pattern: String(re) });
  });
  return hits;
}

test('src/sim and src/geom stay pure', () => {
  const found = [];
  for (const [folder, patterns] of [['src/sim', [...BANNED_ALL, ...BANNED_SIM]], ['src/geom', BANNED_ALL]]) {
    const dir = new URL(folder, ROOT);
    assert.ok(statSync(dir, { throwIfNoEntry: false })?.isDirectory(), `${folder} must exist`);
    for (const file of jsFiles(fileURLToPath(dir))) {
      for (const hit of violations(readFileSync(file, 'utf-8'), patterns)) found.push(`${file}:${hit.line} ${hit.pattern}`);
    }
  }
  assert.deepEqual(found, []);
});

test('the purity check catches a planted violation', () => {
  assert.equal(violations('const r = Math.random();', BANNED_ALL).length, 1);
  assert.equal(violations('const s = Math.sin(a);', BANNED_SIM).length, 1);
  assert.equal(violations('const s = fsin(a);', BANNED_SIM).length, 0);
  assert.equal(violations('const d = (p.x - q.x) ** 2;', BANNED_SIM).length, 1);
  assert.equal(violations('const d = dx * dx;', BANNED_SIM).length, 0);
});
