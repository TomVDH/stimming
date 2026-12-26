// docs/reference/modules.md is written by tools/benchdocs.mjs: it must match the fronts and the cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { benchDocs } from '../tools/benchdocs.mjs';
import { BENCH } from '../shaderbench/cards.js';

const text = benchDocs();

test('the module reference is up to date', () => {
  assert.equal(readFileSync(new URL('../docs/reference/modules.md', import.meta.url), 'utf8'), text, 'run node tools/benchdocs.mjs');
});

test('the module reference names every card once', () => {
  for (const [id, c] of Object.entries(BENCH)) assert.equal(text.split(`shaderbench/?m=${id}\`]`).length - 1, 1, `${id}: ${c.name}`);
});

test('the module reference holds no empty value', () => assert.doesNotMatch(text, /undefined|NaN|\[object/));
