export interface Point { x: number; y: number }
export const SIZE = 384;

// Rasterise once on release. Closed loops fill; open strokes become ropes.
export function drawing(points: Point[]) {
  let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
  for (const p of points) {
    left = Math.min(left, p.x); right = Math.max(right, p.x);
    bottom = Math.min(bottom, p.y); top = Math.max(top, p.y);
  }
  const span = Math.max(right - left, top - bottom);
  if (span < 0.035) return null;
  const scale = 0.62 * SIZE / span;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.lineJoin = c.lineCap = 'round';
  const a = points[0], b = points[points.length - 1];
  const closed = Math.hypot(a.x - b.x, a.y - b.y) < span * 0.23;
  c.lineWidth = SIZE * (closed ? 0.032 : 0.085);
  for (const p of points) {
    c.lineTo(SIZE / 2 + (p.x - (left + right) / 2) * scale,
      SIZE / 2 + (p.y - (top + bottom) / 2) * scale);
  }
  if (closed) { c.closePath(); c.fill('evenodd'); }
  c.stroke();
  const mask = c.getImageData(0, 0, SIZE, SIZE).data;
  // Sweep from both corners to measure distance to the nearest boundary.
  const d = new Float32Array(SIZE * SIZE).fill(SIZE);
  const inside = (i: number) => mask[4 * i + 3] >= 128;
  for (const dir of [1, -1]) {
    const row = dir * SIZE;
    for (let j = 0; j < d.length; j++) {
      const i = dir > 0 ? j : d.length - 1 - j;
      if (inside(i) !== inside(i - dir) || inside(i) !== inside(i - row)) d[i] = 0.5;
      else if (j > SIZE) d[i] = Math.min(d[i], 1 + d[i - dir], 1 + d[i - row],
        Math.SQRT2 + d[i - row - dir], Math.SQRT2 + d[i - row + dir]);
    }
  }
  // Smooth the raster steps before the liquid shader takes the slope.
  for (let i = 0; i < d.length; i++) if (inside(i)) d[i] *= -1;
  const tmp = new Float32Array(d.length);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < d.length - 1; i++) tmp[i] = (d[i - 1] + 2 * d[i] + d[i + 1]) / 4;
    for (let i = SIZE + 1; i < d.length - SIZE - 1; i++) {
      d[i] = (tmp[i - SIZE] + 2 * tmp[i] + tmp[i + SIZE]) / 4;
    }
  }
  // Pack signed distances in two bytes for linear filtering on mobile.
  const bytes = new Uint8Array(d.length * 2);
  for (let i = 0; i < d.length; i++) {
    const v = Math.round(32768 + d[i] * 32767 / SIZE);
    bytes[i * 2] = v >> 8;
    bytes[i * 2 + 1] = v & 255;
  }
  return bytes;
}
