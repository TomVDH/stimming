// The chains and their wheels: one chain at the front of each loop and one at the back.
import { type BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, Path, Shape, Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, coat, dress, open, steel } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { CHAIN, LOOPS, loopX, LOW, PITCH, ROUND, STEP, TEETH, TOP, WHEEL } from './dims.ts';
import { chainAt } from './loop.ts';

const oiled = dress(new MeshStandardNodeMaterial({ color: new Color(0x7d746a), metalness: 0.45 }), steel);
const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);

// Two links, front and back: rollers, joined by inner and outer plates in turn. Their length lies along y.
const PAIR = 2 * PITCH, N = Math.round(ROUND / PAIR), link: BufferGeometry[] = [];
for (const s of [-1, 1]) for (const i of [0, 1]) {
  const y = i * PITCH, gap = i ? 0.028 : 0.042, z = s * CHAIN;
  box(link, 0.07, 0.07, 0.05, 0, y, z);
  open(link, 4, 5);
  for (const k of [-1, 1]) { box(link, 0.085, PITCH + 0.05, 0.013, 0, y + PITCH / 2, z + k * gap); open(link, 2, 3); }
}
const links = new InstancedMesh(mergeGeometries(link), oiled, LOOPS * N);

// A wheel: teeth, a rim, five holes and a hub.
const teeth: Vector2[] = [];
for (let i = 0; i < TEETH; i++) for (const [t, r] of [[-0.3, -0.045], [-0.14, 0.05], [0.14, 0.05], [0.3, -0.045]]) {
  const a = (i + 0.5 + t) / TEETH * 2 * Math.PI;
  teeth.push(new Vector2((WHEEL + r) * Math.cos(a), (WHEEL + r) * Math.sin(a)));
}
const disc = new Shape(teeth);
for (let i = 0; i < 5; i++) {
  const a = i * 2 * Math.PI / 5;
  disc.holes.push(new Path().absarc(0.47 * Math.cos(a), 0.47 * Math.sin(a), 0.17, 0, 2 * Math.PI, true) as Path);
}
const wheel: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  wheel.push(new ExtrudeGeometry(disc, { depth: 0.045, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, s * CHAIN - 0.0225));
  for (const [r, w] of [[0.2, 0.13], [0.11, 0.3]]) wheel.push(new CylinderGeometry(r, r, w, 28).rotateX(Math.PI / 2).translate(0, 0, s * CHAIN).toNonIndexed());
}
const one = mergeGeometries(wheel);
one.attributes.uv.array.fill(0.7);
const wheels = new InstancedMesh(one, yellow, 2 * LOOPS);
for (const o of [links, wheels]) { o.frustumCulled = false; scene.add(o); }

const at = new Matrix4(), last = new Float64Array(LOOPS).fill(NaN);
/** Runs the chains and the wheels of loop g to its place in cabins. */
export function runChain(g: number, pos: number) {
  if (last[g] === pos) return;
  last[g] = pos;
  const x = loopX(g), gone = pos * STEP;
  for (let i = 0; i < N; i++) {
    // Two rollers lie on the line, so the links bend round a wheel.
    const a = chainAt(i * PAIR - gone), b = chainAt((i + 1) * PAIR - gone);
    links.setMatrixAt(g * N + i, at.makeRotationZ(Math.atan2(a.x - b.x, b.y - a.y)).setPosition(x + a.x, a.y, 0));
  }
  for (const [i, y] of [LOW, TOP].entries()) wheels.setMatrixAt(2 * g + i, at.makeRotationZ(-gone / WHEEL).setPosition(x, y, 0));
  links.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = true;
}
