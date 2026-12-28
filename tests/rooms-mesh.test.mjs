import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROOM_FS, ROOM_FS_LITE, roomPatch } from '../shared/megacity/near/rooms.js';
import { shaderFor } from '../shared/megacity/near/uses.js';
import { generate } from '../shared/megacity/near/rooms-tsl.gen.mjs';
import { roomFns } from '../shared/megacity/near/rooms-tsl-fns.js';

const uses = ['living', 'bedroom', 'street', 'office'];

test('the room generator reproduces the checked-in shader from the room and wet glass sources', () => {
  const mat = {}, shader = { uniforms: {}, vertexShader: '', fragmentShader: 'void main() {' };
  roomPatch(mat, {});
  mat.onBeforeCompile(shader);
  const src = shader.fragmentShader;
  const wet = src.slice(src.indexOf('uniform sampler2D tWet;'), src.lastIndexOf('void main() {'));
  const full = Object.fromEntries([...uses, ''].map(use => [use, `${use ? shaderFor(ROOM_FS, use) : ROOM_FS}\n${wet}`]));
  const expected = readFileSync(new URL('../shared/megacity/near/rooms-tsl-fns.js', import.meta.url), 'utf8');
  assert.ok(generate(full, ROOM_FS_LITE) === expected, 'regenerate rooms-tsl-fns.js');
});

// Run the graph builder to the first box loop. The nodes need no GPU values.
function trace(lite, use, mesh, webgpu = false) {
  const node = new Proxy(() => node, { get: () => node });
  const calls = [];
  const stop = new Error('first intersection');
  const T = new Proxy({}, { get: (_, name) => name === 'Loop' ? ({ start }) => {
    calls.push(['loop', start === node ? 0 : start]);
    throw stop;
  } : node });
  const bind = (name, type, args, body) => {
    if (name === 'rmRoom') {
      try { body(Array(args.length).fill(node)); } catch (e) { if (e !== stop) throw e; }
    }
    return () => {
      if (name === 'rmPlace') calls.push('place');
      if (name === 'rmSeedHash') calls.push('seed');
      return node;
    };
  };
  const adapter = {
    webgpu,
    contacts({ wi }) { assert.equal(wi, node); calls.push('contacts'); },
    hit({ paintProfile }) { assert.equal(typeof paintProfile, 'function'); calls.push('hit'); return 7; },
  };
  roomFns(T, node, node, bind, node, node, lite, use, mesh ? adapter : undefined);
  return calls;
}

test('only full rooms opt into mesh placement and resume tracing after the rasterized boxes', () => {
  assert.deepEqual(trace(false, '', true), ['contacts', 'hit', ['loop', 7]]);
  assert.deepEqual(trace(false, '', true, true), ['seed', 'contacts', 'hit', ['loop', 7]]);
  assert.deepEqual(trace(true, '', false), []);
  for (const use of ['', ...uses]) assert.deepEqual(trace(false, use, false), ['place', ['loop', 0]]);
  for (const use of uses) assert.throws(() => trace(false, use, true), /full room shader/);
  assert.throws(() => trace(true, '', true), /full room shader/);
});

test('the mesh seed keeps the signed hash for coordinates and the original phase for nonnegative seeds', () => {
  const functions = {};
  const bind = (name, type, args, body) => { functions[name] = body; };
  const scalar = value => ({
    value, mul: k => scalar(value * k), add: b => scalar(value + b.value),
  });
  const T = { abs: n => scalar(Math.abs(n.value)), sin: n => scalar(Math.sin(n.value)), fract: n => n.value - Math.floor(n.value) };
  roomFns(T, {}, {}, bind, null, null, false, '');
  assert.equal(functions.rmSeedHash, undefined);
  const original = functions.rmHash;
  roomFns(T, {}, {}, bind, null, null, false, '', { webgpu: true });
  for (const seed of [0, 0.125, 32.7, 81.70166015625, 96.99]) {
    const p = { x: scalar(seed), y: scalar(21.7) };
    assert.equal(functions.rmSeedHash([p]), original([p]));
    p.x = scalar(-seed);
    assert.equal(functions.rmHash([p]), original([p]));
  }
});
