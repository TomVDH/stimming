// Seeded random streams (sfc32). Same seed, same numbers, on every engine.

export interface Rng {
  key: string;
  u32(): number;
  float(): number;
  range(a: number, b: number): number;
  int(a: number, b: number): number;
  pick<T>(arr: readonly T[]): T;
  fork(label: string): Rng;
  save(): Uint32Array;
  load(state: Uint32Array): void;
}

export function hashString(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    // Hash both bytes of each UTF-16 code unit.
    h = Math.imul(h ^ (c & 0xff), 0x01000193);
    h = Math.imul(h ^ (c >>> 8), 0x01000193);
  }
  return h >>> 0;
}

function splitmix32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x9e3779b9) | 0;
    let t = a ^ (a >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t ^= t >>> 15;
    t = Math.imul(t, 0x735a2d97);
    return (t ^ (t >>> 15)) >>> 0;
  };
}

export function createRng(seed: string | number): Rng {
  const key = String(seed);
  const init = splitmix32(hashString(key));
  const s = new Uint32Array([init(), init(), init(), init()]);

  function u32() {
    let a = s[0], b = s[1], c = s[2], d = s[3];
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    s[0] = a; s[1] = b; s[2] = c; s[3] = d;
    return t >>> 0;
  }

  const float = () => u32() / 4294967296;
  return {
    key,
    u32,
    float,
    range: (a, b) => a + (b - a) * float(),
    int: (a, b) => a + Math.floor(float() * (b - a)),
    pick: (arr) => arr[Math.floor(float() * arr.length)],
    // A fork comes from the seed key, so draw order never matters.
    fork: (label) => createRng(`${key}/${label}`),
    save: () => s.slice(),
    load: (state) => { s.set(state); },
  };
}
