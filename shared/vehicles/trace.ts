// Rays that meet the real models of the shared vehicles: the tables, and the rays on WebGL2. trace-tsl.ts sends them on WebGPU.
// One texture holds all the triangles and their trees (bvh.ts). A second one holds where each copy stands now.
// mirror.ts sends the reflections, and shadeGLSL below sends the rays to the sun.
//
// makeVehicles({ mirror: area }) gives V.boxes. Then the host does this:
//   calls V.boxes.fixed(parts) for the place itself: first what casts through triangles, then the rest
//   calls V.boxes.bake() once, or awaits V.boxes.bakeSoft(), when all the kinds are made
//   calls V.boxes.sun(x, y) with the two sides of the light's plane, for the shadows
//   for a sun that moves slowly, calls V.boxes.follow(x, y, ms) each frame in place of sun()
//   calls V.boxes.update() when all the vehicles of a frame stand
import { DataTexture, FloatType, NearestFilter, RedFormat, RGBAFormat, UnsignedByteType, Vector2, Vector3 } from 'three';
import type { BufferAttribute, BufferGeometry, Color, InstancedMesh, MeshStandardMaterial } from 'three';
import { atOnce, inBreaths } from '../breath.js';
import { growTree } from './bvh.js';
import type { Tree } from './bvh.js';
import { ROLL_Y } from './springs.js';

/** Where vehicles drive: its corners in x and z, and the heights that part its floors, from low to high.
 * A vehicle under the height deep gets no sun and casts no traced shadow. */
export interface MirrorArea { lo: readonly [number, number]; hi: readonly [number, number]; floors: readonly number[]; deep?: number }
// A cell in metres, the vehicles that it lists, and how near a vehicle must be to a cell's middle.
export const CELL = 8, NEAR = 16;
const REACH = 20;
// The most vehicles. A byte holds a vehicle's number, and 0 is none.
const MOST = 250;
// The numbers of a copy: its place, its way and tree, its paint, its sway, its low and high corner.
// A kind has its tree twice: the walk from its +z side, then the walk from its -z side.
const COPY = 6;
// The light's plane has cells too. One set lists the vehicles over a cell, and a finer one the place's own subtrees.
export const SHADE = 2, OVER = 24, FINE = 1, SUBS = 4;
// A cell with more vehicles than it can list ends in this number.
const FULL = 255;
// The rays of one point spread over this much, in metres.
const SPREAD = 0.25;
// The rays from one point to the sun's disc. All points send the same ones, so an edge has soft steps and no grain.
export const RAYS = 12;
// The usual height under which a vehicle gets no sun.
const DEEP = -3;
// The triangles' texture is this wide, as a power of two.
const BITS = 11;
export const WIDE = 1 << BITS;

/** One drawn part of a kind. paint: its colour comes from the copy. casts is how many of its corners cast a shadow. */
export interface MirrorPart { mesh: InstancedMesh; paint?: boolean; casts?: number }
/** Where a kind's sway stands: an attribute, and the place of its height in it. */
export interface SwayAt { of: BufferAttribute; at: number }
/** A part of the place itself, in world metres. keep tells which triangles count, by their first corner. */
export interface Fixed { geometry: BufferGeometry; keep?: (corner: number) => boolean }
interface Kind { parts: MirrorPart[]; sway: SwayAt | null; lo: number[]; hi: number[]; root: number; cast: number; end: number }
interface Skin { at: Float32Array; tone: Float32Array; paint: Uint8Array }

/** The corners from first to last of a geometry, with a colour for each triangle. */
function skinOf(g: BufferGeometry, first: number, last: number, color: Color | null, paint: boolean, keep?: Fixed['keep']): Skin {
  if (keep) {
    const all = skinOf(g, first, last, color, paint), own = [...all.paint.keys()].filter(i => keep(first + i * 3));
    const some = (a: Float32Array, w: number) => { const out = new Float32Array(own.length * w); own.forEach((t, i) => out.set(a.subarray(t * w, t * w + w), i * w)); return out; };
    return { at: some(all.at, 9), tone: some(all.tone, 3), paint: new Uint8Array(own.length) };
  }
  const p = g.attributes.position, c = g.attributes.color as BufferAttribute | undefined, index = g.index, n = Math.floor((last - first) / 3);
  const at = new Float32Array(n * 9), tone = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    const v = index ? index.getX(first + i) : first + i;
    at[i * 3] = p.getX(v);
    at[i * 3 + 1] = p.getY(v);
    at[i * 3 + 2] = p.getZ(v);
    if (i % 3) continue;
    tone[i] = c ? c.getX(v) : color!.r;
    tone[i + 1] = c ? c.getY(v) : color!.g;
    tone[i + 2] = c ? c.getZ(v) : color!.b;
  }
  return { at, tone, paint: new Uint8Array(n).fill(paint ? 1 : 0) };
}
const size = (g: BufferGeometry) => g.index ? g.index.count : g.attributes.position.count;
function join(list: Skin[]): Skin {
  const n = list.reduce((s, q) => s + q.paint.length, 0), out = { at: new Float32Array(n * 9), tone: new Float32Array(n * 3), paint: new Uint8Array(n) };
  let i = 0;
  for (const q of list) { out.at.set(q.at, i * 9); out.tone.set(q.tone, i * 3); out.paint.set(q.paint, i); i += q.paint.length; }
  return out;
}
/** A colour as one whole number. The square root keeps the dark colours apart. */
const pack = (r: number, g: number, b: number) => [r, g, b].reduce((s, v) => s * 256 + Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255), 0);

/** Keeps every vehicle, and lists the nearest ones for each cell of the area. */
export function makeBoxes({ lo, hi, floors, deep = DEEP }: MirrorArea) {
  const kinds: Kind[] = [], cols = Math.ceil((hi[0] - lo[0]) / CELL), rows = Math.ceil((hi[1] - lo[1]) / CELL), levels = floors.length + 1;
  const copy = new Float32Array(MOST * COPY * 4), list = new Uint8Array(cols * NEAR * rows * levels), far = new Float32Array(list.length);
  const copies = new DataTexture(copy, COPY, MOST, RGBAFormat, FloatType), cells = new DataTexture(list, cols * NEAR, rows * levels, RedFormat, UnsignedByteType);
  const table = (t: DataTexture) => { t.minFilter = t.magFilter = NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  table(copies);
  table(cells);
  const uniforms = { uCopies: { value: copies }, uCells: { value: cells }, uTris: { value: null as DataTexture | null }, uFixed: { value: new Vector3() }, uOver: { value: null as DataTexture | null }, uSideX: { value: new Vector3(1, 0, 0) }, uSideY: { value: new Vector3(0, 1, 0) }, uOverLo: { value: new Vector2() }, uOverN: { value: new Vector2(1, 1) }, uSubs: { value: null as DataTexture | null } };
  let solid: { thin: Skin; rest: Skin } | null = null;
  let over: Uint8Array | null = null, thin: Tree | null = null, across = 0, down = 0;

  // How many vehicles the last update() placed.
  let placed = 0;
  let job: Generator<void> | null = null;
  // Makes the tables for a light with these sides, in small steps. It puts them in use at the end.
  function* turn(x: Vector3, y: Vector3, pad = SPREAD): Generator<void> {
    const low = new Vector2(Infinity, Infinity), high = new Vector2(-Infinity, -Infinity), v = new Vector3(), at = solid!.thin.at;
    const grow = (p: Vector3) => { const q = new Vector2(p.dot(x), p.dot(y)); low.min(q); high.max(q); };
    for (const a of [lo[0], hi[0]]) for (const b of [deep, 25]) for (const c of [lo[1], hi[1]]) grow(v.set(a, b, c));
    const wide = Math.ceil((high.x - low.x) / SHADE), tall = Math.ceil((high.y - low.y) / SHADE), w = wide * SHADE / FINE, h = tall * SHADE / FINE;
    const subs = yield* subtrees(at, thin!, p => [(v.fromArray(at, p).dot(x) - low.x) / FINE, (v.dot(y) - low.y) / FINE], w, h, pad / FINE, uniforms.uFixed.value.x);
    uniforms.uSideX.value.copy(x);
    uniforms.uSideY.value.copy(y);
    uniforms.uOverLo.value.copy(low);
    uniforms.uOverN.value.set(across = wide, down = tall);
    over = new Uint8Array(across * down * OVER);
    uniforms.uOver.value?.dispose();
    uniforms.uOver.value = table(new DataTexture(over, across * OVER, down, RedFormat, UnsignedByteType));
    uniforms.uSubs.value?.dispose();
    uniforms.uSubs.value = table(new DataTexture(subs, w, h, RGBAFormat, FloatType));
  }
  // Puts vehicle id in a cell's list, by its distance.
  function put(at: number, id: number, d: number) {
    let i = at + NEAR - 1;
    if (list[i] && far[i] <= d) return;
    for (; i > at && (!list[i - 1] || far[i - 1] > d); i--) { list[i] = list[i - 1]; far[i] = far[i - 1]; }
    list[i] = id;
    far[i] = d;
  }
  // Calls to for each cell of the light's plane that a box may touch. pad widens it for the sun's width.
  function shadeCells(l: readonly number[], h: readonly number[], x: number, y: number, z: number, dx: number, dz: number, pad: number, to: (at: number) => void) {
    const X = uniforms.uSideX.value, Y = uniforms.uSideY.value, { x: ox, y: oy } = uniforms.uOverLo.value;
    const span = (a: Vector3) => {
      // The light's side in the vehicle's own frame.
      const s = [a.x * dx + a.z * dz, a.y, a.z * dx - a.x * dz], m = a.x * x + a.y * y + a.z * z;
      let p = m, q = m;
      for (let k = 0; k < 3; k++) { p += Math.min(s[k] * l[k], s[k] * h[k]); q += Math.max(s[k] * l[k], s[k] * h[k]); }
      return [p - pad, q + pad];
    };
    const [x0, x1] = span(X), [y0, y1] = span(Y);
    for (let r = Math.max(0, Math.floor((y0 - oy) / SHADE)); r <= Math.min(down - 1, Math.floor((y1 - oy) / SHADE)); r++)
      for (let q = Math.max(0, Math.floor((x0 - ox) / SHADE)); q <= Math.min(across - 1, Math.floor((x1 - ox) / SHADE)); q++) to((r * across + q) * OVER);
  }
  function update() {
    list.fill(0);
    if (over) over.fill(0);
    let n = 0;
    for (const { parts, sway, lo: l, hi: h, root, cast, end } of kinds) {
      const { mesh } = parts.find(p => p.paint) ?? parts[0], m = mesh.instanceMatrix.array, c = mesh.instanceColor?.array;
      const half = (h[0] - l[0]) / 2, side = (h[2] - l[2]) / 2, mid = (h[0] + l[0]) / 2;
      for (let i = 0; i < mesh.count && n < MOST; i++) {
        const e = i * 16, b = n++ * COPY * 4, dx = m[e], dz = m[e + 2], x = m[e + 12], y = m[e + 13], z = m[e + 14];
        copy.set([x, y, z, end - root, dx, dz, root, end], b);
        for (let k = 0; k < 3; k++) { copy[b + 8 + k] = c ? c[i * 3 + k] : 1; copy[b + 12 + k] = sway ? sway.of.array[i * sway.of.itemSize + sway.at + k] : 0; }
        copy[b + 11] = cast;
        copy.set(l, b + 16);
        copy.set(h, b + 20);
        let level = 0;
        while (level < floors.length && y + 1.5 > floors[level]) level++;
        const cx = x + mid * dx, cz = z + mid * dz, wide = REACH + half, x0 = Math.max(0, Math.floor((cx - wide - lo[0]) / CELL)), x1 = Math.min(cols - 1, Math.floor((cx + wide - lo[0]) / CELL));
        const z0 = Math.max(0, Math.floor((cz - wide - lo[1]) / CELL)), z1 = Math.min(rows - 1, Math.floor((cz + wide - lo[1]) / CELL));
        for (let r = z0; r <= z1; r++) for (let q = x0; q <= x1; q++) {
          // The way from the cell's middle to the vehicle, along it and across it.
          const u = lo[0] + (q + 0.5) * CELL - cx, v = lo[1] + (r + 0.5) * CELL - cz;
          const a = Math.max(0, Math.abs(u * dx + v * dz) - half), o = Math.max(0, Math.abs(v * dx - u * dz) - side), d = a * a + o * o;
          if (d < REACH * REACH) put(((level * rows + r) * cols + q) * NEAR, n, d);
        }
        const id = n;
        if (over && y > deep) shadeCells(l, h, x, y, z, dx, dz, 0.5, at => { for (let k = at; k < at + OVER; k++) if (!over![k]) { over![k] = id; return; } over![at + OVER - 1] = FULL; });
      }
    }
    placed = n;
    copies.needsUpdate = cells.needsUpdate = true;
    if (over) uniforms.uOver.value!.needsUpdate = true;
  }
  /** Makes the one texture: the trees, then the triangles in the order of their trees. Each yield is a place to pause. */
  function* baking() {
    const trees: { skin: Skin; tree: Tree; node: number; tri: number }[] = [];
    let nodes = 0, tris = 0;
    const plant = function* (skin: Skin, first: 0 | 1 | -1 = 0, tri = tris) {
      const tree = yield* growTree(skin.at, first);
      trees.push({ skin, tree, node: nodes, tri });
      nodes += tree.count;
      if (tri === tris) tris += skin.paint.length;
      yield;
      return nodes;
    };
    for (const k of kinds) {
      const skins = (casts: boolean) => join(k.parts.map(({ mesh, paint, casts: most = 0 }) => { const all = size(mesh.geometry), upTo = Math.min(most, all); return skinOf(mesh.geometry, casts ? 0 : upTo, casts ? upTo : all, (mesh.material as MeshStandardMaterial).color, !!paint); }));
      const casts = skins(true), rest = skins(false), tri = tris;
      k.root = nodes;
      k.cast = yield* plant(casts, 1);
      k.end = yield* plant(rest, 1);
      // The second walk shares the triangles.
      yield* plant(casts, -1, tri);
      yield* plant(rest, -1, tri + casts.paint.length);
    }
    if (solid) {
      const root = nodes, cast = yield* plant(solid.thin);
      thin = trees[trees.length - 1].tree;
      uniforms.uFixed.value.set(root, cast, yield* plant(solid.rest));
    }
    const at0 = nodes * 2, tall = Math.ceil((at0 + tris * 3) / WIDE), data = new Float32Array(WIDE * tall * 4);
    for (const { skin: { at, tone, paint }, tree: { count, lo: l, hi: h, skip, leaf, order }, node, tri } of trees) {
      for (let i = 0; i < count; i++) {
        const d = (node + i) * 8;
        for (let k = 0; k < 3; k++) { data[d + k] = l[i * 3 + k]; data[d + 4 + k] = h[i * 3 + k]; }
        data[d + 3] = node + skip[i];
        // A leaf holds the place of its first triangle in the texture, and how many it has.
        data[d + 7] = leaf[i] ? (at0 + (tri + (leaf[i] >> 3)) * 3) * 8 + (leaf[i] & 7) : 0;
      }
      order.forEach((t, i) => {
        const d = (at0 + (tri + i) * 3) * 4;
        for (let k = 0; k < 3; k++) { data[d + k] = at[t * 9 + k]; data[d + 4 + k] = at[t * 9 + 3 + k] - at[t * 9 + k]; data[d + 8 + k] = at[t * 9 + 6 + k] - at[t * 9 + k]; }
        data[d + 3] = pack(tone[t * 3], tone[t * 3 + 1], tone[t * 3 + 2]);
        data[d + 7] = paint[t];
      });
      yield;
    }
    uniforms.uTris.value?.dispose();
    uniforms.uTris.value = table(new DataTexture(data, WIDE, tall, RGBAFormat, FloatType));
    return { nodes, tris, bytes: data.byteLength };
  }
  return {
    /** Adds a kind as its parts. They share their places, and the painted part holds the colours of the copies. */
    add(parts: MirrorPart[], sway: SwayAt | null = null) {
      const l = [Infinity, 0, Infinity], h = [-Infinity, 0, -Infinity];
      for (const { mesh } of parts) {
        const p = mesh.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) for (const [k, v] of [[0, p.getX(i)], [1, p.getY(i)], [2, p.getZ(i)]]) { l[k] = Math.min(l[k], v); h[k] = Math.max(h[k], v); }
      }
      kinds.push({ parts, sway, lo: l, hi: h, root: 0, cast: 0, end: 0 });
    },
    /** Adds the place itself: thin casts through its triangles, and rest only shows in the reflections. */
    fixed(thin: Fixed[], rest: Fixed[]) {
      const all = (q: Fixed[]) => join(q.map(({ geometry, keep }) => skinOf(geometry, 0, size(geometry), null, false, keep)));
      solid = { thin: all(thin), rest: all(rest) };
    },
    bake: () => atOnce(baking()),
    /** The same, and the page draws in between. */
    bakeSoft: () => inBreaths(baking()),
    /** Lays the cells of the light's plane, after bake(). x and y are its sides, across the way to the sun. */
    sun(x: Vector3, y: Vector3) {
      job = null;
      for (const turning = turn(x, y); !turning.next().done;);
    },
    /** Works for ms milliseconds on the tables for a new place of the sun. The old ones serve until the new ones stand.
     * True when they do: then x and y are those of the call that began the work. */
    follow(x: Vector3, y: Vector3, ms: number): boolean {
      // The sun moves on while the tables serve, so they reach wider.
      job ??= turn(x.clone(), y.clone(), SPREAD + 0.4);
      for (const end = performance.now() + ms; performance.now() < end;) if (job.next().done) { job = null; update(); return true; }
      return false;
    },
    update, uniforms,
    /** Calls fn for each vehicle of this frame: its number from 1, the table of the copies, and where its row starts. */
    each(fn: (id: number, table: Float32Array, at: number) => void) { for (let i = 0; i < placed; i++) fn(i + 1, copy, i * COPY * 4); },
  };
}
export type Boxes = ReturnType<typeof makeBoxes>;

/** For each cell of the light's plane, the few subtrees that hold all the triangles over it. A number is a node + 1, and 0 is none.
 * It rests now and then, so that a caller can spread the work over frames. */
function* subtrees(at: Float32Array, { leaf, skip, order, count }: Tree, flat: (corner: number) => [number, number], w: number, h: number, pad: number, root: number): Generator<void, Float32Array<ArrayBuffer>> {
  const cells: number[][] = Array.from({ length: w * h }, () => []), out = new Float32Array(w * h * SUBS), half = 0.5 + pad;
  for (let node = 0; node < count; node++) {
    if (!(node & 31)) yield;
    if (!leaf[node]) continue;
    for (let i = leaf[node] >> 3, end = i + (leaf[node] & 7); i < end; i++) {
      const p = [0, 3, 6].map(k => flat(order[i] * 9 + k)), us = p.map(q => q[0]), vs = p.map(q => q[1]);
      // A cell counts when none of the triangle's three edges parts it from the triangle.
      const edges = p.map((a, k) => {
        const b = p[(k + 1) % 3], c = p[(k + 2) % 3], nx = b[1] - a[1], ny = a[0] - b[0], s = nx * (c[0] - a[0]) + ny * (c[1] - a[1]) > 0 ? -1 : 1;
        return [nx * s, ny * s, (nx * a[0] + ny * a[1]) * s + half * (Math.abs(nx) + Math.abs(ny))];
      });
      for (let r = Math.max(0, Math.floor(Math.min(...vs) - pad)); r <= Math.min(h - 1, Math.floor(Math.max(...vs) + pad)); r++) for (let q = Math.max(0, Math.floor(Math.min(...us) - pad)); q <= Math.min(w - 1, Math.floor(Math.max(...us) + pad)); q++) {
        const list = cells[r * w + q];
        if (list[list.length - 1] !== node && edges.every(([nx, ny, d]) => nx * (q + 0.5) + ny * (r + 0.5) <= d)) list.push(node);
      }
    }
  }
  // The smallest subtree that holds the leaves from a to b.
  const over = (a: number, b: number) => {
    let n = 0;
    while (!leaf[n]) {
      const first = n + 1, second = skip[first];
      if (b < second) n = first; else if (a >= second) n = second; else break;
    }
    return n;
  };
  for (let c = 0; c < cells.length; c++) {
    const list = cells[c];
    if (!(c & 255)) yield;
    // The widest gaps in the walk part the leaves into groups.
    const cuts = list.slice(1).map((v, i) => [v - list[i], i + 1]).sort((a, b) => b[0] - a[0]).slice(0, SUBS - 1).map(q => q[1]).sort((a, b) => a - b);
    if (list.length) [0, ...cuts].forEach((from, k) => { out[c * SUBS + k] = root + over(list[from], list[(cuts[k] ?? list.length) - 1]) + 1; });
  }
  return out;
}

/** GLSL: a ray against the triangles. Paste it once, before the reflections and the shadows. */
export const TRACE = /* glsl */`
uniform highp sampler2D uTris, uCopies, uCells;
uniform vec3 uFixed;
vec4 triAt(int i) { return texelFetch(uTris, ivec2(i & ${WIDE - 1}, i >> ${BITS}), 0); }
// The nearest triangle before t in the trees from node i to node end, or -1. any stops at the first one.
int triRay(vec3 o, vec3 d, int i, int end, bool any, inout float t) {
  vec3 v = 1.0 / mix(d, vec3(1e-7), lessThan(abs(d), vec3(1e-7)));
  int hit = -1;
  for (int k = 0; k < 400 && i < end; k++) {
    vec4 a = triAt(2 * i), b = triAt(2 * i + 1);
    vec3 p = (a.xyz - o) * v, q = (b.xyz - o) * v, l = min(p, q), h = max(p, q);
    if (max(max(l.x, l.y), max(l.z, 0.0)) > min(min(h.x, h.y), min(h.z, t))) { i = int(a.w); continue; }
    int leaf = int(b.w), at = leaf >> 3;
    for (int j = leaf & 7; j > 0; j--, at += 3) {
      vec3 c = triAt(at).xyz, e = triAt(at + 1).xyz, f = triAt(at + 2).xyz, s = o - c, g = cross(d, f);
      float det = dot(e, g);
      if (abs(det) < 1e-9) continue;
      vec3 r = cross(s, e);
      float u = dot(s, g) / det, w = dot(d, r) / det, z = dot(f, r) / det;
      if (u < 0.0 || w < 0.0 || u + w > 1.0 || z < 0.004 || z > t) continue;
      t = z;
      hit = at;
      if (any) return hit;
    }
    i++;
  }
  return hit;
}
// A ray in the frame of copy id, with its lean taken out.
void triLocal(int id, inout vec3 o, inout vec3 d, out vec4 way) {
  vec3 at = texelFetch(uCopies, ivec2(0, id), 0).xyz, s = texelFetch(uCopies, ivec2(3, id), 0).xyz;
  way = texelFetch(uCopies, ivec2(1, id), 0);
  o -= at;
  o = vec3(dot(o.xz, way.xy), o.y, dot(o.xz, vec2(-way.y, way.x)));
  d = vec3(dot(d.xz, way.xy), d.y, dot(d.xz, vec2(-way.y, way.x)));
  vec3 q = o - vec3(0.0, ${ROLL_Y.toFixed(2)}, 0.0);
  o -= vec3(-q.y * s.y, q.x * s.y + q.z * s.z, -q.y * s.z) + vec3(0.0, s.x, 0.0);
  d -= vec3(-d.y * s.y, d.x * s.y + d.z * s.z, -d.y * s.z);
}
`;
/** GLSL after TRACE: triShade(), how much of the sun gets past the vehicles and the thin parts.
 * l is the way to the sun, wide its width as a slope, and far the end of the ray.
 * It gives -1 where too many vehicles stand in line with the sun: the host's shadow map serves there. */
export const SHADE_GLSL = /* glsl */`
uniform highp sampler2D uOver, uSubs;
uniform vec3 uSideX, uSideY;
uniform vec2 uOverLo, uOverN;
// Sends the rays past everything over the cell. A bit of the answer is a ray that hits.
int triMask(vec3 p, vec3 l, float wide, float far, ivec2 c, vec4 subs) {
  int mask = 0;
  for (int i = 0; i < ${OVER + SUBS} && mask != ${(1 << RAYS) - 1}; i++) {
    vec3 o = p, v = l, X = uSideX, Y = uSideY;
    int from, end;
    if (i < ${OVER}) {
      int id = int(texelFetch(uOver, ivec2(c.x * ${OVER} + i, c.y), 0).r * 255.0 + 0.5) - 1;
      if (id < 0) { i = ${OVER - 1}; continue; }
      vec4 way;
      triLocal(id, o, v, way);
      vec3 r = 1.0 / mix(v, vec3(1e-7), lessThan(abs(v), vec3(1e-7))), q = (texelFetch(uCopies, ivec2(4, id), 0).xyz - 0.2 - o) * r, g = (texelFetch(uCopies, ivec2(5, id), 0).xyz + 0.2 - o) * r, s = min(q, g), e = max(q, g);
      if (max(max(s.x, s.y), max(s.z, 0.0)) > min(min(e.x, e.y), min(e.z, far))) continue;
      X = vec3(dot(X.xz, way.xy), X.y, dot(X.xz, vec2(-way.y, way.x)));
      Y = vec3(dot(Y.xz, way.xy), Y.y, dot(Y.xz, vec2(-way.y, way.x)));
      from = int(way.z);
      end = int(texelFetch(uCopies, ivec2(2, id), 0).w);
    } else {
      from = int(subs[i - ${OVER}]) - 1;
      if (from < 0) break;
      end = int(triAt(2 * from).w);
    }
    for (int s = 0; s < ${RAYS}; s++) if ((mask & (1 << s)) == 0) {
      float k = float(s), h = k * 2.399963, r = sqrt((k + 0.5) / ${RAYS}.0) * wide, t = far;
      if (triRay(o, v + (X * cos(h) + Y * sin(h)) * r, from, end, true, t) >= 0) mask |= 1 << s;
    }
  }
  return mask;
}
float triShade(vec3 p, vec3 l, float wide, float far) {
  vec2 at = vec2(dot(p, uSideX), dot(p, uSideY)) - uOverLo;
  ivec2 c = ivec2(floor(at / ${SHADE}.0));
  if (c.x < 0 || c.y < 0 || c.x >= int(uOverN.x) || c.y >= int(uOverN.y) || far <= 0.0) return 1.0;
  if (texelFetch(uOver, ivec2(c.x * ${OVER} + ${OVER - 1}, c.y), 0).r > 0.999) return -1.0;
  vec4 subs = texelFetch(uSubs, ivec2(at / ${FINE}.0), 0);
  float shut = 0.0;
  int mask = triMask(p, l, wide, far, c, subs);
  for (int s = 0; s < ${RAYS}; s++) shut += float((mask >> s) & 1);
  return max(1.0 - shut / ${RAYS}.0, 0.0);
}
`;
