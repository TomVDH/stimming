// @ts-nocheck: the TSL types are 0.170; the runtime is 0.187.
// MaterialX noise from a table. It gives the same numbers as three.js mx_noise_float(), and it compiles much faster on Windows.
//
//   const noise = noiseTable(G, TSL);     // noise(p): p is a vec3, the result is about -1 to 1
//   makeOutdoor(TSL, { G });              // the street's surfaces take it themselves
//
// three.js writes the hash of eight corners into the shader at each call.
// Microsoft's compiler needs about 10 s for 36 calls. The table holds these hashes, so one read replaces them.
// The table repeats after 64 cells. From -32 to 31 it is equal to the formula.

const SIDE = 64, ACROSS = 8;

/** The low four bits of the MaterialX hash of a corner: they pick its gradient. */
export function cornerHash(x: number, y: number, z: number): number {
  const turn = (v: number, k: number) => (v << k) | (v >>> (32 - k));
  const start = 0xdeadbeef + (3 << 2) + 13;
  let a = (start + x) | 0, b = (start + y) | 0, c = (start + z) | 0;
  c ^= b; c = (c - turn(b, 14)) | 0;
  a ^= c; a = (a - turn(c, 11)) | 0;
  b ^= a; b = (b - turn(a, 25)) | 0;
  c ^= b; c = (c - turn(b, 16)) | 0;
  a ^= c; a = (a - turn(c, 4)) | 0;
  b ^= a; b = (b - turn(a, 14)) | 0;
  c ^= b; c = (c - turn(b, 24)) | 0;
  return c & 15;
}

/** One texel holds the eight corners of a cell. A channel is one corner in x and y; its low half is the near z, its high half the far z. */
export function noiseTexels(): Uint8Array {
  const near = (i: number) => ((i + SIDE / 2) & (SIDE - 1)) - SIDE / 2, one = new Uint8Array(SIDE ** 3), out = new Uint8Array(4 * SIDE ** 3);
  const at = (x: number, y: number, z: number) => (x & 63) + SIDE * ((y & 63) + SIDE * (z & 63));
  for (let z = 0; z < SIDE; z++) for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) one[at(x, y, z)] = cornerHash(near(x), near(y), near(z));
  for (let z = 0; z < SIDE; z++) for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const o = 4 * (((z % ACROSS) * SIDE + x) + SIDE * ACROSS * (Math.floor(z / ACROSS) * SIDE + y));
    for (let k = 0; k < 4; k++) out[o + k] = one[at(x + (k & 1), y + (k >> 1), z)] + 16 * one[at(x + (k & 1), y + (k >> 1), z + 1)];
  }
  return out;
}

let texture: any = null;

/** The noise: noise(p) for a vec3 p. All callers of a page share one table. */
export function noiseTable(G, T): (p: any) => any {
  const { Fn, floor, int, ivec2, ivec3, mix, mod, step, textureLoad, vec3, vec4 } = T;
  if (!texture) {
    texture = new G.DataTexture(noiseTexels(), SIDE * ACROSS, SIDE * ACROSS, G.RGBAFormat, G.UnsignedByteType);
    texture.needsUpdate = true;
  }
  // The gradients of four corners. h: their hashes. x, y, z: the way from each corner.
  const lean = (h, x, y, z) => {
    const odd = mod(h, 2).toVar(), second = mod(floor(h.mul(0.5)), 2), top = step(12, h).mul(odd.oneMinus());
    const a = mix(x, y, step(8, h)), b = mix(y, mix(z, x, top), step(4, h));
    return a.mul(odd.mul(-2).add(1)).add(b.mul(second.mul(-2).add(1)));
  };
  const cell = Fn(([way, texel]) => {
    const f = vec3(way).toVar(), bits = floor(vec4(texel).mul(255).add(0.5)).toVar(), far = floor(bits.div(16)).toVar(), w = f.mul(f).mul(f).mul(f.mul(f.mul(6).sub(15)).add(10)).toVar();
    const x = vec4(f.x).sub(vec4(0, 1, 0, 1)).toVar(), y = vec4(f.y).sub(vec4(0, 0, 1, 1)).toVar();
    const flat = mix(lean(bits.sub(far.mul(16)), x, y, vec4(f.z)), lean(far, x, y, vec4(f.z.sub(1))), w.z).toVar(), row = mix(flat.xy, flat.zw, w.y).toVar();
    return mix(row.x, row.y, w.x).mul(0.982);
  }).setLayout({ name: 'noiseCell', type: 'float', inputs: [{ name: 'way', type: 'vec3' }, { name: 'texel', type: 'vec4' }] });
  return p => {
    const q = vec3(p).toVar(), i = floor(q).toVar(), c = ivec3(i).bitAnd(ivec3(SIDE - 1)).toVar();
    return cell(q.sub(i), textureLoad(texture, ivec2(c.z.bitAnd(int(ACROSS - 1)).mul(SIDE).add(c.x), c.z.shiftRight(int(3)).mul(SIDE).add(c.y))));
  };
}
