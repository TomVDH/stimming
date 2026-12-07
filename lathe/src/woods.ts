// The woods on the shelf. Each kind sets the grain shader and the dust colour.
// Tom's list (2026-12-06): real, strange, and forbidden woods, built one at a time.

export interface Kind {
  id: string;
  name: string;
  group: string;
  about: string;
  // Early and late wood in a ring, the ray flecks, and dark streaks.
  early: string; late: string; fleck: string; streak: string;
  // How much of each mark shows: flecks, streaks, pores.
  fleckAmt: number; streakAmt: number; poreAmt: number;
  // Rings per scene unit, and how much they wander.
  rings: number; wobble: number;
}

export const KINDS: Kind[] = [
  {
    id: 'beech', name: 'Beech', group: 'Real', about: 'Pale and even, with small dark flecks',
    early: '#d6a77a', late: '#a8724a', fleck: '#8a5a38', streak: '#8a5a38',
    fleckAmt: 0.55, streakAmt: 0, poreAmt: 0.14, rings: 22, wobble: 0.035,
  },
  {
    id: 'walnut', name: 'Walnut', group: 'Real', about: 'Dark chocolate, with purple streaks and open pores',
    early: '#5a4436', late: '#33251c', fleck: '#4a382c', streak: '#261c22',
    fleckAmt: 0, streakAmt: 0.75, poreAmt: 0.3, rings: 13, wobble: 0.07,
  },
];

// A hex colour as sRGB bytes.
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

export const kindOf = (id: string | null) => KINDS.find(k => k.id === id) ?? KINDS[0];

// A small swatch for the tray: end grain rings from an offset pith, then streaks.
export function swatch(k: Kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  if (!g) return c;
  const early = rgb(k.early), late = rgb(k.late);
  const img = g.createImageData(96, 96);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    const d = Math.hypot(x + 30, y + 50) / 96;
    const ring = (d * k.rings * 0.8 + 0.15 * Math.sin(x * 0.05 + y * 0.03)) % 1;
    const t = ring > 0.55 ? (ring - 0.55) / 0.45 : 0;
    const o = (y * 96 + x) * 4;
    for (let i = 0; i < 3; i++) img.data[o + i] = early[i] + (late[i] - early[i]) * t;
    img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (k.streakAmt > 0) {
    g.strokeStyle = k.streak;
    g.globalAlpha = k.streakAmt * 0.7;
    for (let i = 0; i < 3; i++) {
      g.lineWidth = 3 + i * 2;
      g.beginPath();
      g.arc(-30, -50, 70 + i * 22, 0, Math.PI / 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  return c;
}
