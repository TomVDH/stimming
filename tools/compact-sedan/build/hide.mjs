// Draws the leather of the seats: one tile of grain and creases, 0.2 m wide.
// It writes two pictures. hide-bump.jpg holds the surface's tilt. hide-wear.jpg holds shade in red and roughness in green.
import { writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const W = new URL('.', import.meta.url).pathname, N = 512;
let seed = 20001;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const wrap = v => ((v % N) + N) % N, soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Pebbles: each cell is a flat top, and the borders between cells are fine valleys. The tile repeats. */
function pebbles(cells, edge) {
  const s = N / cells, px = new Float32Array(cells * cells), py = new Float32Array(cells * cells), out = new Float32Array(N * N);
  for (let i = 0; i < cells * cells; i++) { px[i] = rnd(); py[i] = rnd(); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = Math.floor(x / s), cy = Math.floor(y / s); let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = cx + i, gy = cy + j, k = ((gy + cells) % cells) * cells + (gx + cells) % cells, dx = gx + px[k] - x / s, dy = gy + py[k] - y / s, d = Math.hypot(dx, dy);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    out[y * N + x] = soft((b - a) / edge);
  }
  return out;
}
/** Soft swells, far wider than the grain. The tile repeats. */
function swell(waves) {
  const out = new Float32Array(N * N), list = Array.from({ length: waves }, () => [1 + Math.floor(rnd() * 3), Math.floor(rnd() * 5) - 2, rnd() * 6.283, 0.5 + rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [a, b, p, w] of list) v += w * Math.sin(6.283 * (a * y + b * x) / N + p); out[y * N + x] = v / waves; }
  return out;
}
/** Creases run across the seat. Each one wanders a little and fades at its ends. */
function creases(count) {
  const out = new Float32Array(N * N);
  for (let c = 0; c < count; c++) {
    const long = N * (0.12 + 0.4 * rnd()), deep = 0.3 + 0.5 * rnd(), wide = 1 + 1.3 * rnd(); let x = rnd() * N, y = rnd() * N, way = (rnd() - 0.5) * 0.5;
    for (let t = 0; t < long; t++) {
      way += (rnd() - 0.5) * 0.09 - way * 0.03; x += Math.cos(way); y += Math.sin(way);
      const fade = Math.sin(Math.PI * t / long) ** 0.6, r = Math.ceil(wide * 3);
      for (let j = -r; j <= r; j++) { const k = wrap(Math.round(y) + j) * N + wrap(Math.round(x)), v = deep * fade * Math.exp(-(j * j) / (2 * wide * wide)); if (v > out[k]) out[k] = v; }
    }
  }
  return out;
}
const big = pebbles(64, 0.22), fine = pebbles(150, 0.3), roll = swell(7), fold = creases(10), h = new Float32Array(N * N), top = new Float32Array(N * N);
for (let i = 0; i < N * N; i++) { top[i] = 0.72 * big[i] + 0.28 * fine[i]; h[i] = 0.55 * top[i] + 0.45 * roll[i] - 0.8 * fold[i]; }
const bump = Buffer.alloc(N * N * 3), wear = Buffer.alloc(N * N * 3), at = (x, y) => h[wrap(y) * N + wrap(x)];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  // The picture's rows run down, so the tilt up the picture has the other sign.
  const dx = (at(x + 1, y) - at(x - 1, y)) * 0.85, dy = (at(x, y + 1) - at(x, y - 1)) * 0.85, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 3, k = y * N + x;
  bump[i] = Math.round(127.5 - 127.5 * dx / l); bump[i + 1] = Math.round(127.5 + 127.5 * dy / l); bump[i + 2] = Math.round(127.5 + 127.5 / l);
  // The valleys between pebbles and the creases are darker and duller. Rubbed tops shine a little.
  const low = Math.max(1 - top[k], Math.min(1, fold[k] * 1.4));
  wear[i] = Math.round(255 * (1 - 0.34 * low)); wear[i + 1] = Math.round(255 * Math.min(1, 0.43 + 0.3 * low + 0.05 * roll[k])); wear[i + 2] = 255;
}
for (const [name, data] of [['hide-bump', bump], ['hide-wear', wear]]) {
  writeFileSync(W + name + '.ppm', Buffer.concat([Buffer.from(`P6\n${N} ${N}\n255\n`), data]));
  execFileSync('magick', [W + name + '.ppm', '-sampling-factor', '4:4:4', '-quality', name === 'hide-bump' ? '90' : '80', W + name + '.jpg']);
}
