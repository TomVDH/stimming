// Surface maps for physically based parts: weathered paint, galvanised zinc,
// microprism sheeting and dusty glass. Each map is a tiling canvas, drawn once.
import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';
import type { Texture } from 'three';

// A seeded random, so every load draws the same grime.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function canvas(size: number, draw: (g: CanvasRenderingContext2D) => void, srgb: boolean, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

// Per-pixel maps from a function of (x, y) in 0..1; the function must tile.
function field(size: number, f: (x: number, y: number) => [number, number, number], srgb: boolean, repeat = 1) {
  return canvas(size, g => {
    const img = g.createImageData(size, size);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const [r, gg, b] = f(i / size, j / size);
      const k = (j * size + i) * 4;
      img.data[k] = r * 255; img.data[k + 1] = gg * 255; img.data[k + 2] = b * 255; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, srgb, repeat);
}

// Tiling value noise on a lattice of n cells.
function noise(n: number, seed: number) {
  const r = rng(seed), v = Array.from({ length: n * n }, r);
  const at = (i: number, j: number) => v[((j % n + n) % n) * n + ((i % n + n) % n)];
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const fx = x * n, fy = y * n, i = Math.floor(fx), j = Math.floor(fy);
    const u = fade(fx - i), w = fade(fy - j);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
    return a + (b - a) * w;
  };
}

// A normal map from a tiling height function.
function normals(size: number, h: (x: number, y: number) => number, depth: number, repeat = 1) {
  const e = 1 / size;
  return field(size, (x, y) => {
    const dx = (h(x + e, y) - h(x - e, y)) * depth / e, dy = (h(x, y + e) - h(x, y - e)) * depth / e;
    const n = new Vector3(-dx, dy, 1).normalize();
    return [n.x * 0.5 + 0.5, n.y * 0.5 + 0.5, n.z * 0.5 + 0.5];
  }, false, repeat);
}

const cache = new Map<string, Texture>();
const once = (key: string, make: () => Texture) => {
  let t = cache.get(key);
  if (!t) { t = make(); cache.set(key, t); }
  return t;
};

// Paint: dust streaks run down from every ledge, with dirt specks.
// The colour map darkens, the roughness map dulls where dirt lies.
export const grime = {
  get color() {
    return once('grime-c', () => canvas(512, g => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
      const r = rng(7);
      for (let k = 0; k < 90; k++) {
        const x = r() * 512, w = 1 + r() * 7, a = 0.015 + r() * 0.04;
        const grad = g.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, `rgba(90,88,84,${a})`); grad.addColorStop(r(), `rgba(90,88,84,${a * 0.4})`); grad.addColorStop(1, `rgba(90,88,84,${a})`);
        g.fillStyle = grad; g.fillRect(x, 0, w, 512); g.fillRect(x - 512, 0, w, 512);
      }
      for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(80,78,74,${0.05 + r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
    }, true));
  },
  get rough() {
    const n = noise(16, 3);
    return once('grime-r', () => field(256, (x, y) => { const v = 0.75 + 0.25 * n(x, y); return [v, v, v]; }, false));
  },
  // Orange peel: the fine ripple of sprayed or moulded paint.
  get peel() {
    const n = noise(48, 11);
    return once('grime-n', () => normals(256, n, 0.0035, 2));
  },
};

// Hot-dip zinc: crystal spangles, each a slightly different grey and gloss.
export const spangle = {
  get color() { return once('zinc-c', () => spangleMap(true)); },
  get rough() { return once('zinc-r', () => spangleMap(false)); },
};
function spangleMap(colour: boolean) {
  const r = rng(19), N = 70;
  const pts = Array.from({ length: N }, () => [r(), r(), r()]);
  return field(256, (x, y) => {
    let best = 9, tone = 0;
    for (const [px, py, t] of pts) {
      // Wrapped distance, so the cells tile.
      const dx = Math.min(Math.abs(x - px), 1 - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), 1 - Math.abs(y - py));
      const d = dx * dx + dy * dy;
      if (d < best) { best = d; tone = t; }
    }
    const v = colour ? 0.78 + 0.22 * tone : 0.22 + 0.3 * (1 - tone);
    return [v, v, v];
  }, colour, 3);
}

// Microprism sheeting: a fine triangle relief that throws light back.
export const prism = {
  get normal() {
    return once('prism-n', () => normals(128, (x, y) => {
      const u = x * 8, v = y * 8 * 1.1547;
      const a = u - v * 0.5, b = v;
      const fa = a - Math.floor(a), fb = b - Math.floor(b);
      return Math.min(fa, fb, 1 - fa - fb + Math.floor(fa + fb)) ;
    }, 0.02, 12));
  },
};

// Dust on glass: fine specks and a film thicker at the bottom of the lens.
export const dust = {
  get rough() {
    const n = noise(24, 29);
    return once('dust-r', () => field(256, (x, y) => {
      const v = Math.min(1, 0.25 + 0.6 * Math.pow(n(x, y), 3) + y * 0.15);
      return [v, v, v];
    }, false));
  },
};
