// Signs: big screens facing the junction and blade signs along the streets.
// Every face is drawn once into one canvas atlas; names are made up.
// Screens stay bright by day; blades glow only after dark.
import { AdditiveBlending, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, SRGBColorSpace } from 'three';
import { Glints } from './glints.ts';
import { BLADE, BLADE_DESIGNS, SCREEN_DESIGNS } from './signplace.ts';
import type { Sign } from './signplace.ts';

// Atlas cells in pixels: screens in two rows of four, blades in one row below.
const W = 1024, H = 768, SW = 256, SH = 160, BW = 80, BH = 320, BY = 400;
// The spill's strength at full night.
const SPILL = 2.4;
// A black patch for frames and edges.
const BLACK = [1000, 740];

const SCREENS: [string, string, string][] = [
  ['#0e2a5c', '#3a6fb8', 'TSUKI'], ['#b3121f', '#e2483a', 'AME'], ['#07091c', '#2a2f6b', 'YORU'], ['#c8561a', '#f0a43c', 'KAZE'],
  ['#0f6b6b', '#5b2a86', 'HIKARI'], ['#f2f0ea', '#d9d5cc', 'MACHI'], ['#1d5a2c', '#7fb24a', 'MORI'], ['#7a1450', '#e05a9c', 'HANA'],
];
// Blade signs: ground, border and letters, then a short shop word.
const BLADES: [string, string, string, string][] = [
  ['#8e1010', '#f3d9a4', '#fff4dc', 'SOBA'], ['#f4efe2', '#c22424', '#1b1b1b', 'BAR'], ['#d98a14', '#fff1c8', '#2a1606', 'CAFE'],
  ['#0b3c46', '#5fe0d2', '#d8fffa', 'SAKE'], ['#141414', '#ff5a7a', '#ffd6e0', 'NOMI'], ['#1b2a6b', '#ffd34d', '#fff7d6', 'UDON'],
  ['#f4efe2', '#1c3f8a', '#1c3f8a', 'YAKI'], ['#5a1a0e', '#ffb36b', '#ffe9cf', 'TORI'], ['#141414', '#7de38a', '#e6ffe8', 'KISSA'],
  ['#c22424', '#ffffff', '#ffffff', 'GYU'], ['#2b2b2b', '#ffc24a', '#fff2cf', 'MISE'], ['#e9e3d0', '#7a5a2a', '#3b2a12', 'OYA'],
];
// Each face's mean colour, linear, for its glint.
const glow: number[][] = [];

function atlas() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  const font = (px: number) => `700 ${px}px "Helvetica Neue", Arial, sans-serif`;
  SCREENS.forEach(([a, b, word], i) => {
    const x = (i % 4) * SW, y = Math.floor(i / 4) * SH;
    const grad = g.createLinearGradient(x, y, x + SW, y + SH);
    grad.addColorStop(0, a); grad.addColorStop(1, b);
    g.fillStyle = grad;
    g.fillRect(x + 4, y + 4, SW - 8, SH - 8);
    // A bold shape per screen: a disc, bars or a frame.
    g.globalAlpha = 0.35;
    g.fillStyle = i === 5 ? '#c22424' : '#ffffff';
    if (i % 3 === 0) { g.beginPath(); g.arc(x + SW * 0.72, y + SH * 0.45, SH * 0.32, 0, Math.PI * 2); g.fill(); }
    else if (i % 3 === 1) for (let k = 0; k < 5; k++) g.fillRect(x + 4, y + 18 + k * 26, SW - 8, 6);
    else { g.lineWidth = 6; g.strokeStyle = g.fillStyle; g.strokeRect(x + 22, y + 22, SW - 44, SH - 44); }
    g.globalAlpha = 1;
    g.fillStyle = i === 5 ? '#141414' : '#ffffff';
    g.font = font(word.length > 4 ? 48 : 60);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(word, x + 20, y + SH - 26);
    glow.push(mean(a, b));
  });
  BLADES.forEach(([ground, border, ink, word], i) => {
    const x = i * BW, y = BY;
    g.fillStyle = border;
    g.fillRect(x + 2, y + 2, BW - 4, BH - 4);
    g.fillStyle = ground;
    g.fillRect(x + 8, y + 8, BW - 16, BH - 16);
    g.fillStyle = ink;
    g.font = font(46);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const step = (BH - 40) / word.length;
    for (let k = 0; k < word.length; k++) g.fillText(word[k], x + BW / 2, y + 20 + step * (k + 0.5));
    glow.push(mean(ground, border));
  });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// The mean of two sRGB hex colours, as linear RGB.
function mean(a: string, b: string) {
  const lin = (h: string, k: number) => { const v = parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return [0, 1, 2].map(k => (lin(a, k) + lin(b, k)) / 2);
}

// A soft round falloff for the light a sign throws on the street.
function spillTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.45, 'rgba(255,255,255,0.4)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// Coloured light pools on the ground, one per sign, as flat quads with a colour per corner.
class Spill {
  p: number[] = [];
  uv: number[] = [];
  c: number[] = [];
  // A pool centred at x, z, long along (ax, az) by ha and across it by hc.
  add(x: number, z: number, ax: number, az: number, ha: number, hc: number, col: number[]) {
    const cx = -az, cz = ax, y = 0.075;
    const P = (s: number, t: number) => [x + ax * ha * s + cx * hc * t, y, z + az * ha * s + cz * hc * t];
    const A = P(-1, -1), B = P(1, -1), C = P(1, 1), D = P(-1, 1);
    this.p.push(...A, ...B, ...C, ...A, ...C, ...D);
    this.uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    for (let i = 0; i < 6; i++) this.c.push(col[0], col[1], col[2]);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}

class Quads {
  p: number[] = [];
  uv: number[] = [];
  // A face centred at c, facing f, with half sizes hw across and hh up; the atlas rect in pixels.
  face(cx: number, cy: number, cz: number, fx: number, fz: number, hw: number, hh: number, px0: number, py0: number, px1: number, py1: number) {
    // The viewer's right on a face that looks along f.
    const rx = fz, rz = -fx;
    const A = [cx - rx * hw, cy - hh, cz - rz * hw], B = [cx + rx * hw, cy - hh, cz + rz * hw];
    const C = [cx + rx * hw, cy + hh, cz + rz * hw], D = [cx - rx * hw, cy + hh, cz - rz * hw];
    const u0 = px0 / W, u1 = px1 / W, v0 = 1 - py1 / H, v1 = 1 - py0 / H;
    this.p.push(...A, ...B, ...C, ...A, ...C, ...D);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  black(cx: number, cy: number, cz: number, fx: number, fz: number, hw: number, hh: number) {
    this.face(cx, cy, cz, fx, fz, hw, hh, BLACK[0], BLACK[1], BLACK[0] + 8, BLACK[1] + 8);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

export class Signs {
  readonly group = new Group();
  private screenMat: MeshBasicMaterial;
  private bladeMat: MeshBasicMaterial;
  private map: CanvasTexture;
  private glints: Glints;
  private meshes: Mesh[];
  private spillMat: MeshBasicMaterial;

  constructor(signs: Sign[]) {
    this.map = atlas();
    this.screenMat = new MeshBasicMaterial({ map: this.map, toneMapped: false });
    this.bladeMat = new MeshBasicMaterial({ map: this.map, toneMapped: false });
    const screens = new Quads(), blades = new Quads(), spill = new Spill();
    this.glints = new Glints(signs.length);
    signs.forEach((s, i) => {
      const cy = (s.y0 + s.y1) / 2, hh = (s.y1 - s.y0) / 2;
      let gx: number, gz: number, col: number[], size: number, fx = 0, fz = 0;
      if (s.kind === BLADE) {
        // Two faces, each way along the wall, so the letters read from both sides.
        const out = 0.15 + s.w / 2, tx = -s.nz, tz = s.nx;
        const cx = s.x + s.nx * out, cz = s.z + s.nz * out;
        const px = BW * s.design;
        for (const side of [1, -1]) {
          blades.face(cx + tx * 0.06 * side, cy, cz + tz * 0.06 * side, tx * side, tz * side, s.w / 2, hh, px, BY, px + BW, BY + BH);
        }
        // The outer edge, dark.
        blades.black(s.x + s.nx * (0.15 + s.w), cy, s.z + s.nz * (0.15 + s.w), s.nx, s.nz, 0.06, hh);
        gx = cx; gz = cz; col = glow[SCREEN_DESIGNS + s.design]; size = 1.1;
        spill.add(s.x + s.nx * 3, s.z + s.nz * 3, s.nx, s.nz, 3.5, 2.5, col);
      } else {
        // A dark frame, then the screen just in front of it.
        const d = s.design % SCREEN_DESIGNS, px = (d % 4) * SW, py = Math.floor(d / 4) * SH;
        screens.black(s.x + s.nx * 0.1, cy, s.z + s.nz * 0.1, s.nx, s.nz, s.w / 2 + 0.3, hh + 0.3);
        screens.face(s.x + s.nx * 0.15, cy, s.z + s.nz * 0.15, s.nx, s.nz, s.w / 2, hh, px + 4, py + 4, px + SW - 4, py + SH - 4);
        gx = s.x + s.nx * 0.2; gz = s.z + s.nz * 0.2; col = glow[d]; size = s.w * 0.3;
        fx = s.nx; fz = s.nz;
        // A big screen washes the street in front of it.
        spill.add(s.x + s.nx * s.w * 0.6, s.z + s.nz * s.w * 0.6, s.nx, s.nz, s.w * 0.7, s.w * 0.75, col);
      }
      this.glints.put(i, gx, cy, gz, col[0], col[1], col[2], size, fx, fz);
    });
    this.glints.show(signs.length);
    this.spillMat = new MeshBasicMaterial({ map: spillTexture(), vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false });
    const pools = new Mesh(spill.geometry(), this.spillMat);
    // The pools draw after the lamp pools.
    pools.renderOrder = 2;
    this.meshes = [new Mesh(screens.geometry(), this.screenMat), new Mesh(blades.geometry(), this.bladeMat), pools];
    this.group.add(...this.meshes, this.glints.mesh);
  }

  // Signs follow the dark: 0 by day, 1 at night.
  set(lamps: number) {
    const k = Math.min(1, Math.max(0, (lamps - 0.25) / 0.35));
    this.screenMat.color.setScalar(1 + 0.2 * k);
    // Above about 1.2 the colours clip to white.
    this.bladeMat.color.setScalar(0.8 + 0.4 * k);
    this.glints.gain = 0.9 * k;
    // Screens light the street a little by day too.
    this.spillMat.color.setScalar(SPILL * (0.15 + 0.85 * k));
  }

  dispose() {
    for (const m of this.meshes) m.geometry.dispose();
    this.screenMat.dispose(); this.bladeMat.dispose(); this.map.dispose(); this.glints.dispose();
    this.spillMat.map?.dispose(); this.spillMat.dispose();
  }
}
