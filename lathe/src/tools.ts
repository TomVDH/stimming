// The tools on the rack. Each kind sets the steel shape and how it cuts.
// Tom's list (2026-12-06): built one at a time.

export interface ToolKind {
  id: string;
  name: string;
  about: string;
  // A round fluted bar, or a flat bar ground square or skewed.
  shape: 'gouge' | 'flat';
  // Handle size against the spindle gouge's.
  grip: number;
  // Steel: bar radius (half thickness when flat), flute depth and half width, bevel in degrees.
  bar: number; flute: number; fluteW: number; bevel: number;
  // How far the wings sweep back: 0 is ground square across.
  sweep: number;
  // Flat bars: width, and the edge's slant from square, in degrees.
  width?: number; skew?: number;
  // Flat bars: ground on both faces, or from below with the edge on top.
  grind?: 'double' | 'under';
  // Cut: nose half width, how deep the nose curves (1 round, 0 flat), feed.
  half: number; cup: number; feed: number;
  // Share of curls, chips and fine dust in what flies.
  curl: number; chip: number; dust: number;
}

export const TOOLS: ToolKind[] = [
  {
    id: 'spindle', name: 'Spindle gouge', about: 'A round nose for coves and beads', shape: 'gouge', grip: 1,
    bar: 0.034, flute: 0.022, fluteW: 0.024, bevel: 38, sweep: 28,
    half: 0.05, cup: 1, feed: 0.12, curl: 1, chip: 1, dust: 1,
  },
  {
    id: 'roughing', name: 'Roughing gouge', about: 'A wide deep U: takes the square off fast', shape: 'gouge', grip: 1.47,
    bar: 0.05, flute: 0.04, fluteW: 0.04, bevel: 45, sweep: 0,
    half: 0.13, cup: 0.35, feed: 0.3, curl: 0.25, chip: 2.2, dust: 1,
  },
  {
    id: 'skew', name: 'Skew chisel', about: 'A flat slanted edge: planes the wood smooth', shape: 'flat', grip: 1.15,
    bar: 0.012, flute: 0, fluteW: 0, bevel: 22, sweep: 0, width: 0.1, skew: 30,
    half: 0.06, cup: 0, feed: 0.1, curl: 1.8, chip: 0.3, dust: 0.6,
  },
  {
    id: 'parting', name: 'Parting tool', about: 'A thin blade on edge: cuts deep narrow grooves', shape: 'flat', grip: 1.1,
    bar: 0.045, flute: 0, fluteW: 0, bevel: 30, sweep: 0, width: 0.022, skew: 0, grind: 'under',
    half: 0.012, cup: 0, feed: 0.28, curl: 0.1, chip: 1.6, dust: 1.2,
  },
  {
    id: 'scraper', name: 'Scraper', about: 'A heavy round nose: scrapes thin and fine, all dust', shape: 'flat', grip: 1.3,
    bar: 0.016, flute: 0, fluteW: 0, bevel: 70, sweep: 12, width: 0.11, skew: 0, grind: 'under',
    half: 0.08, cup: 0.3, feed: 0.045, curl: 0.1, chip: 0.5, dust: 3,
  },
];

export const toolOf = (id: string | null) => TOOLS.find(k => k.id === id) ?? TOOLS[0];

// A small tile for the tray: the cut the nose leaves, in end view.
export function toolSwatch(k: ToolKind) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  if (!g) return c;
  g.fillStyle = '#2a211a';
  g.fillRect(0, 0, 96, 96);
  // The wood above, the groove the nose cuts into it.
  const s = 260, half = k.half * s, depth = 14 + k.feed * 20;
  g.fillStyle = '#b98a5c';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(96, 0);
  g.lineTo(96, 40);
  for (let x = 96; x >= 0; x--) {
    const off = x - 48;
    const rise = Math.abs(off) < half ? k.cup * (half - Math.sqrt(half * half - off * off)) : Infinity;
    g.lineTo(x, 40 + Math.max(0, depth - rise));
  }
  g.lineTo(0, 40);
  g.closePath();
  g.fill();
  // The steel bar seen end on, with its flute.
  const r = k.bar * 420, cy = 70 + depth * 0.4;
  g.fillStyle = '#9aa0a6';
  if (k.shape === 'flat') {
    const w = (k.width ?? 0.09) * 420;
    g.fillRect(48 - w / 2, cy - r, w, 2 * r);
    return c;
  }
  g.beginPath();
  g.arc(48, cy, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2a211a';
  g.beginPath();
  g.ellipse(48, cy - r, k.fluteW * 420, k.flute * 420 * 2, 0, 0, Math.PI);
  g.fill();
  return c;
}
