// The copper slug mesh: a turned profile that barrels and flattens.
import { LatheGeometry, Mesh, MeshPhysicalMaterial, Vector2 } from 'three';
import { room } from '../env.ts';
import { slugRadius, slugShape } from '../copper.ts';
import { copperMaps } from './finish.ts';
import { scene } from './world.ts';

// Profile points: the bottom face, the wall, the top face.
const CAP = 8, WALL = 28, SEG = 96;
// The machined edge: a small chamfer, as a part of the radius.
const EDGE = 0.04;
const N = CAP * 2 + WALL;

const geo = new LatheGeometry(Array.from({ length: N }, () => new Vector2(0.1, 0)), SEG);
const copper = new MeshPhysicalMaterial({ ...copperMaps(151), roughness: 1, metalness: 1, bumpScale: 0.4, envMap: room, envMapIntensity: 1.2 });
export const slugMesh = new Mesh(geo, copper);
slugMesh.visible = false;
scene.add(slugMesh);

const pos = geo.attributes.position, a = pos.array as Float32Array;
const nrm = geo.attributes.normal, na = nrm.array as Float32Array;
const prof = new Float32Array(N * 2);

// The profile at crush depth d, as [radius, height] pairs.
function profile(d: number) {
  const { h, rc, b } = slugShape(d);
  const face = rc * (1 - EDGE), lip = Math.min(0.01, h * 0.05);
  let k = 0;
  const put = (r: number, y: number) => { prof[k++] = r; prof[k++] = y; };
  for (let i = 0; i < CAP; i++) put(face * i / (CAP - 1), 0);
  for (let i = 0; i < WALL; i++) {
    const s = -1 + 2 * i / (WALL - 1);
    put(slugRadius(rc, b, s), lip + (h - 2 * lip) * (s + 1) / 2);
  }
  for (let i = CAP - 1; i >= 0; i--) put(face * i / (CAP - 1), h);
}

// Bend the slug to crush depth d.
export function shapeSlug(d: number) {
  profile(d);
  for (let i = 0; i <= SEG; i++) {
    const phi = i / SEG * Math.PI * 2, sn = Math.sin(phi), cs = Math.cos(phi);
    for (let j = 0; j < N; j++) {
      const o = (i * N + j) * 3;
      a[o] = prof[j * 2] * sn; a[o + 1] = prof[j * 2 + 1]; a[o + 2] = prof[j * 2] * cs;
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  // The seam: the first and last ring share one normal.
  for (let j = 0; j < N; j++) {
    const s = j * 3, e = (SEG * N + j) * 3;
    for (let c = 0; c < 3; c++) na[s + c] = na[e + c] = (na[s + c] + na[e + c]) / 2;
  }
  nrm.needsUpdate = true;
  geo.computeBoundingSphere();
}
// A fresh slug: round and square.
export const newSlug = () => shapeSlug(0);
newSlug();
