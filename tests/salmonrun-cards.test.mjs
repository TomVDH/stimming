// Salmon run: the field-guide cards. Run: node --test tests/salmonrun-cards.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../salmonrun/src/keeper/cards.ts';
import { STEPS } from '../salmonrun/src/keeper/steps.ts';

test('every step has a card titled with its name', () => {
  for (const s of STEPS) {
    assert.ok(CARDS[s.id], s.id);
    assert.equal(CARDS[s.id].title, s.name);
  }
});

test('a card holds three or four short facts', () => {
  for (const s of STEPS) {
    const facts = CARDS[s.id].facts;
    assert.ok(facts.length >= 3 && facts.length <= 4, `${s.id}: ${facts.length}`);
    for (const f of facts) assert.ok(f.length <= 80, `${s.id}: ${f}`);
  }
});

test('every fact names its source', () => {
  for (const s of STEPS) for (const f of CARDS[s.id].sources) assert.ok(f.length > 0, s.id);
  for (const s of STEPS) assert.equal(CARDS[s.id].sources.length, CARDS[s.id].facts.length, s.id);
});
