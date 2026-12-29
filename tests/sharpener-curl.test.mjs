// Pencil sharpener: the break rule from a list of turn speeds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { centreOf, keySpeed, newCurl, RULE, step } from '../sharpener/src/curl.ts';

const DT = 1 / 60;
// Feeds speeds in turns a second, one a frame.
function run(speeds, c = newCurl()) {
  const off = [];
  for (const v of speeds) { const o = step(c, v * DT, DT); if (o) off.push(o); }
  return { c, off };
}
const hold = (v, seconds) => Array(Math.round(seconds / DT)).fill(v);
const ramp = (a, b, seconds) => hold(0, seconds).map((_, i, all) => a + (b - a) * (i + 1) / all.length);

test('a slow steady turn grows one curl', () => {
  const { c, off } = run([...ramp(0, 0.7, 0.3), ...hold(0.7, 6)]);
  assert.equal(off.length, 0);
  assert.ok(c.cm > 8 && c.cm < 10);
});

test('an uneven hand does not break the curl', () => {
  const wobble = hold(0, 6).map((_, i) => 0.8 + 0.3 * Math.sin(i / 9));
  assert.equal(run([...ramp(0, 0.8, 0.3), ...wobble]).off.length, 0);
});

test('a quick hand still gets one long curl', () => {
  for (const v of [1.4, 2]) {
    const { c, off } = run([...ramp(0, v, 0.1), ...hold(v, 3)]);
    assert.equal(off.length, 0);
    assert.ok(c.cm > 7);
  }
});

test('a hand far too fast drops pieces you can see, never nothing', () => {
  const { off } = run([...ramp(0, 4, 0.1), ...hold(4, 2)]);
  assert.ok(off.length > 2);
  assert.ok(off.every(o => o.why === 'broke' && o.cm >= 2));
});

test('a sudden jerk breaks the curl once', () => {
  const { off } = run([...ramp(0, 0.4, 0.3), ...hold(0.4, 6), ...hold(2.4, 0.5)]);
  assert.equal(off.length, 1);
  assert.equal(off[0].why, 'broke');
  assert.ok(off[0].cm > 4);
});

test('a smooth turn that gets too fast breaks the curl', () => {
  const { off } = run([...ramp(0, 3.4, 5), ...hold(3.4, 1)]);
  assert.equal(off[0].why, 'broke');
});

test('after a break, a calm hand starts a new curl', () => {
  const { c, off } = run([...hold(0.5, 4), ...hold(3, 0.2), ...hold(0.6, 3)]);
  assert.equal(off.length, 1);
  assert.ok(c.cm > 2);
});

test('the other way round works too, and a reversal cuts nothing', () => {
  const left = run(ramp(0, -0.7, 2));
  assert.ok(left.c.cm > 1);
  const cm = left.c.cm;
  run(ramp(-0.7, 0.2, 1.5), left.c);
  assert.ok(left.c.cm < cm + 1);
});

test('a sharp point drops the whole curl', () => {
  const { c, off } = run([...ramp(0, 1, 0.5), ...hold(1, RULE.turns)]);
  assert.equal(off[0].why, 'sharp');
  assert.ok(Math.abs(off[0].cm - RULE.turns * RULE.perTurn) < 0.1);
  assert.ok(c.cut < 2);
});

test('a hitch judges nothing', () => {
  const c = run(hold(0.5, 2)).c;
  assert.equal(step(c, 0.8, 0.2, false), null);
});

const arc = (turns, n = 30) => Array.from({ length: n }, (_, i) => {
  const a = turns * 2 * Math.PI * i / n;
  return { x: 300 + 90 * Math.cos(a), y: 200 + 90 * Math.sin(a) };
});

test('a circle anywhere gives its own centre', () => {
  for (const turns of [0.3, 0.8]) {
    const c = centreOf(arc(turns));
    assert.ok(Math.hypot(c.x - 300, c.y - 200) < 1);
  }
});

test('a straight drag has no centre', () => {
  assert.equal(centreOf(Array.from({ length: 30 }, (_, i) => ({ x: i * 8, y: i * 2 }))), null);
});

test('a held arrow key makes one whole curl and never breaks it', () => {
  const c = newCurl();
  const off = [];
  let v = 0;
  for (let i = 0; i < 60 * 20 && !off.length; i++) {
    v = keySpeed(v, 1, DT);
    const o = step(c, v * DT, DT);
    if (o) off.push(o);
  }
  assert.equal(off.length, 1);
  assert.equal(off[0].why, 'sharp');
  assert.ok(Math.abs(off[0].cm - RULE.turns * RULE.perTurn) < 0.01);
});

test('a released key eases the turn to a stop', () => {
  let v = 1;
  for (let i = 0; i < 120; i++) v = keySpeed(v, 0, DT);
  assert.equal(v, 0);
});
