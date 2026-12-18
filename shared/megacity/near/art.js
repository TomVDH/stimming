// @ts-check
// Megacity near kit: the pictures on the rooms' walls, and their frames.
// One texture holds forty square pictures, eight across and five down.
// The drawn ones come first; stills of the toys fill the last twelve cells.
import { CanvasTexture, DataTexture, RGBAFormat, UnsignedByteType, SRGBColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { rng } from '../models.js';

const ACROSS = 8, DOWN = 5, PX = 320;

/** The toys whose stills hang as prints. */
export const PRINTS = ['contour', 'galaxy', 'marble', 'sand', 'flock', 'turing', 'planetarium', 'dandelion', 'trails', 'oilslick', 'wires', 'eyes'];

/** The frame types, in the shader's order: the first six suit every size. */
export const FRAMES = ['Black metal, white mat', 'Oak, white mat', 'White box frame', 'Walnut moulding', 'Coloured lacquer', 'Taped poster', 'Bare canvas', 'Gilt moulding', 'Print on wooden rails', 'Tapestry on a rod'];

/** @typedef {CanvasRenderingContext2D} G */
const TAU = Math.PI * 2;
/** @param {G} g @param {string} c */
const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, 100, 100); };
/** @param {G} g @param {string} c @param {string} d An SVG path. */
const path = (g, c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); };
/** @param {G} g @param {string} c @param {number} w @param {string} d An SVG path. */
const line = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
/** @param {G} g @param {string} c @param {number} x @param {number} y @param {number} r @param {number} [ry] @param {number} [turn] */
const oval = (g, c, x, y, r, ry = r, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, turn, 0, TAU); g.fill(); };
/** @param {G} g @param {string[]} cs Top to bottom. */
const fade = (g, cs) => { const f = g.createLinearGradient(0, 0, 0, 100); cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c)); g.fillStyle = f; g.fillRect(0, 0, 100, 100); };
/** One leaf from its stalk at x, y. @param {G} g @param {string} c @param {number} x @param {number} y @param {number} len @param {number} wide @param {number} turn */
const leaf = (g, c, x, y, len, wide, turn) => { g.save(); g.translate(x, y); g.rotate(turn); path(g, c, `M0 0C${wide} ${-len * 0.3} ${wide} ${-len * 0.75} 0 ${-len}C${-wide} ${-len * 0.75} ${-wide} ${-len * 0.3} 0 0Z`); g.restore(); };

/**
 * The drawn pictures, on a field of 100 by 100.
 * The first four are cloth; the first sixteen hold up when cropped to a strip.
 * @type {[string, (g: G, r: () => number) => void][]}
 */
export const DRAWN = [
  ['Kilim diamonds', g => {
    fill(g, '#8e2f22');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const a = x * 25, b = y * 25;
      for (const [s, c] of /** @type {[number, string][]} */ ([[12.5, '#e2c48f'], [9.5, '#1f3a4d'], [6.5, '#d1843a'], [3, '#f0e2c4']])) path(g, c, `M${a} ${b - s}L${a + s} ${b}L${a} ${b + s}L${a - s} ${b}Z`);
    }
  }],
  ['Quilt triangles', (g, r) => {
    const c = ['#d9a441', '#2f5d62', '#b5483a', '#efe3cc', '#7d9c8a', '#31415e'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const a = x * 12.5, b = y * 12.5, up = (x + y) % 2;
      g.fillStyle = c[Math.floor(r() * 6)];
      g.fillRect(a, b, 12.6, 12.6);
      path(g, c[Math.floor(r() * 6)], up ? `M${a} ${b}h12.6v12.6Z` : `M${a + 12.6} ${b}v12.6h-12.6Z`);
    }
  }],
  ['Woven stripes', (g, r) => {
    const c = ['#e8dcc3', '#c8693f', '#e8dcc3', '#33555c', '#d9a860', '#e8dcc3', '#6d2f2c'];
    for (let y = 0, i = 0; y < 100; i++) {
      const h = 2 + r() * 7;
      g.fillStyle = c[i % 7];
      g.fillRect(0, y, 100, h + 0.3);
      if (i % 4 === 1) for (let x = 0; x < 100; x += 5) path(g, '#f3ead6', `M${x} ${y + h}l2.5 ${-h * 0.8}l2.5 ${h * 0.8}Z`);
      y += h;
    }
  }],
  ['Chevrons in indigo', g => {
    fill(g, '#ece4d2');
    for (let i = 0; i < 12; i++) line(g, ['#1f3557', '#3f648c', '#8fa9bd'][i % 3], 4.6, `M-10 ${i * 10 - 10}${'l10 8l10 -8'.repeat(6)}`);
  }],
  ['Two fields of colour', g => {
    fill(g, '#7c2a1c');
    g.shadowBlur = 14;
    for (const [c, y, h] of /** @type {[string, number, number][]} */ ([['#e0792f', 8, 48], ['#3a1420', 63, 29]])) {
      g.shadowColor = g.fillStyle = c;
      g.globalAlpha = 0.55;
      for (let i = 0; i < 3; i++) g.fillRect(9 + i, y + i, 82 - 2 * i, h - 2 * i);
    }
  }],
  ['Grid in primary colours', g => {
    fill(g, '#eee9dd');
    for (const [c, x, y, w, h] of /** @type {[string, number, number, number, number][]} */ ([['#c3281f', 30, 0, 70, 58], ['#1f3f8f', 0, 72, 30, 28], ['#e3b51f', 84, 80, 16, 20], ['#d8d3c6', 0, 0, 30, 26]])) { g.fillStyle = c; g.fillRect(x, y, w, h); }
    line(g, '#15130f', 3.6, 'M30 0V100M0 58H100M84 58V100M84 80H100M0 72H30M0 26H30');
  }],
  ['Mountains in mist', (g, r) => {
    fade(g, ['#e8ddc9', '#dfc9b1', '#c9d0cf']);
    ['#aebfc3', '#84a0a9', '#587c88', '#315a67', '#163a45'].forEach((c, i) => {
      const a = r() * 9, b = r() * 9, y = 34 + i * 13;
      let d = 'M0 100';
      for (let x = 0; x <= 100; x += 2) d += `L${x} ${(y + 8 * Math.sin(x * 0.07 + a) + 4 * Math.sin(x * 0.19 + b) + r()).toFixed(1)}`;
      path(g, c, `${d}L100 100Z`);
    });
  }],
  ['Scallop waves', g => {
    fill(g, '#f0e8d8');
    for (let y = 0; y < 13; y++) for (let x = 0; x < 7; x++) for (const [s, c] of /** @type {[number, string][]} */ ([[10, '#f0e8d8'], [9.2, '#1e4e6b'], [7, '#f0e8d8'], [6.2, '#1e4e6b'], [4, '#f0e8d8'], [3.2, '#c9603a']])) oval(g, c, x * 20 - (y % 2 ? 10 : 0), y * 9 + 4, s);
  }],
  ['Bent black lines', g => {
    fill(g, '#f2efe6');
    for (let i = -4; i < 30; i++) {
      let d = '';
      for (let x = -2; x <= 102; x += 2) d += `${d ? 'L' : 'M'}${x} ${(i * 4 + 9 * Math.exp(-(((x - 52) / 22) ** 2)) * Math.sin((i * 4 - 8) * 0.07)).toFixed(2)}`;
      line(g, '#121212', 2, d);
    }
  }],
  ['Thrown paint', (g, r) => {
    fill(g, '#e9e2d0');
    for (const c of ['#1c1c1c', '#b33a24', '#1c1c1c', '#2c5a78', '#d9a431', '#f7f3ea']) {
      for (let i = 0; i < 9; i++) {
        let x = r() * 100, y = r() * 100, d = `M${x} ${y}`;
        for (let k = 0; k < 3; k++) { const u = x + (r() - 0.5) * 60, v = y + (r() - 0.5) * 60; x = r() * 120 - 10; y = r() * 120 - 10; d += `Q${u} ${v} ${x} ${y}`; }
        line(g, c, 0.3 + r() * 0.8, d);
      }
      for (let i = 0; i < 60; i++) oval(g, c, r() * 100, r() * 100, 0.2 + r() ** 3 * 2);
    }
  }],
  ['Terrazzo', (g, r) => {
    fill(g, '#ebe3d6');
    for (let i = 0; i < 150; i++) {
      const x = r() * 100, y = r() * 100, s = 1 + r() * 4.5, t = r() * 6;
      let d = '';
      for (let k = 0; k < 5; k++) { const q = t + k * 1.257, m = s * (0.6 + r() * 0.6); d += `${d ? 'L' : 'M'}${x + Math.cos(q) * m} ${y + Math.sin(q) * m}`; }
      path(g, ['#c46a4a', '#2e4a4f', '#d8a657', '#8aa395', '#3b3532', '#b98f8a'][i % 6], `${d}Z`);
    }
  }],
  ['Broad ink strokes', (g, r) => {
    fill(g, '#f1ece0');
    for (const [x0, y0, x1, y1, w] of [[6, 30, 92, 18, 15], [22, 8, 34, 94, 13], [10, 76, 96, 62, 17], [72, 6, 64, 96, 9]]) {
      const down = y1 > y0 + 40;
      for (let i = 0; i < 46; i++) {
        // Each hair of the brush starts and ends at its own place.
        const k = (i / 45 - 0.5) * w, a = r() * 6, b = r() * 9;
        g.globalAlpha = 0.5 + r() * 0.5;
        line(g, '#141210', w / 34, down ? `M${x0 + k} ${y0 + a}L${x1 + k} ${y1 - b}` : `M${x0 + a} ${y0 + k}L${x1 - b} ${y1 + k}`);
      }
    }
  }],
  ['Arches', g => {
    fill(g, '#efe2cc');
    const arch = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string[]} */ c, /** @type {number} */ s) => c.forEach((k, i) => { const a = (c.length - i) * s; line(g, k, s * 0.82, `M${x - a} ${y + 60}V${y}a${a} ${a} 0 0 1 ${2 * a} 0V${y + 60}`); });
    arch(30, 48, ['#b5482f', '#d98a4a', '#e8bb7a', '#8c9a80', '#3c5552'], 5.4);
    arch(80, 66, ['#3c5552', '#8c9a80', '#d98a4a', '#b5482f'], 5);
    oval(g, '#d9a441', 76, 22, 9);
  }],
  ['City at night', (g, r) => {
    fade(g, ['#101a38', '#2c2f57', '#8a4a5c']);
    for (let k = 0; k < 2; k++) for (let x = -2; x < 100;) {
      const w = 7 + r() * 8, h = 40 + r() * 40 - k * 20;
      g.fillStyle = k ? '#0b1020' : '#1b2344';
      g.fillRect(x, 100 - h, w, h);
      g.fillStyle = '#f2c46a';
      for (let a = x + 1.4; a < x + w - 1.6; a += 2.2) for (let b = 102 - h; b < 99; b += 3) if (r() < 0.36) g.fillRect(a, b, 1.2, 1.7);
      x += w + r() * 2;
    }
  }],
  ['Birch trunks', (g, r) => {
    fade(g, ['#d7a13c', '#c9772e', '#7a3a22']);
    for (let i = 0; i < 260; i++) oval(g, ['#e3b24a', '#b8602a', '#8f3d20'][i % 3], r() * 100, r() * 75, 1 + r() * 1.8, 1);
    for (const x of [6, 21, 33, 52, 64, 83, 95]) {
      const w = 3 + r() * 4;
      g.fillStyle = '#efeade'; g.fillRect(x - w / 2, 0, w, 100);
      g.fillStyle = '#b9b2a4'; g.fillRect(x + w * 0.22, 0, w * 0.28, 100);
      g.fillStyle = '#2a2420';
      for (let y = r() * 8; y < 100; y += 5 + r() * 9) g.fillRect(x - w / 2, y, w * (0.3 + r() * 0.5), 0.8 + r());
    }
  }],
  ['Contour lines', g => {
    fill(g, '#17323b');
    for (const [x, y, p, n] of [[32, 40, 0, 13], [82, 84, 2, 7]]) for (let i = 1; i <= n; i++) {
      let d = '';
      for (let a = 0; a <= 64; a++) { const t = a / 64 * TAU, m = i * 4 * (1 + 0.2 * Math.sin(t * 2 + p) + 0.1 * Math.sin(t * 3 + p + i * 0.12)); d += `${d ? 'L' : 'M'}${(x + Math.cos(t) * m).toFixed(1)} ${(y + Math.sin(t) * m * 0.8).toFixed(1)}`; }
      line(g, i % 4 ? '#8fb3a6' : '#e6c27a', i % 4 ? 0.6 : 1, d);
    }
  }],
  ['Desert sun', g => {
    fade(g, ['#f0c9a0', '#eeb287', '#e39a70']);
    oval(g, '#c8452c', 62, 36, 17);
    path(g, '#b5613f', 'M0 62Q28 46 52 60T100 54V100H0Z');
    path(g, '#8a3f30', 'M0 76Q34 58 64 74T100 70V100H0Z');
    path(g, '#4d2430', 'M0 90Q40 78 100 88V100H0Z');
    g.lineCap = g.lineJoin = 'round';
    line(g, '#23382f', 4.4, 'M22 92V56M22 78h-8V66M22 72h8V62');
  }],
  ['Cut paper leaves', g => {
    const c = ['#1f4e8c', '#e6dcc6', '#d9772b', '#e6dcc6'], k = ['#efe6d2', '#b5322b', '#f1e7cf', '#2e6b4f'];
    for (let i = 0; i < 4; i++) {
      const x = i % 2 * 50, y = (i >> 1) * 50;
      g.fillStyle = c[i];
      g.fillRect(x, y, 50.2, 50.2);
      for (let s = 0; s < 5; s++) for (const m of [-1, 1]) oval(g, k[i], x + 25 + m * (6 + s * 0.8), y + 12 + s * 6.6, 8.4 - s * 0.7, 2.5, m * -0.6);
      line(g, k[i], 3, `M${x + 25} ${y + 8}V${y + 45}`);
    }
  }],
  ['One line face', g => {
    fill(g, '#f2e9dc');
    oval(g, '#e2a58b', 62, 44, 27);
    oval(g, '#d9b96b', 28, 74, 15);
    g.lineCap = g.lineJoin = 'round';
    line(g, '#1a1715', 1.5, 'M38 96C40 84 46 82 44 74C34 72 30 58 33 46C20 30 34 12 52 12C74 10 84 28 78 44C82 58 72 74 60 76C60 86 66 90 74 94M40 41C44 37 49 37 52 40C48 44 44 44 40 41M62 40C66 36 71 37 74 40C70 44 66 44 62 40M38 34C43 31 48 31 53 34M61 34C66 31 71 31 75 34M58 38C58 48 52 53 55 56C57 58 60 57 61 55M48 65C53 61 56 64 58 62C61 64 64 62 67 65C61 71 54 71 48 65');
  }],
  ['Pressed fern', g => {
    fill(g, '#f3eddd');
    line(g, '#33492f', 1, 'M50 94C48 70 53 40 50 8');
    for (let i = 0; i < 17; i++) { const n = 30 * Math.sin((i + 2) / 20 * Math.PI) + 3; for (const m of [-1, 1]) leaf(g, i % 2 ? '#4d6b40' : '#3c5834', 50, 84 - i * 4.5, n, 2.6, m * 1.15); }
    g.fillStyle = '#8b8371';
    g.fillRect(38, 96, 24, 0.7);
  }],
  ['Flowers in a vase', g => {
    fill(g, '#264653');
    g.fillStyle = '#b5765a';
    g.fillRect(0, 76, 100, 24);
    for (const [x, y, s, c] of /** @type {[number, number, number, string][]} */ ([[30, 34, 10, '#e76f51'], [50, 22, 11, '#f4d58d'], [70, 34, 10, '#f2b5a0'], [40, 46, 8, '#f7ede2'], [62, 48, 9, '#e9a23b']])) {
      line(g, '#7da27c', 1.1, `M50 66Q${(x + 50) / 2} 56 ${x} ${y}`);
      leaf(g, '#7da27c', (x + 50) / 2, 54, 13, 3, (x - 50) * 0.05);
      for (let k = 0; k < 8; k++) oval(g, c, x + Math.cos(k * 0.785) * s * 0.62, y + Math.sin(k * 0.785) * s * 0.62, s * 0.46, s * 0.26, k * 0.785);
      oval(g, '#5a2d1c', x, y, s * 0.24);
    }
    path(g, '#e9e1d1', 'M42 60H58C56 68 66 74 64 84C62 92 38 92 36 84C34 74 44 68 42 60Z');
    path(g, '#c9bca6', 'M54 60H58C56 68 66 74 64 84C63 88 59 90 54 90.5C60 80 56 70 54 60Z');
  }],
  ['Fruit on a table', g => {
    fade(g, ['#3a3b38', '#5f5546', '#4b3a2d']);
    path(g, '#d8cbb2', 'M0 68H100V100H0Z');
    path(g, '#b9a98c', 'M0 68H100V71H0Z');
    oval(g, '#8f826b', 52, 81, 36, 5);
    for (const [x, y, s, c, k] of /** @type {[number, number, number, string, string][]} */ ([[36, 52, 12, '#b8862c', '#e8c25a'], [56, 47, 13, '#8f2a1e', '#d8583a'], [74, 55, 10, '#5f6b2a', '#a9b558'], [14, 79, 8, '#b8641f', '#ee9d42']])) { oval(g, c, x, y, s); oval(g, k, x - s * 0.22, y - s * 0.22, s * 0.62); }
    path(g, '#2f5673', 'M18 60H86C82 76 68 80 52 80S22 76 18 60Z');
    path(g, '#5d88a3', 'M18 60H40C38 70 40 76 46 80C30 79 21 74 18 60Z');
    line(g, '#2c2118', 1.2, 'M57 35Q58 30 62 28');
  }],
  ['Circles and bars', g => {
    fill(g, '#e9dfca');
    oval(g, '#c8402b', 40, 40, 27);
    path(g, '#1f4468', 'M40 13A27 27 0 0 1 40 67Z');
    oval(g, '#e5b13a', 72, 70, 14);
    oval(g, '#e9dfca', 72, 70, 6);
    line(g, '#1b1a18', 2.4, 'M8 92L92 8');
    line(g, '#1b1a18', 1, 'M10 78H56M10 82H56M10 86H56');
    g.fillStyle = '#1b1a18';
    g.fillRect(80, 22, 9, 30);
  }],
  ['Phases of the moon', (g, r) => {
    fill(g, '#141a2b');
    for (let i = 0; i < 90; i++) oval(g, '#8d94a8', r() * 100, r() * 100, 0.15 + r() * 0.25);
    for (let i = 0; i < 9; i++) {
      // The edge of the light is half an ellipse, from new to full and back.
      const x = 22 + i % 3 * 28, y = 22 + Math.floor(i / 3) * 28, k = (i - 4) / 4, e = Math.cos(Math.PI * Math.abs(k)), s = k > 0 ? 0 : 1;
      oval(g, '#262e45', x, y, 10);
      if (Math.abs(k) < 1) path(g, '#ece3c8', `M${x} ${y - 10}A10 10 0 0 ${s} ${x} ${y + 10}A${Math.abs(e) * 10 + 0.01} 10 0 0 ${e > 0 ? s : 1 - s} ${x} ${y - 10}Z`);
    }
  }],
  ['Sailboat', g => {
    fade(g, ['#f3d9a4', '#f0b98a', '#e79a77']);
    oval(g, '#f7efd9', 78, 24, 8);
    path(g, '#5b7f95', 'M0 56L20 40L34 52L52 34L72 54L86 44L100 56V66H0Z');
    g.fillStyle = '#1f5673';
    g.fillRect(0, 64, 100, 36);
    path(g, '#f7f1e3', 'M47 20V70H24Q42 48 47 20Z');
    path(g, '#c9452e', 'M50 14Q66 44 70 70H50Z');
    path(g, '#2a1d18', 'M20 73H76Q70 83 62 83H32Q24 83 20 73Z');
    line(g, '#7fb0bd', 1.1, 'M6 88q5 -3 10 0t10 0M60 92q5 -3 10 0t10 0t10 0M30 95q5 -3 10 0t10 0M80 76q4 -2 8 0t8 0');
  }],
  ['Cat on a chair', g => {
    fill(g, '#cfa24a');
    path(g, '#2f6f68', 'M14 100V44Q14 34 24 34H76Q86 34 86 44V100Z');
    path(g, '#25574f', 'M14 84H86V100H14Z');
    path(g, '#1d1a1c', 'M32 92C26 70 34 58 40 52C34 42 34 32 36 20L44 27H56L64 20C66 32 66 42 60 52C66 58 74 70 68 92Z');
    g.lineCap = 'round';
    line(g, '#1d1a1c', 5, 'M64 89C82 90 82 72 75 70');
    for (const x of [44, 56]) { oval(g, '#d9d24f', x, 37, 3, 2.4); oval(g, '#111111', x, 37, 0.8, 2.2); }
    path(g, '#d98a80', 'M48.4 43H51.6L50 45Z');
  }],
  ['Ampersand', g => {
    fill(g, '#b7322a');
    g.fillStyle = '#f3e9d6';
    g.font = 'italic 700 100px Georgia, "Times New Roman", serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('&', 50, 54);
  }],
  ['Old portrait', g => {
    const f = g.createRadialGradient(42, 40, 4, 50, 50, 70);
    f.addColorStop(0, '#6b4e30');
    f.addColorStop(1, '#17100b');
    g.fillStyle = f;
    g.fillRect(0, 0, 100, 100);
    path(g, '#120d0c', 'M8 100C10 74 34 70 42 64H58C66 70 90 74 92 100Z');
    path(g, '#241511', 'M30 48C26 20 40 10 51 10C66 10 74 22 70 50C70 62 64 66 62 66H38C34 62 31 58 30 48Z');
    path(g, '#b98a62', 'M43 54H57V70Q50 76 43 70Z');
    oval(g, '#d9ac80', 50, 40, 13, 18);
    g.globalAlpha = 0.4;
    path(g, '#6e4126', 'M54 22C66 26 66 50 54 58C60 46 58 36 54 22Z');
    g.globalAlpha = 1;
    path(g, '#e9dfca', 'M34 70Q50 80 66 70L62 78Q50 85 38 78Z');
    for (const x of [44.5, 55.5]) { oval(g, '#2a1710', x, 38, 2, 1.2); line(g, '#4a2c1a', 0.8, `M${x - 3} 34.6q3 -1.6 6 0`); }
    line(g, '#9c5a42', 1.4, 'M46 50Q50 51.6 54 50');
    line(g, '#a87450', 0.9, 'M50 39L48.6 45.4H51');
  }],
];
/** Every picture's name, in the texture's order. */
export const PICTURES = [...DRAWN.map(p => p[0]), ...PRINTS.map(id => `Toy still: ${id}`)];
/** How many pictures the texture holds. */
export const ART_N = PICTURES.length;

/** The rooms share one texture: plain paper until it is drawn. */
export const artU = { tArt: { value: /** @type {import('three').Texture} */ (new DataTexture(new Uint8Array([190, 178, 158, 255]), 1, 1, RGBAFormat, UnsignedByteType)) } };
artU.tArt.value.needsUpdate = true;
let begun = false;
/** Draws the pictures once, then adds the stills. Without a page it does nothing. */
export function drawArt() {
  if (begun || typeof document === 'undefined') return;
  begun = true;
  const canvas = document.createElement('canvas');
  canvas.width = ACROSS * PX;
  canvas.height = DOWN * PX;
  const g = /** @type {G} */ (canvas.getContext('2d'));
  const cell = (/** @type {number} */ i, /** @type {() => void} */ draw) => {
    g.save();
    g.setTransform(PX / 100, 0, 0, PX / 100, i % ACROSS * PX, Math.floor(i / ACROSS) * PX);
    g.beginPath();
    g.rect(0, 0, 100, 100);
    g.clip();
    draw();
    g.restore();
  };
  DRAWN.forEach(([, draw], i) => cell(i, () => draw(g, rng(i * 97 + 5))));
  PRINTS.forEach((_, i) => cell(DRAWN.length + i, () => fill(g, '#3a3f4a')));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  artU.tArt.value = texture;
  // All stills go up together: one upload, not twelve.
  Promise.all(PRINTS.map((id, i) => new Promise(done => {
    const img = new Image();
    img.onload = () => { cell(DRAWN.length + i, () => g.drawImage(img, 0, 0, 100, 100)); done(0); };
    img.onerror = () => done(0);
    img.src = new URL(`../../stills/${id}.webp`, import.meta.url).href;
  }))).then(() => { texture.needsUpdate = true; });
}

/**
 * GLSL: `rmHang(p, d, art, seed, wall)` gives the back wall's colour with its pictures.
 * p: the wall point from the hang's centre, in metres; d: the view ray.
 */
export const ART_GLSL = /* glsl */`
uniform sampler2D tArt;
// One picture over a face of half size h; a long face shows a strip of it.
vec3 rmArt(float i, vec2 p, vec2 h) {
  float big = max(h.x, h.y), lod = clamp(log2(rmPx * ${(PX / 2).toFixed(1)} / big), 0.0, 5.0), e = 0.5 * exp2(lod) / ${PX}.0;
  vec2 uv = clamp(0.5 + 0.5 * p / big, e, 1.0 - e);
  return textureLod(tArt, vec2((mod(i, ${ACROSS}.0) + uv.x) / ${ACROSS}.0, 1.0 - (floor(i / ${ACROSS}.0) + 1.0 - uv.y) / ${DOWN}.0), lod).rgb;
}
// How far p lies inside a box of half size h: below 0 outside.
float rmIn(vec2 p, vec2 h) { vec2 e = h - abs(p); return min(e.x, e.y); }
float rmEdge(float e) { return smoothstep(-0.5 * rmPx, 0.5 * rmPx, e); }
vec3 rmHang(vec2 p, vec3 d, float art, float seed, vec3 wall) {
  if (art < 0.0) return wall;
  if (art > 0.9) {
    // A round mirror: a brass rim, a bevel, the dim room in the glass.
    float r = length(p);
    wall *= 1.0 - 0.4 * exp(-max(length(p + vec2(0.0, 0.02)) - 0.36, 0.0) / 0.03);
    vec3 rim = vec3(0.6, 0.42, 0.18) * (0.75 + 0.5 * smoothstep(-0.3, 0.36, p.y));
    vec3 glass = mix(vec3(0.2, 0.22, 0.25), vec3(0.42, 0.43, 0.43), smoothstep(-0.3, 0.3, p.y + 0.5 * p.x)) * (1.0 + 0.25 * step(0.315, r));
    return mix(wall, mix(rim, glass, rmEdge(0.335 - r)), rmEdge(0.36 - r));
  }
  bool row = art < 0.2, grid = !row && art < 0.36;
  vec2 h = row ? vec2(0.21, 0.32) : grid ? vec2(0.15) : art < 0.48 ? vec2(0.72, 0.48) : art < 0.58 ? vec2(0.15, 0.4) : art < 0.66 ? vec2(0.85, 0.17) : vec2(0.22, 0.2) + vec2(0.3, 0.16) * clamp((art - 0.66) / 0.24, 0.0, 1.0);
  float small = min(h.x, h.y);
  bool slim = small < 0.18;
  // A small or long picture takes no rails and no rod.
  float fk = rmPick(seed, 12.8), fr = floor(fk * (row || grid ? 6.0 : slim ? 8.0 : 10.0));
  float deep = fr < 1.5 ? 0.022 : fr < 2.5 ? 0.045 : fr < 4.5 ? 0.03 : fr < 5.5 ? 0.002 : fr < 6.5 ? 0.038 : fr < 7.5 ? 0.05 : 0.012;
  // The front stands off the wall: the ray meets it before the wall.
  vec2 v = d.xy * deep / max(-d.z, 0.05) + 1e-5, f = p - v, ai = vec2(0.0);
  if (row) ai.x = clamp(floor(f.x / 0.5 + 0.5), -1.0, 1.0);
  if (grid) ai = clamp(floor(f / 0.4 + 0.5), vec2(-1.0, 0.0), vec2(1.0));
  vec2 at = ai * (row ? 0.5 : 0.4);
  f -= at;
  p -= at;
  float pk = fract(rmKey(12.4) + ai.x * 0.31 + ai.y * 0.17), ah = rmPick(seed + ai.x * 0.37 + ai.y * 0.23, 12.0);
  // Cloth hangs on the rod; a strip takes pictures that crop well.
  float i = floor(pk * ${ART_N}.0);
  if (fr > 8.5) i = floor(pk * 4.0);
  else if (slim && !grid) { i = floor(pk * 28.0); if (i > 15.5) i += 12.0; }
  // Pictures with one subject keep a square frame, so nothing is cut off.
  if (!slim && !row && i > 15.5 && i < 27.5) h.x = min(h.x, h.y * 1.06);
  // A taped poster hangs a little askew.
  if (fr > 4.5 && fr < 5.5) { vec2 k = vec2(1.0, -1.0) * (ah - 0.5) * 0.05; f += k * f.yx; p += k * p.yx; }
  // Its shadow falls on the wall, lower than the frame.
  // Under a cord the wall stays bare, so that shadow starts lower.
  float drop = fr > 7.5 ? 0.045 : 0.0;
  wall *= 1.0 - 0.5 * exp(-length(max(abs(p + vec2(0.0, 0.4 * deep + drop)) - h + vec2(fr > 8.5 ? 0.03 : 0.0, drop), 0.0)) / (0.006 + 0.7 * deep));
  float in0 = rmIn(f, h), fw = 0.0, mat = 0.0;
  vec3 wood = vec3(0.025);
  if (fr < 0.5) { fw = 0.013; mat = 0.17; }
  else if (fr < 1.5) { fw = 0.026; mat = 0.15; wood = vec3(0.42, 0.26, 0.12); }
  else if (fr < 2.5) { fw = 0.016; mat = 0.11; wood = vec3(0.74, 0.73, 0.7); }
  else if (fr < 3.5) { fw = 0.045; wood = vec3(0.13, 0.06, 0.032); }
  else if (fr < 4.5) { fw = 0.03; mat = 0.08; wood = ah < 0.25 ? vec3(0.5, 0.05, 0.035) : ah < 0.5 ? vec3(0.04, 0.16, 0.34) : ah < 0.75 ? vec3(0.62, 0.36, 0.04) : vec3(0.05, 0.22, 0.15); }
  else if (fr < 5.5) { mat = 0.07; wood = vec3(0.7); }
  else if (fr > 6.5 && fr < 7.5) { fw = 0.07; wood = vec3(0.5, 0.32, 0.1); }
  fw = min(fw, 0.28 * small);
  mat *= small;
  // Rails of wood hold a print; a brass rod holds cloth with a fringe.
  if (fr > 7.5) {
    bool cloth = fr > 8.5;
    float top = h.y - 0.09, foot = cloth ? 0.055 - h.y : 0.012 - h.y, rail = 0.011, wide = cloth ? h.x - 0.03 : h.x - 0.006;
    vec2 q = f - vec2(0.0, (top + foot) * 0.5), hs = vec2(wide, (top - foot) * 0.5);
    // The cord runs from a nail to both ends.
    float cord = abs(f.y - mix(h.y - 0.006, top, abs(f.x) / wide));
    vec3 face = mix(wall, vec3(0.2, 0.14, 0.08), rmEdge(0.0025 - cord) * step(abs(f.x), wide)), im = rmArt(i, q, hs);
    if (cloth) {
      // The weave shows while it is wider than a pixel; soft folds cross the cloth.
      im *= (1.0 + 0.16 * (1.0 - smoothstep(0.0015, 0.005, rmPx)) * sin(f.x * 1100.0) * sin(f.y * 1100.0)) * (0.92 + 0.1 * sin(f.x * 17.0 + seed));
      float fringe = step(abs(f.x), wide) * step(-h.y, f.y) * step(f.y, foot) * mix(0.6, step(0.4, fract(f.x * 90.0)), 1.0 - smoothstep(0.003, 0.008, rmPx));
      face = mix(face, vec3(0.62, 0.54, 0.4), fringe);
    } else im = mix(vec3(0.74, 0.71, 0.64), im, rmEdge(rmIn(q, hs - 0.02)));
    face = mix(face, im, rmEdge(rmIn(q, hs)));
    float bar = rmEdge(rail - abs(f.y - top)) * rmEdge(h.x - abs(f.x));
    if (!cloth) bar = max(bar, rmEdge(rail - abs(f.y - foot)) * rmEdge(h.x - abs(f.x)));
    return mix(face, (cloth ? vec3(0.62, 0.42, 0.16) : vec3(0.36, 0.21, 0.1)) * (0.75 + 0.5 * (f.y - (q.y > 0.0 ? top : foot)) / rail), bar);
  }
  // The frame's side, where the ray passes it on its way to the wall.
  // Canvas wraps its picture round the side.
  vec2 t1 = (-h - f) / v, t2 = (h - f) / v, lo = min(t1, t2), hi = max(t1, t2);
  float ta = max(lo.x, lo.y), tb = min(min(hi.x, hi.y), 1.0);
  if (in0 < 0.0 && ta > 0.0 && ta < tb) {
    vec3 side = fr > 5.5 && fr < 6.5 ? rmArt(i, clamp(f + v * ta, -h, h), h) : wood;
    wall = mix(wall, side * (lo.x > lo.y ? 0.6 : v.y < 0.0 ? 1.1 : 0.35), rmEdge((tb - ta) * length(v)));
  }
  bool taped = fr > 4.5 && fr < 5.5;
  if (in0 < -rmPx && !taped) return wall;
  // The moulding: the light falls from above, and the corners are mitred.
  bool upright = h.x - abs(f.x) < h.y - abs(f.y);
  float run = upright ? f.y : f.x, e = clamp(in0 / max(fw, 1e-4), 0.0, 1.0), lit = upright ? 1.0 : f.y > 0.0 ? 1.16 : 0.84, grain = 1.0;
  if (fr > 0.5 && fr < 1.5) grain = 0.86 + 0.28 * rmHash(vec2(floor(in0 * 260.0), floor(run * 9.0)));
  if (fr > 2.5 && fr < 3.5) {
    // Walnut: a ridge, a hollow, a thin gilt lip.
    grain = 0.75 + 0.7 * smoothstep(0.1, 0.3, e) * (1.0 - smoothstep(0.35, 0.6, e)) + 0.3 * smoothstep(0.7, 0.8, e);
    if (e > 0.86) wood = vec3(0.5, 0.33, 0.12);
  }
  if (fr > 3.5 && fr < 4.5) grain = 0.85 + 0.9 * exp(-(e - 0.35) * (e - 0.35) * 90.0);
  if (fr > 6.5) {
    // Gilt: a rounded outer rail, a carved band, a beaded lip.
    float wave = sin(run * 75.0), leafy = abs(sin(run * 75.0 + (e - 0.5) * 4.0 * sign(wave))), fine = 1.0 - smoothstep(0.004, 0.012, rmPx);
    grain = e < 0.34 ? 0.55 + 0.85 * sin(e / 0.34 * 3.14) : e < 0.72 ? mix(0.62, 0.35 + 0.75 * leafy, fine) : e < 0.9 ? 0.8 + 0.4 * mix(0.5, 0.5 + 0.5 * cos(run * 210.0), fine) : 0.3;
    // The red ground shows where the gold is worn.
    wood = mix(wood, vec3(0.3, 0.09, 0.04), 0.5 * rmHash(floor(vec2(run, in0) * 130.0)) * step(0.3, e));
  }
  // The mat has a bevel; the frame shades its top edge.
  float in1 = in0 - fw, in2 = rmIn(f, h - fw - mat), framed = fw > 0.0 ? 1.0 : 0.0;
  vec3 im = rmArt(i, f, h - fw - mat), card = vec3(0.8, 0.79, 0.75);
  if (mat > 0.0) im = mix(card * mix(0.72, 1.0, smoothstep(0.002, 0.005, -in2)), im, rmEdge(in2));
  im *= 1.0 - framed * (0.55 * exp(-max(h.y - fw - f.y, 0.0) / (0.004 + 0.4 * deep)) + 0.2 * exp(-max(in1, 0.0) / 0.006));
  // A canvas shows its weave close up.
  if (fr > 5.5 && fr < 6.5) im *= 1.0 + 0.1 * (1.0 - smoothstep(0.001, 0.004, rmPx)) * sin(f.x * 1400.0) * sin(f.y * 1400.0);
  vec3 face = mix(wood * grain * lit, im, framed > 0.5 ? rmEdge(in1) : 1.0);
  wall = mix(wall, face, rmEdge(in0));
  if (taped) {
    // Paper tape runs over each corner and onto the wall.
    vec2 c = h - abs(f);
    float tape = rmEdge(0.011 - abs(c.x + c.y - 0.012) * 0.707) * rmEdge(0.042 - abs(c.x - c.y) * 0.707);
    wall = mix(wall, pk < 0.4 ? vec3(0.1, 0.32, 0.34) : pk < 0.7 ? vec3(0.62, 0.38, 0.06) : vec3(0.5, 0.12, 0.08), 0.85 * tape);
  }
  return wall;
}`;
