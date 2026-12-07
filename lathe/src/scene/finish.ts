// Surface maps for the machine, drawn in code at start: no image file.
// Each face of a part maps 0 to 1, so the map border is the part's edge.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

const S = 512;

// Seeded random keeps the wear the same on every load.
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
// Value noise on a grid of the given cells, wrapped so the map tiles.
function noise(cells: number, seed: number) {
  const r = rng(seed), g = new Float32Array(cells * cells).map(() => r());
  const at = (x: number, y: number) => g[((y % cells + cells) % cells) * cells + ((x % cells + cells) % cells)];
  return (u: number, v: number) => {
    const x = u * cells, y = v * cells, x0 = Math.floor(x), y0 = Math.floor(y);
    let fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}
function canvas() {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  return c;
}
function tex(c: HTMLCanvasElement, srgb: boolean) {
  const t = new CanvasTexture(c);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Machine paint on cast iron: a satin green grey with orange peel,
// chipped to bare iron along the edges, a little grime low down.
// Returns the colour map, a roughness and metalness map (G and B), and a bump map.
export function paintMaps(rgb: [number, number, number]) {
  const col = canvas(), orm = canvas(), bump = canvas();
  const cc = col.getContext('2d'), oc = orm.getContext('2d'), bc = bump.getContext('2d');
  if (!cc || !oc || !bc) return {};
  const ci = cc.createImageData(S, S), oi = oc.createImageData(S, S), bi = bc.createImageData(S, S);
  const mottle = noise(6, 11), peel = noise(96, 23), chip = noise(18, 37), chip2 = noise(48, 41), grime = noise(10, 53);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    // Distance to the nearest face edge, 0 at the edge, 0.5 in the middle.
    const edge = Math.min(u, 1 - u, v, 1 - v);
    // Chips gather on the edges and thin out inward.
    const c = 0.6 * chip(u, v) + 0.4 * chip2(u, v);
    // Face interiors never reach the chip threshold; edges do.
    const at = c + 0.6 * (1 - smooth(0, 0.05, edge)) - 0.5;
    const wear = smooth(0.68, 0.74, at);
    // A dark ring of lifted paint round each chip.
    const rim = smooth(0.6, 0.68, at) * (1 - wear);
    const m = 0.97 + 0.05 * mottle(u, v), g = grime(u, v);
    const p = peel(u, v);
    const paint = rgb.map(k => k * m * (1 - 0.07 * smooth(0.6, 0.9, g)) * (1 - 0.25 * rim));
    const iron = [88, 90, 92].map(k => k * (0.85 + 0.3 * p));
    for (let k = 0; k < 3; k++) ci.data[i + k] = paint[k] + (iron[k] - paint[k]) * wear;
    ci.data[i + 3] = 255;
    // Satin paint, rougher where grime sits; bare iron is worn smooth.
    const rough = 0.52 + 0.08 * p + 0.08 * smooth(0.6, 0.9, g);
    oi.data[i] = 255;
    oi.data[i + 1] = 255 * (rough + (0.32 - rough) * wear);
    oi.data[i + 2] = 255 * (0.05 + 0.85 * wear);
    oi.data[i + 3] = 255;
    // The paint stands proud of the iron; orange peel ripples its top.
    const h = 0.75 * (1 - wear) + 0.08 * p - 0.1 * rim;
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = 255 * h;
    bi.data[i + 3] = 255;
  }
  cc.putImageData(ci, 0, 0); oc.putImageData(oi, 0, 0); bc.putImageData(bi, 0, 0);
  const o = tex(orm, false);
  return { map: tex(col, true), roughnessMap: o, metalnessMap: o, bumpMap: tex(bump, false) };
}

// Ground steel: fine grinding streaks across one axis, a few handling marks.
export function groundMaps() {
  const orm = canvas(), bump = canvas();
  const oc = orm.getContext('2d'), bc = bump.getContext('2d');
  if (!oc || !bc) return {};
  const oi = oc.createImageData(S, S), bi = bc.createImageData(S, S);
  const streak = noise(256, 61), patch = noise(8, 67);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    // The streaks run along u: sample stretched across v only.
    const s = streak(u * 0.02, v);
    const pa = patch(u, v);
    oi.data[i] = 255;
    oi.data[i + 1] = 255 * (0.28 + 0.14 * s + 0.12 * smooth(0.6, 0.9, pa));
    oi.data[i + 2] = 255;
    oi.data[i + 3] = 255;
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = 255 * (0.5 + 0.12 * s);
    bi.data[i + 3] = 255;
  }
  oc.putImageData(oi, 0, 0); bc.putImageData(bi, 0, 0);
  const o = tex(orm, false);
  return { roughnessMap: o, metalnessMap: o, bumpMap: tex(bump, false) };
}

// The bench top: old oak planks along x, dark with oil, worn pale where hands go.
// Returns colour, roughness and a normal map built from a drawn height.
export function benchMaps() {
  const W = 2048, H = 672, r = rng(4409);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const colC = mk(), hC = mk(), rC = mk();
  const cx = colC.getContext('2d'), hx = hC.getContext('2d'), rx = rC.getContext('2d');
  if (!cx || !hx || !rx) return {};
  // The height starts mid grey; oil leaves a satin roughness.
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, W, H);
  rx.fillStyle = 'rgb(0, 120, 0)'; rx.fillRect(0, 0, W, H);
  const PLANKS = 7, ph = H / PLANKS;
  for (let p = 0; p < PLANKS; p++) {
    const y0 = p * ph, L = 0.36 + r() * 0.07, C = 0.06 + r() * 0.02, h = 55 + r() * 10;
    cx.fillStyle = `oklch(${L} ${C} ${h})`;
    cx.fillRect(0, y0, W, ph);
    // Grain: long wavy lines, most darker, some lighter.
    const lines = 60 + Math.floor(r() * 30), bend = 2 + r() * 6, ph0 = r() * 6;
    for (let i = 0; i < lines; i++) {
      const gy = y0 + r() * ph, dark = r() < 0.72, a = 0.06 + r() * 0.16;
      cx.strokeStyle = dark ? `oklch(${L - 0.14} ${C + 0.01} ${h - 6} / ${a})` : `oklch(${L + 0.12} ${C} ${h + 5} / ${a * 0.7})`;
      hx.strokeStyle = dark ? `rgba(50, 50, 50, ${a * 1.4})` : `rgba(200, 200, 200, ${a * 0.8})`;
      rx.strokeStyle = dark ? `rgba(0, 175, 0, ${a * 1.4})` : `rgba(0, 95, 0, ${a})`;
      cx.lineWidth = hx.lineWidth = rx.lineWidth = 0.6 + r() * 1.8;
      for (const g of [cx, hx, rx]) {
        g.beginPath();
        for (let px = 0; px <= W; px += 32) {
          const py = gy + Math.sin(px * 0.004 + ph0 + i * 0.21) * bend + Math.sin(px * 0.017 + i) * 0.8;
          if (px === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.stroke();
      }
    }
    // Oak rays: short pale flecks across the plank.
    for (let i = 0; i < 90; i++) {
      const fx = r() * W, fy = y0 + r() * ph, fl = 6 + r() * 22;
      cx.fillStyle = `oklch(${L + 0.1} ${C - 0.01} ${h + 8} / ${0.08 + r() * 0.12})`;
      cx.fillRect(fx, fy, fl, 1 + r() * 1.5);
    }
    // The seam between planks: a dark gap, filled with old dust.
    cx.fillStyle = 'oklch(0.16 0.03 50 / 0.9)'; cx.fillRect(0, y0, W, 2.4);
    hx.fillStyle = 'rgba(15, 15, 15, 0.95)'; hx.fillRect(0, y0, W, 2.6);
    rx.fillStyle = 'rgba(0, 230, 0, 0.9)'; rx.fillRect(0, y0, W, 2.6);
  }
  // Wear: the middle is paler and drier where hands and tools slide.
  const wear = cx.createRadialGradient(W * 0.5, H * 0.55, 0, W * 0.5, H * 0.55, W * 0.32);
  wear.addColorStop(0, 'oklch(0.7 0.05 70 / 0.16)'); wear.addColorStop(1, 'oklch(0.7 0.05 70 / 0)');
  cx.fillStyle = wear; cx.fillRect(0, 0, W, H);
  const dry = rx.createRadialGradient(W * 0.5, H * 0.55, 0, W * 0.5, H * 0.55, W * 0.32);
  dry.addColorStop(0, 'rgba(0, 180, 0, 0.35)'); dry.addColorStop(1, 'rgba(0, 180, 0, 0)');
  rx.fillStyle = dry; rx.fillRect(0, 0, W, H);
  // Oil stains and mug rings: darker and glossier.
  for (let i = 0; i < 9; i++) {
    const x = r() * W, y = r() * H, a = 30 + r() * 90, b = 14 + r() * 40, t = r() * 3;
    cx.fillStyle = `oklch(0.2 0.04 50 / ${0.12 + r() * 0.15})`;
    rx.fillStyle = 'rgba(0, 50, 0, 0.35)';
    for (const g of [cx, rx]) { g.beginPath(); g.ellipse(x, y, a, b, t, 0, Math.PI * 2); g.fill(); }
  }
  for (let i = 0; i < 5; i++) {
    const x = r() * W, y = r() * H, rr = 22 + r() * 14;
    cx.strokeStyle = `oklch(0.2 0.04 50 / ${0.25 + r() * 0.2})`;
    cx.lineWidth = 2 + r() * 2;
    cx.beginPath(); cx.arc(x, y, rr, 0, Math.PI * 2); cx.stroke();
  }
  // Dents and chisel nicks: low in the height, pale cut fibre in the colour.
  for (let i = 0; i < 140; i++) {
    const x = r() * W, y = r() * H, l = 6 + r() * 40, a = r() * Math.PI;
    cx.strokeStyle = `oklch(0.62 0.06 70 / ${0.12 + r() * 0.2})`;
    hx.strokeStyle = 'rgba(30, 30, 30, 0.6)';
    rx.strokeStyle = 'rgba(0, 200, 0, 0.4)';
    for (const g of [cx, hx, rx]) { g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * W, y = r() * H, d = 3 + r() * 8;
    hx.fillStyle = 'rgba(40, 40, 40, 0.5)';
    hx.beginPath(); hx.arc(x, y, d, 0, Math.PI * 2); hx.fill();
  }
  // The normal map: the height's slope in x and in y at every pixel.
  const src = hx.getImageData(0, 0, W, H).data, nC = mk(), nx = nC.getContext('2d');
  if (!nx) return {};
  const img = nx.createImageData(W, H);
  const at = (x: number, y: number) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
    img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  nx.putImageData(img, 0, 0);
  return { map: tex(colC, true), roughnessMap: tex(rC, false), normalMap: tex(nC, false) };
}

// Tool steel, polished along the bar: fine lines along v, satin patches.
// Returns a roughness and metalness map (G and B) and a bump map.
export function steelMaps() {
  const orm = canvas(), bump = canvas();
  const oc = orm.getContext('2d'), bc = bump.getContext('2d');
  if (!oc || !bc) return {};
  const oi = oc.createImageData(S, S), bi = bc.createImageData(S, S);
  const line = noise(256, 71), patch = noise(6, 73);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    // The lines run along v: sample stretched along v only.
    const s = line(u, v * 0.02);
    const pa = patch(u, v);
    oi.data[i] = 255;
    oi.data[i + 1] = 255 * (0.3 + 0.16 * s + 0.1 * smooth(0.5, 0.85, pa));
    oi.data[i + 2] = 255;
    oi.data[i + 3] = 255;
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = 255 * (0.5 + 0.1 * s);
    bi.data[i + 3] = 255;
  }
  oc.putImageData(oi, 0, 0); bc.putImageData(bi, 0, 0);
  const o = tex(orm, false);
  return { roughnessMap: o, metalnessMap: o, bumpMap: tex(bump, false) };
}
