// The View stop's data file: the bake packs it, the page reads it.
// Layout: header length, JSON header, then int16 and uint8 blocks.
// Near rings are in quarter metres, far rings in half metres; heights in decimetres.

const NEAR = 4, FAR = 2, UP = 10, EDGE = 1000;
const far = ring => ring.some(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > EDGE);
const even = n => n + (n & 1);

/**
 * @typedef {{ ring: number[][], base: number, h: number, kind: number }} Solid
 * @param {object} head
 * @param {Solid[]} solids
 * @param {Float32Array} land
 */
export function packView(head, solids, land) {
  const points = solids.reduce((n, s) => n + s.ring.length, 0);
  const text = new TextEncoder().encode(JSON.stringify({ ...head, solids: solids.length, points }));
  const start = even(4 + text.length), words = points * 2 + solids.length * 2 + land.length;
  const out = new Uint8Array(start + words * 2 + solids.length * 2), view = new DataView(out.buffer);
  view.setUint32(0, text.length, true);
  out.set(text, 4);
  let at = start;
  const put = v => {
    const n = Math.round(v);
    if (n < -32768 || n > 32767) throw new RangeError(`Out of int16 range: ${v}`);
    view.setInt16(at, n, true); at += 2;
  };
  for (const s of solids) { const k = far(s.ring) ? FAR : NEAR; for (const [x, z] of s.ring) { put(x * k); put(z * k); } }
  for (const s of solids) { put(s.base * UP); put(s.h * UP); }
  for (const v of land) put(v * UP);
  for (const s of solids) {
    if (s.ring.length > 255) throw new RangeError('A ring has more than 255 points');
    out[at++] = s.ring.length; out[at++] = s.kind | (far(s.ring) ? 2 : 0);
  }
  return out;
}

/** @param {ArrayBuffer} buf */
export function readView(buf) {
  const view = new DataView(buf), len = view.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  let at = even(4 + len), info = at + (head.points * 2 + head.solids * 2) * 2;
  const land = new Float32Array(head.cols * head.rings);
  for (let i = 0; i < land.length; i++, info += 2) land[i] = view.getInt16(info, true) / UP;
  let size = at + head.points * 4;
  /** @type {Solid[]} */
  const solids = [];
  for (let i = 0; i < head.solids; i++, info += 2, size += 4) {
    const n = view.getUint8(info), bits = view.getUint8(info + 1), k = bits & 2 ? FAR : NEAR, ring = [];
    for (let j = 0; j < n; j++, at += 4) ring.push([view.getInt16(at, true) / k, view.getInt16(at + 2, true) / k]);
    solids.push({ ring, base: view.getInt16(size, true) / UP, h: view.getInt16(size + 2, true) / UP, kind: bits & 1 });
  }
  return { head, solids, land };
}
