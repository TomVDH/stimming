// Pits under the ground receptacles: the floor with holes, shafts and rims.
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, type Scene } from 'three';
import { BOX, copies, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { INKS } from './inks.ts';
import { BUS, GATES, LANES, SPUR, gateColour, gateSide, gateZ, isPit, stationColour, stationZ } from './flow.ts';

export interface Pit { x: number, z: number, ink: number }
// Half the width of one opening.
export const HALF = 0.56;
const DEEP = 4.4;

export const PITS: Pit[] = [];
for (const l of LANES) {
  if (!isPit(l)) continue;
  for (let k = 0; k < GATES; k++) PITS.push({ x: l.x + gateSide(k) * (SPUR + 0.55), z: gateZ(k), ink: gateColour(k) });
}
for (let s = 0; s < BUS.stations; s++) for (const side of [-1, 1]) for (const e of [-1.36, 0, 1.36]) {
  PITS.push({ x: side * (BUS.edge + BUS.branch + 0.62), z: stationZ(s) + BUS.diag + e, ink: stationColour(s) });
}

// One flat piece of floor; the map repeats every eight metres.
function tile(pos: number[], uv: number[], x0: number, x1: number, z0: number, z1: number) {
  if (x1 - x0 < 1e-3 || z1 - z0 < 1e-3) return;
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) {
    pos.push(x, 0, z);
    uv.push(x / 8, z / 8);
  }
}
function flat(pos: number[], uv: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function buildFloor(scene: Scene, half: number, far: number, near: number) {
  const pos: number[] = [], uv: number[] = [];
  const columns = [...new Set(PITS.map(p => +p.x.toFixed(3)))].sort((a, b) => a - b);
  let from = -half;
  for (const x of columns) {
    tile(pos, uv, from, x - HALF, far, near);
    // Down one column, floor fills the room between openings.
    let z = far;
    for (const p of PITS.filter(q => Math.abs(q.x - x) < 0.01).sort((a, b) => a.z - b.z)) {
      tile(pos, uv, x - HALF, x + HALF, z, p.z - HALF);
      z = p.z + HALF;
    }
    tile(pos, uv, x - HALF, x + HALF, z, near);
    from = x + HALF;
  }
  tile(pos, uv, from, half, far, near);
  const floor = new Mesh(flat(pos, uv), mats.floor);
  floor.receiveShadow = true;
  scene.add(floor);
}

// The walls of one shaft, fading to black with depth.
function shaft(): BufferGeometry {
  const pos: number[] = [], shade: number[] = [];
  const h = HALF;
  const corners = [[-h, -h], [h, -h], [h, h], [-h, h]];
  const quad = (a: number[], b: number[], c: number[], d: number[], top: number, low: number) => {
    for (const [p, v] of [[a, top], [b, top], [c, low], [c, low], [b, top], [d, low]] as const) { pos.push(...p); shade.push(v, v, v); }
  };
  corners.forEach(([x, z], i) => {
    const [nx, nz] = corners[(i + 1) % 4];
    quad([nx, 0, nz], [x, 0, z], [nx, -1.4, nz], [x, -1.4, z], 0.7, 0.22);
    quad([nx, -1.4, nz], [x, -1.4, z], [nx, -DEEP, nz], [x, -DEEP, z], 0.22, 0);
  });
  quad([-h, -DEEP, -h], [-h, -DEEP, h], [h, -DEEP, -h], [h, -DEEP, h], 0, 0);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(shade, 3));
  g.computeVertexNormals();
  return g;
}

export function buildPits(scene: Scene) {
  const wall = new MeshStandardMaterial({ color: 0x565b64, roughness: 0.92, vertexColors: true, envMapIntensity: 0.12 });
  copies(scene, shaft(), wall, PITS.map(p => ({ x: p.x, y: 0, z: p.z })));
  const rims: Copy[] = [], rings: Copy[] = [];
  const h = HALF;
  for (const p of PITS) {
    const ink = INKS[p.ink];
    for (const e of [-1, 1]) {
      rims.push({ x: p.x, y: 0.02, z: p.z + e * (h + 0.07), sx: h * 2 + 0.28, sy: 0.04, sz: 0.14 });
      rims.push({ x: p.x + e * (h + 0.07), y: 0.02, z: p.z, sx: 0.14, sy: 0.04, sz: h * 2 });
      // A lit strip of the pit's ink, a metre down.
      rings.push({ x: p.x, y: -1.1, z: p.z + e * (h - 0.015), sx: h * 2 - 0.1, sy: 0.07, sz: 0.02, color: ink[e < 0 ? 0 : 1] });
    }
  }
  copies(scene, BOX, mats.paintLine, rims);
  copies(scene, BOX, mats.sign, rings);
}
