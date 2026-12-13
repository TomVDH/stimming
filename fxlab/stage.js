// The standard stage, one builder (stimming-cr34, quay stimming-nv68): a harbour quay at dusk.
// A street row, a stone quay, water, a pier, boats, a lighthouse and a crane; three card views.
// Standard materials and lights only, in linear light. Everything is procedural: no asset files.
// It takes three's namespace as an argument, so one builder serves three 0.170 and 0.186.1, WebGL and WebGPU alike.
//
//   const st = buildStage(THREE);
//   scene.add(st.group); scene.background = st.background;
//   camera.position.copy(st.eye); camera.lookAt(st.target);

import { dayAt } from '../shared/daytime.js';

// A seeded draw, so every path and every fxHash run builds the same street.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tangent-space normal map from any of the stage's canvases (Sobel over luminance).
// Linear, not sRGB: the relief is in the brick courses, the grain, the window frames.
function normalFrom(canvas, strength = 1) {
  const w = canvas.width, h = canvas.height;
  const src = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = (src[i * 4] + src[i * 4 + 1] + src[i * 4 + 2]) / 765;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d'), img = ctx.createImageData(w, h);
  const at = (x, y) => lum[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const inv = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    img.data[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
    img.data[i + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
    img.data[i + 2] = Math.round(inv * 255);
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

// Canvases are pure functions of their seed, so one build serves every call.
const CANVAS = new Map();
const once = (key, make) => { if (!CANVAS.has(key)) CANVAS.set(key, make()); return CANVAS.get(key); };
const sheet = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Broad seeded blotches: random cells, smoothed by the canvas scaler, three octaves.
function blotches(size, cells, seed) {
  const rand = rng(seed), out = sheet(size), o = out.getContext('2d');
  o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
  for (let k = 0; k < 3; k++) {
    const n = cells << k, s = sheet(n), x = s.getContext('2d'), img = x.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = Math.round(rand() * 255); img.data.set([v, v, v, 255], i * 4); }
    x.putImageData(img, 0, 0);
    o.globalAlpha = [1, 0.45, 0.25][k];
    o.drawImage(s, 0, 0, size, size);
  }
  return out;
}

// The ground canvases cover the 60 m ground plane: x and z in metres to pixels.
const GROUND = 60;
const gpx = (n, x) => ((x + GROUND / 2) / GROUND) * n;

/**
 * The wet field, 0 to 1 per pixel: puddles from blotches, biased into the gutter and the wheel ruts.
 * It returns a roughness canvas (R: water, G: roughness) and a darkening mask for the albedo.
 */
function wetField(n) {
  return once(`wet${n}`, () => {
    const b = blotches(n, 16, 97).getContext('2d').getImageData(0, 0, n, n).data;
    const coat = sheet(n), dark = sheet(n);
    const ci = coat.getContext('2d').createImageData(n, n), di = dark.getContext('2d').createImageData(n, n);
    const ruts = [0.1, 1.7, 3.2, 4.8];
    // The threshold sits at a percentile, so a share of the road is water.
    const hist = new Uint32Array(256);
    for (let i = 0; i < b.length; i += 4) hist[b[i]]++;
    let cut = 0;
    for (let acc = 0; cut < 255 && acc < 0.78 * n * n; cut++) acc += hist[cut];
    const lo = cut / 255;
    for (let py = 0; py < n; py++) {
      const z = (py / n) * GROUND - GROUND / 2;
      // Water runs to the kerb and sits in the ruts.
      let bias = Math.exp(-((z + 1.85) ** 2) / 0.08) * 0.32;
      for (const r of ruts) bias += Math.exp(-((z - r) ** 2) / 0.03) * 0.12;
      for (let px = 0; px < n; px++) {
        const i = (py * n + px) * 4, v = b[i] / 255 + bias;
        const t = Math.min(1, Math.max(0, (v - lo) / 0.04));
        const wet = t * t * (3 - 2 * t);
        // Rough damp asphalt; near-mirror water in the puddles.
        ci.data[i] = Math.round(wet * 255);
        ci.data[i + 1] = Math.round((0.8 - 0.5 * wet) * 255);
        ci.data[i + 2] = 0; ci.data[i + 3] = 255;
        const d = Math.round(255 * (1 - 0.38 * wet));
        di.data.set([d, d, d, 255], i);
      }
    }
    coat.getContext('2d').putImageData(ci, 0, 0); dark.getContext('2d').putImageData(di, 0, 0);
    return { coat, dark };
  });
}

/** The road's albedo: aggregate tone, patch repairs, sealed cracks, worn paint, wheel tracks, wet darkening. */
function roadAlbedo(n) {
  return once(`road${n}`, () => {
    const out = sheet(n), c = out.getContext('2d'), rand = rng(31), m = n / GROUND;
    c.fillStyle = '#303034'; c.fillRect(0, 0, n, n);
    // Tone drift from old and new surfacing.
    c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.5;
    c.drawImage(blotches(n, 8, 41), 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    // Aggregate: pale and dark stones.
    for (let i = 0; i < n * n / 60; i++) {
      c.fillStyle = rand() < 0.5 ? `rgba(150,148,140,${0.1 + rand() * 0.2})` : `rgba(10,10,12,${0.15 + rand() * 0.2})`;
      c.fillRect(rand() * n, rand() * n, 1, 1);
    }
    // Patch repairs: darker, fresher asphalt with a sealed seam.
    for (const [x, z, w, d] of [[-12.5, 3.2, 3.4, 1.8], [-3.2, -0.6, 2.2, 1.3], [5.5, 4.1, 4.2, 1.5], [9.2, 0.4, 1.4, 2.6]]) {
      c.fillStyle = 'rgba(22,22,25,0.55)'; c.fillRect(gpx(n, x), gpx(n, z), w * m, d * m);
      c.strokeStyle = 'rgba(8,8,9,0.8)'; c.lineWidth = 2; c.strokeRect(gpx(n, x), gpx(n, z), w * m, d * m);
    }
    // Cracks: random walks, sealed with a wider band of tar.
    for (let k = 0; k < 22; k++) {
      let x = gpx(n, -20 + rand() * 32), y = gpx(n, -1.8 + rand() * 7.6), a = rand() * Math.PI * 2;
      const pts = [[x, y]];
      for (let s = 0; s < 8 + rand() * 18; s++) { a += (rand() - 0.5) * 1.3; x += Math.cos(a) * 3.5; y += Math.sin(a) * 3.5; pts.push([x, y]); }
      for (const [w, col] of [[3, 'rgba(12,12,14,0.45)'], [1, 'rgba(0,0,0,0.85)']]) {
        c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(...pts[0]);
        for (const p of pts) c.lineTo(...p);
        c.stroke();
      }
    }
    // Wheel tracks: polished, darker bands along each lane.
    for (const z of [0.1, 1.7, 3.2, 4.8]) {
      const g = c.createLinearGradient(0, gpx(n, z - 0.3), 0, gpx(n, z + 0.3));
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, gpx(n, z - 0.3), n, 0.6 * m);
    }
    // Road paint, worn by traffic: centre dashes, a stop line and a zebra crossing.
    const paint = (x, z, w, d) => {
      c.fillStyle = 'rgb(206,204,188)'; c.fillRect(gpx(n, x), gpx(n, z), w * m, d * m);
      c.fillStyle = 'rgba(60,60,64,0.85)';
      for (let i = 0; i < w * d * 260; i++) c.fillRect(gpx(n, x + rand() * w), gpx(n, z + rand() * d), 1 + rand() * 2, 1 + rand() * 2);
    };
    for (let x = -18; x < 7; x += 3) paint(x, 1.955, 1.5, 0.09);
    paint(7.6, -1.7, 0.35, 3.6);
    for (let i = 0; i < 8; i++) paint(8.4, -1.6 + i * 0.95, 3, 0.48);
    // Wet ground reads darker.
    c.globalCompositeOperation = 'multiply';
    c.drawImage(wetField(n >> 1).dark, 0, 0, n, n);
    c.globalCompositeOperation = 'source-over';
    return out;
  });
}

/** Paving slabs: 0.6 m squares, tone per slab, dark joints, a few stains and one cracked slab. 2.4 m a tile. */
function slabs() {
  return once('slabs', () => {
    const N = 512, out = sheet(N), c = out.getContext('2d'), rand = rng(53), s = N / 4;
    c.fillStyle = '#86857e'; c.fillRect(0, 0, N, N);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
      const v = 124 + Math.round(rand() * 12);
      c.fillStyle = `rgb(${v},${v - 1},${v - 6})`; c.fillRect(k * s + 2, r * s + 2, s - 4, s - 4);
      for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${rand() * 0.12})`; c.fillRect(k * s + rand() * s, r * s + rand() * s, 1, 1); }
    }
    c.fillStyle = 'rgba(40,36,30,0.18)';
    for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(rand() * N, rand() * N, 6 + rand() * 14, 4 + rand() * 9, rand() * 3, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(30,30,30,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(s + 10, 20); c.lineTo(s + 50, 70); c.lineTo(s + 44, 120); c.stroke();
    return out;
  });
}

// A soft rectangle for contact shade: white on black, its edge blurred by the canvas shadow.
function shadeCanvas() {
  return once('shade', () => {
    const N = 128, out = sheet(N), c = out.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, N, N);
    c.shadowColor = '#fff'; c.shadowBlur = 22; c.shadowOffsetX = 1000;
    c.fillStyle = '#fff'; c.fillRect(30 - 1000, 30, N - 60, N - 60);
    return out;
  });
}

// Harbour canvases (stimming-nv68): each is seeded, tiles, and is built once.

/** Water ripples: integer-period sines, so the tile wraps; crests run mostly east-west. */
function ripples() {
  return once('ripples', () => {
    const N = 256, out = sheet(N), x = out.getContext('2d'), img = x.createImageData(N, N), rand = rng(71);
    const waves = [];
    for (let i = 0; i < 9; i++) waves.push([Math.round((rand() - 0.5) * 6), 3 + Math.round(rand() * 13), rand() * 6.283, 0.3 + rand() * 0.7]);
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      let h = 0;
      for (const [fx, fy, ph, a] of waves) h += a * Math.sin(6.283 * (fx * px + fy * py) / N + ph);
      const v = Math.round(128 + h * 22), i = (py * N + px) * 4;
      img.data.set([v, v, v, 255], i);
    }
    x.putImageData(img, 0, 0);
    return out;
  });
}

/** Granite setts: 0.2 by 0.12 m stones in offset rows, a tone per stone, dark joints. 1.2 m a tile. */
function settsCanvas() {
  return once('setts', () => {
    const N = 256, out = sheet(N), c = out.getContext('2d'), rand = rng(83), m = N / 1.2;
    c.fillStyle = '#2c2a26'; c.fillRect(0, 0, N, N);
    const sw = 0.2 * m, sh = 0.12 * m;
    for (let r = 0; r * sh < N; r++) for (let k = -1; k * sw < N; k++) {
      const x = k * sw + (r % 2 ? sw / 2 : 0), y = r * sh, v = 92 + Math.round(rand() * 40);
      c.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
      c.beginPath(); c.roundRect(x + 2, y + 2, sw - 4, sh - 4, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(x + 4, y + 3, sw - 8, 2);
    }
    return out;
  });
}

/** Quay wall ashlar: 0.48 m courses, 4.8 by 2.4 m a tile, wet and green below the tide line. */
function ashlar() {
  return once('ashlar', () => {
    const W = 512, H = 256, out = sheet(W, H), c = out.getContext('2d'), rand = rng(89), m = H / 2.4;
    c.fillStyle = '#26241f'; c.fillRect(0, 0, W, H);
    const ch = 0.48 * m;
    for (let r = 0; r < 5; r++) {
      let x = -rand() * 40;
      while (x < W) {
        const bw = (0.7 + rand() * 0.6) * m, v = 78 + Math.round(rand() * 30);
        c.fillStyle = `rgb(${v},${v - 2},${v - 8})`; c.fillRect(x + 2, r * ch + 2, bw - 4, ch - 4);
        x += bw;
      }
    }
    // The tide line: dark and green from 1 m above the water down.
    const tide = H - 1.0 * m;
    const g = c.createLinearGradient(0, tide - 12, 0, H);
    g.addColorStop(0, 'rgba(10,16,10,0)'); g.addColorStop(0.15, 'rgba(14,26,16,0.7)'); g.addColorStop(1, 'rgba(8,14,10,0.85)');
    c.fillStyle = g; c.fillRect(0, tide - 12, W, H - tide + 12);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${0.1 + rand() * 0.2})`; c.fillRect(rand() * W, tide - 4, 2 + rand() * 4, 20 + rand() * 60); }
    return out;
  });
}

/** Timber boards along the canvas height, 0.2 m wide with gaps and grain. 1.6 m a tile. */
function planks() {
  return once('planks', () => {
    const N = 256, out = sheet(N), c = out.getContext('2d'), rand = rng(97), bw = N / 8;
    c.fillStyle = '#0c0a08'; c.fillRect(0, 0, N, N);
    for (let k = 0; k < 8; k++) {
      const v = 70 + Math.round(rand() * 34);
      c.fillStyle = `rgb(${v + 14},${v},${v - 16})`; c.fillRect(k * bw + 1.5, 0, bw - 3, N);
      for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(0,0,0,${0.08 + rand() * 0.12})`; c.fillRect(k * bw + 2 + rand() * (bw - 5), 0, 1, N); }
      const joint = rand() * N; c.fillStyle = '#0c0a08'; c.fillRect(k * bw, joint, bw, 2);
    }
    return out;
  });
}

/** Corrugated sheet: vertical ribs, 0.8 m a tile, with rust streaks. */
function corrugated() {
  return once('corrugated', () => {
    const N = 128, out = sheet(N), c = out.getContext('2d'), rand = rng(101);
    for (let x = 0; x < N; x++) { const v = Math.round(110 + 40 * Math.sin((x / N) * 6.283 * 8)); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, 0, 1, N); }
    for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(110,50,20,${0.08 + rand() * 0.12})`; c.fillRect(rand() * N, rand() * N * 0.3, 2 + rand() * 5, N); }
    return out;
  });
}

/** A hull's paint: dark antifouling to 0.55 m, a white boot line, plain above. v is metres. */
function hullBands() {
  return once('hull', () => {
    const out = sheet(4, 128), c = out.getContext('2d');
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 4, 128);
    c.fillStyle = '#d8d8d8'; c.fillRect(0, 128 - 0.62 * 90, 4, 0.08 * 90);
    c.fillStyle = '#2a2a2a'; c.fillRect(0, 128 - 0.55 * 90, 4, 0.55 * 90);
    return out;
  });
}

/**
 * A facade, drawn once onto two canvases: the wall colour, and only the lit windows for emissive.
 * Brick or plaster, a window grid with frames, some windows lit warm; a shopfront row on request.
 * @param {typeof import('three')} THREE
 */
function facade(THREE, { w, h, brick, base, seed, shop = false }) {
  const rand = rng(seed);
  const px = 96; // pixels per metre horizontally; the facade stays crisp up close.
  const W = Math.min(1024, Math.round(w * px)), H = Math.min(1024, Math.round(h * px));
  const wall = document.createElement('canvas'); wall.width = W; wall.height = H;
  const glow = document.createElement('canvas'); glow.width = W; glow.height = H;
  const c = wall.getContext('2d'), e = glow.getContext('2d');
  c.fillStyle = base; c.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const mx = W / w, my = H / h; // metres to pixels, per axis
  if (brick) {
    // Running bond, two tones per course, with a little per-brick drift.
    const bh = 0.075 * my, bw = 0.225 * mx;
    for (let row = 0; row * bh < H; row++) {
      for (let col = -1; col * bw < W; col++) {
        const x = col * bw + (row % 2 ? bw / 2 : 0), y = row * bh;
        c.fillStyle = `rgba(0,0,0,${0.05 + rand() * 0.12})`;
        c.fillRect(x + 1, y + 1, bw - 2, bh - 2);
        c.fillStyle = `rgba(255,255,255,${rand() * 0.05})`;
        c.fillRect(x + 1, y + 1, bw - 2, 2);
      }
    }
  } else {
    // Plaster: broad tonal patches, and a base course at the foot.
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + rand() * 0.04})`;
      c.fillRect(rand() * W, rand() * H, (0.3 + rand()) * mx, (0.3 + rand()) * my);
    }
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, H - 0.6 * my, W, 0.6 * my);
  }
  // The window grid. The ground floor is taller; a shopfront gets wide panes and a sign band.
  const floors = Math.max(2, Math.round((h - 1.2) / 3)), cols = Math.max(2, Math.round(w / 2.4));
  const cw = w / cols, fh = (h - (shop ? 3.4 : 1.2)) / (floors - (shop ? 1 : 0));
  for (let f = 0; f < floors; f++) {
    for (let k = 0; k < cols; k++) {
      const ground = shop && f === 0;
      const ww = (ground ? cw * 0.74 : 1.1) * mx, wh = (ground ? 2.5 : 1.5) * my;
      const x = k * cw * mx + (cw * mx - ww) / 2;
      const y = H - (shop && f === 0 ? 3.1 : 1.2 + f * fh) * my - wh;
      const lit = rand() < (ground ? 0.85 : 0.32);
      // Frame and sill.
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x - 0.06 * mx, y - 0.06 * my, ww + 0.12 * mx, wh + 0.12 * my);
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(x - 0.08 * mx, y + wh + 0.06 * my, ww + 0.16 * mx, 0.09 * my);
      // Glass: dark blue-grey, or a warm room. A mullion splits the pane.
      const warm = 0.75 + rand() * 0.25;
      const room = `rgb(${Math.round(255 * warm)},${Math.round(176 * warm)},${Math.round(106 * warm)})`;
      c.fillStyle = lit ? room : '#141a26';
      c.fillRect(x, y, ww, wh);
      c.fillStyle = lit ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.5)';
      c.fillRect(x + ww / 2 - 0.025 * mx, y, 0.05 * mx, wh);
      c.fillRect(x, y + wh * 0.45, ww, 0.05 * my);
      if (!lit) { c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x, y, ww, wh * 0.3); }
      if (lit) {
        e.fillStyle = room; e.fillRect(x, y, ww, wh);
        e.fillStyle = 'rgba(0,0,0,0.35)';
        e.fillRect(x + ww / 2 - 0.025 * mx, y, 0.05 * mx, wh);
        e.fillRect(x, y + wh * 0.45, ww, 0.05 * my);
        // A curtain or a room's back wall, so the panes differ.
        if (rand() < 0.5) { e.fillStyle = 'rgba(0,0,0,0.45)'; e.fillRect(x, y, ww * (0.2 + rand() * 0.3), wh); }
      }
    }
  }
  if (shop) {
    c.fillStyle = '#1c1d22'; c.fillRect(0, H - 3.6 * my, W, 0.5 * my);
    e.fillStyle = '#2a2118'; e.fillRect(0, H - 3.6 * my, W, 0.5 * my);
  }
  const map = new THREE.CanvasTexture(wall), emissiveMap = new THREE.CanvasTexture(glow);
  for (const t of [map, emissiveMap]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
  const normalMap = new THREE.CanvasTexture(normalFrom(wall, 2));
  return { map, emissiveMap, normalMap };
}

/**
 * @param {typeof import('three')} THREE
 * @param {{ hour?: number }} [opts] The stage's hour; 18.2 is last light. The sun, lamps,
 *   windows, neon and the environment all follow shared/daytime.js's dayAt() (stimming-7vlf).
 */
export function buildStage(THREE, { hour = 18.2 } = {}) {
  const D = dayAt(hour);
  const winGlow = 0.25 + 1.35 * D.lamps;
  const winMats = [];
  const group = new THREE.Group();
  const std = (color, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const box = (w, h, d, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry; group.add(m); return m;
  };

  // The road (stimming-nv68): one albedo and one roughness map over the whole ground.
  // A fine grain normal map tiles for relief; puddles mirror the sky and the lamps.
  const wet = wetField(1024);
  const tex = (canvas, srgb, repeat = 1) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
    t.anisotropy = 8;
    return t;
  };
  const grain = once('grain', () => {
    const cv = sheet(128), g = cv.getContext('2d'), randG = rng(31);
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4200; i++) {
      const v = Math.round(180 + randG() * 75);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(Math.floor(randG() * 128), Math.floor(randG() * 128), 1, 1);
    }
    return cv;
  });
  const grainNormal = once('grainN', () => normalFrom(grain, 3));
  // The ground runs from z = -30 to the road's south edge; UVs stay world-mapped.
  const groundGeo = new THREE.PlaneGeometry(GROUND, 36);
  const gp = groundGeo.getAttribute('position'), guv = groundGeo.getAttribute('uv');
  for (let i = 0; i < gp.count; i++) guv.setXY(i, (gp.getX(i) + GROUND / 2) / GROUND, (GROUND / 2 - (-12 - gp.getY(i))) / GROUND);
  const ground = new THREE.Mesh(groundGeo, std(0xffffff, 1, {
    map: tex(roadAlbedo(2048), true), roughnessMap: tex(wet.coat, false),
    normalMap: tex(grainNormal, false, 48), normalScale: new THREE.Vector2(0.22, 0.22),
    envMapIntensity: 1.3,
  }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -12;
  group.add(ground);

  // The street runs east-west (8 m wide); the pavement rises 0.14 m on the building side.
  // Paving slabs, 0.6 m, mapped per box so a slab keeps its size.
  const slabMap = tex(slabs(), true), slabNormal = tex(once('slabsN', () => normalFrom(slabs(), 3)), false);
  const paved = (w, d) => {
    const m = slabMap.clone(), nm = slabNormal.clone();
    for (const t of [m, nm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2.4, d / 2.4); t.needsUpdate = true; }
    return std(0xffffff, 0.88, { map: m, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6) });
  };
  const kerbStone = std(0x9a9a92, 0.8);
  const slabSide = std(0x77776f, 0.9);
  box(46, 0.14, 1.85, [slabSide, slabSide, paved(46, 1.85), slabSide, slabSide, slabSide], -5, 0.07, -3.075);
  box(46, 0.16, 0.16, kerbStone, -5, 0.08, -2.07);
  box(0.12, 0.16, 2, kerbStone, -28, 0.08, -3); // the kerb's end stone

  // Contact shade: soft dark patches where things meet the ground.
  const shadeMap = tex(shadeCanvas(), false);
  const shade = (x, z, w, d, strength, y = 0.002, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({
      color: 0x000000, alphaMap: shadeMap, transparent: true, opacity: strength, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
    m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, y, z); group.add(m);
    return m;
  };
  // The facades' foot on the pavement, and the gutter under the kerb.
  shade(-5, -3.9, 46, 0.9, 0.55, 0.142);
  shade(-4.5, -1.92, 47, 0.36, 0.45);

  // Buildings: one row facing the quay. Each facade is one canvas texture;
  // the side and back walls are plain, and a parapet caps the silhouette.
  const parapet = std(0x3a3a40, 0.85);
  const buildings = [
    // [x, width, height, brick?, base colour, shopfront?]
    [-23.5, 7, 10, false, '#7d7a70', false],
    [-16, 7, 9, true, '#6e4a3a', false],
    [-8.5, 7, 12, false, '#a89a84', false],
    [-1, 7, 7.5, true, '#5c4038', false],
    [6.5, 7, 10, false, '#8f8578', true],
    [14, 7, 8.5, true, '#66504a', false],
  ];
  buildings.forEach(([x, w, h, brick, base, shop], i) => {
    const tex = facade(THREE, { w, h, brick, base, seed: 100 + i * 17, shop });
    const front = new THREE.MeshStandardMaterial({ ...tex, roughness: 0.85, normalScale: new THREE.Vector2(0.7, 0.7), emissive: new THREE.Color(0xffb36a), emissiveIntensity: winGlow });
    winMats.push(front);
    const side = std(new THREE.Color(base).multiplyScalar(0.85).getHex(), 0.9);
    // BoxGeometry's material order: +x, -x, +y, -y, +z (the street), -z.
    box(w, h, 8, [side, side, parapet, side, front, side], x, h / 2, -8);
    box(w + 0.25, 0.3, 8.25, parapet, x, h + 0.15, -8);
  });

  // The distance (stimming-w1xu): a sky dome, far ground, hills and a skyline, with haze from depth.
  // The dome is unlit and vertex-coloured: a gradient from dayAt()'s palette, warmer toward the sun's azimuth.
  const sunAz = new THREE.Vector3(-8, 0, 6).normalize();
  const domeGeo = new THREE.SphereGeometry(160, 48, 32);
  domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(domeGeo.getAttribute('position').count * 3), 3));
  const dome = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  group.add(dome);
  const pos = domeGeo.getAttribute('position');
  const dir = new THREE.Vector3(), c = new THREE.Color(), h = new THREE.Color();
  const zenith = new THREE.Color(), coolH = new THREE.Color(), warmH = new THREE.Color();
  const paintDome = (zen, mid, band) => {
    zenith.setRGB(...zen); coolH.setRGB(...mid); warmH.setRGB(...band);
    const attr = domeGeo.getAttribute('color');
    for (let i = 0; i < pos.count; i++) {
      dir.fromBufferAttribute(pos, i).normalize();
      const warm = Math.pow(Math.max(0, dir.x * sunAz.x + dir.z * sunAz.z), 3);
      h.copy(coolH).lerp(warmH, warm);
      c.copy(h).lerp(zenith, Math.pow(Math.max(0, dir.y), 0.55));
      if (dir.y < 0) c.copy(h).multiplyScalar(0.55); // below the horizon: the ground haze
      attr.setXYZ(i, c.r, c.g, c.b);
    }
    attr.needsUpdate = true;
  };
  // Far ground, out to the hills.
  const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 213), new THREE.MeshBasicMaterial({ color: 0x1a2333 }));
  far.rotation.x = -Math.PI / 2; far.position.set(0, -0.03, -93.5);
  group.add(far);
  // Hills: low domes on the horizon, unlit silhouettes the haze sits on.
  const randH = rng(77);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + randH() * 0.3;
    const dist = 110 + randH() * 35, w = 26 + randH() * 34, ht = 7 + randH() * 13;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x223049).multiplyScalar(0.85 + randH() * 0.3) }));
    hill.scale.set(w, ht, w * 0.7);
    hill.position.set(Math.cos(a) * dist, -1.5, Math.sin(a) * dist);
    group.add(hill);
  }
  // The skyline: dark blocks behind the street, only silhouettes at this distance.
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x1c2940 });
  const randS = rng(59);
  for (let i = 0; i < 12; i++) {
    const w = 6 + randS() * 6, ht = 8 + randS() * 14;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, ht, 8), skyMat);
    b.position.set(-46 + i * 8.5, ht / 2, -52 - randS() * 18);
    group.add(b);
  }
  for (let i = 0; i < 5; i++) {
    const w = 6 + randS() * 5, ht = 9 + randS() * 10;
    const b = new THREE.Mesh(new THREE.BoxGeometry(8, ht, w), skyMat);
    b.position.set(40 + randS() * 14, ht / 2, -60 + i * 9);
    group.add(b);
  }

  // Props (stimming-e6vi): parked cars, cones, a wall and tree, a steam vent, an oil-drum fire,
  // and a calibration board. All standard materials, all procedural.
  // Two parked cars at the kerb. Paint is glossier than the street; the glass is dark.
  const car = (x, z, paintColour, flip) => {
    // Clearcoat over metallic paint: the sky and the street lamps streak on the body.
    const paint = new THREE.MeshPhysicalMaterial({ color: paintColour, roughness: 0.28, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.2 });
    const glass = std(0x10141c, 0.08, { metalness: 0.4, envMapIntensity: 1.4 });
    shade(x, z, 4.9, 2.4, 0.85);
    box(4.2, 0.75, 1.75, paint, x, 0.62, z);
    box(2.2, 0.6, 1.6, glass, x - 0.25 * flip, 1.28, z);
    const tyre = std(0x0c0c0e, 0.9), hub = std(0x8a8a90, 0.3, { metalness: 0.95, envMapIntensity: 1.2 });
    for (const dx of [-1.35, 1.35]) for (const dz of [-0.85, 0.85]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), tyre);
      w.rotation.x = Math.PI / 2; w.position.set(x + dx, 0.32, z + dz); group.add(w);
      shade(x + dx, z + dz, 0.75, 0.5, 0.7);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12), hub);
      cap.rotation.x = Math.PI / 2; cap.position.set(x + dx, 0.32, z + dz); group.add(cap);
    }
  };
  car(-6, -1.15, 0x4a5a6e, 1);
  car(3.5, -1.15, 0x6e3a32, -1);
  // Cones by the corner, orange with a white band.
  for (let i = 0; i < 3; i++) {
    const x = 8.4 + i * 0.9, z = 0.6 + i * 0.35;
    box(0.36, 0.04, 0.36, std(0x1a1a1c, 0.9), x, 0.02, z);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 12), std(0xd4581e, 0.7));
    cone.position.set(x, 0.3, z); group.add(cone);
    shade(x, z, 0.75, 0.75, 0.55);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.1, 12), std(0xd8d8d0, 0.6));
    band.position.set(x, 0.36, z); group.add(band);
  }
  // The garden wall and the tree on the pavement: shadow casters for the light tests.
  box(4, 1.1, 0.4, std(0x6e4a3a, 0.9), -14, 0.69, -3.4);
  box(4.2, 0.12, 0.55, std(0x8a8a80, 0.85), -14, 1.3, -3.4);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.6, 10), std(0x3a2c20, 0.95));
  trunk.position.set(-11, 1.44, -3); group.add(trunk);
  shade(-11, -3, 3.4, 2.4, 0.4, 0.143);
  shade(-14, -3.4, 4.6, 1.1, 0.6, 0.143);
  const leaf = std(0x24301c, 0.95);
  for (const [dx, dy, dz, r] of [[0, 3.4, 0, 1.5], [0.8, 2.8, 0.3, 1.1], [-0.7, 2.9, -0.4, 1.0]]) {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), leaf);
    crown.position.set(-11 + dx, dy, -3 + dz); group.add(crown);
  }
  // The steam vent: a slatted road grate. The steam itself is a module's job, not a prop's.
  box(1.1, 0.05, 0.7, std(0x151517, 0.6, { metalness: 0.6 }), 0, 0.03, 1);
  for (let i = 0; i < 6; i++) box(1.0, 0.02, 0.045, std(0x3a3a40, 0.5, { metalness: 0.7 }), 0, 0.06, 0.75 + i * 0.1);
  // The oil-drum fire on the side pavement: a drum, a flame shape, and its own warm light.
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.95, 16, 1, true), std(0x2a2d33, 0.45, { metalness: 0.9, envMapIntensity: 1.1, side: THREE.DoubleSide }));
  drum.position.set(5, 0.51, 9.5); group.add(drum);
  shade(5, 9.5, 1.0, 1.0, 0.7, 0.032);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff8a3a, emissiveIntensity: 4, roughness: 1 }));
  flame.position.set(5, 1.19, 9.5); group.add(flame);
  const fire = new THREE.PointLight(0xff8a3a, 22, 0, 2);
  fire.position.set(5, 1.39, 9.5); group.add(fire);
  // The calibration board by the corner shop: checker, 18 % grey, and colour chips for the camera cards.
  const cal = document.createElement('canvas'); cal.width = 256; cal.height = 384;
  const cc = cal.getContext('2d');
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    cc.fillStyle = (r + k) % 2 ? '#0d0d0f' : '#e8e8e4';
    cc.fillRect(k * 32, r * 24, 32, 24);
  }
  cc.fillStyle = '#747474'; cc.fillRect(0, 192, 256, 64); // the middle grey, a flat reference
  const chips = ['#a33', '#3a3', '#33a', '#cc3', '#3cc', '#c3c', '#eee', '#111'];
  chips.forEach((col, i) => { cc.fillStyle = col; cc.fillRect((i % 4) * 64, 256 + Math.floor(i / 4) * 64, 64, 64); });
  const calMap = new THREE.CanvasTexture(cal); calMap.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshStandardMaterial({ map: calMap, roughness: 0.9 }));
  board.position.set(6.5, 1.05, -2.7); board.rotation.x = -0.12; group.add(board);
  box(1.3, 0.06, 0.5, std(0x2a2a2e, 0.8), 6.5, 0.17, -2.75);

  // Street clutter, instanced: leaves in the gutter and under the tree, bollards at the corner.
  const randC = rng(311), o3 = new THREE.Object3D(), tint = new THREE.Color();
  const leafTones = [0x5a3a1c, 0x7a5222, 0x3a2a18, 0x8a6a2a, 0x2e3018];
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.07), std(0xffffff, 0.75, { side: THREE.DoubleSide }), 320);
  for (let i = 0; i < 320; i++) {
    const kind = randC();
    let x, z, y = 0.006;
    if (kind < 0.55) { x = -20 + randC() * 30; z = -1.97 + Math.pow(randC(), 2) * 0.5; }
    else if (kind < 0.85) { const a = randC() * 6.283, r = Math.sqrt(randC()) * 2.4; x = -11 + Math.cos(a) * r; z = -3 + Math.sin(a) * r * 0.45; y = 0.144; }
    else { x = -20 + randC() * 30; z = -1.5 + randC() * 7; }
    o3.position.set(x, y + randC() * 0.004, z);
    o3.rotation.set(-Math.PI / 2 + (randC() - 0.5) * 0.5, 0, randC() * 6.283);
    o3.scale.setScalar(0.7 + randC() * 0.7);
    o3.updateMatrix(); leaves.setMatrixAt(i, o3.matrix);
    leaves.setColorAt(i, tint.setHex(leafTones[Math.floor(randC() * leafTones.length)]));
  }
  group.add(leaves);
  const spots = [[11.2, -2.35], [10.0, -2.35], [-3.4, -2.35], [-4.6, -2.35]];
  const bollards = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.9, 14), std(0x1c1d20, 0.45, { metalness: 0.8, envMapIntensity: 1.1 }), spots.length);
  const bands = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 14), std(0xd8d8d0, 0.35), spots.length);
  spots.forEach(([x, z], i) => {
    o3.rotation.set(0, 0, 0); o3.scale.setScalar(1);
    o3.position.set(x, 0.14 + 0.45, z); o3.updateMatrix(); bollards.setMatrixAt(i, o3.matrix);
    o3.position.y = 0.14 + 0.78; o3.updateMatrix(); bands.setMatrixAt(i, o3.matrix);
    shade(x, z, 0.4, 0.4, 0.55, 0.143);
  });
  group.add(bollards, bands);
  // Manhole covers and gutter grates: cast iron with a raised pattern.
  const iron = once('iron', () => {
    const cv = sheet(128), g = cv.getContext('2d');
    g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#4a4a4e'; g.lineWidth = 3;
    for (let r = 12; r < 64; r += 9) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
    for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a * 0.3927) * 64, 64 + Math.sin(a * 0.3927) * 64); g.stroke(); }
    return cv;
  });
  const ironMat = std(0xffffff, 0.5, { metalness: 0.75, map: tex(iron, true), normalMap: tex(once('ironN', () => normalFrom(iron, 4)), false), envMapIntensity: 1.1 });
  for (const [x, z] of [[-9, 3.4], [5.8, 0.7]]) {
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 28), ironMat);
    lid.position.set(x, 0.006, z); group.add(lid);
  }
  for (const x of [-7.6, 1.2, 9.4]) {
    box(0.5, 0.012, 0.3, std(0x101012, 0.6, { metalness: 0.7 }), x, 0.004, -1.86);
    for (let i = 0; i < 5; i++) box(0.46, 0.01, 0.025, std(0x3a3a40, 0.45, { metalness: 0.8 }), x, 0.012, -1.98 + i * 0.06);
  }

  // Neon over the corner shop: a cyan blade of light for the flare and glow cards.
  const neonCanvas = document.createElement('canvas'); neonCanvas.width = 256; neonCanvas.height = 96;
  const nc = neonCanvas.getContext('2d');
  nc.fillStyle = '#0a0d12'; nc.fillRect(0, 0, 256, 96);
  nc.font = 'bold 56px monospace'; nc.textAlign = 'center'; nc.textBaseline = 'middle';
  nc.shadowColor = '#46d8c8'; nc.shadowBlur = 14;
  nc.fillStyle = '#9df5ec'; nc.fillText('HOTEL', 128, 50);
  const neonMap = new THREE.CanvasTexture(neonCanvas); neonMap.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.7), new THREE.MeshStandardMaterial({ map: neonMap, emissiveMap: neonMap, emissive: new THREE.Color(0x46d8c8), emissiveIntensity: 0.4 + 1.6 * D.lamps, roughness: 0.9 }));
  sign.position.set(6.5, 4.3, -3.92); group.add(sign);
  const neon = new THREE.PointLight(0x46d8c8, 10 * D.lamps, 0, 2);
  neon.position.set(6.5, 4.2, -3.3); group.add(neon);

  // The harbour (stimming-nv68): the quay apron, its wall, the water, a pier, boats,
  // a breakwater with a lighthouse, a warehouse and a crane. The water line is at y = -1.4.
  const WATER = -1.4;
  // A tiled map and its normal map, repeated rx by ry over one face.
  const tiled = (canvas, rx, ry, extra = {}, relief = true) => {
    const m = tex(canvas, true), n = relief ? tex(once(canvas, () => normalFrom(canvas, 3)), false) : null;
    for (const t of [m, n]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
    return n ? { map: m, normalMap: n, ...extra } : { map: m, ...extra };
  };
  const plainStone = std(0x4a4740, 0.92);
  const setts = std(0xffffff, 0.82, tiled(settsCanvas(), GROUND / 1.2, 7 / 1.2, { normalScale: new THREE.Vector2(0.8, 0.8) }));
  const quayStone = std(0xffffff, 0.9, tiled(ashlar(), 200 / 4.8, 1, { normalScale: new THREE.Vector2(0.7, 0.7) }));
  const coping = std(0x9a9488, 0.85);
  box(GROUND, 0.06, 7, [plainStone, plainStone, setts, plainStone, plainStone, plainStone], 0, 0, 9.5);
  box(GROUND, 0.12, 0.16, kerbStone, 0, 0.06, 6.08);
  box(200, 2.4, 0.6, [plainStone, plainStone, plainStone, plainStone, quayStone, plainStone], 0, -1.17, 13.3);
  box(200, 0.12, 0.7, coping, 0, 0.09, 13.25);
  // Ripples tilt the reflections, so the lamps and the lighthouse streak.
  const rip = tex(once('ripplesN', () => normalFrom(ripples(), 2)), false);
  rip.wrapS = rip.wrapT = THREE.RepeatWrapping; rip.repeat.set(100, 100);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), std(0x0a171d, 0.06, { normalMap: rip, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.5 }));
  water.rotation.x = -Math.PI / 2; water.position.y = WATER;
  group.add(water);

  // The timber pier, on piles, out from the quay.
  const timber = std(0x5a4a3a, 0.85), pile = std(0x2e2620, 0.9);
  const deckBoards = std(0xffffff, 0.8, tiled(planks(), 4 / 1.6, 22 / 1.6, { normalScale: new THREE.Vector2(0.6, 0.6) }));
  box(4, 0.25, 22, [timber, timber, deckBoards, timber, timber, timber], 10, -0.125, 24.6);
  for (let z = 14.5; z < 36; z += 3) for (const x of [8.2, 11.8]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.4, 10), pile);
    m.position.set(x, -1.7, z); group.add(m);
  }

  // A hull: a plan shape with a pointed bow, extruded up from below the water line.
  const hull = (L, B, H) => {
    const s = new THREE.Shape();
    s.moveTo(-L / 2, -B / 2); s.lineTo(L / 2 - B, -B / 2);
    s.quadraticCurveTo(L / 2 - B * 0.2, -B / 2, L / 2, 0);
    s.quadraticCurveTo(L / 2 - B * 0.2, B / 2, L / 2 - B, B / 2);
    s.lineTo(-L / 2, B / 2); s.lineTo(-L / 2, -B / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 10 });
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const boat = (x, z, ry, L, B, colour, cabin) => {
    const g = new THREE.Group(); g.position.set(x, WATER - 0.5, z); g.rotation.y = ry; group.add(g);
    const body = new THREE.Mesh(hull(L, B, 1.3), std(colour, 0.45, tiled(hullBands(), 1, 1 / 1.42, {}, false))); g.add(body);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L * 0.8, 0.05, B * 0.8), std(0xffffff, 0.8, tiled(planks(), B * 0.5, L * 0.5)));
    deck.position.set(-L * 0.05, 1.32, 0); g.add(deck);
    if (cabin) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(cabin[0], cabin[1], B * 0.7), std(0xd8d4c8, 0.6));
      cab.position.set(-L * 0.15, 1.3 + cabin[1] / 2, 0); g.add(cab);
    }
    return g;
  };
  boat(-14, 15.4, 0, 9, 2.8, 0x2f4a66, [3, 1.4]);
  const sail = boat(-4, 15.4, Math.PI, 7, 2.3, 0xd8d8d0, [2, 1]);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 8, 8), std(0xb0b0a8, 0.4, { metalness: 0.6 }));
  mast.position.set(0.6, 5.3, 0); sail.add(mast);
  // The tug, along the pier; its funnel is the Smoke card's source.
  const tug = boat(14.4, 23, -Math.PI / 2, 12, 4, 0x7a2a22, [4, 2.2]);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 2.2, 16), std(0x16161a, 0.6));
  funnel.position.set(-2.6, 4.6, 0); tug.add(funnel);
  const funnelTop = new THREE.Vector3(14.4, WATER - 0.5 + 5.7, 23 - 2.6);

  // The breakwater and the lighthouse at its end: the water camera's flare source.
  const rockCanvas = once('rock', () => blotches(256, 12, 113));
  const rock = std(0x4a4a50, 0.95, { map: tex(rockCanvas, true), normalMap: tex(once('rockN', () => normalFrom(rockCanvas, 6)), false) });
  box(36, 3.2, 4, rock, -12, -0.4, 52);
  const lx = 8, lz = 52;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, 11, 24), std(0xe0dcd0, 0.7));
  tower.position.set(lx, 1.2 + 5.5, lz); group.add(tower);
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 24), std(0x1a1a1c, 0.5, { metalness: 0.7 }));
  gallery.position.set(lx, 12.3, lz); group.add(gallery);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 16), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff0d0, emissiveIntensity: 8, roughness: 1 }));
  lantern.position.set(lx, 13, lz); group.add(lantern);
  // The lighthouse lights the breakwater and streaks on the water after dark.
  const beacon = new THREE.PointLight(0xfff0d0, 0, 0, 2);
  beacon.position.set(lx, 13, lz); group.add(beacon);
  const capCone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.0, 16), std(0x7a1e1a, 0.6));
  capCone.position.set(lx, 14.1, lz); group.add(capCone);
  box(4, 1.2, 4, rock, lx, 0.6, lz);

  // The warehouse at the road's east end, and the crane over the water.
  const sheet20 = std(0x5a6a7c, 0.6, { metalness: 0.35, ...tiled(corrugated(), 25, 9 / 0.8) });
  const sheet10 = std(0x5a6a7c, 0.6, { metalness: 0.35, ...tiled(corrugated(), 12.5, 9 / 0.8) });
  const shedTop = std(0x2a2e36, 0.6);
  box(10, 9, 20, [sheet20, sheet20, shedTop, shedTop, sheet10, sheet10], 24, 4.5, -4);
  const gable = new THREE.Shape(); gable.moveTo(-5.4, 0); gable.lineTo(5.4, 0); gable.lineTo(0, 2.6); gable.lineTo(-5.4, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: 20.4, bevelEnabled: false }), std(0x2a2e36, 0.6, { metalness: 0.4 }));
  roof.position.set(24, 9, -14.2); group.add(roof);
  const steel = std(0xc9a227, 0.55, { metalness: 0.5 });
  for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) box(0.3, 3, 0.3, steel, 20 + dx, 1.5, 10 + dz);
  box(1, 19, 1, steel, 20, 12.5, 10);
  box(2.2, 2, 2.2, steel, 20, 23, 10);
  box(0.8, 0.8, 24, steel, 20, 24.4, 19);
  box(0.8, 0.8, 7, steel, 20, 24.4, 6.5);
  // Red warning lights on the jib tip and the tower top.
  const warn = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff2a1a, emissiveIntensity: 6, roughness: 1 });
  for (const [y, z] of [[25, 30.9], [24.3, 10]]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), warn);
    w.position.set(20, y, z); group.add(w);
  }
  box(2, 1.6, 1.6, std(0x3a3a3e, 0.8), 20, 23.6, 3.4);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 16, 6), std(0x222224, 0.5, { metalness: 0.8 }));
  cable.position.set(20, 16, 28); group.add(cable);
  box(0.6, 0.5, 0.6, std(0x1c1c1e, 0.6, { metalness: 0.7 }), 20, 7.8, 28);

  // Quay clutter: mooring bollards, quay lamps, crates and nets.
  const moor = std(0x1a1a1c, 0.5, { metalness: 0.6 });
  for (let x = -27; x <= 27; x += 6) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 14), moor);
    m.position.set(x, 0.28, 12.6); group.add(m);
    shade(x, 12.6, 0.8, 0.8, 0.5, 0.032);
  }
  const quayHeads = [];
  for (const x of [-12, 0, 12]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 10), std(0x151517, 0.4, { metalness: 0.85 }));
    pole.position.set(x, 2.13, 11.8); group.add(pole);
    const qh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc890, emissiveIntensity: 5, roughness: 1 }));
    qh.position.set(x, 4.3, 11.8); group.add(qh);
    const ql = new THREE.PointLight(0xffc890, 0, 0, 2);
    ql.position.set(x, 4.2, 11.8); group.add(ql);
    quayHeads.push([qh, ql]);
    shade(x, 11.8, 0.5, 0.5, 0.6, 0.032);
  }
  const crate = std(0x6a5236, 0.85);
  for (const [x, y, z, r] of [[15.5, 0.43, 8.4, 0.1], [16.5, 0.43, 8.5, -0.05], [16, 1.23, 8.45, 0.2], [17.6, 0.43, 9.6, 0.4], [-20, 0.43, 8.2, 0.15]]) {
    box(0.8, 0.8, 0.8, crate, x, y, z, r);
  }
  shade(16.5, 8.8, 3.2, 2.4, 0.6, 0.032); shade(-20, 8.2, 1.4, 1.4, 0.6, 0.032);
  const net = std(0x2a3a30, 0.95);
  for (const [x, z, r] of [[-6, 10, 0.9], [-5.1, 10.4, 0.6]]) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), net);
    n.scale.y = 0.35; n.position.set(x, 0.03, z); group.add(n);
  }
  shade(-5.6, 10.2, 2.6, 1.8, 0.55, 0.032);

  // A lamp post and its head on the pavement; the bulb is the light's visible source.
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 12), std(0x151517, 0.4, { metalness: 0.85 }));
  post.position.set(2.6, 2.3, -3.2);
  shade(2.6, -3.2, 0.5, 0.5, 0.6, 0.143);
  group.add(post);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb36a, emissiveIntensity: 6, roughness: 1 }));
  head.position.set(2.6, 4.7, -3.2);
  group.add(head);
  // The lamp: warm, and it falls off with the square of the distance. It brightens with the dark.
  const lamp = new THREE.PointLight(0xffb36a, 30 + 70 * D.lamps, 0, 2);
  lamp.position.copy(head.position);
  group.add(lamp);
  // The sky's ambient is dayAt()'s zenith palette; the sun is its key light, colour and direction.
  const sky = new THREE.HemisphereLight(new THREE.Color(...D.ambient), 0x1a1816, 1.2);
  group.add(sky);
  const dusk = new THREE.DirectionalLight(new THREE.Color(...D.light), 0.7 * D.level);
  dusk.position.set(...D.key.map(c => c * 40));
  group.add(dusk);
  // The environment: the same sky painted as an equirectangular texture, for the cars' paint
  // and the window glass. No renderer needed; the caller sets scene.environment.
  const env = document.createElement('canvas'); env.width = 256; env.height = 128;
  const ec = env.getContext('2d'), img = ec.createImageData(256, 128);
  const sunA = Math.atan2(sunAz.x, sunAz.z);
  const paintEnv = (zen, mid, band) => {
    zenith.setRGB(...zen); coolH.setRGB(...mid); warmH.setRGB(...band);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
      const el = Math.cos((y / 127) * Math.PI), az = (x / 255) * Math.PI * 2 - Math.PI;
      const warm = Math.pow(Math.max(0, Math.cos(az - sunA)), 3);
      c.copy(coolH).lerp(warmH, warm).lerp(zenith, Math.pow(Math.max(0, el), 0.55));
      if (el < 0) c.multiplyScalar(0.3);
      const i = (y * 256 + x) * 4;
      img.data[i] = Math.min(255, Math.round(255 * Math.pow(c.r, 1 / 2.2)));
      img.data[i + 1] = Math.min(255, Math.round(255 * Math.pow(c.g, 1 / 2.2)));
      img.data[i + 2] = Math.min(255, Math.round(255 * Math.pow(c.b, 1 / 2.2)));
      img.data[i + 3] = 255;
    }
    ec.putImageData(img, 0, 0);
    environment.needsUpdate = true;
  };
  const environment = new THREE.CanvasTexture(env);
  environment.mapping = THREE.EquirectangularReflectionMapping;
  environment.colorSpace = THREE.SRGBColorSpace;
  const fog = new THREE.FogExp2(0x33415c, 0.006);
  // setHour moves every light and the sky to a new hour, without rebuilding the street.
  const setHour = (next) => {
    const d = dayAt(next);
    lamp.intensity = 30 + 70 * d.lamps;
    head.material.emissiveIntensity = 0.2 + 5.8 * d.lamps;
    sky.color.setRGB(...d.ambient);
    dusk.color.setRGB(...d.light);
    dusk.intensity = 0.7 * d.level;
    dusk.position.set(...d.key.map(k => k * 40));
    neon.intensity = 10 * d.lamps;
    sign.material.emissiveIntensity = 0.4 + 1.6 * d.lamps;
    for (const m of winMats) m.emissiveIntensity = 0.25 + 1.35 * d.lamps;
    lantern.material.emissiveIntensity = 0.5 + 9.5 * d.lamps;
    beacon.intensity = 400 * d.lamps;
    for (const [qh, ql] of quayHeads) { qh.material.emissiveIntensity = 0.2 + 5.8 * d.lamps; ql.intensity = 20 + 50 * d.lamps; }
    warn.emissiveIntensity = 1 + 5 * d.lamps;
    paintDome(d.sky.zen, d.sky.mid, d.sky.band);
    paintEnv(d.sky.zen, d.sky.mid, d.sky.band);
    fog.color.setRGB(...d.sky.mid);
  };
  setHour(hour);
  return {
    group, lamp, background: new THREE.Color(0x1d2a45),
    // Depth haze: the caller sets scene.fog = st.fog; the dome and the far silhouettes sit in it.
    fog,
    environment,
    setHour,
    dome,
    // Three card cameras on the one quay (stimming-nv68); eye, target and fov default to street.
    views: {
      street: { eye: new THREE.Vector3(8.6, 1.7, 27), target: new THREE.Vector3(1, 4, -4), fov: 52 },
      water: { eye: new THREE.Vector3(3, 1.7, 10.8), target: new THREE.Vector3(8, 3.5, 52), fov: 55 },
      sky: { eye: new THREE.Vector3(9.5, 0.6, 35.4), target: new THREE.Vector3(-50, 8, 50), fov: 62 },
    },
    funnel: funnelTop,
    eye: new THREE.Vector3(8.6, 1.7, 27), target: new THREE.Vector3(1, 4, -4), fov: 52,
  };
}
