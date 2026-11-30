// The loaf: a tin loaf built as slices, with crust and crumb made in code.
import * as THREE from 'three';
import { css } from '../shared/stim.js';

export const SLICES = 15;
// Slice thickness, and the blade pitch.
export const T = 0.04;
export const LOAF_H = 0.235;
// The tin holds the loaf up to this height; the dome rises above it.
const TIN = 0.11;
const N = 72;

// The cross-section: flat base, straight tin sides, a dome that spills over.
function profile() {
  const s = new THREE.Shape();
  const w = 0.118, d = 0.135, y1 = 0.125, h = LOAF_H;
  s.moveTo(-w + 0.02, 0);
  s.lineTo(w - 0.02, 0);
  s.quadraticCurveTo(w, 0, w, 0.02);
  s.lineTo(w, y1 - 0.01);
  s.bezierCurveTo(d + 0.012, y1 + 0.005, d + 0.004, h - 0.035, 0.07, h - 0.006);
  s.bezierCurveTo(0.03, h + 0.004, -0.03, h + 0.004, -0.07, h - 0.006);
  s.bezierCurveTo(-d - 0.004, h - 0.035, -d - 0.012, y1 + 0.005, -w, y1 - 0.01);
  s.lineTo(-w, 0.02);
  s.quadraticCurveTo(-w, 0, -w + 0.02, 0);
  return s;
}
// The same count of points for every ring, evenly spaced along the outline.
const RING = profile().getSpacedPoints(N).slice(0, N);

// Seeded random keeps each loaf the same on every load.
function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function texture(c, colour) {
  const tex = new THREE.CanvasTexture(c);
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- crumb ---------- */
// The cut face fills a frame 0.3 units square, the base at v = 0.02.
const SPAN = 0.3;
const faceUV = (z, y) => [z / SPAN + 0.5, y / SPAN + 0.02];
function traceFace(ctx, n) {
  ctx.beginPath();
  RING.forEach((p, i) => { const [u, v] = faceUV(p.x, p.y); if (i) ctx.lineTo(u * n, n - v * n); else ctx.moveTo(u * n, n - v * n); });
  ctx.closePath();
}
// One cut face: cream crumb, uneven air holes, a baked rim. It returns colour and height.
function crumbMaps(seed) {
  const n = 512, r = rng(seed);
  const c = canvas(n, n), b = canvas(n, n);
  const ctx = c.getContext('2d'), btx = b.getContext('2d');
  ctx.fillStyle = css([0.56, 0.115, 60]); ctx.fillRect(0, 0, n, n);
  btx.fillStyle = '#b0b0b0'; btx.fillRect(0, 0, n, n);
  for (const g of [ctx, btx]) { g.save(); traceFace(g, n); g.clip(); }
  ctx.fillStyle = css([0.925, 0.042, 88]); ctx.fillRect(0, 0, n, n);
  // The crumb is denser and darker toward the crust.
  const glow = ctx.createRadialGradient(n / 2, n * 0.58, n * 0.08, n / 2, n * 0.58, n * 0.46);
  glow.addColorStop(0, css([0.95, 0.035, 90], 0.6)); glow.addColorStop(1, css([0.86, 0.06, 80], 0.45));
  ctx.fillStyle = glow; ctx.fillRect(0, 0, n, n);
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = css([0.84 + r() * 0.1, 0.05, 82], 0.16);
    ctx.beginPath(); ctx.ellipse(r() * n, r() * n, 8 + r() * 26, 5 + r() * 14, r() * 3.14, 0, 6.3); ctx.fill();
  }
  // Air holes: most are fine, a few are large; they lean upward, as proofed dough does.
  for (let i = 0; i < 1100; i++) {
    const q = r(), big = q < 0.035, mid = q < 0.22;
    const a = big ? 7 + r() * 8 : mid ? 3 + r() * 3.5 : 1.2 + r() * 1.8;
    const bb = a * (0.5 + r() * 0.45), x = r() * n, y = r() * n, rot = Math.PI / 2 + (r() - 0.5) * 1.5;
    const hole = ctx.createRadialGradient(x, y - bb * 0.2, 0, x, y, a);
    hole.addColorStop(0, css([0.62 - r() * 0.1, 0.085, 66], 0.9)); hole.addColorStop(1, css([0.8, 0.07, 76], 0.5));
    ctx.fillStyle = hole;
    ctx.beginPath(); ctx.ellipse(x, y, a, bb, rot, 0, 6.3); ctx.fill();
    btx.fillStyle = `rgba(20, 20, 20, ${big ? 0.95 : mid ? 0.7 : 0.4})`;
    btx.beginPath(); btx.ellipse(x, y, a, bb, rot, 0, 6.3); btx.fill();
  }
  // The rim: a soft baked band, then the dark skin.
  traceFace(ctx, n);
  ctx.lineWidth = 36; ctx.strokeStyle = css([0.84, 0.08, 78], 0.28); ctx.stroke();
  ctx.lineWidth = 18; ctx.strokeStyle = css([0.72, 0.11, 68], 0.5); ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = css([0.5, 0.125, 55]); ctx.stroke();
  traceFace(btx, n);
  btx.lineWidth = 8; btx.strokeStyle = '#e8e8e8'; btx.stroke();
  ctx.restore(); btx.restore();
  return { map: texture(c, true), bumpMap: texture(b, false) };
}

/* ---------- crust ---------- */
// The skin unrolled: u along the loaf, v across it; v = 0.5 is the top ridge.
function crustMaps() {
  const w = 1024, h = 512, r = rng(77);
  const c = canvas(w, h), b = canvas(w, h);
  const ctx = c.getContext('2d'), btx = b.getContext('2d');
  // Bake tone across the loaf: pale tin sides, a dark shoulder, a deep golden dome.
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const stops = [[0, [0.73, 0.12, 76]], [0.2, [0.7, 0.125, 72]], [0.26, [0.6, 0.13, 60]], [0.3, [0.5, 0.125, 52]], [0.4, [0.56, 0.135, 58]], [0.5, [0.6, 0.135, 62]]];
  for (const [t, lch] of stops) { g.addColorStop(t, css(lch)); if (t < 0.5) g.addColorStop(1 - t, css(lch)); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  btx.fillStyle = '#808080'; btx.fillRect(0, 0, w, h);
  // Uneven baking: soft dark and light patches, stretched along the loaf.
  for (let i = 0; i < 900; i++) {
    const x = r() * w, y = h * (0.22 + r() * 0.56), a = 10 + r() * 46, bb = 5 + r() * 16, dark = r() < 0.55;
    ctx.fillStyle = dark ? css([0.36, 0.1, 45], 0.05 + r() * 0.07) : css([0.78, 0.13, 78], 0.04 + r() * 0.07);
    ctx.beginPath(); ctx.ellipse(x, y, a, bb, (r() - 0.5) * 0.5, 0, 6.3); ctx.fill();
    btx.fillStyle = dark ? 'rgba(60, 60, 60, 0.08)' : 'rgba(210, 210, 210, 0.08)';
    btx.beginPath(); btx.ellipse(x, y, a, bb, 0, 0, 6.3); btx.fill();
  }
  // The tin sides keep a faint sheen of fine pores.
  for (let i = 0; i < 2600; i++) {
    const top = r() < 0.5, y = top ? r() * h * 0.2 : h - r() * h * 0.2;
    ctx.fillStyle = css([0.66, 0.12, 70], 0.1 + r() * 0.14);
    ctx.fillRect(r() * w, y, 1 + r() * 2.5, 1 + r() * 1.5);
  }
  // The split: the dome tears along the ridge and shows paler crumb.
  const wave = x => h * 0.5 + Math.sin(x * 0.009) * 7 + Math.sin(x * 0.031 + 2) * 3;
  for (const [lw, style, bump] of [[24, css([0.4, 0.105, 46], 0.5), '#a8a8a8'], [14, css([0.66, 0.13, 68]), '#4a4a4a'], [6, css([0.76, 0.11, 78], 0.85), '#303030']]) {
    for (const [gg, st] of [[ctx, style], [btx, bump]]) {
      gg.strokeStyle = st; gg.lineCap = 'round'; gg.lineJoin = 'round';
      gg.beginPath();
      for (let x = 70; x <= w - 70; x += 12) {
        const taper = Math.min(1, (x - 70) / 90, (w - 70 - x) / 90);
        gg.lineWidth = Math.max(1, lw * (0.35 + 0.65 * taper) * (0.8 + 0.4 * Math.sin(x * 0.05)));
        gg.lineTo(x, wave(x));
        gg.stroke(); gg.beginPath(); gg.moveTo(x, wave(x));
      }
    }
  }
  // Blisters: small raised bubbles on the dome.
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = h * (0.28 + r() * 0.44), a = 1.5 + r() * 3.5;
    ctx.fillStyle = css([0.72, 0.13, 70], 0.5); ctx.beginPath(); ctx.arc(x, y, a, 0, 6.3); ctx.fill();
    ctx.fillStyle = css([0.4, 0.1, 45], 0.35); ctx.beginPath(); ctx.arc(x + a * 0.3, y + a * 0.35, a * 0.8, 0, 6.3); ctx.fill();
    btx.fillStyle = 'rgba(245, 245, 245, 0.8)'; btx.beginPath(); btx.arc(x, y, a, 0, 6.3); btx.fill();
  }
  // Flour dust: thick by the ridge, thin on the shoulders.
  for (let i = 0; i < 5200; i++) {
    const off = (r() + r() + r() - 1.5) * 0.22, y = h * (0.5 + off), a = 0.5 + r() * 1.3;
    ctx.fillStyle = css([0.96, 0.02, 90], 0.06 + r() * 0.2);
    ctx.beginPath(); ctx.arc(r() * w, y, a, 0, 6.3); ctx.fill();
  }
  return { map: texture(c, true), bumpMap: texture(b, false) };
}

/* ---------- geometry ---------- */
// Each ring point: its outline normal, and its place across the skin.
// The points are evenly spaced, so the index measures the way round the outline.
const RIDGE = RING.reduce((best, p, i) => (p.y - Math.abs(p.x) * 0.01 > RING[best].y - Math.abs(RING[best].x) * 0.01 ? i : best), 0);
const INFO = RING.map((p, i) => {
  const a = RING[(i + N - 1) % N], b = RING[(i + 1) % N];
  const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
  // v is 0.5 on the ridge; the seam lies under the loaf.
  let d = (i - RIDGE) / N;
  if (d > 0.5) d -= 1; else if (d < -0.5) d += 1;
  // The outline runs anticlockwise, so the outward normal is the tangent turned right.
  return { nz: t.y, ny: -t.x, v: 0.5 + d };
});
const lift = (y, hf) => (y <= TIN ? y : TIN + (y - TIN) * hf);

// A small builder: it collects triangles for two material groups.
function mesher() {
  const pos = [], nor = [], uv = [], groups = [[], []];
  const vert = (x, y, z, nx, ny, nz, u, v) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(u, v); return pos.length / 3 - 1; };
  // Each triangle turns to face along its normals.
  const tri = (g, a, b, c) => {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
    const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * nor[a * 3] + (uz * vx - ux * vz) * nor[a * 3 + 1] + (ux * vy - uy * vx) * nor[a * 3 + 2];
    if (d >= 0) groups[g].push(a, b, c); else groups[g].push(a, c, b);
  };
  const done = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([...groups[0], ...groups[1]]);
    geo.addGroup(0, groups[0].length, 0);
    geo.addGroup(groups[0].length, groups[1].length, 1);
    return geo;
  };
  return { vert, tri, done };
}

const FACE = THREE.ShapeUtils.triangulateShape(RING, []);
const LEN = SLICES * T;

/**
 * One slice, centred on x = 0, its base at y = 0.
 * @param {number} x0 The slice centre along the loaf.
 * @param {number} hfA Dome height factor at the -x face.
 * @param {number} hfB Dome height factor at the +x face.
 * @param {number} end -1 or 1 for a heel; 0 for an inner slice.
 */
function sliceGeo(x0, hfA, hfB, end) {
  const m = mesher();
  const u = x => 0.04 + 0.92 * ((x0 + x) / LEN + 0.5);
  // A ring of skin at x, with the profile pulled in by `inset` for the round heel.
  const ring = (x, hf, inset, nx) => RING.map((p, i) => {
    const k = 1 - inset / 0.12, cy = TIN;
    const y = lift(p.y, hf), n = INFO[i], len = Math.hypot(nx, 1);
    return m.vert(x, cy + (y - cy) * k, p.x * k, nx / len, n.ny / len, n.nz / len, u(x), n.v);
  });
  const band = (a, b) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.tri(1, a[i], b[i], b[j]); m.tri(1, a[i], b[j], a[j]); } };
  const face = (x, hf, dir) => {
    const ids = RING.map(p => m.vert(x, lift(p.y, hf), p.x, dir, 0, 0, ...faceUV(p.x, p.y)));
    for (const [a, b, c] of FACE) m.tri(0, ids[a], ids[b], ids[c]);
  };
  const h = T / 2;
  band(ring(-h, hfA, 0, 0), ring(h, hfB, 0, 0));
  for (const dir of [-1, 1]) {
    const hf = dir < 0 ? hfA : hfB;
    if (dir !== end) { face(dir * h, hf, dir); continue; }
    // The heel: the skin rolls over a round edge to a flat end.
    const R = 0.034, STEPS = 6;
    let prev = ring(dir * h, hf, 0, 0);
    for (let s = 1; s <= STEPS; s++) {
      const a = (s / STEPS) * Math.PI / 2;
      const next = ring(dir * (h + R * Math.sin(a)), hf, R * (1 - Math.cos(a)), dir * Math.tan(a * 0.98));
      band(prev, next);
      prev = next;
    }
    const k = 1 - R / 0.12, xe = dir * (h + R);
    // The flat end takes plain dome skin, clear of the split.
    const centre = m.vert(xe, TIN, 0, dir, 0, 0, 0.3, 0.38);
    const cap = RING.map(p => m.vert(xe, TIN + (lift(p.y, hf) - TIN) * k, p.x * k, dir, 0, 0, 0.3 + p.x, 0.34 + p.y * 0.3));
    for (let i = 0; i < N; i++) m.tri(1, centre, cap[i], cap[(i + 1) % N]);
  }
  return m.done();
}

/**
 * Builds the loaf as a group of slices that sit flush.
 * @returns {{ group: THREE.Group, slices: THREE.Object3D[], seams: THREE.Mesh[] }}
 */
export function makeLoaf() {
  const crust = new THREE.MeshStandardMaterial({ ...crustMaps(), bumpScale: 2.2, roughness: 0.74 });
  const crumbs = [11, 29, 53].map(seed => new THREE.MeshStandardMaterial({ ...crumbMaps(seed), bumpScale: 1.6, roughness: 0.96 }));
  // The dome rises toward the middle of the loaf, a little unevenly.
  const r = rng(5), hf = [];
  for (let b = 0; b <= SLICES; b++) hf.push(0.93 + 0.08 * Math.sin((b / SLICES) * Math.PI) + (r() - 0.5) * 0.012);
  const group = new THREE.Group(), slices = [];
  for (let i = 0; i < SLICES; i++) {
    const x0 = (i - (SLICES - 1) / 2) * T;
    const end = i === 0 ? -1 : i === SLICES - 1 ? 1 : 0;
    const slice = new THREE.Mesh(sliceGeo(x0, hf[i], hf[i + 1], end), [crumbs[i % 3], crust]);
    slice.castShadow = slice.receiveShadow = true;
    slice.userData.x0 = x0;
    slice.position.x = x0;
    group.add(slice);
    slices.push(slice);
  }
  // Seam lights: a thin bright outline at each cut, just proud of the crust.
  const rim = new THREE.ShapeGeometry(new THREE.Shape(RING.map(p => new THREE.Vector2(p.x * 1.04, TIN + (p.y - TIN) * 1.04))));
  rim.rotateY(Math.PI / 2);
  const seams = [];
  for (let b = 1; b < SLICES; b++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const seam = new THREE.Mesh(rim, mat);
    seam.position.x = (b - SLICES / 2) * T;
    seam.visible = false;
    group.add(seam);
    seams.push(seam);
  }
  return { group, slices, seams };
}
