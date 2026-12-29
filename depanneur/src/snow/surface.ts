// The snow's surface: a mesh that reads the height grid from a texture.
// Still snow carries the streets on past the grid.
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, FloatType, Group, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, PlaneGeometry, RGBAFormat, type Node, type WebGPURenderer } from 'three/webgpu';
import { Fn, attribute, float, floor, min, mix, normalGeometry, positionGeometry, positionPrevious, texture, uniform, vec2, vec3 } from 'three/tsl';
import { FINE, ROAD_Y, SNOW } from '../measures.ts';
import { CASTS } from '../light.ts';
import { firstSnow, groundAt, inside, lumpy, type Box, type Snow } from './grid.ts';
import type { SnowLook } from './look.ts';

export interface Surface {
  group: Group;
  /** Shows the changed cells at once. */
  upload(box?: Box): void;
  /** Takes rows j0 to j1 of the settling snow. The surface rises to them over the next pass of all rows. */
  settle(j0: number, j1: number): void;
  /** Adds metres of new snow to the streets past the grid. */
  fall(metres: number): void;
}

type N = any;
const { x0, z0, nx, nz, cell } = SNOW, W = nx * cell, D = nz * cell, x1 = x0 + W, z1 = z0 + D;

/**
 * A vertex that the shader moves.
 * three takes a vertex's last place from the mesh, before any move.
 * Without this the smoothing sees false motion, and the snow shakes.
 */
export const placed = (at: () => Node, previous?: () => Node) => Fn(() => {
  const p = (at() as unknown as ReturnType<typeof vec3>).toVar();
  (positionPrevious as unknown as typeof p).assign(previous ? previous() as unknown as typeof p : p);
  return p;
})() as unknown as Node;

/** A still patch in cells of about step metres. */
function patch(ax: number, bx: number, az: number, bz: number, step: number): BufferGeometry {
  const g = new PlaneGeometry(1, 1, Math.round((bx - ax) / step), Math.round((bz - az) / step)), p = g.attributes.position as BufferAttribute;
  const deep = new Float32Array(p.count), room = new Float32Array(p.count);
  for (let k = 0; k < p.count; k++) {
    const x = ax + (p.getX(k) + 0.5) * (bx - ax), z = az + (0.5 - p.getY(k)) * (bz - az);
    deep[k] = firstSnow(x, z);
    room[k] = firstSnow(x, z, 1, false) - deep[k];
    p.setXYZ(k, x, groundAt(x, z) + deep[k], z);
  }
  g.setAttribute('deep', new BufferAttribute(deep, 1));
  g.setAttribute('room', new BufferAttribute(room, 1));
  g.computeVertexNormals();
  return g;
}

/**
 * The grid's flat mesh, with none under the buildings.
 * One square to every step cells round the shop, and to every far cells past it.
 */
function sheet(step = 1, far = step): BufferGeometry {
  const at: number[] = [], index: number[] = [];
  const part = (size: number, i1: number, j1: number, skip: (i: number, j: number) => boolean) => {
    const cols = i1 / size, rows = j1 / size, first = at.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) at.push(x0 + i * size * cell, 0, z0 + j * size * cell);
    const dry = (v: number) => inside(at[v * 3], at[v * 3 + 2]);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (skip(i * size, j * size)) continue;
      const a = first + j * (cols + 1) + i, b = a + cols + 1;
      for (const tri of [[a, b, a + 1], [b, b + 1, a + 1]]) if (!tri.every(dry)) index.push(...tri);
    }
  };
  part(step, Math.min(FINE, nx), Math.min(FINE, nz), () => false);
  if (nx > FINE || nz > FINE) part(far, nx, nz, (i, j) => i < FINE && j < FINE);
  const g = new BufferGeometry(), up = new Float32Array(at.length);
  for (let k = 1; k < up.length; k += 3) up[k] = 1;
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('normal', new BufferAttribute(up, 3));
  g.setIndex(index);
  return g;
}

/** True where the GPU blends between the cells of a full-precision texture. */
function blendsFloats(renderer: WebGPURenderer): boolean {
  const back = renderer.backend as unknown as { isWebGPUBackend?: boolean; gl?: WebGL2RenderingContext };
  return back.isWebGPUBackend ? Boolean(renderer.hasFeature('float32-filterable')) : !!back.gl?.getExtension('OES_texture_float_linear');
}

export function createSurface(snow: Snow, look: SnowLook, renderer: WebGPURenderer): Surface {
  // Half floats round the height to 0.2 mm: raking light shows that as a weave.
  const full = blendsFloats(renderer), make = () => full ? new Float32Array(nx * nz * 4) : new Uint16Array(nx * nz * 4), num = full ? (v: number) => v : DataUtils.toHalfFloat;
  const now = make(), next = make();
  const tex = new DataTexture(now, nx, nz, RGBAFormat, full ? FloatType : HalfFloatType);
  tex.magFilter = tex.minFilter = LinearFilter;
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  // Red holds the surface's height, green the snow's depth, blue 1 for dumped snow.
  // Alpha holds the height that the surface rises from; rise goes from 0 to 1.
  const rise = uniform(0);
  const write = (to: typeof now, k: number, from: number) => {
    to[k * 4] = num(snow.ground[k] + snow.h[k]);
    to[k * 4 + 1] = num(snow.h[k]);
    to[k * 4 + 2] = num(lumpy(snow, k));
    to[k * 4 + 3] = from < 0 ? to[k * 4] : now[from];
  };
  const upload = (b: Box = { i0: 0, j0: 0, i1: nx, j1: nz }) => {
    for (let j = b.j0; j < b.j1; j++) for (let k = j * nx + b.i0; k < j * nx + b.i1; k++) { write(now, k, -1); write(next, k, -1); }
    tex.needsUpdate = true;
  };
  const settle = (j0: number, j1: number) => {
    for (let k = j0 * nx; k < j1 * nx; k++) write(next, k, k * 4);
    rise.value = j1 / nz;
    if (j1 < nz) return;
    now.set(next);
    rise.value = 0;
    tex.needsUpdate = true;
  };
  upload();

  const at = positionGeometry.xz.sub(vec2(x0, z0)).div(vec2(W, D));
  const read = (du: number, dv: number) => texture(tex, at.add(vec2(du / nx, dv / nz)));
  // Four taps between the cells soften the grid's steps.
  // A level as a number: TSL takes it, r187 types want a node.
  const lod0 = 0 as unknown as Node;
  const soft = (d: number, lod: boolean) => {
    const t = [[-d, -d], [d, -d], [-d, d], [d, d]].map(([u, v]) => lod ? read(u, v).level(lod0) : read(u, v));
    return t[0].add(t[1]).add(t[2]).add(t[3]).mul(0.25);
  };
  // The TSL types split sums from variables: both are texels here.
  type Texel = { r: N; g: N; a: N };
  const high = (t: Texel) => mix(t.a, t.r, rise), deepAt = (t: Texel) => t.g.sub(t.r).add(high(t));
  // A cubic B-spline through the cells: a cut across the grid shows no steps.
  const cells = at.mul(vec2(nx, nz)).sub(0.5), base = floor(cells).toVar(), f = cells.sub(base).toVar(), g = f.oneMinus().toVar();
  // Weight and place of the two taps on each axis, for the value and for the rise.
  const sum0 = g.mul(g).mul(g).add(f.mul(f).mul(f.mul(3).sub(6)).add(4)).div(6).toVar(), sum1 = sum0.oneMinus().toVar();
  const at0 = f.mul(f).mul(f.mul(3).sub(6)).add(4).div(6).div(sum0).sub(1), at1 = f.mul(f).mul(f).div(6).div(sum1).add(1);
  const rise1 = f.sub(f.mul(f)).add(0.5).toVar(), rise0At = f.mul(2).sub(f.mul(f).mul(1.5)).div(rise1).sub(1), rise1At = f.mul(f).mul(0.5).div(rise1).add(1);
  const tap = (x: typeof f.x, z: typeof f.x) => texture(tex, base.add(0.5).add(vec2(x, z)).div(vec2(nx, nz)));
  const across = (x: typeof f.x) => tap(x, at0.y).mul(sum0.y).add(tap(x, at1.y).mul(sum1.y));
  const down = (z: typeof f.x) => tap(at0.x, z).mul(sum0.x).add(tap(at1.x, z).mul(sum1.x));
  const near = across(at0.x).mul(sum0.x).add(across(at1.x).mul(sum1.x)).toVar();
  const slope = vec2(high(across(rise1At.x)).sub(high(across(rise0At.x))).mul(rise1.x), high(down(rise1At.y)).sub(high(down(rise0At.y))).mul(rise1.y)).div(cell);
  const mat = look({ depth: deepAt(near), around: deepAt(soft(3, false).toVar()), loose: near.b, slope, road: true });
  mat.positionNode = placed(() => vec3(positionGeometry.x, high(soft(0.5, true).toVar()), positionGeometry.z) as unknown as Node);
  const live = new Mesh(sheet(1, 2), mat);

  const up = normalGeometry.normalize();
  // Past the grid, the ruts fill up to the snow beside them.
  const fallen = uniform(0), grow = min(attribute('room', 'float'), fallen), deep = attribute('deep', 'float').add(grow);
  const still = look({ depth: deep, around: deep, loose: float(0), slope: up.xz.div(up.y).negate(), road: true });
  still.positionNode = placed(() => positionGeometry.add(vec3(0, grow, 0)) as unknown as Node);
  const group = new Group();
  group.add(live);
  // Snow lies under the seams between the patches: no dark crack shows.
  const bed = new PlaneGeometry(66, 66).rotateX(-Math.PI / 2).translate(-9, ROAD_Y - 0.03, -9), four = (v: number) => new BufferAttribute(new Float32Array(4).fill(v), 1);
  bed.setAttribute('deep', four(1)).setAttribute('room', four(0));
  group.add(new Mesh(bed, still));
  // Keep the tracks wide enough to sample beyond the live grid.
  const end = 24, strips: [number, number, number, number, number][] = [
    [-42, x0, -.2, z1, .16], [-.2, x1, -42, z0, .16],
    [4, x1, z1, end, .08], [x1, end, 4, z1, .08],
    [-42, 4, z1, end, .4], [x1, end, -42, 4, .4],
    [x1, end, z1, end, .4],
  ];
  // The grid takes the place of a strip that it covers.
  for (const [ax, bx, az, bz, step] of strips) if (bx > ax && bz > az) group.add(new Mesh(patch(ax, bx, az, bz, step), still));
  for (const m of group.children as Mesh[]) m.receiveShadow = m.castShadow = true;
  // A coarse copy, a little low, throws the banks' shadow in the shop's beams.
  const low = new MeshBasicNodeMaterial();
  low.positionNode = vec3(positionGeometry.x, high(soft(0.5, true).toVar()).sub(0.04), positionGeometry.z) as unknown as Node;
  const banks = new Mesh(sheet(4), low);
  banks.castShadow = true;
  banks.layers.set(CASTS);
  group.add(banks);
  // The shader moves these: their flat bounds are wrong.
  live.frustumCulled = banks.frustumCulled = false;
  return { group, upload, settle, fall(metres) { fallen.value = Math.min(1, fallen.value + metres); } };
}
