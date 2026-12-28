// The Wiring tab's facts come from the fronts and the systems.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH } from '../shaderbench/cards.js';
import { SYSTEMS, wiringOf, wiringHtml, wiringSvg } from '../shaderbench/wiring.js';
import { SIGNALS } from '../shared/signals.js';

const CARDS = Object.keys(BENCH).filter(id => wiringOf(id, BENCH));

// A module of a system with no card. post3: Tom retired its card, 2026-12-26 (stimming-ncdu); 8 toys load the module.
const NO_CARD = ['post3'];

test('each module of a system has a card with wiring', () => {
  for (const s of SYSTEMS) for (const id of s.modules) {
    if (NO_CARD.includes(id)) { assert.ok(!Object.values(BENCH).some(c => c.fx?.id === id), `${id} has a card again; take it out of NO_CARD`); continue; }
    const card = Object.keys(BENCH).find(c => BENCH[c].fx && (BENCH[c].fx.id === id || BENCH[c].fx.of?.includes(id)));
    assert.ok(card && CARDS.includes(card), `${s.id}: ${id}`);
  }
});

test('a card front that joins fronts shows its members', () => {
  const w = wiringOf('clouds', BENCH);
  assert.deepEqual(w.takes.map(t => t.signal), ['cover', 'time', 'cloudTravel', 'cloudLight']);
  assert.deepEqual(w.takes.find(t => t.signal === 'cloudLight').from.map(f => f.card), ['daytime']);
});

test('every signal on a tab is a known signal, with a giver or a taker in the system', () => {
  for (const id of CARDS) {
    const w = wiringOf(id, BENCH);
    for (const t of w.takes) { assert.ok(t.signal in SIGNALS); assert.ok(t.from.length || (t.signal === 'dt' && !w.systems.length), `${id} takes ${t.signal} from no one`); }
    for (const g of w.gives) assert.ok(g.signal in SIGNALS);
  }
});

test('a link names a card that exists', () => {
  for (const id of CARDS) for (const m of wiringHtml(wiringOf(id, BENCH)).matchAll(/data-card="([^"]+)"/g)) assert.ok(BENCH[m[1]], `${id}: ${m[1]}`);
});

test('the code to copy names only the drivers the card needs', () => {
  const code = id => wiringOf(id, BENCH).systems[0].code;
  assert.match(code('glass'), /makeConditions/);
  assert.doesNotMatch(code('glass'), /dayClock/);
  assert.match(code('clouds'), /dayClock[\s\S]*makeConditions[\s\S]*env\.join\(\{ clouddeck: deck \}\)/);
  assert.doesNotMatch(code('daytime'), /makeConditions|env\.join/);
});

test('every system says the code of each of its modules', () => {
  for (const s of SYSTEMS) for (const id of s.modules) assert.ok(s.use[id]?.length, `${s.id}: ${id}`);
});

test('the diagram draws one box per connected module and the card', () => {
  const svg = wiringSvg(wiringOf('weather', BENCH));
  // The card, and thirteen modules of five systems that take its signals.
  assert.equal(svg.match(/<rect/g).length, 14);
  assert.match(svg, /aria-label="Weather: gives signals to /);
});

test('a system card draws its drivers above and its modules below', () => {
  for (const s of SYSTEMS) {
    const id = Object.keys(BENCH).find(c => BENCH[c].file === `system-${s.id}.js`);
    if (!id) continue;
    const w = wiringOf(id, BENCH), takers = s.modules.filter(m => !s.drivers.includes(m));
    assert.deepEqual(w.roles, ['System']);
    assert.deepEqual([...new Set([...w.gives.flatMap(g => g.to.map(t => t.id)), ...w.reads.map(r => r.id)])].sort(), [...takers].sort(), `${id}: every module takes a signal, or the system reads it`);
    for (const t of w.takes) assert.ok(t.from.length, `${id}: ${t.signal} has no giver`);
    // The system, each giver (a driver, the clock, the system's own signals) and its modules.
    const givers = new Set(w.takes.flatMap(t => t.from.map(f => f.id)));
    for (const d of s.drivers) assert.ok(givers.has(d), `${id}: the driver ${d} gives no signal`);
    assert.equal(wiringSvg(w).match(/<rect/g).length, 1 + givers.size + takers.length);
  }
});

test('a card with no wiring has no tab', () => assert.equal(wiringOf('vehicles', BENCH), null));
