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
  // How close the streaks lie across the grain; 1 is walnut's.
  streakFreq?: number;
  // How much smoother a fresh cut is than beech: 0 none, 1 mirror.
  gloss?: number;
  // Ray size against beech's; oak rays are larger.
  fleckSize?: number;
  // Stone: early, late, streak and fleck become four mineral bands.
  stone?: boolean;
  // Ember: the glow colour in the cracks and its strength.
  glow?: string; glowAmt?: number;
  // Amber heart: the resin colour, and the heart's radius from the spindle.
  amber?: string; heart?: number;
  // Weeping heartwood: the sap colour; the heart's radius is heart.
  sap?: string;
  // Watching burl: the iris colour; the eyes need burl.
  iris?: string;
  // Star wood: stars and nebula; streak and fleck colour the nebula.
  stars?: boolean;
  // Ringless wood: one even tone, no grain at all.
  ringless?: boolean;
  // Elder heartwood: countless fine rings, darker with depth, a gold silk sheen from fleck.
  elder?: boolean;
  // Rings per scene unit, and how much they wander.
  rings: number; wobble: number;
  // Burl: how much the grain swirls (0 to 1), and the colour of its eyes.
  burl?: number; eye?: string;
  // Spalting: how strong (0 to 1), the zone line colour, the stain colour.
  spalt?: number; line?: string; stain?: string;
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
  {
    id: 'burl', name: 'Burl', group: 'Real', about: 'A wart off the trunk: swirls and dark eyes',
    early: '#8e4a2a', late: '#5e2a17', fleck: '#5e2a17', streak: '#5e2a17',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0.18, rings: 30, wobble: 0.05, burl: 1, eye: '#1e0f08',
  },
  {
    id: 'spalted', name: 'Spalted maple', group: 'Real', about: 'Pale maple a fungus drew on: black lines, grey stains',
    early: '#d8bd96', late: '#c2a07a', fleck: '#b8946c', streak: '#b8946c',
    fleckAmt: 0.15, streakAmt: 0, poreAmt: 0.08, rings: 18, wobble: 0.03,
    spalt: 1, line: '#17120e', stain: '#8e8b84',
  },
  {
    id: 'olive', name: 'Olive', group: 'Real', about: 'Honey yellow, with wild dark streaks',
    early: '#cdae78', late: '#a9844e', fleck: '#a9844e', streak: '#3a2215',
    fleckAmt: 0, streakAmt: 0.9, poreAmt: 0.1, rings: 16, wobble: 0.12, streakFreq: 2.6,
  },
  {
    id: 'ebony', name: 'Ebony', group: 'Real', about: 'Near black, dense and fine: it cuts to a shine',
    early: '#120f0e', late: '#0b0908', fleck: '#0b0908', streak: '#2e221b',
    fleckAmt: 0, streakAmt: 0.35, poreAmt: 0.05, rings: 30, wobble: 0.03, gloss: 0.6,
  },
  {
    id: 'bogoak', name: 'Bog oak', group: 'Strange', about: 'Oak that lay five thousand years in a bog: grey black, silver rays',
    early: '#3a3430', late: '#221e1b', fleck: '#77716a', streak: '#221e1b',
    fleckAmt: 0.5, streakAmt: 0, poreAmt: 0.35, rings: 14, wobble: 0.05, fleckSize: 2.4, gloss: 0.1,
  },
  {
    id: 'petrified', name: 'Petrified wood', group: 'Strange', about: 'A tree that turned to stone: rust, grey and cream, hard as glass',
    early: '#d9c9a8', late: '#9a4a2a', fleck: '#2c2522', streak: '#7d7b78',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0, rings: 20, wobble: 0.08, gloss: 0.85, stone: true,
  },
  {
    id: 'ember', name: 'Ember wood', group: 'Strange', about: 'Charred black and still burning: the cracks glow',
    early: '#1d1512', late: '#100b09', fleck: '#100b09', streak: '#100b09',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0.12, rings: 18, wobble: 0.05, glow: '#ff5a14', glowAmt: 3,
  },
  {
    id: 'amber', name: 'Amber heart', group: 'Strange', about: 'Plain pine outside; turn it down to a heart of clear amber',
    early: '#e3c393', late: '#b5824c', fleck: '#b5824c', streak: '#b5824c',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0.06, rings: 9, wobble: 0.05,
    amber: '#c27408', heart: 0.27, glow: '#ff8a14', glowAmt: 0.15,
  },
  {
    id: 'weeping', name: 'Weeping heartwood', group: 'Forbidden', about: 'Cut into its heart and it weeps red sap',
    early: '#d6c0b0', late: '#b39484', fleck: '#b39484', streak: '#b39484',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0.1, rings: 14, wobble: 0.05,
    sap: '#8a0e12', heart: 0.33,
  },
  {
    id: 'watching', name: 'Watching burl', group: 'Forbidden', about: 'A burl full of eyes, and every one follows you',
    early: '#6e3a22', late: '#40190d', fleck: '#40190d', streak: '#40190d',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0.18, rings: 30, wobble: 0.05, burl: 1, eye: '#1a0c06', iris: '#b39a3a',
  },
  {
    id: 'star', name: 'Star wood', group: 'Forbidden', about: 'Night sky all the way through: every cut finds new stars',
    early: '#0b1024', late: '#04060e', fleck: '#1e6a78', streak: '#5a2a7a',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0.05, rings: 12, wobble: 0.06, gloss: 0.5,
    stars: true, glow: '#cfe0ff', glowAmt: 2.5,
  },
  {
    id: 'ringless', name: 'Ringless wood', group: 'Forbidden', about: 'A tree that never knew a season: no rings, no grain, nothing',
    early: '#c4bdb0', late: '#c4bdb0', fleck: '#c4bdb0', streak: '#c4bdb0',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0, rings: 1, wobble: 0, gloss: 0.35, ringless: true,
  },
  {
    id: 'elder', name: 'Elder heartwood', group: 'Forbidden', about: 'From the oldest tree: rings too fine to count, darker the deeper you cut',
    early: '#5e5140', late: '#362c20', fleck: '#d0aa50', streak: '#362c20',
    fleckAmt: 0, streakAmt: 0, poreAmt: 0.05, rings: 60, wobble: 0.03, gloss: 0.3, elder: true,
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
    let d = Math.hypot(x + 30, y + 50) / 96;
    // Burl swirls the rings round small knots.
    if (k.burl) d += k.burl * (0.12 * Math.sin(x * 0.21 + Math.sin(y * 0.17) * 2) + 0.08 * Math.cos(y * 0.25 + x * 0.07));
    const ring = (d * k.rings * 0.8 + 0.15 * Math.sin(x * 0.05 + y * 0.03)) % 1;
    const t = ring > 0.55 ? (ring - 0.55) / 0.45 : 0;
    const o = (y * 96 + x) * 4;
    for (let i = 0; i < 3; i++) img.data[o + i] = early[i] + (late[i] - early[i]) * t;
    img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (k.spalt) {
    // Spalting: a grey stain, then black lines that wander.
    let s = 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = k.stain ?? '#8e8b84';
    g.globalAlpha = 0.45;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(r() * 96, r() * 96, 14 + r() * 16, 8 + r() * 10, r() * 3, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    g.strokeStyle = k.line ?? '#17120e';
    g.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(r() * 96, -4);
      g.bezierCurveTo(r() * 96, 30, r() * 96, 66, r() * 96, 100);
      g.stroke();
    }
  }
  if (k.stars) {
    // A nebula cloud and a scatter of stars.
    const n = g.createRadialGradient(60, 40, 2, 60, 40, 40);
    n.addColorStop(0, k.streak);
    n.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = n;
    g.fillRect(0, 0, 96, 96);
    let s = 13;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) {
      const b = r();
      g.fillStyle = `rgba(220,230,255,${0.3 + 0.7 * b})`;
      g.fillRect(r() * 96, r() * 96, b > 0.85 ? 2 : 1, b > 0.85 ? 2 : 1);
    }
  }
  if (k.iris) {
    // Eyes: a white ball, an iris, a pupil turned the same way.
    let s = 3;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6; i++) {
      const x = 10 + r() * 76, y = 10 + r() * 76, e = 6 + r() * 3;
      g.fillStyle = '#2a1209';
      g.beginPath(); g.arc(x, y, e + 1.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d8ccb0';
      g.beginPath(); g.arc(x, y, e, 0, Math.PI * 2); g.fill();
      g.fillStyle = k.iris;
      g.beginPath(); g.arc(x + 1.5, y + 1, e * 0.58, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#050302';
      g.beginPath(); g.arc(x + 1.5, y + 1, e * 0.25, 0, Math.PI * 2); g.fill();
    }
  }
  if (k.burl && k.eye && !k.iris) {
    // Eyes: small dark knots, each in a pale ring.
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 22; i++) {
      const x = r() * 96, y = r() * 96, e = 1 + r() * 1.6;
      g.fillStyle = 'rgba(255,220,170,0.18)';
      g.beginPath(); g.arc(x, y, e * 2.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = k.eye;
      g.beginPath(); g.arc(x, y, e, 0, Math.PI * 2); g.fill();
    }
  }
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
  if (k.sap) {
    // The heart: dark red, with drops of sap.
    g.fillStyle = k.sap;
    g.beginPath(); g.arc(48, 48, 32, 0, Math.PI * 2); g.fill();
    let s = 5;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) {
      const x = 48 + (r() - 0.5) * 44, y = 48 + (r() - 0.5) * 44;
      g.fillStyle = '#c21a1e';
      g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,220,220,0.7)';
      g.beginPath(); g.arc(x - 0.8, y - 0.8, 0.8, 0, Math.PI * 2); g.fill();
    }
  }
  if (k.amber) {
    // The heart: a disc of resin, lit from inside.
    const a = g.createRadialGradient(48, 48, 4, 48, 48, 28);
    a.addColorStop(0, '#ffc060');
    a.addColorStop(1, k.amber);
    g.fillStyle = a;
    g.beginPath(); g.arc(48, 48, 28, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(70,40,15,0.6)';
    g.lineWidth = 3;
    g.stroke();
  }
  return c;
}
