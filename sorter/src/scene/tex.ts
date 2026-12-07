// The surfaces, drawn in code: concrete, rubber, card and labels.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

// A fixed seed gives the same hub on every visit.
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// Many small light and dark flecks.
export function fleck(g: CanvasRenderingContext2D, w: number, h: number, n: number, size: number, alpha: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${alpha * rnd()})` : `rgba(255,255,255,${alpha * rnd()})`;
    const s = 1 + rnd() * size;
    g.fillRect(rnd() * w, rnd() * h, s, s);
  }
}

// One belt slat: ribbed rubber with a raised cleat.
export const rubber = () => paint(128, 64, g => {
  g.fillStyle = '#2b2c2f'; g.fillRect(0, 0, 128, 64);
  for (let x = 0; x < 128; x += 8) { g.fillStyle = '#303236'; g.fillRect(x, 0, 3, 64); }
  fleck(g, 128, 64, 500, 2, 0.12);
  g.fillStyle = '#53565c'; g.fillRect(0, 0, 128, 4);
  g.fillStyle = '#141517'; g.fillRect(0, 4, 128, 4);
});

// Kraft card with fibres and faint flutes.
export const kraft = (base: string) => paint(256, 256, g => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) { g.fillStyle = 'rgba(80,50,20,0.07)'; g.fillRect(x, 0, 5, 256); }
  fleck(g, 256, 256, 2600, 2, 0.16);
  g.strokeStyle = 'rgba(70,45,20,0.45)'; g.lineWidth = 6;
  g.strokeRect(3, 3, 250, 250);
});

// A shipping label: a big colour field and a small barcode.
export const label = (ink: string) => paint(128, 128, g => {
  g.fillStyle = ink; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#ece8dd'; g.fillRect(10, 84, 108, 34);
  g.fillStyle = '#1c1c1e';
  for (let x = 16; x < 76; x += 4 + Math.floor(rnd() * 4)) g.fillRect(x, 90, 1 + Math.floor(rnd() * 3), 22);
  g.fillRect(84, 92, 28, 5); g.fillRect(84, 102, 20, 5);
  fleck(g, 128, 128, 200, 2, 0.12);
});
