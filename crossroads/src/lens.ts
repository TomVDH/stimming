// Lens faces: relief normal maps, lit-face maps and LED boards, one set per pattern.
// Each map is a canvas drawn once and kept.
import { CanvasTexture, NoColorSpace, SRGBColorSpace, Vector3 } from 'three';
import type { Texture } from 'three';

export type Pattern =
  // Pressed prism glass: diamond knurls in the centre, stepped rings outside.
  | 'prism'
  // Fine Fresnel rings over the whole face, a small smooth centre.
  | 'fresnel'
  // Clear lens over an LED board; one lenslet per LED.
  | 'ledHex' | 'ledSquare' | 'ledRings'
  // A flat diffuser with a fine cell grid over the LEDs.
  | 'cells';
export type Glyph = 'ball' | 'left' | 'right' | 'up'
  // Shaped lamps for colour-blind drivers, and a heart.
  | 'square' | 'diamond' | 'heart'
  // Tram aspects: white bars and a dot.
  | 'barH' | 'barV' | 'dot';

// A canvas texture from a per-pixel function of (u, v) in -1..1.
export function texture(size: number, px: (u: number, v: number) => [number, number, number], srgb: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!, img = g.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const [r, gg, b] = px((i + 0.5) / size * 2 - 1, 1 - (j + 0.5) / size * 2);
    const k = (j * size + i) * 4;
    img.data[k] = r * 255; img.data[k + 1] = gg * 255; img.data[k + 2] = b * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 4;
  return t;
}

const fract = (x: number) => x - Math.floor(x);
const S2 = Math.SQRT2;

// LED centres for a board pattern, in -1..1 lens units.
function ledCentres(p: Pattern): [number, number][] {
  const out: [number, number][] = [];
  if (p === 'ledHex') {
    const s = 0.13;
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
      const x = (i + (j & 1) * 0.5) * s, y = j * s * 0.866;
      if (Math.hypot(x, y) < 0.86) out.push([x, y]);
    }
  } else if (p === 'ledSquare') {
    const s = 0.14;
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const x = i * s, y = j * s;
      if (Math.hypot(x, y) < 0.86) out.push([x, y]);
    }
  } else if (p === 'ledRings') {
    out.push([0, 0]);
    for (let ring = 1; ring <= 5; ring++) {
      const r = ring * 0.165, n = ring * 6;
      for (let k = 0; k < n; k++) out.push([r * Math.cos(k / n * Math.PI * 2), r * Math.sin(k / n * Math.PI * 2)]);
    }
  }
  return out;
}

// The nearest LED centre's distance, for dots and lenslets.
function nearest(u: number, v: number, pts: [number, number][]) {
  let best = 9;
  for (const [x, y] of pts) { const d = (u - x) ** 2 + (v - y) ** 2; if (d < best) best = d; }
  return Math.sqrt(best);
}

// Height of the relief at (u, v), 0 to 1.
function relief(p: Pattern, pts: [number, number][], u: number, v: number) {
  const r = Math.hypot(u, v);
  if (r > 0.96) return 0;
  switch (p) {
    case 'prism':
      if (r < 0.42) {
        // The knurl grid turns 45 degrees, so each knurl stands as a diamond.
        const fx = fract((u + v) / S2 / 0.13) - 0.5, fy = fract((u - v) / S2 / 0.13) - 0.5;
        return Math.cos(Math.PI * fx) * Math.cos(Math.PI * fy);
      }
      return fract((r - 0.42) / 0.075);
    case 'fresnel':
      return r < 0.12 ? 0.5 : fract((r - 0.12) / 0.05);
    case 'cells': {
      const fx = fract(u / 0.06) - 0.5, fy = fract(v / 0.06) - 0.5;
      return 1 - 2 * Math.max(Math.abs(fx), Math.abs(fy));
    }
    default: {
      // One round lenslet over each LED.
      const d = nearest(u, v, pts) / 0.06;
      return d < 1 ? Math.sqrt(1 - d * d) : 0;
    }
  }
}

// An arrow or a full disc, as a mask: 1 inside.
function glyphMask(g: Glyph, u: number, v: number) {
  if (g === 'ball') return 1;
  if (g === 'square') return Math.max(Math.abs(u), Math.abs(v)) < 0.68 ? 1 : 0;
  if (g === 'diamond') return Math.abs(u) + Math.abs(v) < 0.9 ? 1 : 0;
  if (g === 'heart') {
    // The classic heart curve, filled inside.
    const x = u * 1.3, y = v * 1.3 + 0.25;
    return (x * x + y * y - 1) ** 3 - x * x * y ** 3 < 0 ? 1 : 0;
  }
  if (g === 'barH') return Math.abs(v) < 0.15 && Math.abs(u) < 0.72 ? 1 : 0;
  if (g === 'barV') return Math.abs(u) < 0.15 && Math.abs(v) < 0.72 ? 1 : 0;
  if (g === 'dot') return Math.hypot(u, v) < 0.3 ? 1 : 0;
  // Turn the plane so the arrow points along +x.
  const [x, y] = g === 'left' ? [-u, v] : g === 'up' ? [v, -u] : [u, v];
  const head = x > 0.05 && x < 0.62 && Math.abs(y) < 0.62 - x + 0.05;
  const shaft = x > -0.62 && x <= 0.08 && Math.abs(y) < 0.16;
  return head || shaft ? 1 : 0;
}

const cache = new Map<string, Texture>();
const once = (key: string, make: () => Texture) => {
  let t = cache.get(key);
  if (!t) { t = make(); cache.set(key, t); }
  return t;
};

// The relief as a normal map; depth scales the slope.
export function normalMap(p: Pattern, depth = 0.035) {
  return once(`n:${p}:${depth}`, () => {
    const pts = ledCentres(p);
    return texture(256, (u, v) => {
      const e = 2 / 256;
      const dx = (relief(p, pts, u + e, v) - relief(p, pts, u - e, v)) * depth / e;
      const dy = (relief(p, pts, u, v + e) - relief(p, pts, u, v - e)) * depth / e;
      const n = new Vector3(-dx, -dy, 1).normalize();
      return [n.x * 0.5 + 0.5, n.y * 0.5 + 0.5, n.z * 0.5 + 0.5];
    }, false);
  });
}

// The lit face of the glass: where light leaves it.
export function faceMap(p: Pattern, g: Glyph) {
  return once(`f:${p}:${g}`, () => {
    const pts = ledCentres(p);
    return texture(128, (u, v) => {
      const r = Math.hypot(u, v);
      const m = glyphMask(g, u, v);
      const edge = r > 0.93 ? 0.45 : 1;
      let b: number;
      if (p === 'prism' || p === 'fresnel') {
        // A hot spot from the filament, the prisms catching it.
        b = (0.5 + 0.5 * Math.exp(-r * r / 0.18)) * (0.82 + 0.18 * relief(p, pts, u, v));
      } else if (p === 'cells') {
        b = 0.75 + 0.25 * Math.exp(-r * r / 0.4);
      } else {
        // Each LED shows as a soft dot through its lenslet.
        const d = nearest(u, v, pts);
        b = 0.25 + 0.75 * Math.exp(-(d * d) / 0.0012);
      }
      b = Math.min(1, b * edge * m);
      return [b, b, b];
    }, true);
  });
}

// The LED board behind a clear lens: colour map and lit map.
export function boardMaps(p: Pattern, g: Glyph): { color: Texture; lit: Texture } {
  if (!p.startsWith('led')) {
    // Behind a diffuser: one even glow, a little brighter in the centre.
    return {
      color: once(`bc:${p}:${g}`, () => texture(64, (u, v) => { const b = 0.08 + 0.1 * Math.exp(-(u * u + v * v) / 0.3); return [b, b, b]; }, true)),
      lit: once(`bl:${p}:${g}`, () => texture(128, (u, v) => {
        const b = Math.hypot(u, v) < 0.97 ? (0.6 + 0.4 * Math.exp(-(u * u + v * v) / 0.3)) * glyphMask(g, u, v) : 0;
        return [b, b, b];
      }, true)),
    };
  }
  const pts = ledCentres(p);
  const dot = (u: number, v: number) => (nearest(u, v, pts) < 0.042 ? glyphMask(g, u, v) : 0);
  return {
    // Dark board, pale LED domes, a white ring of solder pads.
    color: once(`bc:${p}:${g}`, () => texture(256, (u, v) => {
      // An arrow board carries LEDs only inside the arrow.
      if (!glyphMask(g, u, v)) return [0.03, 0.03, 0.03];
      const d = nearest(u, v, pts);
      const led = d < 0.042 ? 0.22 : d < 0.05 ? 0.1 : 0.04;
      return [led, led, led];
    }, true)),
    lit: once(`bl:${p}:${g}`, () => texture(256, (u, v) => { const b = dot(u, v); return [b, b, b]; }, true)),
  };
}

// An arrow lens on glass: clear in the arrow, near black round it.
export function glyphMap(g: Glyph) {
  return once(`g:${g}`, () => texture(128, (u, v) => { const b = glyphMask(g, u, v) ? 1 : 0.03; return [b, b, b]; }, true));
}

// The inside of a visor: lit near the lens, dark at the tip.
export const visorFade = texture(64, (_u, v) => { const b = Math.pow((1 - v) / 2, 2.2); return [b, b, b]; }, true);
