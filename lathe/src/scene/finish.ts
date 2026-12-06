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
