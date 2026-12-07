// What the card and the article say about each object.
// Sources: each object's Wikipedia article (the wiki URL), December 2026.
// Sizes are the articles' isophotal diameters; "about" marks an estimate.
// Look-back from redshift: flat universe, H0 67.7, matter 0.31.
// compare: the object's diameter in Milky Way diameters (26.8 kpc).
import type { CatalogFact } from '../../shared/catalog/types.js';
import { byId } from './objects.ts';
import { colourOf } from './ui/tint.ts';

// The Milky Way's D25 diameter, in kpc.
const MW_KPC = 26.8;
// The universe's age, in years.
export const AGE = 13.8e9;

// What the look-back line shows: when the light left, in years.
// 0 is now; 'all' lights the whole line.
export type Lookback = number | 'all';

type Entry = Omit<CatalogFact, 'id' | 'name' | 'colour' | 'compare'> & { kpc: number | null; light: Lookback; ago: string | null };

const W = 'https://en.wikipedia.org/wiki/';

const ENTRIES: Record<string, Entry> = {
  milkyway: {
    type: 'barred spiral galaxy', place: 'SB(rs)bc', latin: null, kpc: null, light: 0, ago: null,
    rows: [['size', '87,400 ly across'], ['mass', '1.15 × 10¹² M☉'], ['distance', 'the Sun is about 27,000 ly from its centre'],
      ['stars', '100 to 400 billion']],
    wiki: W + 'Milky_Way',
  },
  m31: {
    type: 'barred spiral galaxy', place: 'SAB(s)b', latin: 'M31, NGC 224', kpc: 46.56, light: 2.45e6, ago: '2.45 million years ago',
    rows: [['size', '152,000 ly across'], ['mass', '1.5 × 10¹² M☉'], ['distance', '2.45 million ly'], ['stars', 'about 1 trillion']],
    wiki: W + 'Andromeda_Galaxy',
  },
  m101: {
    type: 'spiral galaxy', place: 'SAB(rs)cd', latin: 'M101, NGC 5457', kpc: 77.31, light: 21.6e6, ago: '21.6 million years ago',
    rows: [['size', '252,000 ly across'], ['mass', 'about 100 billion M☉ in its disc'], ['distance', '21.6 million ly'], ['stars', 'about 1 trillion']],
    wiki: W + 'Pinwheel_Galaxy',
  },
  m87: {
    type: 'supergiant elliptical galaxy', place: 'E0', latin: 'Virgo A, NGC 4486', kpc: 40.55, light: 53.5e6, ago: '53.5 million years ago',
    rows: [['size', '132,000 by 105,000 ly'], ['mass', '2.4 × 10¹² M☉ within 104,000 ly of its centre'], ['distance', '53.5 million ly']],
    wiki: W + 'Messier_87',
  },
  ic1101: {
    type: 'supergiant lenticular galaxy', place: 'cD', latin: 'UGC 9752', kpc: 169.61, light: 1.07e9, ago: 'about 1.07 billion years ago',
    rows: [['size', '403,000 to 553,000 ly across'], ['distance', '1.13 billion ly, redshift 0.078']],
    wiki: W + 'IC_1101',
  },
  hoag: {
    type: 'ring galaxy', place: '(RP)E0', latin: 'PGC 54559', kpc: 45.41, light: 0.594e9, ago: 'about 594 million years ago',
    rows: [['size', '148,000 by 87,400 ly'], ['mass', 'about 700 billion M☉'], ['distance', 'about 600 million ly, redshift 0.042']],
    wiki: W + 'Hoag%27s_Object',
  },
  cartwheel: {
    type: 'ring galaxy', place: 'S pec (Ring)', latin: 'ESO 350-40', kpc: 57.69, light: 0.427e9, ago: 'about 427 million years ago',
    rows: [['size', '188,200 ly across'], ['mass', '2.9 to 4.8 billion M☉'], ['distance', 'about 500 million ly, redshift 0.030']],
    wiki: W + 'Cartwheel_Galaxy',
  },
  sombrero: {
    type: 'spiral galaxy', place: 'SA(s)a', latin: 'M104, NGC 4594', kpc: 32.32, light: 31.1e6, ago: '31.1 million years ago',
    rows: [['size', '105,400 by 56,900 ly'], ['mass', 'about 800 billion M☉'], ['distance', '31.1 million ly']],
    wiki: W + 'Sombrero_Galaxy',
  },
  web: {
    type: 'the large-scale structure of the universe', place: null, latin: null, kpc: 28.5e6, light: 'all', ago: null,
    rows: [['size', 'fills the observable universe, 93 billion ly across'], ['mass', '1.5 × 10⁵³ kg of ordinary matter in view'],
      ['distance', 'all round us']],
    wiki: W + 'Large-scale_structure_of_the_universe',
  },
};

// The card keeps these rows; the article holds them all.
export const CARD_ROWS = ['size', 'mass', 'distance'];

// The kit's record for one object; an object with no entry yet gives null.
export function factOf(id: string): CatalogFact | null {
  const e = ENTRIES[id];
  if (!e) return null;
  const o = byId(id);
  return {
    id, name: o.name, type: e.type, place: e.place, latin: e.latin, rows: e.rows, wiki: e.wiki,
    colour: colourOf(id, o.colour), compare: e.kpc == null ? null : e.kpc / MW_KPC,
  };
}

// When the object's light left it, and its words.
export function lightOf(id: string): { light: Lookback; ago: string | null } | null {
  const e = ENTRIES[id];
  return e ? { light: e.light, ago: e.ago } : null;
}
