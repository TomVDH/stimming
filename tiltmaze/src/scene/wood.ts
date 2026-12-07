// Wood grain, drawn in code: no image files.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type BufferGeometry } from 'three';
import { renderer } from '../setup.ts';

// A seeded random, so each wood looks the same every visit.
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// base: the wood colour. dark, light: rgb triples for the streaks.
// figure: how far the grain waves, in pixels.
export interface Wood { base: string, dark: string, light: string, figure: number, strength: number }
export const MAPLE: Wood = { base: '#d3a86c', dark: '138, 86, 38', light: '255, 226, 176', figure: 14, strength: 0.7 };
export const WALNUT: Wood = { base: '#5d3820', dark: '24, 12, 5', light: '176, 118, 70', figure: 26, strength: 1 };
export const TABLE: Wood = { base: '#3b2416', dark: '10, 5, 2', light: '128, 84, 50', figure: 18, strength: 0.9 };

// Fills a canvas with grain that runs along x.
export function grain(g: CanvasRenderingContext2D, w: number, h: number, wood: Wood, seed: number) {
  const rnd = seeded(seed);
  g.fillStyle = wood.base;
  g.fillRect(0, 0, w, h);
  const phase = rnd() * 7;
  const wave = (x: number, y: number) =>
    Math.sin(x / w * 5 + phase + y / h * 3) * wood.figure + Math.sin(x / w * 13 + y / h * 9) * wood.figure * 0.35;
  // Broad soft bands first, then fine lines.
  for (const [count, thick, alpha] of [[26, h / 14, 0.1], [260, 3, 0.2], [500, 1.2, 0.16]]) {
    for (let i = 0; i < count; i++) {
      const y = rnd() * h * 1.1 - h * 0.05;
      g.strokeStyle = `rgba(${rnd() < 0.62 ? wood.dark : wood.light}, ${alpha * wood.strength * (0.4 + rnd())})`;
      g.lineWidth = thick * (0.4 + rnd());
      g.beginPath();
      for (let x = 0; x <= w; x += w / 48) g.lineTo(x, y + wave(x, y));
      g.stroke();
    }
  }
  // Pores: short dark ticks along the grain.
  for (let i = 0; i < w * h / 600; i++) {
    const x = rnd() * w, y = rnd() * h;
    g.fillStyle = `rgba(${wood.dark}, ${0.1 + rnd() * 0.22 * wood.strength})`;
    g.fillRect(x, y + wave(x, y), 2 + rnd() * 7, 1);
  }
}

export function texture(canvas: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
export function woodTexture(wood: Wood, seed: number, w = 1024, h = 512): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  grain(c.getContext('2d')!, w, h, wood, seed);
  return texture(c);
}

// Lays the grain by world size, along x, so no part stretches it.
// span: the scene size one texture covers.
export function layGrain(geo: BufferGeometry, seed: number, span = 2) {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), uv = geo.getAttribute('uv');
  const rnd = seeded(seed);
  const du = rnd(), dv = rnd();
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const u = ax > ay && ax > az ? p.getZ(i) : p.getX(i);
    const v = ay >= ax && ay >= az ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u / span + du, v / (span / 2) + dv);
  }
}
