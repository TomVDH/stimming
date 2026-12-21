// @ts-check
import { Box3, BufferAttribute, Frustum, Matrix4, Vector3 } from 'three';

// Each band shares the tower's vertex buffers. Only its indices change.
// A collision in the cell cache keeps extra detail.
function simplify(position, indices, step, cells, keys, remap, out) {
  cells.fill(-1);
  remap.fill(-1);
  const vertex = i => {
    if (remap[i] >= 0) return remap[i];
    const x = Math.round(position[3 * i] / step);
    const y = Math.round(position[3 * i + 1] / step);
    const z = Math.round(position[3 * i + 2] / step);
    const key = (x * 65536 + y) * 65536 + z;
    const slot = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (cells.length - 1);
    if (cells[slot] !== -1 && keys[slot] === key) return remap[i] = cells[slot];
    keys[slot] = key;
    cells[slot] = i;
    return remap[i] = i;
  };
  let n = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertex(indices[i]), b = vertex(indices[i + 1]), c = vertex(indices[i + 2]);
    if (a === b || b === c || c === a) continue;
    out[n++] = a;
    out[n++] = b;
    out[n++] = c;
  }
  return n;
}

/** @param {import('three').Group} group */
export function balconyBands(group) {
  const cells = new Int32Array(65536), keys = new Float64Array(cells.length);
  const bands = [];
  for (const name of ['decor', 'bulbs']) {
    let remap = new Int32Array(0);
    group.getObjectByName(name)?.traverse(o => {
      const g = /** @type {import('three').Mesh} */ (o).geometry;
      if (!g?.index || !g.boundingBox) return;
      const src = g.index.array, pos = g.attributes.position.array;
      const mid = new Uint32Array(src.length), far = new Uint32Array(src.length);
      if (remap.length < pos.length / 3) remap = new Int32Array(pos.length / 3);
      const m = simplify(pos, src, 0.025, cells, keys, remap, mid);
      const f = simplify(pos, src, 0.07, cells, keys, remap, far);
      const all = new Uint32Array(src.length + m + f);
      all.set(src);
      all.set(mid.subarray(0, m), src.length);
      all.set(far.subarray(0, f), src.length + m);
      g.setIndex(new BufferAttribute(all, 1));
      g.setDrawRange(0, src.length);
      bands.push({ g, start: [0, src.length, src.length + m], count: [src.length, m, f] });
    });
  }
  // Tall, narrow faces have spheres almost as wide as the tower.
  const faces = [];
  for (const mesh of group.children) {
    if (!/^face\d+$/.test(mesh.name) || mesh.children.length) continue;
    const g = /** @type {import('three').Mesh} */ (mesh).geometry;
    g.boundingBox ?? g.computeBoundingBox();
    mesh.updateMatrix();
    faces.push({ mesh, box: g.boundingBox.clone().applyMatrix4(mesh.matrix) });
  }
  const local = new Frustum(), matrix = new Matrix4();
  let level = 0;
  return (pv, metres, coordinates = undefined) => {
    if (pv) {
      group.updateWorldMatrix(true, false);
      local.setFromProjectionMatrix(matrix.multiplyMatrices(pv, group.matrixWorld), coordinates);
      // Keep a ten percent band around each zoom threshold.
      level = metres > (level === 2 ? 0.054 : 0.066) ? 2
        : metres > (level ? 0.018 : 0.022) ? 1 : 0;
    }
    // A reflection sees all sides. Keep the camera's hysteresis state.
    const lod = pv ? level : 0;
    for (const face of faces) face.mesh.visible = !pv || local.intersectsBox(face.box);
    for (const b of bands) {
      const visible = !pv || local.intersectsBox(b.g.boundingBox);
      b.g.setDrawRange(b.start[lod], visible ? b.count[lod] : 0);
    }
  };
}

// A crane can swing outside the bounds of its resting arm.
export function cityBounds(g) {
  g.boundingBox ?? g.computeBoundingBox();
  const box = g.boundingBox.clone(), { position, aTurn } = g.attributes;
  for (let i = 0; aTurn && i < aTurn.count; i++) {
    if (aTurn.getZ(i) <= 0.5) continue;
    const x = aTurn.getX(i), z = aTurn.getY(i);
    const r = Math.hypot(position.getX(i) - x, position.getZ(i) - z);
    box.min.x = Math.min(box.min.x, x - r);
    box.min.z = Math.min(box.min.z, z - r);
    box.max.x = Math.max(box.max.x, x + r);
    box.max.z = Math.max(box.max.z, z + r);
  }
  return box;
}

/** Each city copy owns its instance order. Keep the source order for mirrors.
 * @param {import('three').InstancedMesh} mesh
 * @param {Map<any, Box3>} bounds
 */
export function cityBatch(mesh, bounds) {
  const geometry = mesh.geometry;
  if (!bounds.has(geometry)) bounds.set(geometry, cityBounds(geometry));
  const base = bounds.get(geometry);
  const matrices = mesh.instanceMatrix.array.slice(), world = new Matrix4();
  const run = geometry.getAttribute('aRun'), routes = run?.array.slice();
  const offset = new Vector3();
  const boxes = Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, world);
    world.premultiply(mesh.matrixWorld);
    const box = base.clone().applyMatrix4(world);
    // Sonder leaves the city traffic clock at zero.
    if (run) {
      const distance = run.getZ(i) % Math.max(1, run.getY(i));
      box.translate(offset.setFromMatrixColumn(world, 0).normalize().multiplyScalar(distance));
    }
    // Allow for the shader's one-pixel expansion of thin struts.
    return box.expandByScalar(5);
  });
  return compactInstances(boxes, (dst, src) => {
    mesh.instanceMatrix.array.set(matrices.subarray(src * 16, src * 16 + 16), dst * 16);
    if (run) run.array.set(routes.subarray(src * 4, src * 4 + 4), dst * 4);
  }, (count, changed) => {
    mesh.count = count;
    mesh.visible = count > 0;
    if (changed) {
      mesh.instanceMatrix.needsUpdate = true;
      if (run) run.needsUpdate = true;
    }
  });
}

/** Pack visible instances in source order. A null frustum restores the mirror view. */
export function compactInstances(boxes, copy, finish) {
  const ids = Int32Array.from(boxes, (_, i) => i);
  return (frustum) => {
    let count = 0, changed = false;
    for (let i = 0; i < boxes.length; i++) {
      if (frustum && !frustum.intersectsBox(boxes[i])) continue;
      if (ids[count] !== i) {
        ids[count] = i;
        copy(count, i);
        changed = true;
      }
      count++;
    }
    finish(count, changed);
  };
}
