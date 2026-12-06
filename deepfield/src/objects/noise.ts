// The tiling noise volume for the dust march, baked once at load.
// K: Star Chart's QBAKE takes Worley F1 over 27 cells and texture value noise.
// Here the Worley lives in a tiling texture, so the march shears it live.
//   R  Worley F1, 8 cells a tile, scaled by 0.8.
//   G  Value noise, 8 lattice cells a tile.
//   B  Worley F1, 16 cells a tile, another seed, scaled by 0.8.
//   A  Value noise, 16 lattice cells a tile.
import { Data3DTexture, LinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three/webgpu';

export const NOISE_N = 64;

// An integer hash to 0..1.
function hash3(x: number, y: number, z: number, s: number): number {
  let h = Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0xcb1ab31f) ^ Math.imul(s, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
const wrap = (a: number, n: number) => ((a % n) + n) % n;

// Worley F1 on a grid of c cells that repeats; p is in cell units.
// A smaller search than 27 cells leaves straight seams.
export function worley(px: number, py: number, pz: number, c: number, seed: number): number {
  const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
  const fx = px - ix, fy = py - iy, fz = pz - iz;
  let d = 9;
  for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
    const cx = wrap(ix + x, c), cy = wrap(iy + y, c), cz = wrap(iz + z, c);
    const ox = x + hash3(cx, cy, cz, seed) - fx;
    const oy = y + hash3(cx, cy, cz, seed + 1) - fy;
    const oz = z + hash3(cx, cy, cz, seed + 2) - fz;
    const dd = ox * ox + oy * oy + oz * oz;
    if (dd < d) d = dd;
  }
  return Math.sqrt(d);
}

// Value noise on a lattice of c cells that repeats; p is in cell units.
export function value(px: number, py: number, pz: number, c: number, seed: number): number {
  const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
  const s = (f: number) => f * f * (3 - 2 * f);
  const ux = s(px - ix), uy = s(py - iy), uz = s(pz - iz);
  const at = (x: number, y: number, z: number) => hash3(wrap(ix + x, c), wrap(iy + y, c), wrap(iz + z, c), seed);
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  return lerp(
    lerp(lerp(at(0, 0, 0), at(1, 0, 0), ux), lerp(at(0, 1, 0), at(1, 1, 0), ux), uy),
    lerp(lerp(at(0, 0, 1), at(1, 0, 1), ux), lerp(at(0, 1, 1), at(1, 1, 1), ux), uy), uz);
}

// Bakes the volume in slices; step reports each finished quarter to the load line.
export async function bakeNoise(step: () => void = () => {}): Promise<Data3DTexture> {
  const N = NOISE_N, data = new Uint8Array(N * N * N * 4);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let z = 0; z < N; z++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N, v = (y + 0.5) / N, w = (z + 0.5) / N, i = ((z * N + y) * N + x) * 4;
      data[i] = byte(worley(u * 8, v * 8, w * 8, 8, 1) * 0.8);
      data[i + 1] = byte(value(u * 8, v * 8, w * 8, 8, 7));
      data[i + 2] = byte(worley(u * 16, v * 16, w * 16, 16, 13) * 0.8);
      data[i + 3] = byte(value(u * 16, v * 16, w * 16, 16, 19));
    }
    // The main thread breathes between slices, so the intro keeps moving.
    if (z % 16 === 15) { step(); await new Promise(r => setTimeout(r, 0)); }
  }
  const tex = new Data3DTexture(data, N, N, N);
  tex.format = RGBAFormat;
  tex.type = UnsignedByteType;
  tex.wrapS = tex.wrapT = tex.wrapR = RepeatWrapping;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return tex;
}
