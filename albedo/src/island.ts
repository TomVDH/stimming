// The island: a city state across the water, after Singapore's bay.
// The grid builds only on the island; our own shore is a bare quay under the camera.
// Units are metres on the grid: u runs ahead of the camera, v to its right.
import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three';
import { AHEAD, RIGHT } from '../../shared/megacity/roads.js';

// The island's centre and half-lengths. Its coast is about 2.3 km out.
// Its west end stands 10 degrees left of the fan's axis, with open water past it.
const ISLE = { u: 6800, v: 3000, au: 5600, av: 3800 };
// The coast's reach at angle a: capes and bays on an ellipse.
// Each cape term is a size, a count round the coast, and a phase.
const CAPES = [[0.07, 3, 1.3], [0.04, 7, 0.4], [0.025, 13, 2.1]];
const reach = (a: number) => CAPES.reduce((s, [k, n, p]) => s + k * Math.sin(n * a + p), 1);
// Our quay edge runs about 40 m ahead of the camera, out of every frame.
// Farther out, a tall screen showed the bare slab as a cut in the sea.
const QUAY = { at: 40, amp: 8, len: 300 };
const quay = (v: number) => QUAY.at + QUAY.amp * Math.sin(v / QUAY.len);

const f = (x: number) => x.toFixed(4);
// The land test for the sea, in GLSL: 0 on land, 1 a few tens of metres off the coast.
// The sea lies flat under the land, so no crest pokes up through a quay.
export const SHORE = /* glsl */`
float shoreK(vec2 xz) {
  float u = dot(xz, vec2(${f(AHEAD[0])}, ${f(AHEAD[1])})), v = dot(xz, vec2(${f(RIGHT[0])}, ${f(RIGHT[1])}));
  float quay = smoothstep(-5.0, 30.0, u - ${f(QUAY.at)} - ${f(QUAY.amp)} * sin(v / ${f(QUAY.len)}));
  vec2 e = vec2((u - ${f(ISLE.u)}) / ${f(ISLE.au)}, (v - ${f(ISLE.v)}) / ${f(ISLE.av)});
  float a = atan(e.y, e.x), reach = 1.0${CAPES.map(([k, n, p]) => ` + ${f(k)} * sin(${f(n)} * a + ${f(p)})`).join('')};
  return quay * smoothstep(0.0, 0.008, length(e) - reach);
}`;

// The crop of the street map: its centre in km east and north of the map's centre, and its zoom.
// Zoom 2 spreads 5.6 km of Singapore over the island's 11.2 km (Tom, 2026-12-06: "zoom in and just take a crop").
export const MAP = { zoom: 2, east: 0.3, north: -0.8 };
export type MapKey = keyof typeof MAP;

// A baked street web (x east, y north, from the map's centre) on the island's grid.
// The crop's centre lands on the island's centre; north runs ahead.
// Streets widen with the root of the zoom, so a zoomed street stays a street.
export function streetsOnIsland(roads: number[][]) {
  const { zoom, east, north } = MAP, cx = east * 1000, cy = north * 1000, wk = Math.sqrt(zoom);
  return roads.map(([w, ...p]) => [w * wk, ...p.flatMap((_, i) => i % 2 ? [] : [ISLE.u + (p[i + 1] - cy) * zoom, ISLE.v + (p[i] - cx) * zoom])]);
}

export function onIsland(u: number, v: number) {
  const x = (u - ISLE.u) / ISLE.au, y = (v - ISLE.v) / ISLE.av;
  return Math.hypot(x, y) < reach(Math.atan2(y, x));
}

// Top of the land, and the foot of its sea wall.
export const LAND_Y = 0, WALL_FOOT = -4;
const xz = (u: number, v: number) => new Vector2(u * AHEAD[0] + v * RIGHT[0], u * AHEAD[1] + v * RIGHT[1]);

// A flat land with a sea wall round it, in the city's vertex layout.
// The ring is the coast in world x, z; the material is double-sided.
function slab(ring: Vector2[]) {
  const pos: number[] = [], nrm: number[] = [];
  const tri = (a: number[], b: number[], c: number[], n: number[]) => {
    // A face turns to its normal, so the front side faces out.
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const k = (uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2];
    for (const p of k >= 0 ? [a, b, c] : [a, c, b]) { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); }
  };
  for (const [i, j, k] of ShapeUtils.triangulateShape(ring, [])) {
    tri([ring[i].x, LAND_Y, ring[i].y], [ring[j].x, LAND_Y, ring[j].y], [ring[k].x, LAND_Y, ring[k].y], [0, 1, 0]);
  }
  // Outward is away from the ring's centre.
  const mid = ring.reduce((m, p) => m.add(p), new Vector2()).divideScalar(ring.length);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], d = b.clone().sub(a);
    const n = new Vector2(d.y, -d.x).normalize();
    if (n.dot(a.clone().sub(mid)) < 0) n.negate();
    const t0 = [a.x, LAND_Y, a.y], t1 = [b.x, LAND_Y, b.y], f0 = [a.x, WALL_FOOT, a.y], f1 = [b.x, WALL_FOOT, b.y], nn = [n.x, 0, n.y];
    tri(t0, f0, f1, nn);
    tri(t0, f1, t1, nn);
  });
  const g = new BufferGeometry(), count = pos.length / 3;
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  // Pale concrete, the city's plain mass kind.
  g.setAttribute('aCol', new BufferAttribute(new Uint8Array(count * 4).map((_, i) => (i % 4 === 3 ? 0 : 150)), 4, true));
  g.setAttribute('aInfo', new BufferAttribute(new Float32Array(count * 3), 3));
  return g;
}

// The island and our quay, as two land slabs.
export function landGeometry() {
  const isle = Array.from({ length: 360 }, (_, i) => {
    const a = i / 360 * Math.PI * 2, r = reach(a);
    return xz(ISLE.u + Math.cos(a) * r * ISLE.au, ISLE.v + Math.sin(a) * r * ISLE.av);
  });
  // Our side runs 9 km each way along the quay, and 9 km back.
  const shore: Vector2[] = [];
  for (let v = -9000; v <= 9000; v += 100) shore.push(xz(quay(v), v));
  shore.push(xz(-9000, 9000), xz(-9000, -9000));
  return [slab(isle), slab(shore)];
}
