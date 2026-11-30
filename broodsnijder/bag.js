// The paper bag: a kraft bread bag on its side, with gussets and creases.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Rings along the bag, and points round each ring.
const R = 15, P = 18;
const X0 = -0.43, X1 = 0.5, NECK = 0.31;
const HZ = 0.178, HH = 0.275;

// Seeded random keeps the creases the same on every load.
function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const tri = v => 1 - Math.abs(2 * (v - Math.floor(v)) - 1);

// Kraft fibres: long pale and dark strokes along the bag.
function paperTexture() {
  const n = 256, r = rng(31);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d');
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
 * Builds the bag. shape(k) folds the mouth shut as k goes from 0 to 1.
 * @param {(L: number, C: number, h: number) => THREE.Color} col OKLCH to a linear colour.
 */
export function makeBag(col) {
  const geo = new THREE.BufferGeometry();
  const count = R * P + 1;
  const pos = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const idx = [];
  for (let r = 0; r < R - 1; r++) for (let k = 0; k < P; k++) {
    const a = r * P + k, b = r * P + (k + 1) % P;
    idx.push(a, b, b + P, a, b + P, a + P);
  }
  // The flat bottom of the bag: a fan to one centre point.
  for (let k = 0; k < P; k++) idx.push(R * P, (k + 1) % P, k);
  geo.setIndex(idx);
  // Each point keeps its own small crumple.
  const rnd = rng(907), jit = new Float32Array(R * P);
  for (let i = 0; i < jit.length; i++) jit[i] = rnd() - 0.5;

  function shape(k) {
    for (let r = 0; r < R; r++) {
      const s = r / (R - 1), x = X0 + (X1 - X0) * s;
      // The fold starts at the neck and is full at the mouth.
      const m = THREE.MathUtils.clamp((x - NECK) / (X1 - NECK), 0, 1), fold = k * m;
      const hz = HZ * (1 - 0.66 * fold), h = HH * (1 - 0.56 * fold);
      // The gussets fold in deeper as the mouth shuts.
      const gus = 0.03 + 0.012 * tri(s * 3) + 0.05 * fold;
      // The paper sags between its edges, more toward the open mouth.
      const sag = (0.012 + 0.02 * s) * (1 - fold);
      for (let p = 0; p < P; p++) {
        const i = r * P + p;
        let y, z;
        if (p < 5) {
          // The base, from the front edge to the back edge.
          z = hz * (1 - p / 2.5); y = 0.002;
        } else if (p < 9) {
          // The back gusset: a V fold up the side.
          const t = (p - 5) / 4;
          z = -hz * (1 - 0.1 * t) + gus * tri(t); y = h * t;
        } else if (p < 14) {
          // The top: creased across, sagging in the middle.
          const t = (p - 9) / 4.5, zz = -1 + 2 * t;
          z = hz * 0.9 * zz;
          y = h - sag * (1 - zz * zz) - 0.012 * tri(x * 5.5 + zz * 0.9) * (1 - 0.5 * fold) + 0.008 * tri(x * 2.3 - zz * 1.7);
        } else {
          // The front gusset.
          const t = (p - 14) / 4;
          z = hz * (0.9 + 0.1 * t) - gus * tri(t); y = h * (1 - t);
        }
        const free = p >= 5;
        const j = free ? jit[i] * 0.009 : 0;
        // The cut edge of the mouth is pinked: a small zigzag.
        const zig = r === R - 1 ? (p % 2 ? 0.012 : -0.004) : 0;
        pos[i * 3] = x + zig + (free ? jit[(i * 7) % jit.length] * 0.006 : 0);
        pos[i * 3 + 1] = Math.max(0.002, y + j);
        pos[i * 3 + 2] = z + (p >= 5 && p < 9 || p >= 14 ? j : 0);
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

  const map = paperTexture();
  // Kraft paper outside; the inside is in shade.
  const paper = new THREE.MeshStandardMaterial({ color: col(0.79, 0.085, 74), map, roughness: 0.95, side: THREE.BackSide, flatShading: true });
  const inside = new THREE.MeshStandardMaterial({ color: col(0.45, 0.06, 68), map, roughness: 1, side: THREE.FrontSide, flatShading: true });
  const group = new THREE.Group();
  const outer = new THREE.Mesh(geo, paper), inner = new THREE.Mesh(geo, inside);
  outer.castShadow = outer.receiveShadow = inner.receiveShadow = true;
  group.add(outer, inner);
  // The clip: a small plastic tab on the folded mouth.
  const clip = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.075, 0.085, 2, 0.006), new THREE.MeshStandardMaterial({ color: col(0.62, 0.13, 245), roughness: 0.35 }));
  clip.position.set(0.485, 0.075, 0);
  clip.castShadow = true;
  group.add(clip);
  return { group, clip, shape };
}
