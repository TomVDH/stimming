// The paper bag: a kraft bread bag on its side, with gussets and creases.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// M: the fineness of the paper. Rings along the bag, and points round each ring.
const M = 3, R = 14 * M + 1, P = 18 * M;
const X0 = -0.43, X1 = 0.5, NECK = 0.31;
const HZ = 0.178, HH = 0.275;

// Seeded random keeps the creases the same on every load.
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const tri = (v: number) => 1 - Math.abs(2 * (v - Math.floor(v)) - 1);
const fract = (v: number) => v - Math.floor(v);
// One fixed random value per lattice point. wrap > 0 makes the lattice repeat.
const hash = (i: number, j: number, seed: number, wrap: number) => {
  if (wrap) { i = ((i % wrap) + wrap) % wrap; j = ((j % wrap) + wrap) % wrap; }
  return fract(Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453);
};
// Smooth noise with sharp ridges: 1 on a crease line, less beside it.
function ridge(x: number, y: number, seed: number, wrap = 0) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(i, j, seed, wrap), b = hash(i + 1, j, seed, wrap), c = hash(i, j + 1, seed, wrap), d = hash(i + 1, j + 1, seed, wrap);
  return 1 - Math.abs(2 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) - 1);
}
// Crumpled paper: three sizes of crease, about zero in the mean.
const crumple = (x: number, u: number, seed: number) => ridge(x * 8, u * 7, seed) * 0.55 + ridge(x * 19, u * 17, seed + 3) * 0.3 + ridge(x * 43, u * 39, seed + 7) * 0.15 - 0.68;

// Fine creases, smaller than the mesh can hold: a normal map that repeats.
function creaseTexture() {
  const n = 256, h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    h[y * n + x] = ridge(u * 6, v * 6, 11, 6) * 0.5 + ridge(u * 14, v * 14, 12, 14) * 0.32 + ridge(u * 30, v * 30, 13, 30) * 0.18;
  }
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d')!, img = ctx.createImageData(n, n);
  const at = (x: number, y: number) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 5, dy = (at(x, y + 1) - at(x, y - 1)) * 5;
    const l = Math.hypot(dx, dy, 1), o = (y * n + x) * 4;
    img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

// Kraft fibres: long pale and dark strokes along the bag.
function paperTexture() {
  const n = 256, r = rng(31);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = r() < 0.5 ? `rgba(90, 60, 30, ${0.03 + r() * 0.07})` : `rgba(255, 250, 235, ${0.04 + r() * 0.08})`;
    ctx.lineWidth = 0.5 + r();
    const x = r() * n, y = r() * n, l = 8 + r() * 40;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + (r() - 0.5) * 4); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Builds the bag. shape(k, lead, len) folds the mouth shut as k goes from 0 to 1.
 * lead is the bag-local x of the loaf's front end; len is the loaf's length.
 * An empty bag takes lead = Infinity.
 * @param {(L: number, C: number, h: number) => THREE.Color} col OKLCH to a linear colour.
 */
export function makeBag(col: (L: number, C: number, h: number) => THREE.Color) {
  const geo = new THREE.BufferGeometry();
  const count = R * P + 1;
  const pos = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const idx: number[] = [];
  for (let r = 0; r < R - 1; r++) for (let k = 0; k < P; k++) {
    const a = r * P + k, b = r * P + (k + 1) % P;
    idx.push(a, b, b + P, a, b + P, a + P);
  }
  // The flat bottom of the bag: a fan to one centre point.
  for (let k = 0; k < P; k++) idx.push(R * P, (k + 1) % P, k);
  geo.setIndex(idx);

  const sstep = THREE.MathUtils.smoothstep;
  function shape(k: number, lead = Infinity, len = 0.67) {
    const inBag = Number.isFinite(lead);
    // The crinkle near the loaf's front changes as the loaf moves.
    const roll = inBag ? Math.abs(Math.floor(lead * 45)) + 20 : 0;
    for (let r = 0; r < R; r++) {
      const s = r / (R - 1), x = X0 + (X1 - X0) * s;
      // taut: 1 where the loaf fills the bag, 0 where the bag is empty.
      const taut = inBag ? sstep(x, lead - 0.15, lead - 0.03) * (1 - sstep(x, lead + len - 0.02, lead + len + 0.05)) : 0;
      // bump: the paper rides up over the loaf's front end.
      const bump = inBag ? Math.exp(-(((x - lead + 0.04) / 0.07) ** 2)) : 0;
      // The fold starts at the neck and is full at the mouth.
      const m = THREE.MathUtils.clamp((x - NECK) / (X1 - NECK), 0, 1), fold = k * m;
      // An empty length hangs low; a full length stands at full height and bulges.
      const hz = HZ * (1 - 0.66 * fold) * (0.95 + 0.07 * taut), h = (HH * (0.84 + 0.2 * taut) + 0.02 * bump) * (1 - 0.56 * fold);
      // The gussets fold in deeper as the mouth shuts.
      // The loaf pushes the gussets out flat.
      const gus = (0.03 + 0.012 * tri(s * 3)) * (1 - 0.8 * taut) + 0.05 * fold;
      // The paper sags between its edges, more toward the open mouth.
      const sag = (0.012 + 0.02 * s + 0.03 * (1 - taut)) * (1 - fold) * (1 - 0.8 * taut);
      for (let p = 0; p < P; p++) {
        const i = r * P + p;
        let y: number, z: number;
        // fade: the crumple dies out where the paper meets the flat base.
        let fade = 1;
        if (p < 5 * M) {
          // The base, from the front edge to the back edge.
          z = hz * (1 - p / (2.5 * M)); y = 0.002;
        } else if (p < 9 * M) {
          // The back gusset: a V fold up the side.
          const t = (p - 5 * M) / (4 * M);
          z = -hz * (1 - 0.1 * t) + gus * tri(t); y = h * t; fade = Math.min(1, t * 4);
        } else if (p < 14 * M) {
          // The top: creased across, sagging in the middle.
          const t = (p - 9 * M) / (5 * M), zz = -1 + 2 * t;
          z = hz * 0.9 * zz;
          y = h - sag * (1 - zz * zz) - 0.012 * tri(x * 5.5 + zz * 0.9) * (1 - 0.5 * fold) + 0.008 * tri(x * 2.3 - zz * 1.7);
        } else {
          // The front gusset.
          const t = (p - 14 * M) / (4 * M);
          z = hz * (0.9 + 0.1 * t) - gus * tri(t); y = h * (1 - t); fade = Math.min(1, (1 - t) * 4);
        }
        const free = p >= 5 * M, u = p / P;
        // Slack paper crumples deep; tight paper is smoother. The loaf's front stirs it.
        let n = crumple(x, u, 0);
        if (bump > 0.02) n += (crumple(x, u, roll) - n) * Math.min(1, bump * 1.6);
        const j = free ? n * 0.02 * (1.25 - 0.7 * taut) * (1 + 1.4 * bump) * fade : 0;
        // The cut edge of the mouth is pinked: a small zigzag.
        const zig = r === R - 1 ? (Math.floor(p / M) % 2 ? 0.012 : -0.004) * tri(p / M) : 0;
        pos[i * 3] = x + zig + (free ? crumple(x, u, 5) * 0.008 * fade : 0);
        pos[i * 3 + 1] = Math.max(0.002, y + j);
        pos[i * 3 + 2] = z + (p >= 5 * M && p < 9 * M || p >= 14 * M ? j : 0);
        uv[i * 2] = s * 2; uv[i * 2 + 1] = p / P;
      }
    }
    pos.set([X0 - 0.004, HH * 0.5, 0], R * P * 3);
    uv.set([0, 0.5], R * P * 2);
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  shape(0);
  geo.attributes.uv.needsUpdate = true;

  const map = paperTexture(), normalMap = creaseTexture(), normalScale = new THREE.Vector2(0.7, 0.7);
  // Kraft paper outside; the inside is in shade.
  const paper = new THREE.MeshStandardMaterial({ color: col(0.79, 0.085, 74), map, roughness: 0.95, side: THREE.BackSide, normalMap, normalScale });
  const inside = new THREE.MeshStandardMaterial({ color: col(0.45, 0.06, 68), map, roughness: 1, side: THREE.FrontSide, normalMap, normalScale });
  const group = new THREE.Group();
  const outer = new THREE.Mesh(geo, paper), inner = new THREE.Mesh(geo, inside);
  outer.castShadow = outer.receiveShadow = inner.receiveShadow = true;
  group.add(outer, inner);
  // The clip: a small plastic tab on the folded mouth.
  const clip = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.075, 0.085, 2, 0.006), new THREE.MeshStandardMaterial({ color: col(0.62, 0.13, 245), roughness: 0.35 }));
  clip.position.set(0.485, 0.075, 0);
  clip.castShadow = true;
  group.add(clip);
  // see(k): the paper turns see-through, 0 solid to 1 nearly clear. glow(k): the paper lights from within.
  function see(k: number) {
    for (const mat of [paper, inside]) {
      const on = k > 0.001;
      if (mat.transparent !== on) { mat.transparent = on; mat.depthWrite = !on; mat.needsUpdate = true; }
      mat.opacity = 1 - 0.78 * k;
    }
  }
  // Both faces glow, so the light shows from either side of the paper.
  for (const mat of [paper, inside]) { mat.emissive = col(0.85, 0.14, 68); mat.emissiveIntensity = 0; }
  function glow(k: number) { paper.emissiveIntensity = inside.emissiveIntensity = 0.75 * k; }
  // ink(k): the paper goes black, 0 kraft to 1 a silhouette.
  const base = [paper.color.clone(), inside.color.clone()], black = new THREE.Color(0.012, 0.01, 0.01);
  function ink(k: number) { paper.color.copy(base[0]).lerp(black, k); inside.color.copy(base[1]).lerp(black, k); paper.roughness = k ? 1 : 0.95; }
  return { group, clip, shape, see, glow, ink };
}
