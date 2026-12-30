#!/usr/bin/env node
// Writes the Shader bench tile pictures from captured stills.
// Usage: node tools/benchtiles.mjs <folder with <card id>.png files>
// It needs cwebp (brew install webp). It writes shaderbench/tiles/<id>.webp and index.json.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BENCH } from '../shaderbench/cards.js';

/** A tile is 16:9; the home and the picker scale it down. */
export const TILE = { width: 448, height: 252, quality: 72 };

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'shaderbench', 'tiles');
/** The cards that have a picture. @param {string} dir */
export const tileIds = dir => (existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort() : []);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const src = process.argv[2];
  if (!src || !existsSync(src)) { console.error('Usage: node tools/benchtiles.mjs <folder with <card id>.png files>'); process.exit(1); }
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(src).filter(x => x.endsWith('.png')).sort()) {
    const id = f.slice(0, -4);
    // A still of no card is a wrong file name.
    if (!BENCH[id]) { console.error(`${f}: no card has this id`); process.exit(1); }
    execFileSync('cwebp', ['-quiet', '-q', String(TILE.quality), '-resize', String(TILE.width), String(TILE.height), join(src, f), '-o', join(out, `${id}.webp`)]);
    console.log(`tiles/${id}.webp`);
  }
  writeFileSync(join(out, 'index.json'), JSON.stringify(tileIds(out)) + '\n');
  console.log(`tiles/index.json: ${tileIds(out).length} of ${Object.keys(BENCH).length} cards`);
}
