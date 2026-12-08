import assert from 'node:assert/strict';
import test from 'node:test';
import { classify } from '../tools/threeaudit.mjs';

const page = target => `<script type="importmap">${JSON.stringify({ imports: { three: target } })}</script>`;

test('classifies r187', () => {
  assert.equal(classify(page('https://cdn.jsdelivr.net/npm/three@0.187/build/three.module.min.js')), 'r187');
});

test('classifies scoped 0.186.1', () => {
  const html = `<script type="importmap">${JSON.stringify({ imports: {
    three: 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.webgpu.min.js',
    'three/webgpu': 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.webgpu.min.js'
  } })}</script>`;
  assert.equal(classify(html), '0.186.1');
});

test('classifies 0.170', () => {
  assert.equal(classify(page('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js')), '0.170');
});

test('classifies no three entry', () => {
  assert.equal(classify(page('https://cdn.jsdelivr.net/npm/culori@4.0.1/+esm')), 'none');
});

test('classifies two versions as mixed', () => {
  const html = `<script type="importmap">${JSON.stringify({ imports: {
    three: 'https://cdn.jsdelivr.net/npm/three@0.187/build/three.module.min.js',
    'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/'
  } })}</script>`;
  assert.equal(classify(html), 'mixed');
});
