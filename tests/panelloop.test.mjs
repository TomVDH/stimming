// Panel loop: two or more area lights go in one node, and all other lights keep three.js's own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { panelLoop } from '../shared/panelloop-tsl.ts';

const at = (l, x) => { l.position.x = x; l.updateMatrixWorld(); return l; };
function made(lights) {
  const renderer = { lighting: {} };
  panelLoop(GPU, TSL, renderer);
  const node = renderer.lighting.createNode(lights), data = {};
  const builder = { getDataFromNode: () => data, context: { materialLightings: [] }, renderer: { library: { getLightNodeClass: () => GPU.PointLightNode } } };
  return { node, nodes: node.setupLightsNode(builder), again: () => node.setupLightsNode(builder) };
}

test('all panels share one node, and it follows them', () => {
  const a = at(new GPU.RectAreaLight(0xffffff, 3, 4, 2), 1), b = at(new GPU.RectAreaLight(0xff0000, 2, 1, 1), 5), lamp = new GPU.PointLight();
  const { node, nodes, again } = made([lamp, a, b]);
  assert.equal(nodes.length, 2);
  const loop = nodes.at(-1), camera = new GPU.PerspectiveCamera();
  assert.equal(again().at(-1), loop);
  assert.deepEqual(node.getLights(), [lamp, a, b]);
  loop.update({ camera });
  const [colour, place, wide, high] = loop.lists;
  assert.deepEqual([colour[0].g, colour[1].r, colour[1].g], [3, 2, 0]);
  assert.deepEqual([place[1].x, wide[0].x, high[0].y], [5, 2, 1]);
  b.intensity = 7;
  loop.update({ camera });
  assert.equal(colour[1].r, 7);
});

test('one panel keeps the own code of three.js', () => {
  const { nodes } = made([new GPU.RectAreaLight()]);
  assert.equal(nodes.length, 1);
  assert.equal(nodes[0].lists, undefined);
});

test('the loop ends at the number of panels, whatever the count says', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../shared/panelloop-tsl.ts', import.meta.url), 'utf8'), /end: TSL\.min\(this\.count, TSL\.int\(this\.lights\.length\)\)/);
});
