// The loaf: a tin loaf built as slices, with crust and crumb made in code.
import * as THREE from 'three';
import { css } from '../shared/stim.js';

export const SLICES = 15;
// Slice thickness, and the blade pitch.
export const T = 0.04;
export const LOAF_W = 0.27;
export const LOAF_H = 0.235;

// The cross-section: flat base, straight tin sides, a dome that spills over.
function profile(k = 1) {
  const s = new THREE.Shape();
  const w = 0.118 * k, d = 0.135 * k, y1 = 0.125 * k, h = LOAF_H * k;
  s.moveTo(-w + 0.02 * k, 0);
  s.lineTo(w - 0.02 * k, 0);
  s.quadraticCurveTo(w, 0, w, 0.02 * k);
  s.lineTo(w, y1 - 0.01 * k);
  s.bezierCurveTo(d + 0.012 * k, y1 + 0.005 * k, d + 0.004 * k, h - 0.035 * k, 0.07 * k, h - 0.006 * k);
  s.bezierCurveTo(0.03 * k, h + 0.004 * k, -0.03 * k, h + 0.004 * k, -0.07 * k, h - 0.006 * k);
  s.bezierCurveTo(-d - 0.004 * k, h - 0.035 * k, -d - 0.012 * k, y1 + 0.005 * k, -w, y1 - 0.01 * k);
  s.lineTo(-w, 0.02 * k);
  s.quadraticCurveTo(-w, 0, -w + 0.02 * k, 0);
  return s;
}

// Seeded random keeps each loaf face the same on every load.
function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// The texture frame: 0.3 units square, the base at v = 0.02.
const SPAN = 0.3;
const toPx = (n, x, y) => [(x / SPAN + 0.5) * n, n - (y / SPAN + 0.02) * n];

function tracePath(ctx, n) {
  const pts = profile().getPoints(40);
  ctx.beginPath();
  pts.forEach((p, i) => { const [x, y] = toPx(n, p.x, p.y); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.closePath();
}

// One cut face: cream crumb, air holes, a brown crust rim.
function crumbTexture(seed) {
  const n = 512, r = rng(seed);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d');
  ctx.fillStyle = css([0.58, 0.11, 62]);
  ctx.fillRect(0, 0, n, n);
  ctx.save();
  tracePath(ctx, n);
  ctx.clip();
  ctx.fillStyle = css([0.92, 0.045, 88]);
  ctx.fillRect(0, 0, n, n);
  // Soft mottling under the holes.
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = css([0.86 + r() * 0.08, 0.05, 84], 0.25);
    ctx.beginPath();
    ctx.ellipse(r() * n, r() * n, 6 + r() * 22, 4 + r() * 12, r() * 3.14, 0, 6.3);
    ctx.fill();
  }
  // Air holes: many small, a few large; each has a lit lower lip.
  for (let i = 0; i < 520; i++) {
    const big = r() < 0.08;
    const a = big ? 4 + r() * 6 : 1 + r() * 2.6, b = a * (0.45 + r() * 0.5);
    const x = r() * n, y = r() * n, rot = r() * 3.14;
    ctx.fillStyle = css([0.74 - r() * 0.1, 0.075, 72], 0.85);
    ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, 6.3); ctx.fill();
    ctx.fillStyle = css([0.97, 0.03, 90], 0.5);
    ctx.beginPath(); ctx.ellipse(x, y + b * 0.7, a * 0.8, b * 0.3, rot, 0, 6.3); ctx.fill();
  }
  // The crust rim: a baked gradient, then the dark skin.
  tracePath(ctx, n);
  ctx.lineWidth = 30; ctx.strokeStyle = css([0.8, 0.09, 75], 0.35); ctx.stroke();
  ctx.lineWidth = 16; ctx.strokeStyle = css([0.7, 0.11, 68], 0.6); ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = css([0.52, 0.12, 58]); ctx.stroke();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  // Cap UVs are shape units; this maps them into the frame.
  tex.repeat.set(1 / SPAN, 1 / SPAN);
  tex.offset.set(0.5, 0.02);
  return tex;
}

// The crust skin: baked mottling and a dust of flour. It tiles.
function crustTexture() {
  const n = 256, r = rng(77);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, n, n);
  const blot = (x, y, a, b, fill) => {
    // Each blot repeats across the edges, so the tile has no seam.
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, a, b, 0, 0, 6.3); ctx.fill();
    }
  };
  for (let i = 0; i < 220; i++) blot(r() * n, r() * n, 8 + r() * 26, 6 + r() * 16, `rgba(120, 70, 30, ${0.03 + r() * 0.05})`);
  for (let i = 0; i < 420; i++) blot(r() * n, r() * n, 0.5 + r() * 1.1, 0.5 + r() * 1.1, `rgba(255, 244, 224, ${0.05 + r() * 0.2})`);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

// Crust tone by height: a pale tin side, a dark baked top.
const PALE = new THREE.Color(), DARK = new THREE.Color();
function paint(geo, lin, capsWhite) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const caps = geo.groups[0], c = new THREE.Color();
  PALE.setRGB(...lin(0.74, 0.11, 74));
  DARK.setRGB(...lin(0.5, 0.125, 54));
  for (let i = 0; i < pos.count; i++) {
    const inCap = capsWhite && i >= caps.start && i < caps.start + caps.count;
    if (inCap) c.setRGB(1, 1, 1);
    else {
      const k = THREE.MathUtils.smoothstep(pos.getY(i), 0.09, 0.225);
      c.copy(PALE).lerp(DARK, k);
    }
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// One slab of the loaf along x, centred, the base at y = 0.
function slab(thick, k, lin, capsWhite) {
  const geo = new THREE.ExtrudeGeometry(profile(k), { depth: thick, bevelEnabled: false, curveSegments: 14 });
  paint(geo, lin, capsWhite);
  geo.rotateY(Math.PI / 2);
  geo.translate(-thick / 2, (1 - k) * LOAF_H * 0.45, 0);
  return geo;
}

/**
 * Builds the loaf as a group of slices that sit flush.
 * @param {(L: number, C: number, h: number) => number[]} lin OKLCH to linear RGB.
 * @returns {{ group: THREE.Group, slices: THREE.Object3D[] }}
 */
export function makeLoaf(lin) {
  const crust = new THREE.MeshStandardMaterial({ map: crustTexture(), vertexColors: true, roughness: 0.78 });
  const crumbs = [11, 29, 53].map(seed => new THREE.MeshStandardMaterial({ map: crumbTexture(seed), vertexColors: true, roughness: 0.95 }));
  const body = slab(T, 1, lin, true);
  // The heel ends in two smaller crust layers: a round end.
  const heelA = slab(0.014, 0.965, lin, false), heelB = slab(0.01, 0.86, lin, false);
  const group = new THREE.Group(), slices = [];
  for (let i = 0; i < SLICES; i++) {
    const slice = new THREE.Group();
    const m = new THREE.Mesh(body, [crumbs[i % 3], crust]);
    m.castShadow = m.receiveShadow = true;
    slice.add(m);
    const end = i === 0 ? -1 : i === SLICES - 1 ? 1 : 0;
    if (end) {
      const a = new THREE.Mesh(heelA, crust), b = new THREE.Mesh(heelB, crust);
      a.position.x = end * (T / 2 + 0.007);
      b.position.x = end * (T / 2 + 0.019);
      a.castShadow = b.castShadow = true;
      slice.add(a, b);
    }
    slice.userData.x0 = (i - (SLICES - 1) / 2) * T;
    slice.position.x = slice.userData.x0;
    group.add(slice);
    slices.push(slice);
  }
  return { group, slices };
}
