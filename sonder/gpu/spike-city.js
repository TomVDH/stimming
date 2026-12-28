// @ts-check
// Import only in the stopped ?bench&qa city, after its own run finishes.
import { makeRooms } from '../../shared/megacity/near/rooms-tsl.js';
import { VIEWS } from '../bench.js';
import { surfaceTrial } from './spike-surface.js';

// Leave shops and offices in a mixed facade on their original shaders.
/** @param {any} mesh @param {any} paint */
export function cityMaterial(mesh, paint) {
  const uses = mesh.userData.uses;
  const home = use => use === 'living' || use === 'bedroom' || use === 'home';
  if (uses.every(home)) return paint;
  if (!Array.isArray(mesh.material)) return mesh.material;
  return mesh.material.map((m, i) => home(uses[i]) ? paint : m);
}

/** @param {any} api @param {any} options */
export async function compareCity(api, { views = VIEWS, frames = 6, rounds = 4, report = null } = {}) {
  if (!api || api.started || !globalThis.__sonderBench) throw Error('Wait for the QA bench to finish');
  const { THREE, TSL, renderer, book, near, U, camera, CAM, place, aim, draw } = api;
  const [tower, ...neighbours] = near, saved = { ...CAM }, trash = [];
  const queue = renderer.backend.device?.queue, gl = queue ? null : renderer.backend.gl;
  const pixel = new Uint8Array(4);
  const sync = () => queue ? queue.onSubmittedWorkDone() : gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  const canvas = renderer.domElement, { width, height } = canvas;
  const copy = document.createElement('canvas');
  copy.width = width; copy.height = height;
  const ctx = copy.getContext('2d', { willReadFrequently: true });
  const pv = new THREE.Matrix4(), eye = new THREE.Vector3(), frustum = new THREE.Frustum();
  const before = renderer.info.memory.total, mark = book.mark;
  const rooms = makeRooms(THREE, TSL, U, { book });
  book.mark = mark;
  const rows = [], materials = [];
  let peak = before;
  let trial;
  function select(n) {
    for (const { mesh, i, original, hybrid } of materials) mesh.material = i < n ? hybrid : original;
    for (const [i, model] of trial.models.entries()) {
      model.group.visible = i < n && model.source.group.visible && !model.source.distant;
    }
  }
  function render(n) {
    if (n) {
      rooms.update();
      for (const { source, group, focus } of trial.models) {
        if (!group.visible) continue;
        group.position.copy(source.group.position);
        group.quaternion.copy(source.group.quaternion);
        group.updateMatrixWorld();
        group.worldToLocal(eye.copy(camera.position));
        focus(eye.y);
        pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(group.matrixWorld);
        frustum.setFromProjectionMatrix(pv, camera.coordinateSystem);
        for (const block of group.children) {
          block.visible = frustum.intersectsBox(block.userData.bounds);
          if (block.visible) for (const o of block.children) {
            o.visible = frustum.intersectsBox(o.userData.bounds) && o.userData.facing(eye);
          }
        }
      }
      trial.record(camera);
    }
    draw();
  }
  function snap(n) {
    select(n);
    render(n);
    peak = Math.max(peak, renderer.info.memory.total);
    ctx.drawImage(canvas, 0, 0);
    return ctx.getImageData(0, 0, width, height).data;
  }
  function difference(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) if (i % 4 !== 3) sum += Math.abs(a[i] - b[i]);
    return +(sum / (width * height * 3)).toFixed(3);
  }
  const start = performance.now();
  try {
    trial = await surfaceTrial({ THREE, TSL, renderer, rooms, tower, book, slot: tower.slot, neighbours, U,
      keep: o => { trash.push(o); return o; } });
    const buildMs = Math.round(performance.now() - start);
    for (const { name, mm, y, yaw } of views) {
      Object.assign(CAM, { mm, y, yaw, wobble: 0 });
      aim(); place(0, true);
      // Let the city choose the light or furnished materials for this view.
      draw();
      materials.length = 0;
      trial.models.forEach(({ source, faces }, i) => {
        if (!source.group.visible || source.distant) return;
        for (const { mesh } of faces) {
          materials.push({ mesh, i, original: mesh.material, hybrid: cityMaterial(mesh, trial.paint) });
        }
      });
      const a = snap(0), b = snap(1), c = snap(near.length);
      if (materials.some(({ mesh, hybrid }) => mesh.material !== hybrid)) throw Error('City detail changed');
      const times = [[], [], []], modes = [0, 1, near.length];
      const row = { name, original: times[0], main: times[1], all: times[2],
        mainDiff: difference(a, b), allDiff: difference(a, c), neighbourDiff: difference(b, c) };
      await sync();
      for (let pass = 0; pass < 2; pass++) {
        const samples = [[], [], []];
        for (let j = 0; j < rounds; j++) for (let k = 0; k < 3; k++) {
          const mode = (j + (pass ? 2 - k : k)) % 3, n = modes[mode];
          select(n);
          for (let frame = -2; frame < frames; frame++) {
            if (document.hidden || width !== canvas.width || height !== canvas.height) throw Error('View changed');
            place(0, true);
            const t = performance.now();
            render(n);
            await sync();
            if (frame >= 0) samples[mode].push(performance.now() - t);
          }
        }
        samples.forEach((s, i) => times[i].push(+s.sort((a, b) => a - b)[s.length >> 1].toFixed(1)));
      }
      select(0);
      rows.push(row);
      report?.(row);
      // The WebGL readback is synchronous. Let the bench show each result.
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    return { width, height, buildMs, rooms: near.map(t => t.homes.length),
      extraMiB: +((peak - before) / 1048576).toFixed(1), rows };
  } finally {
    if (trial) select(0);
    Object.assign(CAM, saved); aim(); place(0, true); draw();
    trial?.dispose();
    trash.forEach(o => o.dispose());
    rooms.dispose();
  }
}
