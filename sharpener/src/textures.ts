// Every texture is drawn here in code; no file loads.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

// A fixed seed, so each visit draws the same desk.
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, colour = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  if (colour) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Walnut: long wavy grain that tiles both ways.
export const wood = () => paint(1024, 1024, g => {
  g.fillStyle = '#5a3a24';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 520; i++) {
    const y = rnd() * 1024, k = 1 + Math.floor(rnd() * 3), amp = 2 + rnd() * 9, phase = rnd() * 6.3;
    const dark = rnd() < 0.62;
    g.strokeStyle = dark ? `rgba(34,19,9,${0.06 + rnd() * 0.22})` : `rgba(168,116,74,${0.04 + rnd() * 0.13})`;
    g.lineWidth = rnd() < 0.08 ? 5 + rnd() * 12 : 0.6 + rnd() * 2.2;
    for (const off of [-1024, 0, 1024]) {
      g.beginPath();
      for (let x = 0; x <= 1024; x += 16) {
        const v = y + off + amp * Math.sin(2 * Math.PI * k * x / 1024 + phase);
        if (x) g.lineTo(x, v); else g.moveTo(x, v);
      }
      g.stroke();
    }
  }
  // Short open pores.
  for (let i = 0; i < 7000; i++) {
    g.fillStyle = `rgba(24,13,6,${0.1 + rnd() * 0.3})`;
    g.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 9, 1);
  }
});

// Book cloth: a fine crossed weave.
export const cloth = () => paint(256, 256, g => {
  g.fillStyle = '#2c493d';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) {
    g.fillStyle = `rgba(255,255,255,${rnd() * 0.07})`;
    g.fillRect(i, 0, 1, 256);
    g.fillStyle = `rgba(0,0,0,${rnd() * 0.18})`;
    g.fillRect(0, i, 256, 1);
  }
});

// The edges of the pages.
export const pages = () => paint(64, 256, g => {
  g.fillStyle = '#d8c9a8';
  g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 4) {
    g.fillStyle = `rgba(96,72,40,${0.12 + rnd() * 0.32})`;
    g.fillRect(0, y, 64, 1 + rnd());
  }
});

// Brushed metal, as a roughness map.
export const brushed = () => paint(256, 256, g => {
  g.fillStyle = '#b8b8b8';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const v = Math.floor(120 + rnd() * 135);
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.fillRect(rnd() * 256 - 40, rnd() * 256, 30 + rnd() * 120, 1);
  }
}, false);

// A squared page with a few pencil strokes.
export const page = () => paint(768, 576, g => {
  g.fillStyle = '#d9d2c0';
  g.fillRect(0, 0, 768, 576);
  g.fillStyle = 'rgba(70,100,130,0.22)';
  for (let x = 24; x < 768; x += 32) g.fillRect(x, 0, 1.5, 576);
  for (let y = 24; y < 576; y += 32) g.fillRect(0, y, 768, 1.5);
  g.strokeStyle = 'rgba(58,56,56,0.5)';
  g.lineWidth = 3;
  g.lineCap = 'round';
  // Loose test loops, as from a hand that tries a new point.
  for (const [x, y, r] of [[150, 170, 52], [420, 360, 34]]) {
    g.beginPath();
    for (let t = 0; t < 31; t += 0.2) {
      const px = x + t * 7 + r * Math.cos(t), py = y + r * 0.6 * Math.sin(t) + (rnd() - 0.5) * 3;
      if (t) g.lineTo(px, py); else g.moveTo(px, py);
    }
    g.stroke();
  }
});
