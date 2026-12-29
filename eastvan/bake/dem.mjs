// Reads one Copernicus GLO-30 tile: a tiled, deflated float32 GeoTIFF.
// It handles that layout only and throws on any other.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const SIZES = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8 };

/** The first image's tags, as arrays of numbers. */
function readTags(b) {
  if (b.toString('latin1', 0, 2) !== 'II' || b.readUInt16LE(2) !== 42) throw new Error('Not a little-endian TIFF');
  const at = b.readUInt32LE(4), tags = {};
  for (let i = 0; i < b.readUInt16LE(at); i++) {
    const p = at + 2 + i * 12, type = b.readUInt16LE(p + 2), n = b.readUInt32LE(p + 4), size = SIZES[type];
    if (!size) continue;
    const from = size * n > 4 ? b.readUInt32LE(p + 8) : p + 8;
    tags[b.readUInt16LE(p)] = Array.from({ length: n }, (_, k) => {
      const q = from + k * size;
      return type === 3 ? b.readUInt16LE(q) : type === 4 ? b.readUInt32LE(q) : type === 12 ? b.readDoubleLE(q) : b[q];
    });
  }
  return tags;
}

/** Undoes the floating-point predictor on one row: byte deltas, then byte planes. */
export function unpredict(row, width, out, at) {
  for (let i = 1; i < row.length; i++) row[i] = (row[i] + row[i - 1]) & 255;
  const word = Buffer.alloc(4);
  for (let x = 0; x < width; x++) {
    for (let k = 0; k < 4; k++) word[k] = row[x + k * width];
    out[at + x] = word.readFloatBE(0);
  }
}

/** @returns {{ w: number, h: number, data: Float32Array, lon0: number, lat0: number, dLon: number, dLat: number }} */
export function readDem(file) {
  const b = readFileSync(file), t = readTags(b);
  const [w] = t[256], [h] = t[257], [tw] = t[322], [th] = t[323];
  if (t[258][0] !== 32 || t[259][0] !== 8 || t[317][0] !== 3 || t[339][0] !== 3) throw new Error('Unexpected TIFF layout');
  const data = new Float32Array(w * h), across = Math.ceil(w / tw), line = new Float32Array(tw);
  t[324].forEach((from, i) => {
    const raw = inflateSync(b.subarray(from, from + t[325][i])), x0 = (i % across) * tw, y0 = Math.floor(i / across) * th;
    for (let y = 0; y < th && y0 + y < h; y++) {
      unpredict(raw.subarray(y * tw * 4, (y + 1) * tw * 4), tw, line, 0);
      data.set(line.subarray(0, Math.min(tw, w - x0)), (y0 + y) * w + x0);
    }
  });
  // The tie point names the outer corner of pixel 0,0; the half pixel gives its middle.
  const [dLon, dLat] = t[33550], [i0, j0, , lon, lat] = t[33922];
  return { w, h, data, lon0: lon + (0.5 - i0) * dLon, lat0: lat - (0.5 - j0) * dLat, dLon, dLat };
}

/** A copy that keeps the lowest (or highest) value within r cells. */
function extreme(src, w, h, r, pick) {
  const mid = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = src[y * w + x];
    for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) v = pick(v, src[y * w + k]);
    mid[y * w + x] = v;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = mid[y * w + x];
    for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) v = pick(v, mid[k * w + x]);
    out[y * w + x] = v;
  }
  return out;
}

/**
 * Bare ground from a surface model: a morphological opening.
 * It removes anything narrower than 2r cells and keeps the slopes.
 */
export const openGround = (src, w, h, r) => extreme(extreme(src, w, h, r, Math.min), w, h, r, Math.max);

/** Bilinear height at a position in cells. */
export function sample(src, w, h, x, y) {
  const cx = Math.min(w - 1.001, Math.max(0, x)), cy = Math.min(h - 1.001, Math.max(0, y));
  const i = Math.floor(cx), j = Math.floor(cy), u = cx - i, v = cy - j, k = j * w + i;
  return (src[k] * (1 - u) + src[k + 1] * u) * (1 - v) + (src[k + w] * (1 - u) + src[k + w + 1] * u) * v;
}
