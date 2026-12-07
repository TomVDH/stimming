// Textures drawn in code: wallpaper, wood, sky, shade, knit and print.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

// A seeded generator, so the room looks the same each visit.
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

export const wallpaper = () => paint(256, 256, c => {
  const rnd = seeded(7);
  c.fillStyle = '#56624c';
  c.fillRect(0, 0, 256, 256);
  // Broad soft stripes give the wall some depth.
  c.fillStyle = '#4c5844';
  for (let x = 0; x < 256; x += 64) c.fillRect(x, 0, 28, 256);
  c.fillStyle = 'rgba(205, 180, 120, 0.2)';
  for (let x = 0; x < 256; x += 64) c.fillRect(x + 45, 0, 3, 256);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,240,210,0.06)';
    c.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
}, [16, 6]);

export const woodGrain = (base: string, seed: number) => paint(512, 256, c => {
  const rnd = seeded(seed);
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 150; i++) {
    const y = rnd() * 256, sway = 2 + rnd() * 7, phase = rnd() * 6;
    c.strokeStyle = rnd() < 0.65 ? `rgba(30,12,4,${0.1 + rnd() * 0.25})` : `rgba(255,200,140,${0.05 + rnd() * 0.1})`;
    c.lineWidth = 0.6 + rnd() * 2.5;
    c.beginPath();
    for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x / 90 + phase) * sway);
    c.stroke();
  }
});

// A dusk sky over dark roofs.
export const dusk = () => paint(256, 320, c => {
  const sky = c.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#1c2748');
  sky.addColorStop(0.55, '#4a5580');
  sky.addColorStop(0.75, '#b5766a');
  sky.addColorStop(0.86, '#d99a62');
  c.fillStyle = sky;
  c.fillRect(0, 0, 256, 320);
  const rnd = seeded(23);
  c.fillStyle = '#15131c';
  for (let x = 0; x < 256;) {
    const w = 30 + rnd() * 40, top = 232 + rnd() * 40;
    c.beginPath();
    c.moveTo(x, 320);
    c.lineTo(x, top);
    c.lineTo(x + w / 2, top - 8 - rnd() * 18);
    c.lineTo(x + w, top);
    c.lineTo(x + w, 320);
    c.fill();
    x += w;
  }
});

// Linen lit from inside: bright low, dim at the top.
export const shadeCloth = () => paint(128, 128, c => {
  const g = c.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#b86c34');
  g.addColorStop(0.65, '#f4b468');
  g.addColorStop(1, '#ffd698');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const rnd = seeded(5);
  c.fillStyle = 'rgba(90,40,10,0.12)';
  for (let i = 0; i < 90; i++) c.fillRect(rnd() * 128, 0, 1, 128);
});

// Rows of knit stitches for the sleeve.
export const knit = () => paint(64, 64, c => {
  c.fillStyle = '#7c7c7c';
  c.fillRect(0, 0, 64, 64);
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.strokeStyle = '#e6e6e6';
  for (let x = 0; x < 64; x += 16) for (let y = -16; y < 64; y += 10) {
    c.beginPath();
    c.moveTo(x + 3, y);
    c.lineTo(x + 7, y + 9);
    c.moveTo(x + 13, y);
    c.lineTo(x + 9, y + 9);
    c.stroke();
  }
}, [14, 24]);

// A small print of hills under a low sun.
export const print = () => paint(192, 240, c => {
  c.fillStyle = '#d8c7a4';
  c.fillRect(0, 0, 192, 240);
  c.fillStyle = '#b4553a';
  c.beginPath();
  c.arc(124, 82, 30, 0, Math.PI * 2);
  c.fill();
  for (const [colour, top] of [['#7d8a6a', 130], ['#51654f', 160], ['#2f4038', 192]] as const) {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(0, 240);
    c.lineTo(0, top);
    c.bezierCurveTo(50, top - 42, 110, top + 30, 192, top - 22);
    c.lineTo(192, 240);
    c.fill();
  }
});
