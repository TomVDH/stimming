// The board the machine stands on: a thick butcher block of oiled beech.
// Its colour, roughness and normal maps are drawn here; no image file is loaded.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Seeded random keeps the wood the same on every load.
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// The board in metres. Its top is the plane y = 0, where every prop already stands.
export const BOARD = { x0: -1.8, x1: 1.3, z0: -0.8, z1: 1.95, thick: 0.06 };

/**
 * Draws the three maps. Staves run along x; each is cut into lengths, as in a butcher block.
 * @returns {{ map: THREE.CanvasTexture, roughnessMap: THREE.CanvasTexture, normalMap: THREE.CanvasTexture }}
 */
function woodMaps() {
  // The maps repeat twice each way across the board.
  const W = 1024, H = 1024, r = rng(4409);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const colC = mk(), hC = mk(), rC = mk();
  const cx = colC.getContext('2d')!, hx = hC.getContext('2d')!, rx = rC.getContext('2d')!;
  // The height starts mid grey; the roughness starts at a soft sheen.
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, W, H);
  rx.fillStyle = 'rgb(0, 118, 0)'; rx.fillRect(0, 0, W, H);
  const STAVES = 16, sh = H / STAVES;
  for (let s = 0; s < STAVES; s++) {
    const y0 = s * sh;
    // Each stave is a row of blocks; the joints do not line up from row to row.
    let x = -r() * 260;
    while (x < W) {
      const len = 220 + r() * 300, L = 0.5 + r() * 0.12, C = 0.075 + r() * 0.03, h = 58 + r() * 14;
      cx.fillStyle = `oklch(${L} ${C} ${h})`;
      cx.fillRect(x, y0, len, sh);
      // Grain: long thin lines that drift a little, darker and lighter than the block.
      const lines = 26 + Math.floor(r() * 16), bend = (r() - 0.5) * 5, ph = r() * 6;
      for (let i = 0; i < lines; i++) {
        const gy = y0 + r() * sh, dark = r() < 0.7, a = 0.05 + r() * 0.12;
        cx.strokeStyle = dark ? `oklch(${L - 0.2} ${C + 0.02} ${h - 8} / ${a})` : `oklch(${L + 0.14} ${C} ${h + 6} / ${a})`;
        hx.strokeStyle = dark ? `rgba(40, 40, 40, ${a * 1.6})` : `rgba(210, 210, 210, ${a})`;
        rx.strokeStyle = dark ? `rgba(0, 190, 0, ${a * 1.5})` : `rgba(0, 80, 0, ${a})`;
        cx.lineWidth = hx.lineWidth = rx.lineWidth = 0.6 + r() * 1.6;
        for (const g of [cx, hx, rx]) {
          g.beginPath();
          for (let px = 0; px <= len; px += 24) {
            const py = gy + Math.sin(px * 0.011 + ph + i * 0.3) * bend;
            if (px === 0) g.moveTo(x + px, py); else g.lineTo(x + px, py);
          }
          g.stroke();
        }
      }
      // A block in nine has a small knot.
      if (r() < 0.11) {
        const kx = x + 40 + r() * (len - 80), ky = y0 + sh * (0.3 + r() * 0.4), kr = 5 + r() * 7;
        const g = cx.createRadialGradient(kx, ky, 0, kx, ky, kr * 2.2);
        g.addColorStop(0, `oklch(${L - 0.3} 0.06 ${h - 12})`); g.addColorStop(0.45, `oklch(${L - 0.16} 0.07 ${h - 8} / 0.8)`); g.addColorStop(1, `oklch(${L} ${C} ${h} / 0)`);
        cx.fillStyle = g;
        cx.beginPath(); cx.ellipse(kx, ky, kr * 2.4, kr * 1.3, 0, 0, Math.PI * 2); cx.fill();
        hx.fillStyle = 'rgba(60, 60, 60, 0.5)';
        hx.beginPath(); hx.ellipse(kx, ky, kr, kr * 0.6, 0, 0, Math.PI * 2); hx.fill();
      }
      // The glue joint at the end of the block.
      for (const g of [cx, hx]) { g.fillStyle = g === cx ? 'oklch(0.3 0.05 55 / 0.55)' : 'rgba(30, 30, 30, 0.7)'; g.fillRect(x + len - 1, y0, 1.6, sh); }
      x += len;
    }
    // The glue joint between two staves.
    cx.fillStyle = 'oklch(0.3 0.05 55 / 0.5)'; cx.fillRect(0, y0, W, 1.4);
    hx.fillStyle = 'rgba(30, 30, 30, 0.7)'; hx.fillRect(0, y0, W, 1.6);
    rx.fillStyle = 'rgba(0, 210, 0, 0.6)'; rx.fillRect(0, y0, W, 1.6);
  }
  // Wear: a few pale scuffs and knife marks where loaves and bags go.
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H, l = 20 + r() * 90, a = (r() - 0.5) * 1.2;
    cx.strokeStyle = `oklch(0.8 0.04 75 / ${0.05 + r() * 0.1})`;
    hx.strokeStyle = 'rgba(70, 70, 70, 0.35)';
    rx.strokeStyle = 'rgba(0, 200, 0, 0.3)';
    for (const g of [cx, hx, rx]) { g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }
  // The normal map comes from the height: a slope in x and in y at every pixel.
  const src = hx.getImageData(0, 0, W, H).data, nC = mk(), nx = nC.getContext('2d')!, img = nx.createImageData(W, H);
  const at = (x: number, y: number) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
    img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  nx.putImageData(img, 0, 0);
  const tex = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; };
  return { map: tex(colC, true), roughnessMap: tex(rC, false), normalMap: tex(nC, false) };
}

/**
 * Builds the board. Its top face lies in y = 0.
 * @returns {THREE.Mesh}
 */
export function makeBoard() {
  const { x0, x1, z0, z1, thick } = BOARD;
  const maps = woodMaps();
  // Oiled wood: the roughness map carries the sheen; a thin clear coat lifts the lamp's reflection.
  const mat = new THREE.MeshPhysicalMaterial({ ...maps, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(0.55, 0.55), clearcoat: 0.18, clearcoatRoughness: 0.45 });
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, thick, z1 - z0, 4, 0.012), mat);
  mesh.position.set((x0 + x1) / 2, -thick / 2, (z0 + z1) / 2);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
