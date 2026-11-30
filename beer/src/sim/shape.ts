// Glass and bottle outlines from the catalogue's sizes.
// Ported from beer/index.html at c1e9e727.
import { clamp, lerp, smooth } from '../util.ts';
import { outlineR, type Outline } from './vessel.ts';

export type GlassSizes = { h: number; rim: number; max: number; maxAt: number; stem: number; foot: number; base: number; wall: number; ybot?: number; outline?: Outline | null; stand?: unknown; metal?: string | null };
export type BottleSizes = { h: number; r: number; sh: number; nl: number; nr: number; outline?: Outline | null };
export type Glass = GlassSizes & { outline: Outline; ybot: number };

// A glass in a stand sits this far up, on the stand's base.
export const STAND_LIFT = 1.0;
// Height scale per glass: 1 keeps the traced outline.
// Duvel's glass stands a little lower (Tom, 2026-11-29).
const GLASS_SY: Record<string, number> = { duvel: 0.93 };

export function liftOutline(g: Glass, lift: number): Glass {
  const src = g.outline, n = src.length, st = src[1][0] - src[0][0], H = g.h + lift, pts: Outline = [];
  for (let i = 0; i < n; i++) {
    const y = H * i / (n - 1), u = (y - lift) / st;
    let r = 0;
    if (u >= 0) { const k = Math.min(Math.floor(u), n - 2); r = lerp(src[k][1], src[k + 1][1], clamp(u - k)); }
    pts.push([y, r]);
  }
  return { ...g, outline: pts, h: H, ybot: g.ybot + lift };
}
// The traced photo outline has small bumps; they crease the glass's reflections.
// Resample every 0.5 mm and smooth with a Gaussian; the foot keeps a tighter one.
export function smoothOutline(pts: Outline, step = 0.05): Outline {
  const H = pts[pts.length - 1][0], n = Math.round(H / step) + 1, raw: number[] = [], out: Outline = [];
  for (let i = 0; i < n; i++) raw.push(outlineR(pts, H * i / (n - 1)));
  for (let i = 0; i < n; i++) {
    const y = H * i / (n - 1), sg = y < 1.2 ? 0.1 : 0.3, k = Math.ceil(2.5 * sg / step);
    let a = 0, w = 0;
    for (let j = -k; j <= k; j++) {
      const g = Math.exp(-0.5 * (j * step / sg) ** 2);
      a += raw[clamp(i + j, 0, n - 1)] * g;
      w += g;
    }
    out.push([y, a / w]);
  }
  return out;
}
export function glassFromSizes(g: GlassSizes): { outline: Outline; ybot: number } {
  const n = 64, pts: Outline = [], stem = g.stem > 0, top = g.base + g.stem;
  for (let i = 0; i < n; i++) {
    const y = g.h * i / (n - 1);
    let r: number;
    if (stem && y < g.base) r = g.foot;
    else if (stem && y < top) r = lerp(g.foot, 0.55, smooth(g.base, g.base + 0.9, y));
    else if (y < g.maxAt) r = lerp(stem ? 0.55 : g.max * 0.85, g.max, Math.sin(clamp((y - (stem ? top : 0)) / Math.max(g.maxAt - (stem ? top : 0), 0.1)) * Math.PI / 2));
    else r = lerp(g.max, g.rim, smooth(g.maxAt, g.h, y));
    pts.push([y, r]);
  }
  return { outline: pts, ybot: stem ? top + 0.3 : Math.max(g.base, 0.6) };
}
// A bottle from its sizes: body, shoulder, neck.
export function bottleFromSizes(b: BottleSizes): Outline {
  const n = 96, pts: Outline = [];
  for (let i = 0; i < n; i++) {
    const y = b.h * i / (n - 1), neck = b.h - b.nl;
    pts.push([y, y < 0.3 ? lerp(b.r * 0.6, b.r, y / 0.3) : y < b.sh ? b.r : y < neck ? lerp(b.r, b.nr, smooth(b.sh, neck, y)) : b.nr]);
  }
  return pts;
}
// The glass a beer is drawn in: measured or from sizes, lifted, smoothed, scaled.
export function glassFor(id: string, glass: GlassSizes): Glass {
  let G: Glass = glass.outline ? (glass as Glass) : { ...glass, ...glassFromSizes(glass) };
  if (G.stand) G = liftOutline(G, STAND_LIFT);
  G = { ...G, outline: smoothOutline(G.outline) };
  const sy = GLASS_SY[id] ?? 1;
  if (sy !== 1) G = { ...G, outline: G.outline.map(([y, r]) => [y * sy, r] as [number, number]), ybot: G.ybot * sy, h: (G.h ?? G.outline[G.outline.length - 1][0]) * sy };
  return G;
}
