// Painted height fields turned into normal maps, with no image file.
import { CanvasTexture, NoColorSpace, RepeatWrapping } from 'three';

// Grey is height; strength sets how steep the slopes read.
export function normals(w: number, h: number, strength: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  draw(g);
  const src = g.getImageData(0, 0, w, h).data;
  const out = g.createImageData(w, h);
  const at = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength;
    const len = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    out.data[i] = (nx / len * 0.5 + 0.5) * 255;
    out.data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
    out.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
    out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// Round ribs across the sheet.
export const ribs = (count: number) => normals(256, 16, 3.5, g => {
  for (let x = 0; x < 256; x++) {
    const v = Math.round(128 + 110 * Math.sin((x / 256) * count * Math.PI * 2));
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 16);
  }
});
