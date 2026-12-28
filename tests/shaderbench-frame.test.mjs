// The card frame's life cycle, on stand-in canvases.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cardFrame } from '../shaderbench/frame.js';

const made = [];
const canvas = () => {
  const c = { style: {}, gone: false, after(x) { made.push(x); }, remove() { c.gone = true; }, getContext: () => null };
  return c;
};
const listeners = {};
globalThis.document = { hidden: false, createElement: canvas, addEventListener: (n, f) => { listeners[n] = f; } };
const tick = () => new Promise(r => setTimeout(r, 0));
const side = (n, kind = 'values') => ({ values: { n }, kind });

/** A card whose instances write down what the frame calls. */
function card(over = {}, inst = {}) {
  const log = [];
  return {
    log,
    name: 'Test',
    load: async () => ({
      make: (_c, ctx) => {
        const n = log.filter(x => x[0] === 'make').length;
        log.push(['make', n, ctx.random()]);
        const say = name => (...a) => { log.push([name, n, ...a]); };
        return { size: say('size'), set: say('set'), show: say('show'), play: say('play'), dispose: say('dispose'), ...inst };
      },
    }),
    ...over,
  };
}
function setup(reduced = false) {
  const calls = { state: 0, view: [] }, sharedLog = [];
  const say = name => (...a) => { sharedLog.push([name, ...a]); };
  const shared = { set: say('set'), show: say('show'), play: say('play'), blank: say('blank'), gust: say('gust'), splits: ['values'] };
  const view = { clientWidth: 800, clientHeight: 600 };
  const frame = cardFrame({ view, base: canvas(), shared, reduced: { matches: reduced }, onState: () => { calls.state++; }, onView: v => calls.view.push(v) });
  return { frame, shared: sharedLog, calls, view };
}
const names = log => log.map(x => x[0]);

test('a card loads once, is sized, set and shown, and hides when another opens', async () => {
  const { frame, shared } = setup(), a = card(), b = card();
  frame.show('a', a, { right: side(1), left: null, split: 0.5 });
  // The state over the picture says it; the panel's note stays empty.
  assert.deepEqual([frame.status?.kind, frame.status?.title, frame.note], ['loading', 'Loading Test', '']);
  await tick();
  assert.equal(frame.status, null);
  assert.deepEqual(names(a.log), ['make', 'size', 'set', 'show', 'play']);
  assert.equal(frame.note, '');
  frame.show('b', b, { right: side(1), left: null, split: 0.5 });
  assert.deepEqual(a.log.at(-1), ['show', 0, false]);
  await tick();
  frame.show('a', a, { right: side(2), left: null, split: 0.5 });
  assert.equal(a.log.filter(x => x[0] === 'make').length, 1);
  assert.ok(shared.some(x => x[0] === 'blank'));
});

test('a card is sized again only when the view changes', async () => {
  const { frame, view } = setup(), a = card();
  const sides = { right: side(1), left: null, split: 0.5 };
  frame.show('a', a, sides);
  await tick();
  frame.show('a', a, sides);
  assert.equal(a.log.filter(x => x[0] === 'size').length, 1);
  view.clientWidth = 400;
  frame.show('a', a, sides);
  assert.deepEqual(a.log.filter(x => x[0] === 'size').at(-1), ['size', 0, 400, 600]);
});

test('a missing GPU and a failed load each show a state; a retry loads the card again', async () => {
  const { frame } = setup(), quiet = console.error;
  console.error = () => {};
  frame.show('a', { name: 'Fire', needs: 'WebGPU', load: async () => ({ make: () => null }) }, { right: side(1), left: null, split: 0.5 });
  await tick();
  assert.deepEqual(frame.status, { kind: 'missing', title: 'Fire cannot draw here', text: 'Fire needs WebGPU. This browser has none.', action: null });
  let fail = 2;
  const jet = { ...card(), name: 'Jet' }, make = jet.load;
  jet.load = async () => { if (fail-- > 0) throw new Error('offline'); return make(); };
  frame.show('b', jet, { right: side(1), left: null, split: 0.5 });
  await tick();
  assert.deepEqual(frame.status, { kind: 'failed', title: 'Jet did not load', text: 'offline', action: 'retry' });
  assert.equal(frame.note, '');
  frame.retry();
  await tick();
  assert.equal(frame.status?.action, 'reload');
  frame.retry();
  await tick();
  console.error = quiet;
  assert.equal(frame.status, null);
  assert.ok(names(jet.log).includes('show'));
});

test('a card that splits itself gets the left side; another gets a second copy', async () => {
  const { frame } = setup(), a = card({}, { splits: ['off'] });
  frame.show('a', a, { right: side(1), left: side(1, 'off'), split: 0.3 });
  await tick();
  assert.deepEqual(a.log.find(x => x[0] === 'set'), ['set', 0, { n: 1 }, 'off', 0.3, 'a']);
  assert.equal(frame.pair, false);

  const b = card();
  frame.show('b', b, { right: side(1), left: null, split: 0.5 });
  await tick();
  frame.show('b', b, { right: side(1), left: side(2), split: 0.25 });
  await tick(); await tick();
  frame.show('b', b, { right: side(1), left: side(2), split: 0.25 });
  assert.equal(frame.pair, true);
  const makes = b.log.filter(x => x[0] === 'make');
  assert.equal(makes.length, 3);
  assert.equal(makes[1][2], makes[2][2], 'both copies draw the same chance');
  assert.ok(b.log.some(x => x[0] === 'set' && x[1] === 2 && x[2].n === 2));
  assert.equal(made.at(-1).style.clipPath, 'inset(0 75% 0 0)');
  // Compare off: one copy stays.
  frame.show('b', b, { right: side(1), left: null, split: 0.5 });
  assert.equal(frame.pair, false);
  assert.ok(made.at(-1).gone);
});

test('a card that plays on open starts; reduced motion gives a still', async () => {
  for (const reduced of [false, true]) {
    const { frame } = setup(reduced), a = card({ autoplay: true }, {});
    const warm = [];
    const load = a.load;
    a.load = async () => { const m = await load(); return { make: (c, x) => ({ ...m.make(c, x), warm: n => warm.push(n) }) }; };
    frame.show('a', a, { right: side(1), left: null, split: 0.5 });
    await tick();
    assert.equal(frame.playing, !reduced);
    assert.deepEqual(warm, reduced ? [240] : []);
  }
});

test('Step pauses a running card first', async () => {
  const { frame } = setup(), steps = [], a = card({}, { step: () => steps.push(1) });
  frame.show('a', a, { right: side(1), left: null, split: 0.5 });
  await tick();
  frame.play(true);
  frame.act('step');
  assert.equal(frame.playing, false);
  assert.equal(steps.length, 1);
});

test('a shared card stops its clock when it closes', () => {
  const { frame, shared } = setup(), a = { name: 'Glow' }, b = { name: 'Grade' };
  frame.show('a', a, { right: side(1), left: null, split: 0.5 });
  frame.play(true);
  frame.show('b', b, { right: side(1), left: null, split: 0.5 });
  assert.equal(frame.playing, false);
  assert.deepEqual(shared.filter(x => x[0] === 'play').at(-1), ['play', false]);
});

test('a card on Albedo needs WebGPU or WebGL2; on its own scene it needs what the card says', async () => {
  const { needsOf } = await import('../shaderbench/frame.js');
  const { BENCH } = await import('../shaderbench/cards.js');
  for (const id of ['grade', 'lens', 'film', 'weather']) {
    const card = BENCH[id], by = Object.keys(card.fallback)[0], own = card.fallback[by];
    // The fallback value is the card's own scene; the other value is Albedo.
    const albedo = [0, 1].find(v => card.stage({ [by]: v }) === 'Albedo');
    assert.notEqual(albedo, undefined, id);
    assert.equal(needsOf(card, { [by]: albedo }), 'WebGPU or WebGL2', id);
    assert.equal(needsOf(card, { [by]: own }), 'WebGL2', id);
  }
  assert.equal(needsOf(BENCH.clouds, { call: 'deck' }), 'WebGPU or WebGL2');
  assert.equal(needsOf(BENCH.clouds, { call: 'light' }), 'WebGL2');
  assert.equal(needsOf(BENCH.fluid3d, {}), 'WebGPU or WebGL2');
  assert.equal(needsOf(BENCH.fire, {}), 'WebGPU');
});
