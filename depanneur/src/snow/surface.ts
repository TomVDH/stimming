// The snow's surface: a mesh that reads the height grid from a texture.
// Still snow carries the streets on past the grid.
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, DataUtils, Group, HalfFloatType, LinearFilter, Mesh, MeshStandardNodeMaterial, PlaneGeometry, RGFormat } from 'three/webgpu';
import { float, mix, normalize, positionGeometry, smoothstep, texture, transformNormalToView, vec2, vec3 } from 'three/tsl';
import { SNOW } from '../measures.ts';
import { ok } from '../color.ts';
import { firstSnow, groundAt, inside, type Box, type Snow } from './grid.ts';

export interface Surface {
  group: Group;
  /** Sends the changed cells to the GPU. */
  upload(box?: Box): void;
}

const { x0, z0, nx, nz, cell } = SNOW, W = nx * cell, D = nz * cell, x1 = x0 + W, z1 = z0 + D;

/** A still patch in cells of about step metres. */
function patch(ax: number, bx: number, az: number, bz: number, step: number): BufferGeometry {
  const g = new PlaneGeometry(1, 1, Math.round((bx - ax) / step), Math.round((bz - az) / step)), p = g.attributes.position as BufferAttribute;
  for (let k = 0; k < p.count; k++) {
    const x = ax + (p.getX(k) + 0.5) * (bx - ax), z = az + (0.5 - p.getY(k)) * (bz - az);
    p.setXYZ(k, x, groundAt(x, z) + firstSnow(x, z), z);
  }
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

export function createSurface(snow: Snow): Surface {
  const half = new Uint16Array(nx * nz * 2);
  const tex = new DataTexture(half, nx, nz, RGFormat, HalfFloatType);
  tex.magFilter = tex.minFilter = LinearFilter;
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  // Red holds the surface's height, green the snow's depth.
  const upload = (b: Box = { i0: 0, j0: 0, i1: nx, j1: nz }) => {
    for (let j = b.j0; j < b.j1; j++) for (let k = j * nx + b.i0; k < j * nx + b.i1; k++) {
      half[k * 2] = DataUtils.toHalfFloat(snow.ground[k] + snow.h[k]);
      half[k * 2 + 1] = DataUtils.toHalfFloat(snow.h[k]);
    }
    tex.needsUpdate = true;
  };
  upload();

  const white = ok(0.93, 0.008, 250), wet = ok(0.36, 0.01, 260);
  const snowCol = vec3(white.r, white.g, white.b), wetCol = vec3(wet.r, wet.g, wet.b);
  const at = positionGeometry.xz.sub(vec2(x0, z0)).div(vec2(W, D));
  const yAt = (du: number, dv: number) => texture(tex, at.add(vec2(du / nx, dv / nz))).r;

  const mat = new MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  mat.positionNode = vec3(positionGeometry.x, texture(tex, at).level(0).r, positionGeometry.z);
  // The slope over two cells each way gives the normal per pixel.
  mat.normalNode = transformNormalToView(normalize(vec3(yAt(-1, 0).sub(yAt(1, 0)), float(2 * cell), yAt(0, -1).sub(yAt(0, 1)))));
  // Wet paving shows through thin snow.
  mat.colorNode = mix(wetCol, snowCol, smoothstep(0.008, 0.05, texture(tex, at).g));
  const live = new Mesh(sheet(), mat);

  const still = new MeshStandardNodeMaterial({ color: white, roughness: 0.92, metalness: 0 });
  const group = new Group();
  group.add(live);
  for (const g of [patch(-42, x0, -0.2, z1, 0.16), patch(-0.2, x1, -42, z0, 0.16), patch(-42, 24, z1, 24, 0.4), patch(x1, 24, -42, z1, 0.4)]) group.add(new Mesh(g, still));
  for (const m of group.children as Mesh[]) m.receiveShadow = m.castShadow = true;
  // The shader moves the mesh: its flat bounds are wrong.
  live.frustumCulled = false;
  return { group, upload };
}
