import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH, isRoot } from '../fxlab/cards.js';
import { DEV_ROWS } from '../shared/devrows.js';

const rootKeys = new Set(Object.values(DEV_ROWS).flatMap(m => m.rows.map(r => r[0])));
const cards = Object.entries(BENCH);

test('every card names itself and its module file', () => {
  for (const [id, c] of cards) assert.ok(c.name && c.file && Array.isArray(c.knobs), `${id}: name, file and knobs`);
});

test('a knob has a key, a label, a range, a step and a default inside the range', () => {
  for (const [id, c] of cards) {
    const seen = new Set();
    // A key may repeat across calls (Flare's orb fall): each call shows its own row.
    for (const [k, label, lo, hi, step, d, , call] of c.knobs) {
      assert.ok(k && label, `${id}: a knob needs a key and a label`);
      const id2 = `${k}@${call ?? ''}`;
      assert.ok(!seen.has(id2), `${id}.${k} is listed twice for the call ${call}`);
      seen.add(id2);
      assert.ok(lo < hi && step > 0, `${id}.${k}: range ${lo}..${hi}, step ${step}`);
      assert.ok(d >= lo && d <= hi, `${id}.${k}: default ${d} is outside ${lo}..${hi}`);
    }
  }
});

test('a root knob is a Dev row of some module', () => {
  for (const [id, c] of cards) for (const knob of c.knobs) if (isRoot(knob)) assert.ok(rootKeys.has(knob[0]), `${id}.${knob[0]} is marked a root but is no Dev row`);
});

test('groups, tips, names, units and loads point at knobs the card has', () => {
  for (const [id, c] of cards) {
    const keys = new Set(c.knobs.map(k => k[0]));
    for (const g of c.groups ?? []) for (const k of [g[1]].flat()) assert.ok(keys.has(k), `${id}: group ${g[0]} starts at an unknown knob ${k}`);
    for (const f of ['tips', 'names', 'units', 'loads']) for (const k of Object.keys(c[f] ?? {})) if (!(f === 'tips' && ['call', 'play', 'step', 'clear', 'gust'].includes(k))) assert.ok(keys.has(k), `${id}.${f}: ${k} is no knob`);
    for (const k of c.rehide ?? []) assert.ok(keys.has(k), `${id}.rehide: ${k} is no knob`);
    if (c.rehide) assert.equal(typeof c.hide, 'function', `${id}: rehide needs hide()`);
  }
});

test('a stepped knob has a name for every step it can take', () => {
  for (const [id, c] of cards) for (const [k, n] of Object.entries(c.names ?? {})) {
    const knob = c.knobs.find(x => x[0] === k);
    if (knob) assert.ok(n.length > knob[3] - knob[2] || n.length >= knob[3] + 1 - knob[2] - 0, `${id}.${k}: ${n.length} names for ${knob[2]}..${knob[3]}`);
  }
});

test('a card with calls lists each call once, and a tip only for a call it has', () => {
  for (const [id, c] of cards) {
    if (!c.calls) continue;
    const ks = c.calls.map(x => x[0]);
    assert.equal(new Set(ks).size, ks.length, `${id}: a call is listed twice`);
    for (const k of Object.keys(c.callTips ?? {})) assert.ok(ks.includes(k), `${id}.callTips: ${k} is no call`);
  }
});
