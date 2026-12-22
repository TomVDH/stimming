// @ts-check
// All apartments share these swatches.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** @param {(o: any) => any} keep */
export function finishes(keep) {
  let seed = 23;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const size = 512;
  function swatch(draw) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, size, size);
    draw(g);
    const map = keep(new CanvasTexture(canvas));
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 4;
    return map;
  }
  function oak(g) {
    for (let i = 0; i < 1750; i++) {
      const y = random() * size, x = random() * size;
      g.strokeStyle = `rgba(71,34,12,${random() * 0.16})`;
      g.lineWidth = 0.25 + random() * 1.5;
      const length = random() * 260;
      for (const start of [x, x - size]) {
        g.beginPath();
        g.moveTo(start, y);
        g.bezierCurveTo(start + 54, y + 3, start + 110, y - 3, start + length, y);
        g.stroke();
      }
    }
  }
  function linen(g) {
    for (let i = 0; i < size; i += 2) {
      g.fillStyle = `rgba(45,34,32,${0.04 + random() * 0.13})`;
      g.fillRect(0, i, size, 1);
      g.fillRect(i, 0, 1, size);
    }
  }
  const floor = swatch(g => {
    oak(g);
    for (let i = 0; i < 12; i++) {
      const y = i * size / 12;
      g.fillStyle = `rgba(60,27,5,${random() * 0.15})`;
      g.fillRect(0, y, size, size / 12);
      g.fillStyle = '#633c2580';
      g.fillRect(0, y, size, 1.1);
      g.fillRect(random() * size, y, 1, size / 12);
    }
  });
  const rug = swatch(g => {
    g.fillStyle = '#d7a06e';
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = ['#471e19', '#d8b489', '#603e33', '#ede1c2', '#743834', '#2e2826'][i];
      g.lineWidth = 7;
      g.strokeRect(i * 7, i * 7, size - i * 14, size - i * 14);
    }
    for (let x = 76; x < size - 40; x += 72) for (let y = 76; y < size - 40; y += 72) {
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      const diamonds = /** @type {const} */ ([[24, '#723227'], [19, '#f2d9a1'], [15, '#433c35'], [8, '#aa5237'], [3, '#f8e4b8']]);
      for (const [r, colour] of diamonds) {
        g.fillStyle = colour;
        g.fillRect(-r, -r, 2 * r, 2 * r);
      }
      g.restore();
    }
    linen(g);
  });
  const tile = swatch(g => {
    g.fillStyle = '#897f73';
    g.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 32) for (let x = y % 64 ? -32 : 0; x < size; x += 64) {
      g.fillStyle = `hsl(41 22% ${88 + random() * 11}%)`;
      g.fillRect(x, y, 62, 30);
      g.fillStyle = '#fff8';
      g.fillRect(x, y, 62, 1);
    }
  });
  const plaster = swatch(g => {
    for (let i = 0; i < 50000; i++) {
      g.fillStyle = `rgba(72,61,51,${random() * 0.055})`;
      g.fillRect(random() * size, random() * size, 1.5, 1.5);
    }
  });
  const basket = swatch(g => {
    g.fillStyle = '#fff2d9';
    g.fillRect(0, 0, size, size);
    g.strokeStyle = '#7c4923';
    g.lineWidth = 4;
    for (let x = -size; x <= 2 * size; x += 32) {
      g.beginPath();
      g.moveTo(x - size, 0);
      g.lineTo(x, size);
      g.lineTo(x + size, 0);
      g.stroke();
    }
  });
  return { floor, rug, tile, plaster, basket, timber: swatch(oak), cushion: swatch(linen) };
}
