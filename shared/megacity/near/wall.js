// @ts-check
// Megacity near kit: the side wall of the block.
// One painted canvas carries stucco, stains, windows and a stripped patch.
// Sills, balconies, a downpipe and vents stand off it as real boxes.
import { CanvasTexture, SRGBColorSpace, Mesh, Group, PlaneGeometry, BoxGeometry, CylinderGeometry, MeshStandardMaterial, Color } from 'three';

/** The hero block's roof height and depth, in metres. */
export const ROOF = 10.6, DEEP = 13;
const FLOOR = 2.65, FLOORS = 4;
// Window columns: metres back from the front corner, and the width.
const COLS = [{ at: 2.3, w: 1.5, door: false }, { at: 6.0, w: 1.9, door: true }, { at: 10.2, w: 1.5, door: false }];
// Lit windows, as floor and column: warm, cold (a screen), warm.
const LIT = { '2,0': 'warm', '1,1': 'cold', '3,2': 'warm' };
const PPM = 80;

// A small seeded generator keeps the wall the same on each load.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A wall's plan: the hero's own by default; a neighbour gives its floors, depth and seed.
function plan({ floors = FLOORS, deep = DEEP, seed = 7041, patch = true } = {}) {
  const hero = floors === FLOORS && deep === DEEP && seed === 7041;
  const r = rng(seed + 11);
  // A neighbour's windows: one column to each 4.3 m, a door column in the middle.
  const n = Math.max(2, Math.round(deep / 4.3));
  const cols = hero ? COLS : Array.from({ length: n }, (_, k) => ({ at: (k + 0.5) * deep / n + (r() - 0.5) * 0.5, w: k === Math.floor(n / 2) ? 1.9 : 1.5, door: k === Math.floor(n / 2) }));
  const lit = hero ? LIT : {};
  if (!hero) for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const v = r(); if (v < 0.24) lit[`${f},${k}`] = v < 0.05 ? 'cold' : 'warm'; }
  return { floors, deep, roof: floors * FLOOR, seed, patch, cols, lit };
}
function openings(c) {
  const list = [];
  for (let f = 0; f < c.floors; f++) c.cols.forEach((col, k) => {
    const y0 = f * FLOOR + (col.door ? 0.12 : 0.95), y1 = f * FLOOR + 2.25;
    list.push({ f, k, at: col.at, w: col.w, y0, y1, door: col.door, lit: c.lit[`${f},${k}`] || '' });
  });
  return list;
}

// flip: the wall faces +x, so its front corner is the canvas's left edge.
function paint(c, flip) {
  const DEEP = c.deep, ROOF = c.roof, FLOORS = c.floors;
  const W = Math.round(DEEP * PPM), H = Math.round(ROOF * PPM);
  const cv = document.createElement('canvas'), em = document.createElement('canvas');
  cv.width = em.width = W; cv.height = em.height = H;
  const g = cv.getContext('2d'), e = em.getContext('2d'), r = rng(c.seed);
  // The front corner is the canvas's right edge; the roof is its top.
  const X = back => (flip ? back : DEEP - back) * PPM, Y = y => (ROOF - y) * PPM;
  g.fillStyle = '#5b5f57';
  g.fillRect(0, 0, W, H);
  e.fillStyle = '#000';
  e.fillRect(0, 0, W, H);
  // Stucco: wide tone shifts, then a fine speckle.
  for (let i = 0; i < 40; i++) {
    const x = r() * W, y = r() * H, rad = 60 + r() * 220, k = g.createRadialGradient(x, y, 0, x, y, rad);
    k.addColorStop(0, r() < 0.6 ? 'rgba(20,24,18,0.10)' : 'rgba(150,150,130,0.06)');
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,240,0.05)';
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // A streak: water has run down the wall from here.
  const streak = (x, y, len, w, a) => {
    const k = g.createLinearGradient(0, y, 0, y + len);
    k.addColorStop(0, `rgba(18,22,16,${a})`);
    k.addColorStop(1, 'rgba(18,22,16,0)');
    g.fillStyle = k;
    g.fillRect(x - w / 2, y, w, len);
  };
  for (let i = 0; i < 110; i++) streak(r() * W, 0, (0.3 + r() * r() * 3.2) * PPM, 2 + r() * 9, 0.18 + r() * 0.3);
  // Joints at each floor, and two that run down the wall.
  g.fillStyle = 'rgba(0,0,0,0.4)';
  for (let f = 1; f < FLOORS; f++) g.fillRect(0, Y(f * FLOOR) - 1, W, 3);
  for (let b = 4.2; b < DEEP - 2; b += 4.1) g.fillRect(X(b) - 1, 0, 3, H);
  // Near the scaffold the stucco is off: building paper and wood straps.
  const pa = X(1.9), pb = X(0.25), px0 = Math.min(pa, pb), px1 = Math.max(pa, pb), py0 = Y(Math.min(ROOF - 2.9, 7.7)), py1 = Y(2.9);
  if (c.patch) {
  g.fillStyle = '#15161a';
  g.fillRect(px0, py0, px1 - px0, py1 - py0);
  g.fillStyle = 'rgba(70,74,84,0.5)';
  for (let y = py0 + 30; y < py1; y += 0.45 * PPM) g.fillRect(px0, y, px1 - px0, 2);
  g.fillStyle = 'rgba(186,160,112,0.55)';
  for (let x = px0 + 14; x < px1; x += 0.4 * PPM) g.fillRect(x, py0, 4, py1 - py0);
  // Broken stucco leaves a ragged edge round the patch.
  g.fillStyle = '#5b5f57';
  for (let i = 0; i < 150; i++) {
    const t = r(), side = Math.floor(r() * 4);
    const x = side < 2 ? px0 + t * (px1 - px0) : side === 2 ? px0 : px1;
    const y = side < 2 ? (side ? py0 : py1) : py0 + t * (py1 - py0);
    g.beginPath();
    g.arc(x, y, 3 + r() * 11, 0, 7);
    g.fill();
  }
  }
  for (const o of openings(c)) {
    const xa = X(o.at + o.w / 2), xb = X(o.at - o.w / 2), x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), y0 = Y(o.y1), y1 = Y(o.y0);
    // Leaks start at the lower corners of each opening.
    if (!o.door) for (const x of [x0 + 3, x1 - 3]) streak(x, y1, (0.6 + r() * 1.6) * PPM, 5 + r() * 8, 0.3 + r() * 0.25);
    g.fillStyle = '#8f928e';
    g.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
    const glass = g.createLinearGradient(0, y0, 0, y1);
    if (o.lit) {
      glass.addColorStop(0, o.lit === 'warm' ? '#e0aa5c' : '#6f93b8');
      glass.addColorStop(1, o.lit === 'warm' ? '#9c6a30' : '#34506e');
    } else {
      glass.addColorStop(0, '#1c2530');
      glass.addColorStop(1, '#0a0d12');
    }
    for (const c of [g, e]) {
      c.fillStyle = c === g || o.lit ? glass : '#000';
      c.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    if (o.lit) for (const c of [g, e]) {
      // Curtains: soft folds, drawn a little apart.
      c.fillStyle = 'rgba(60,30,8,0.3)';
      for (let x = x0; x < x1; x += 7) c.fillRect(x, y0, 3, y1 - y0);
      c.fillStyle = 'rgba(10,6,2,0.75)';
      c.fillRect(x0 + (x1 - x0) * 0.55, y0, (x1 - x0) * 0.1, y1 - y0);
    }
    g.fillStyle = '#8f928e';
    g.fillRect((x0 + x1) / 2 - 2, y0, 4, y1 - y0);
  }
  return [cv, em];
}

/**
 * A side wall. With no options it is the hero block's own wall, facing -x.
 * @param {number} wallX The wall's x.
 * @param {number} frontZ The z of the block's front corner.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {number} aniso The texture's anisotropy.
 * @param {{ floors?: number, deep?: number, seed?: number, patch?: boolean, face?: number }} [opts] face: -1 looks to -x, 1 to +x.
 */
export function sideWall(wallX, frontZ, keep, aniso, opts = {}) {
  const group = new Group(), c = plan(opts), face = opts.face === 1 ? 1 : -1;
  const DEEP = c.deep, ROOF = c.roof, FLOORS = c.floors;
  const [cv, em] = paint(c, face === 1);
  const map = keep(new CanvasTexture(cv)), glow = keep(new CanvasTexture(em));
  map.colorSpace = glow.colorSpace = SRGBColorSpace;
  // The camera sees this wall at a low angle.
  map.anisotropy = glow.anisotropy = aniso;
  const wall = new Mesh(keep(new PlaneGeometry(DEEP, ROOF)), keep(new MeshStandardMaterial({ map, emissiveMap: glow, emissive: new Color(1, 1, 1), emissiveIntensity: 0.55, roughness: 0.93 })));
  wall.rotation.y = face * Math.PI / 2;
  wall.position.set(wallX + face * 0.012, ROOF / 2, frontZ - DEEP / 2);
  group.add(wall);

  const trim = keep(new MeshStandardMaterial({ color: 0x3c3f3d, roughness: 0.6, metalness: 0.5 }));
  const slabMat = keep(new MeshStandardMaterial({ color: 0x2f312e, roughness: 0.9 }));
  const pane = keep(new MeshStandardMaterial({ color: 0x1a2a26, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.4 }));
  const box = (w, h, d, mat, x, y, z) => {
    const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const Z = back => frontZ - back;
  for (const o of openings(c)) {
    if (!o.door) box(0.1, 0.05, o.w + 0.2, trim, wallX + face * (0.05), o.y0 - 0.06, Z(o.at));
    // A balcony hangs at each door above the ground floor.
    if (o.door && o.f > 0) {
      const y = o.f * FLOOR, w = 2.7, out = 1.15;
      box(out, 0.14, w, slabMat, wallX + face * (out / 2), y, Z(o.at));
      box(0.02, 0.95, w, pane, wallX + face * (out - 0.02), y + 0.58, Z(o.at));
      for (const s of [-1, 1]) box(out, 0.95, 0.02, pane, wallX + face * (out / 2), y + 0.58, Z(o.at) + s * w / 2);
      box(0.05, 0.04, w + 0.04, trim, wallX + face * (out - 0.02), y + 1.07, Z(o.at));
      for (const s of [-1, 1]) box(out, 0.04, 0.05, trim, wallX + face * (out / 2), y + 1.07, Z(o.at) + s * w / 2);
    }
  }
  // A downpipe runs from a roof scupper to the ground.
  const pipe = new Mesh(keep(new CylinderGeometry(0.05, 0.05, ROOF - 0.3, 8)), trim);
  pipe.position.set(wallX + face * (0.09), (ROOF - 0.3) / 2, Z(8.3) + 0.25);
  group.add(pipe);
  box(0.22, 0.28, 0.3, trim, wallX + face * (0.11), ROOF - 0.3, Z(8.3) + 0.25);
  // One vent hood for each flat on this wall.
  for (let f = 0; f < FLOORS; f++) box(0.14, 0.2, 0.26, trim, wallX + face * (0.07), f * FLOOR + 2.3, Z(3.9));
  return group;
}
