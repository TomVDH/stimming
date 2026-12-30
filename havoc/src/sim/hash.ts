// FNV-1a world hashing. Floats round to 1e-4 before they are hashed.

export interface Hasher {
  u32(v: number): void;
  f32(v: number): void;
  array(a: ArrayLike<number>): void;
  digest(): number;
}

export function createHasher(): Hasher {
  let h = 0x811c9dc5;
  function u32(v: number) {
    v |= 0;
    h = Math.imul(h ^ (v & 0xff), 0x01000193);
    h = Math.imul(h ^ ((v >>> 8) & 0xff), 0x01000193);
    h = Math.imul(h ^ ((v >>> 16) & 0xff), 0x01000193);
    h = Math.imul(h ^ (v >>> 24), 0x01000193);
  }
  // Rounding hides last-bit noise that no one can see.
  const f32 = (v: number) => u32(Math.round(v * 1e4));
  function array(a: ArrayLike<number>) {
    const isFloat = a instanceof Float32Array || a instanceof Float64Array;
    for (let i = 0; i < a.length; i++) (isFloat ? f32 : u32)(a[i]);
  }
  return { u32, f32, array, digest: () => h >>> 0 };
}
