// Same shader: an empty picture place gets a white picture, so plain materials share one shader.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { sameShader } from '../shared/sameshader.ts';

const scene = (...parts) => { const s = new THREE.Scene(); s.add(...parts); return s; };
const box = m => new THREE.Mesh(new THREE.BoxGeometry(), m);

test('a plain material keeps its pictures and gets white in the empty places', () => {
  const map = new THREE.Texture(), a = new THREE.MeshStandardMaterial({ map }), b = new THREE.MeshStandardMaterial();
  assert.equal(sameShader(THREE, TSL, scene(box(a), box(b), box(b))), 2);
  assert.equal(a.map, map);
  assert.deepEqual([...b.map.image.data], [255, 255, 255, 255]);
  // One picture in two places is another shader.
  assert.equal(new Set([b.map, b.emissiveMap, b.roughnessMap]).size, 3);
  assert.equal(a.emissiveMap, b.emissiveMap);
});

test('other materials, and parts with no texture coordinates, stay as they are', () => {
  const glass = new THREE.MeshPhysicalMaterial(), flat = new THREE.MeshBasicMaterial(), bare = new THREE.MeshStandardMaterial();
  const part = box(bare); part.geometry.deleteAttribute('uv');
  assert.equal(sameShader(THREE, TSL, scene(box(glass), box(flat), part)), 0);
  assert.equal(glass.map, null);
  assert.equal(bare.map, null);
});

test('a picture in two places gets a twin that follows it', () => {
  const map = new THREE.Texture(), m = new THREE.MeshStandardMaterial({ map, emissiveMap: map }), n = new THREE.MeshStandardMaterial({ map, emissiveMap: map, side: THREE.DoubleSide });
  sameShader(THREE, TSL, scene(box(m), box(n)));
  assert.notEqual(m.emissiveMap, map);
  assert.equal(m.emissiveMap, n.emissiveMap);
  assert.equal(m.normalNode, n.normalNode);
  const was = m.emissiveMap.version;
  map.needsUpdate = true;
  assert.equal(m.emissiveMap.version, was + 1);
  assert.equal(m.emissiveMap.source, map.source);
});

test('clear: an opaque part drops its blending, a see-through part keeps it', () => {
  const solid = new THREE.MeshStandardMaterial(), sheer = new THREE.MeshStandardMaterial({ transparent: true }), glow = new THREE.MeshStandardMaterial({ blending: THREE.AdditiveBlending });
  sameShader(THREE, TSL, scene(box(solid), box(sheer), box(glow)), { clear: true });
  assert.equal(solid.blending, THREE.NoBlending);
  assert.equal(sheer.blending, THREE.NormalBlending);
  assert.equal(glow.blending, THREE.AdditiveBlending);
  const plain = new THREE.MeshStandardMaterial();
  sameShader(THREE, TSL, scene(box(plain)));
  assert.equal(plain.blending, THREE.NormalBlending);
});
