// Baked city grab: zigzag LEB128 varints, shared by main.ts and maps/bake.mjs.
// Stream order: magic, half, q, bq, name bytes, v, e, b, w, g, r.
// Each array is a count then its values; nested arrays repeat the pattern.
export interface GrabData {
  name: string;
  half: number;
  q: number;
  bq: number;
  v: number[];
  e: number[];
  b: number[][];
  w: number[][][];
  g: number[][][];
  r: number[][];
}
const MAGIC = 0x4a4b31;

export function encodeGrab(d: GrabData): Uint8Array {
  const out: number[] = [];
  const put = (n: number) => {
    if (!Number.isInteger(n) || Math.abs(n) > 0x3fffffff) throw new Error(`bad value ${n}`);
    let z = n < 0 ? -2 * n - 1 : 2 * n;
    while (z >= 128) { out.push((z % 128) | 128); z = Math.floor(z / 128); }
    out.push(z);
  };
  const flat = (a: number[]) => { put(a.length); for (const n of a) put(n); };
  const rings = (a: number[][]) => { put(a.length); for (const x of a) flat(x); };
  put(MAGIC); put(d.half); put(d.q); put(d.bq);
  flat(Array.from(new TextEncoder().encode(d.name)));
  flat(d.v); flat(d.e); rings(d.b);
  put(d.w.length); for (const p of d.w) rings(p);
  put(d.g.length); for (const p of d.g) rings(p);
  rings(d.r);
  return Uint8Array.from(out);
}

export function decodeGrab(buf: ArrayBuffer): GrabData {
  const u = new Uint8Array(buf);
  let at = 0;
  const get = () => {
    let z = 0, m = 1, c: number;
    do { c = u[at++]; z += (c & 127) * m; m *= 128; } while (c & 128);
    return z % 2 ? -(z + 1) / 2 : z / 2;
  };
  const flat = () => { const n = get(), a = new Array<number>(n); for (let i = 0; i < n; i++) a[i] = get(); return a; };
  const rings = () => { const n = get(), a = new Array<number[]>(n); for (let i = 0; i < n; i++) a[i] = flat(); return a; };
  const polys = () => { const n = get(), a = new Array<number[][]>(n); for (let i = 0; i < n; i++) a[i] = rings(); return a; };
  if (get() !== MAGIC) throw new Error('not a grab');
  const half = get(), q = get(), bq = get();
  const name = new TextDecoder().decode(Uint8Array.from(flat()));
  return { name, half, q, bq, v: flat(), e: flat(), b: rings(), w: polys(), g: polys(), r: rings() };
}
