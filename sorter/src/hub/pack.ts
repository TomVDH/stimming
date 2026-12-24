// Draws only the moving copies that the camera can see.
// A vertex shader moves the copies, so three.js cannot find them.
// Each mover lists its copies in view here, and the list stays good for some metres.
import { DynamicDrawUsage, InstancedBufferAttribute, type BufferGeometry, type InstancedMesh, type Material, type PerspectiveCamera } from 'three';
import { AHEAD, SHIFT, TURN, View } from './view.ts';

type Packer = (view: View, run: number) => void;
const still: Packer[] = [], each: Packer[] = [];
/** Adds a mover. every: it lists its copies in each frame. */
export function onPack(fn: Packer, every = false) { (every ? each : still).push(fn); }

/** Numbers the copies of a shape. skins.ts gives each number its own stains. */
export function numberCopies(geo: BufferGeometry, count: number): InstancedBufferAttribute {
  const own = new InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1);
  geo.setAttribute('aOwn', own);
  return own;
}
/** Sends the first n copies of a list to the graphics card. */
export function sendCopies(a: InstancedBufferAttribute, n: number) {
  a.clearUpdateRanges();
  a.addUpdateRange(0, n * a.itemSize);
  a.needsUpdate = true;
}

let stale = true;
/** All copies of one mesh, and those in view. */
export class Pack {
  private lists: { live: InstancedBufferAttribute, all: Float32Array, size: number, name: string }[] = [];
  private n = 0;
  constructor(private mesh: InstancedMesh) {
    if ((mesh.material as Material).userData.own) numberCopies(mesh.geometry, mesh.count);
    for (const [name, a] of Object.entries(mesh.geometry.attributes)) {
      if (!(a instanceof InstancedBufferAttribute)) continue;
      a.setUsage(DynamicDrawUsage);
      this.lists.push({ live: a, all: (a.array as Float32Array).slice(), size: a.itemSize, name });
    }
  }
  /** Changes value k of copy i in one list. */
  set(name: string, i: number, k: number, v: number) {
    const list = this.lists.find(l => l.name === name)!;
    list.all[i * list.size + k] = v;
    stale = true;
  }
  clear() { this.n = 0; }
  /** Adds count copies in a row, from copy i. */
  add(i: number, count = 1) {
    for (const { live, all, size } of this.lists) {
      const to = this.n * size, from = i * size;
      if (count > 2) live.array.set(all.subarray(from, from + count * size), to);
      else for (let k = 0; k < count * size; k++) live.array[to + k] = all[from + k];
    }
    this.n += count;
  }
  send() {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) for (const { live } of this.lists) sendCopies(live, this.n);
  }
}

const view = new View(), last = { run: 0, eye: new Float64Array(16), wide: 0, tall: 0 };
// True while the last list still holds each copy in view.
function good(camera: PerspectiveCamera, run: number): boolean {
  const m = camera.matrixWorld.elements, p = camera.projectionMatrix.elements, e = last.eye;
  if (stale || run < last.run || run - last.run >= AHEAD || p[0] !== last.wide || p[5] !== last.tall) return false;
  if (Math.hypot(m[12] - e[12], m[13] - e[13], m[14] - e[14]) > SHIFT) return false;
  // The turn of the view and of its top.
  const same = Math.cos(TURN);
  return m[8] * e[8] + m[9] * e[9] + m[10] * e[10] > same && m[4] * e[4] + m[5] * e[5] + m[6] * e[6] > same;
}
/** Lists the copies in view. Call it before each draw, with the run that the clocks hold. */
export function packHall(camera: PerspectiveCamera, run: number) {
  camera.updateMatrixWorld();
  view.aim(camera);
  for (const fn of each) fn(view, run);
  if (good(camera, run)) return;
  stale = false;
  last.run = run; last.wide = camera.projectionMatrix.elements[0]; last.tall = camera.projectionMatrix.elements[5];
  last.eye.set(camera.matrixWorld.elements);
  // A turn of the view moves its top and its sides, so the margin is twice the turn.
  view.aim(camera, 2 * TURN);
  for (const fn of still) fn(view, run);
}
