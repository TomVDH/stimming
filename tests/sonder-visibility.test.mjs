import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Frustum, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, WebGPUCoordinateSystem } from 'three';
import { balconyBands, cityBatch } from '../sonder/visibility.js';

const camera = new PerspectiveCamera(45, 1, 0.1, 100);
const pv = camera.projectionMatrix;

test('WebGPU culls faces before the near plane and restores them in a mirror', () => {
  const eye = new PerspectiveCamera(45, 1, 10, 100);
  eye.coordinateSystem = WebGPUCoordinateSystem;
  eye.updateProjectionMatrix();
  const group = new Group();
  const faces = [8, 12].map((depth, i) => {
    const face = new Mesh(new BoxGeometry(1, 1, 1));
    face.name = `face${i}`;
    face.position.z = -depth;
    group.add(face);
    return face;
  });
  const cull = balconyBands(group);
  cull(eye.projectionMatrix, 0.04, eye.coordinateSystem);
  assert.deepEqual(faces.map(f => f.visible), [false, true]);
  cull(null, 0);
  assert.ok(faces.every(f => f.visible));
});

test('a visible upper balcony survives a hidden first band and a mirror capture', () => {
  const group = new Group();
  function band(y) {
    const g = new BoxGeometry(1, 1, 1, 32, 32, 32).translate(0, y, -5);
    g.computeBoundingBox();
    return new Mesh(g);
  }
  const root = band(-20), upper = band(0);
  root.name = 'decor';
  root.add(upper);
  group.add(root);
  const g = upper.geometry, original = [...g.index.array];
  const cull = balconyBands(group);
  cull(pv, 0.08);
  const far = g.drawRange.count;
  assert.equal(root.geometry.drawRange.count, 0);
  assert.ok(root.visible && far > 0 && far < original.length);
  cull(null, 0);
  assert.equal(g.drawRange.count, original.length);
  assert.deepEqual([...g.index.array.slice(0, original.length)], original);
  cull(pv, 0.06);
  assert.equal(g.drawRange.count, far);
  cull(pv, 0.005);
  assert.deepEqual(g.drawRange, { start: 0, count: original.length });
  group.position.x = 100;
  cull(pv, 0.005);
  assert.equal(g.drawRange.count, 0);
});

test('city culling keeps routes paired with vehicles and restores every instance', () => {
  const g = new BoxGeometry();
  const routes = new InstancedBufferAttribute(new Float32Array([1, 100, 40, 0, 2, 100, 20, 0]), 4);
  g.setAttribute('aRun', routes);
  const mesh = new InstancedMesh(g, undefined, 2);
  mesh.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, -10));
  mesh.setMatrixAt(1, new Matrix4().makeTranslation(-20, 0, -10));
  const original = mesh.instanceMatrix.array.slice(), runs = routes.array.slice();
  const cull = cityBatch(mesh, new Map());
  const frustum = new Frustum().setFromProjectionMatrix(pv);
  cull(frustum);
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.array[12], -20);
  assert.equal(routes.getZ(0), 20);
  const version = mesh.instanceMatrix.version;
  cull(frustum);
  assert.equal(mesh.instanceMatrix.version, version);
  cull(null);
  assert.equal(mesh.count, 2);
  assert.deepEqual(mesh.instanceMatrix.array, original);
  assert.deepEqual(routes.array, runs);
});
