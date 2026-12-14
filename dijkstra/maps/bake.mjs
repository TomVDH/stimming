// Bakes city grab JSON into compact .bin files for the toy.
// The JSON is written by fetch.py; it may be absent after baking.
// Usage: node bake.mjs [id ...]  (default: the cities in index.json)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { encodeGrab, decodeGrab } from '../src/grabbin.ts';

const here = dirname(fileURLToPath(import.meta.url));
const ids = process.argv.length > 2
  ? process.argv.slice(2)
  : JSON.parse(readFileSync(join(here, 'index.json'), 'utf8')).map((r) => r.id);
let total = 0;
for (const id of ids) {
  const src = join(here, `${id}.json`);
  if (!existsSync(src)) { console.log(`${id}: no JSON, skipped`); continue; }
  const d = JSON.parse(readFileSync(src, 'utf8'));
  const bin = encodeGrab(d);
  // Decode again and compare, so a bad bake never lands.
  const back = decodeGrab(bin.buffer);
  const want = { name: d.name, half: d.half, q: d.q, bq: d.bq, v: d.v, e: d.e, b: d.b, w: d.w, g: d.g, r: d.r };
  if (JSON.stringify(back) !== JSON.stringify(want)) throw new Error(`${id}: round trip differs`);
  writeFileSync(join(here, `${id}.bin`), bin);
  total += bin.length;
  console.log(`${id}: ${(readFileSync(src).length / 1024).toFixed(0)} KB json -> ${(bin.length / 1024).toFixed(0)} KB bin`);
}
console.log(`total ${(total / 1024).toFixed(0)} KB`);
