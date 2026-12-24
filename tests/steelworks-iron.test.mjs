// Steelworks' channel sim: it runs steady, stays in its kerbs and comes to rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeIron } from '../steelworks/iron.js';

const DT = 1 / 120;
// The rates that main.js feeds at Flow 0.6 and Flow 1.
const rate = flow => (0.12 + 0.4 * flow) * 1.4;
const run = (iron, s, r, slag) => { for (let i = 0; i < s / DT; i++) iron.step(DT, r, slag); };

test('the iron reaches the spout, and the slag its pot', () => {
  const iron = makeIron();
  run(iron, 20, rate(0.6), 0.38);
  assert.ok(iron.st.spoutRate > 0.2, `spout ${iron.st.spoutRate}`);
  assert.ok(iron.st.pitRate > 0.1, `pot ${iron.st.pitRate}`);
});

test('a steady cast has one flux along the runner', () => {
  const iron = makeIron();
  run(iron, 30, rate(0.6), 0.38);
  const ir = iron.chans.find(c => c.id === 'iron');
  const q = [];
  // Links run channel by channel, one fewer than the cells of each.
  iron.links.forEach(([a, , kind], k) => { if (!kind && a > ir.first + 2 && a < ir.first + ir.n - 4) q.push(iron.Q[k]); });
  assert.ok(Math.max(...q) / Math.min(...q) < 1.1, `flux ${Math.min(...q)} to ${Math.max(...q)}`);
});

test('the trough stays inside its kerb at full flow', () => {
  const iron = makeIron();
  let top = -9;
  for (let s = 0; s < 40; s++) { run(iron, 1, rate(1), 0.38); for (let c = 0; c < iron.N; c++) top = Math.max(top, iron.hotAt(c).y); }
  assert.ok(top < 0.1, `surface at ${top} m, the kerb is 0.1`);
});

test('a plugged cast sets and rests, so the page can sleep', () => {
  const iron = makeIron();
  run(iron, 40, rate(1), 0.38);
  run(iron, 75, 0, 0);
  assert.equal(iron.busy(), false);
});
