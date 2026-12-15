import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRoomBook } from '../shared/megacity/near/rooms.js';
import { makeLife, shareAt } from '../sonder/life.js';

const seeded = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const field = (n = 20) => {
  const book = makeRoomBook(512), life = makeLife(book, seeded(5));
  const slots = Array.from({ length: n }, () => book.alloc(32, 34));
  for (const s of slots) life.add(s);
  return { book, life, slots };
};
const run = (life, secs, dt = 0.1) => { for (let t = 0; t < secs; t += dt) life.tick(dt); };

test('the lit share follows the night', () => {
  assert.ok(Math.abs(shareAt(0) - 0.45) < 1e-9);
  assert.ok(Math.abs(shareAt(1) - 0.08) < 1e-9);
  const { life } = field();
  life.night(0); run(life, 60);
  assert.ok(Math.abs(life.share - 0.45) < 0.05, `dusk ${life.share}`);
  life.night(1); life.busy(1); run(life, 600);
  assert.ok(Math.abs(life.share - 0.08) < 0.03, `3 a.m. ${life.share}`);
});

test('busy moves the rate, never the share', () => {
  const { life } = field();
  life.night(0.5); run(life, 60);
  const before = life.share;
  life.busy(1);
  let most = 0;
  for (let i = 0; i < 300; i++) { life.tick(0.1); most = Math.max(most, Math.abs(life.share - before)); }
  assert.ok(most < 0.03, `share moved ${most}`);
});

test('a tap switches the light; the shutter closes and opens', () => {
  const { life, slots } = field(1);
  life.night(1); run(life, 30);
  let f = 0, c = 0;
  while (life.state(slots[0], f, c) !== 'dark') { c++; if (c === 32) { c = 0; f++; } }
  assert.equal(life.tap(slots[0], f, c), 'lit');
  run(life, 2);
  assert.equal(life.tap(slots[0], f, c), 'dark');
  assert.equal(life.shutter(slots[0], f, c, true), 'blind');
  run(life, 2);
  assert.equal(life.shutter(slots[0], f, c, false), 'lit');
});

test('a tower goes to sleep, then wakes', () => {
  const { life, slots } = field(1), s = slots[0];
  const lit = () => { let n = 0; for (let f = 0; f < s.floors; f++) for (let c = 0; c < s.cols; c++) n += life.state(s, f, c) !== 'dark' && life.state(s, f, c) !== 'none' ? 1 : 0; return n; };
  life.night(0.3); run(life, 30);
  const before = lit();
  assert.equal(life.sleep(s, 3), 'asleep'); run(life, 12);
  assert.ok(lit() < before * 0.1, `${lit()} of ${before} stay lit`);
  assert.equal(life.sleep(s, 3), 'awake'); run(life, 12);
  assert.ok(lit() > before * 0.3);
});

test('a tap holds against the life loop', () => {
  const { life, slots } = field(1);
  life.night(1); life.busy(1); run(life, 30);
  let c = 0;
  while (life.state(slots[0], 5, c) !== 'dark') c++;
  life.tap(slots[0], 5, c);
  run(life, 20);
  assert.equal(life.state(slots[0], 5, c), 'lit');
});

test('a wave flips each window along the floor in turn', () => {
  const { life, slots } = field(1);
  life.night(0.5); run(life, 30); life.busy(0);
  const was = Array.from({ length: 10 }, (_, c) => life.state(slots[0], 3, c) !== 'dark');
  life.wave(slots[0], 3, 0, 9);
  run(life, 0.3, 0.02);
  const mid = Array.from({ length: 10 }, (_, c) => life.state(slots[0], 3, c) !== 'dark');
  assert.notDeepEqual(mid, was.map(v => !v), 'not all at once');
  run(life, 0.6, 0.02);
  for (let c = 0; c < 10; c++) assert.equal(life.state(slots[0], 3, c) !== 'dark', !was[c], `column ${c}`);
});

test('at busy 0 the field rests most of the time', () => {
  const { life } = field(2);
  life.night(0.3); run(life, 60); life.busy(0);
  let rests = 0;
  for (let i = 0; i < 100; i++) { life.tick(0.1); rests += life.still ? 1 : 0; }
  assert.ok(rests > 50, `${rests} of 100 ticks at rest`);
});

test('a shutter works alone: the light stays as it is', () => {
  const { life, slots } = field(), s = slots[0];
  const was = life.state(s, 2, 1) !== 'dark';
  life.blind(s, 2, 1, true); run(life, 3);
  assert.equal(life.shut(s, 2, 1), true);
  assert.equal(life.state(s, 2, 1) !== 'dark', was);
  life.blind(s, 2, 1, false); run(life, 3);
  assert.equal(life.shut(s, 2, 1), false);
});

test('a light show changes the tower and then puts every window back', () => {
  const { life, slots } = field(), s = slots[0];
  const snap = () => { const a = []; for (let f = 0; f < s.floors; f++) for (let c = 0; c < s.cols; c++) a.push(life.state(s, f, c) === 'dark' ? 0 : 1); return a; };
  const before = snap(), kind = life.show(s, 3);
  run(life, 6);
  const mid = snap(), lit = mid.reduce((a, b) => a + b, 0);
  if (kind === 'off') assert.equal(lit, 0);
  if (kind === 'on') assert.equal(lit, mid.length);
  assert.notDeepEqual(mid, before);
  run(life, 7);
  assert.deepEqual(snap(), before);
});

test('a mid tower in view changes on its own clock, on the floors in view', () => {
  const { book, life, slots } = field(40);
  life.night(0.3); life.busy(0.5); run(life, 60);
  const s = slots[3], seen = () => Array.from({ length: 4 * 32 }, (_, k) => life.state(s, 10 + Math.floor(k / 32), k % 32)).join();
  life.watch(() => ({ slot: s, f0: 10, f1: 13 }));
  let changes = 0, was = seen();
  for (let i = 0; i < 30; i++) { run(life, 1); const now = seen(); if (now !== was) changes++; was = now; }
  assert.ok(changes > 8, `${changes} changes in 30 s`);
  assert.ok(book.data.length > 0);
});
