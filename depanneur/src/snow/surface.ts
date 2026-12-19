// The snow's surface: a mesh that reads the height grid from a texture.
// Still snow carries the streets on past the grid.
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, Group, HalfFloatType, LinearFilter, Mesh, PlaneGeometry, RGBAFormat, type Node, type WebGPURenderer } from 'three/webgpu';
import { attribute, float, floor, min, normalGeometry, positionGeometry, texture, uniform, vec2, vec3 } from 'three/tsl';
import { SNOW } from '../measures.ts';
import { firstSnow, groundAt, inside, lumpy, type Box, type Snow } from './grid.ts';
import { snowLook } from './look.ts';

export interface Surface {
  group: Group;
  /** Takes the changed cells, and sends them to the GPU unless send is false. */
  upload(box?: Box, send?: boolean): void;
  /** Adds metres of new snow to the streets past the grid. */
  fall(metres: number): void;
}

const { x0, z0, nx, nz, cell } = SNOW, W = nx * cell, D = nz * cell, x1 = x0 + W, z1 = z0 + D;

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

/** The grid's flat mesh, with no cells under the buildings. */
function sheet(): BufferGeometry {
  const g = new PlaneGeometry(W, D, nx, nz);
  g.rotateX(-Math.PI / 2);
  g.translate(x0 + W / 2, 0, z0 + D / 2);
  const p = g.attributes.position, old = g.index!, keep: number[] = [];
  for (let k = 0; k < old.count; k += 3) {
    const tri = [old.getX(k), old.getX(k + 1), old.getX(k + 2)];
    if (!tri.every(v => inside(p.getX(v), p.getZ(v)))) keep.push(...tri);
  }
  g.setIndex(keep);
  return g;
}

export function createSurface(snow: Snow, renderer: WebGPURenderer): Surface {
  const half = new Uint16Array(nx * nz * 4);
  const tex = new DataTexture(half, nx, nz, RGBAFormat, HalfFloatType);
  tex.magFilter = tex.minFilter = LinearFilter;
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  // Red holds the surface's height, green the snow's depth, blue 1 for dumped snow.
  const upload = (b: Box = { i0: 0, j0: 0, i1: nx, j1: nz }, send = true) => {
    for (let j = b.j0; j < b.j1; j++) for (let k = j * nx + b.i0; k < j * nx + b.i1; k++) {
      half[k * 4] = DataUtils.toHalfFloat(snow.ground[k] + snow.h[k]);
      half[k * 4 + 1] = DataUtils.toHalfFloat(snow.h[k]);
      half[k * 4 + 2] = DataUtils.toHalfFloat(lumpy(snow, k));
    }
    if (send) tex.needsUpdate = true;
  };
  upload();

  const look = snowLook(renderer);
  const at = positionGeometry.xz.sub(vec2(x0, z0)).div(vec2(W, D));
  const read = (du: number, dv: number) => texture(tex, at.add(vec2(du / nx, dv / nz)));
  // Four taps between the cells soften the grid's steps.
  const soft = (d: number, lod: boolean) => {
    const t = [[-d, -d], [d, -d], [-d, d], [d, d]].map(([u, v]) => lod ? read(u, v).level(0) : read(u, v));
    return t[0].add(t[1]).add(t[2]).add(t[3]).mul(0.25);
  };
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
  const slope = vec2(across(rise1At.x).r.sub(across(rise0At.x).r).mul(rise1.x), down(rise1At.y).r.sub(down(rise0At.y).r).mul(rise1.y)).div(cell);
  const mat = look({ depth: near.g, around: soft(3, false).g, loose: near.b, slope });
  mat.positionNode = vec3(positionGeometry.x, soft(0.5, true).r, positionGeometry.z) as unknown as Node;
  const live = new Mesh(sheet(), mat);

  const up = normalGeometry.normalize();
  // Past the grid, the ruts fill up to the snow beside them.
  const fallen = uniform(0), grow = min(attribute('room', 'float'), fallen), deep = attribute('deep', 'float').add(grow);
  const still = look({ depth: deep, around: deep, loose: float(0), slope: up.xz.div(up.y).negate() });
  still.positionNode = positionGeometry.add(vec3(0, grow, 0)) as unknown as Node;
  const group = new Group();
  group.add(live);
  for (const g of [patch(-42, x0, -0.2, z1, 0.16), patch(-0.2, x1, -42, z0, 0.16), patch(-42, 24, z1, 24, 0.4), patch(x1, 24, -42, z1, 0.4)]) group.add(new Mesh(g, still));
  for (const m of group.children as Mesh[]) m.receiveShadow = m.castShadow = true;
  // The shader moves the mesh: its flat bounds are wrong.
  live.frustumCulled = false;
  return { group, upload, fall(metres) { fallen.value = Math.min(1, fallen.value + metres); } };
}
