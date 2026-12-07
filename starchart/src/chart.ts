// Star catalog: the star tray's data, one ribbon through the groups of bodies (Tom, 2026-11-24).
// The shared Bar v3 tray draws it: shared/signal-tray.js.
// Each object shows its kind as a shaded mono icon (Tom, 2026-11-24), from glyphs.js.
// Inside a group, the objects run smallest to largest.

import { glyph } from './glyphs.ts';

// Star data: the class or stage, and the surface temperature (K).
// A black hole has no surface temperature: t is null.
// kind: how the swatch draws the body; a plain star leaves it out (Tom, 2026-11-24).
// brown, proto, wind, tzo, ringed, binary, dwarf, pulsar, hole, quasar.
export interface ChartEntry { kind?: string; t: number | null; cls: string; }
export interface ChartStarInput { value: string; name: string; colour: string; rsun: number; }

export const CHART: Record<string, ChartEntry> = {
  zetaoph: { t: 34000, cls: 'O9.5 V' },
  regulus: { t: 12000, cls: 'B8 IV' },
  vega: { t: 9600, cls: 'A0 V' },
  sirius: { t: 9900, cls: 'A1 V' },
  procyon: { t: 6500, cls: 'F5 IV' },
  przyb: { t: 6600, cls: 'Ap star, chemically peculiar' },
  sun: { t: 5772, cls: 'G2 V' },
  epseri: { t: 5080, cls: 'K2 V' },
  proxima: { t: 3040, cls: 'M5.5 V' },
  luhman: { kind: 'brown', t: 1300, cls: 'L7.5 + T0.5' },
  wise: { kind: 'brown', t: 285, cls: 'Y4' },
  ttauri: { kind: 'proto', t: 4000, cls: 'K0 protostar' },
  arcturus: { t: 4290, cls: 'K1.5 III red giant' },
  rigel: { t: 12100, cls: 'B8 Ia supergiant' },
  hubblev1: { kind: 'cepheid', t: 5700, cls: 'Cepheid variable in the Andromeda Galaxy' },
  gaiabh1: { kind: 'dormant', t: 5850, cls: 'G dwarf round a dormant black hole' },
  etacar: { kind: 'bipolar', t: 9400, cls: 'luminous blue variable in the Homunculus Nebula' },
  betelgeuse: { t: 3600, cls: 'M1 Ia supergiant' },
  rlep: { kind: 'giant', t: 2290, cls: 'C7,6e carbon star, Hind\'s Crimson Star' },
  polaris: { kind: 'cepheid', t: 6015, cls: 'F7 Ib Cepheid, the North Star' },
  mira: { kind: 'tail', t: 3100, cls: 'M7 IIIe pulsing red giant, a 13 ly tail' },
  vycma: { t: 3490, cls: 'M5 Ia hypergiant' },
  wr124: { kind: 'wind', t: 44700, cls: 'WN8h Wolf-Rayet' },
  tzo: { kind: 'tzo', t: 3500, cls: 'Thorne–Żytkow object, predicted' },
  fomalhaut: { kind: 'ringed', t: 8590, cls: 'A3 V, a dust belt' },
  j1407: { kind: 'ringed', t: 4400, cls: 'K5 star eclipsed by 37+ giant rings' },
  betalyr: { kind: 'binary', t: 13300, cls: 'B7 II donor, interacting binary' },
  s5hvs1: { t: null, cls: 'A-type hypervelocity star' },
  siriusb: { kind: 'dwarf', t: 25000, cls: 'DA2 white dwarf' },
  ring: { kind: 'planetary', t: 125000, cls: 'planetary nebula round a white dwarf' },
  crab: { kind: 'remnant', t: null, cls: 'supernova remnant, the pulsar of 1054' },
  magnetar: { kind: 'magnetar', t: null, cls: 'magnetar, a soft gamma repeater' },
  neutron: { kind: 'pulsar', t: 700000, cls: 'neutron star' },
  cygx1: { kind: 'hole', t: null, cls: 'stellar black hole' },
  sgra: { kind: 'hole', t: null, cls: 'supermassive black hole' },
  qso: { kind: 'quasar', t: null, cls: 'quasar' },
  st218: { t: 3200, cls: 'red supergiant, the largest known' },
  wohg64: { kind: 'cocoon', t: 3400, cls: 'M7.5 red supergiant in a dust torus' },
  quasi: { kind: 'core', t: 4000, cls: 'quasi-star, a model' },
  wr140: { kind: 'shells', t: 70000, cls: 'Wolf-Rayet and O star, colliding winds' },
  vfts352: { kind: 'binary', t: null, cls: 'two O stars in contact' },
  xxtri: { t: 4620, cls: 'K0 III giant, giant starspots' },
  epsaur: { kind: 'disc', t: 7750, cls: 'F0 supergiant, eclipsed by a dark disc' },
  mothra: { kind: 'arc', t: 5250, cls: 'yellow hypergiant and blue supergiant, lensed' },
  uhz1: { kind: 'arc', t: null, cls: 'galaxy with a feeding black hole, lensed' },
  momz14: { kind: 'arc', t: null, cls: 'galaxy, the most distant known' },
  eincross: { kind: 'cross', t: null, cls: 'quasar lensed four times by a near galaxy' },
  v838: { kind: 'echo', t: 3300, cls: 'red supergiant after a merger, in its light echo' },
  earendel: { kind: 'arc', t: 14500, cls: 'B star, lensed, the most distant known' },
  powehi: { kind: 'hole', t: null, cls: 'supermassive black hole, the first imaged' },
  gargantua: { kind: 'hole', t: null, cls: 'supermassive black hole, Interstellar' },
};

const fmtR = (rsun: number, value: string) => {
  if (value === 'neutron') return '24 km wide';
  if (value === 'magnetar') return 'about 20 km wide';
  if (value === 'crab') return 'nebula 11 ly wide';
  if (value === 'ring') return 'nebula about 1 ly wide';
  // A black hole's width is its event horizon's.
  if (value === 'cygx1') return 'horizon 125 km wide';
  if (value === 'sgra') return 'horizon 18 suns wide';
  if (value === 'qso') return 'horizon 1 100 suns wide';
  if (rsun >= 10) return `${Math.round(rsun).toLocaleString('en').replace(/,/g, ' ')} suns wide`;
  if (rsun > 1) return `${+rsun.toFixed(1)} suns wide`;
  if (rsun === 1) return '1 sun wide';
  return `${rsun < 0.01 ? rsun.toFixed(4) : rsun} of the sun wide`;
};
const fmtT: (t: number | null | undefined) => string | null = t => t == null ? null : `${t.toLocaleString('en').replace(/,/g, ' ')} K`;

// A body's size in the tray, 0 (the pulsar) to 1 (the quasi-star), on a log scale of radius.
// The power spreads the large end, so a giant stands clearly over a dwarf (Tom, 2026-11-24).
const sizeOf: (rsun: number) => number = rsun => Math.min(1, Math.max(0, (Math.log10(rsun) + 4.8) / 9.3)) ** 1.4;

// The groups, by kind of body; an object in none of them joins "More".
const GROUPS: [string, string[]][] = [
  ['Stars', ['proxima', 'epseri', 'j1407', 'sun', 'xxtri', 'procyon', 'przyb', 'sirius', 'fomalhaut', 's5hvs1', 'vega', 'regulus', 'zetaoph']],
  ['Giants', ['arcturus', 'polaris', 'hubblev1', 'rigel', 'mira', 'betelgeuse', 'rlep', 'tzo', 'vycma', 'wohg64', 'st218']],
  ['Newborn and failed', ['wise', 'luhman', 'ttauri']],
  ['Pairs and winds', ['betalyr', 'vfts352', 'wr124', 'wr140', 'epsaur', 'etacar', 'gaiabh1']],
  ['Dead stars', ['magnetar', 'neutron', 'crab', 'siriusb', 'ring']],
  ['Black holes', ['cygx1', 'sgra', 'qso', 'powehi', 'gargantua']],
  ['Far and strange', ['v838', 'quasi', 'earendel', 'mothra', 'uhz1', 'momz14', 'eincross']],
];

// The tile's picture holds the flat icon until its rendered portrait arrives.
const PICTURES = new Map<string, HTMLSpanElement>();
function picture(id: string) {
  const el = document.createElement('span');
  el.className = 'sl-pic';
  el.innerHTML = glyph(id);
  PICTURES.set(id, el);
  return el;
}

// The tray shows the scene's own alpha portraits (Tom, 2026-11-30).
// They render once, on the tray's first opening, in a second WebGL context.
let portraits: Promise<void> | null = null;
export function fillPortraits() {
  if (portraits) return portraits;
  portraits = (async () => {
    const { renderScenePortraits } = await import('./scene-portrait.ts');
    const studio = await renderScenePortraits([...PICTURES.keys()], (id, blob) => {
      const el = PICTURES.get(id)!;
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.onload = () => { el.prepend(img); el.classList.add('has-portrait'); };
      img.src = URL.createObjectURL(blob);
    });
    // The tray needs no hover loop, so the context goes now.
    studio?.dispose();
  })().catch(error => console.error('Star Chart portraits:', error));
  return portraits;
}

/**
 * The star tray's tiles, group by group, smallest to largest in each.
 * @param {{ value: string, name: string, colour: string, rsun: number }[]} stars
 */
export function chartItems(stars: ChartStarInput[]) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../chart.css', import.meta.url).href;
  document.head.append(link);
  const byId = new Map(stars.map(s => [s.value, s]));
  const placed = new Set(GROUPS.flatMap(g => g[1]));
  return [...GROUPS.map(([name, ids]): [string, string[]] => [name, ids.filter(id => byId.has(id))]),
    ['More', stars.filter(s => !placed.has(s.value)).map(s => s.value)] as [string, string[]]]
    .flatMap(([name, ids]) => [...ids].sort((a, b) => byId.get(a)!.rsun - byId.get(b)!.rsun).map(id => {
      const s = byId.get(id)!, c: Partial<ChartEntry> = CHART[id] || {};
      return {
        value: id, label: s.name, group: name, colour: s.colour,
        // Each body stands at its own size, smallest to largest (Tom, 2026-11-24).
        size: sizeOf(s.rsun),
        preview: picture(id),
        aria: [s.name, c.cls, fmtT(c.t), fmtR(s.rsun, id)].filter(Boolean).join(', '),
      };
    }));
}
