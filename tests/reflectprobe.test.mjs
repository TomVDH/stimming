// Reflection probe: the front, and the box that puts near walls at their place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REFLECTPROBE_FX, boxExit } from '../shared/reflectprobe-fx.js';
import * as G from 'three/webgpu';
import * as T from 'three/tsl';
import { makeReflectionProbe } from '../shared/reflectprobe-tsl.js';
import { DEV_ROWS } from '../shared/devrows.js';

const LO = [-4, -1, -3], HI = [4, 10, 3];

test('a ray leaves the box at the nearest wall on its way', () => {
  assert.equal(boxExit([0, 0, 0], [1, 0, 0], LO, HI), 4);
  assert.equal(boxExit([3, 0, 0], [-1, 0, 0], LO, HI), 7);
  assert.equal(boxExit([0, 0, 0], [0, -1, 0], LO, HI), 1);
  const k = Math.SQRT1_2;
  assert.ok(Math.abs(boxExit([0, 0, 0], [k, 0, k], LO, HI) - 3 / k) < 1e-9);
});

test('a point outside the box never sends its ray back', () => {
  assert.equal(boxExit([5, 0, 0], [1, 0, 0], LO, HI), 0);
});

test('the front stands in the Dev rows, and each knob has a place in a section', () => {
  assert.equal(DEV_ROWS.reflectprobe, REFLECTPROBE_FX);
  assert.deepEqual(REFLECTPROBE_FX.sections.flatMap(s => s[1]).sort(), Object.keys(REFLECTPROBE_FX.defaults).sort());
});

test('a face is drawn in the frame\'s context, and the page gets its own back', () => {
  const plain = T.context({}), shade = T.context({ shade: 1 }), seen = [];
  let now = null;
  const renderer = {
    contextNode: plain, autoClear: false, coordinateSystem: G.WebGLCoordinateSystem,
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, getMRT: () => null,
    setRenderTarget() {}, setMRT() {},
    render() { seen.push(this.contextNode); },
  };
  class PMREMGenerator { fromCubemap() { return { texture: new G.Texture() }; } }
  const probe = makeReflectionProbe(T, { ...G, PMREMGenerator }, renderer);
  const face = () => { probe.ask(new G.Vector3()); probe.step({}); return seen.at(-1); };
  assert.equal(face(), plain);
  probe.share(() => now);
  assert.equal(face(), plain);
  now = shade;
  const first = face();
  assert.equal(first.getFlowContextData().shade, 1);
  // A new node for each face would build each shader again.
  assert.equal(face(), first);
  now = T.context({ shade: 2 });
  assert.equal(face().getFlowContextData().shade, 2);
  assert.equal(renderer.contextNode, plain);
});
