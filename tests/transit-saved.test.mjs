import test from 'node:test';
import assert from 'node:assert/strict';
import { moveSaved } from '../transit/src/saved.ts';
import { VEHICLES_FX } from '../shared/vehicles/vehicles-fx.ts';
import { CUTAWAY_FX } from '../shared/diorama/cut-fx.ts';
import { FOLK_FX } from '../shared/diorama/folk-fx.ts';
import { DAYLIGHT_FX } from '../shared/diorama/day-fx.ts';
import { BLOCKLIGHT_FX } from '../shared/diorama/light-fx.ts';
import { SKIN_FX } from '../shared/diorama/skin-fx.ts';

const storeOf = o => { const m = new Map(Object.entries(o)); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };

test('saved vehicle values move to the new names, and nothing else changes', () => {
  const s = storeOf({ 'stimming.transit.look-shine': '1.2', 'stimming.transit.look-inside': '0', 'stimming.transit.traffic-gap': '3', 'stimming.other.look-shine': '1' });
  moveSaved(s, 'transit');
  assert.deepEqual(Object.fromEntries(s.m), { 'stimming.transit.traffic-gap': '3', 'stimming.other.look-shine': '1', 'stimming.transit.vehicles.mirror': '1.2', 'stimming.transit.vehicles.inside': '0' });
});

test('a value under the new name wins, and a reset stays a reset', () => {
  const s = storeOf({ 'stimming.transit.look-glass': '0.9', 'stimming.transit.vehicles.glass': '0.2' });
  moveSaved(s, 'transit');
  assert.equal(s.getItem('stimming.transit.vehicles.glass'), '0.2');
  s.removeItem('stimming.transit.vehicles.glass');
  moveSaved(s, 'transit');
  assert.equal(s.m.size, 0);
});

test('every old name moves to a row of a shared front', () => {
  const olds = ['look-shine', 'look-inside', 'look-lamps', 'look-glass', 'spring-rate', 'spring-damp', 'spring-high', 'cut-time', 'cut-angle', 'skin-detail', 'skin-relief', 'skin-shine', 'glow-room', 'glow-sun', 'light-key', 'light-fill', 'light-rear', 'night-lamps', 'night-expose', 'night-moon', 'day-speed', 'ink-body', 'ink-rim'];
  const s = storeOf(Object.fromEntries(olds.map(k => [`stimming.transit.${k}`, '1'])));
  moveSaved(s, 'transit');
  const rows = [VEHICLES_FX, CUTAWAY_FX, SKIN_FX, BLOCKLIGHT_FX, DAYLIGHT_FX, FOLK_FX].flatMap(f => f.rows.map(r => `stimming.transit.${f.id}.${r[0]}`));
  assert.equal(s.m.size, olds.length);
  for (const k of s.m.keys()) assert.ok(rows.includes(k), k);
});
