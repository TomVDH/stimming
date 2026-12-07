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
    rows: [['size', '403,000 to 553,000 ly across'], ['distance', '1.15 billion ly, redshift 0.078']],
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
// idea, from: a short card's lines on a view past the web.
export const CARD_ROWS = ['size', 'mass', 'distance', 'idea', 'from'];

// The short cards for the web's zoom-out views: no article, no size chart.
// Keys: edge, mirror, or a threshold's id. Source: each wiki URL.
type Short = { name: string; type: string; rows: [string, string][]; wiki: string | null; light: Lookback | null; ago: string | null };
const SHORT: Record<string, Short> = {
  edge: {
    name: 'Observable universe', type: 'all we can see: a ball round the Earth',
    rows: [['size', 'about 93 billion ly across'], ['idea', 'light from farther away has not had time to reach us']],
    wiki: W + 'Observable_universe', light: AGE, ago: '13.8 billion years ago',
  },
  mirror: {
    name: 'A wraparound universe', type: 'an idea: space may close on itself',
    rows: [['idea', 'light could reach us by more than one path, so a far galaxy would show more than once'], ['from', 'the shape of the universe; a 3-torus is flat but finite']],
    wiki: W + 'Shape_of_the_universe', light: null, ago: null,
  },
  bubbles: {
    name: 'Bubble universes', type: 'an idea: eternal inflation',
    rows: [['idea', 'inflation never stops everywhere; new universes form as bubbles, far out of reach'], ['from', 'a claimed mark of a collision in WMAP data did not hold up in Planck data']],
    wiki: W + 'Eternal_inflation', light: null, ago: null,
  },
  render: {
    name: 'Render distance', type: 'a joke on the simulation hypothesis',
    rows: [['idea', 'if the world is a computer simulation, what lies past the view may not be loaded'], ['from', 'Nick Bostrom’s simulation argument, 2003']],
    wiki: W + 'Simulation_hypothesis', light: null, ago: null,
  },
  foam: {
    name: 'Quantum foam', type: 'an idea: spacetime churns at the smallest scale',
    rows: [['idea', 'pairs of particles and antiparticles form and vanish all the time'], ['from', 'John Wheeler, 1955']],
    wiki: W + 'Quantum_foam', light: null, ago: null,
  },
  hollow: {
    name: 'The hollow universe', type: 'an old idea, turned inside out',
    rows: [['idea', 'a concave Hollow Earth: we live on the inside of a shell, with the sky at its centre'], ['from', 'Cyrus Teed, 1869']],
    wiki: W + 'Hollow_Earth', light: null, ago: null,
  },
  branes: {
    name: 'Colliding branes', type: 'an idea: the ekpyrotic universe',
    rows: [['idea', 'our universe rides a membrane; when it hits another, a Big Bang begins'], ['from', 'Khoury, Ovrut, Steinhardt and Turok, 2001']],
    wiki: W + 'Ekpyrotic_universe', light: null, ago: null,
  },
  firmament: {
    name: 'The firmament', type: 'an old idea: a solid dome over the world',
    rows: [['idea', 'a vault that holds back the waters above from the Earth below'], ['from', 'Ancient Near Eastern and Biblical cosmology']],
    wiki: W + 'Firmament', light: null, ago: null,
  },
  hole: {
    name: 'Inside a black hole', type: 'an idea: black hole cosmology',
    rows: [['idea', 'the observable universe could be the inside of a black hole'], ['from', 'Raj Pathria, 1972']],
    wiki: W + 'Black_hole_cosmology', light: null, ago: null,
  },
  globe: {
    name: 'The snow globe', type: 'a joke: the universe as a souvenir',
    rows: [['idea', 'shake it and the galaxies lift like snow, then settle'], ['from', 'snow globes date back to at least 1878, in Paris']],
    wiki: W + 'Snow_globe', light: null, ago: null,
  },
  aeons: {
    name: 'Cycles of aeons', type: 'an idea: conformal cyclic cosmology',
    rows: [['idea', 'each universe’s far future becomes the Big Bang of the next, without end'], ['from', 'Roger Penrose; not accepted by most cosmologists']],
    wiki: W + 'Conformal_cyclic_cosmology', light: null, ago: null,
  },
  zoo: {
    name: 'The zoo', type: 'an idea: the zoo hypothesis',
    rows: [['idea', 'aliens may watch us and keep quiet, as people watch animals in a zoo'], ['from', 'one answer to the Fermi paradox']],
    wiki: W + 'Zoo_hypothesis', light: null, ago: null,
  },
  studio: {
    name: 'The studio set', type: 'a joke: the universe as a stage',
    rows: [['idea', 'the sky is a painted drop; our universe hangs on a wire as a prop']],
    wiki: null, light: null, ago: null,
  },
  dragons: {
    name: 'Here be dragons', type: 'an old phrase for the unknown',
    rows: [['idea', 'old maps drew monsters where no one had been'], ['from', 'the Hunt-Lenox Globe, 1508, the only known use: HIC SUNT DRACONES']],
    wiki: W + 'Here_be_dragons', light: null, ago: null,
  },
  desk: {
    name: 'The desk toy', type: 'a joke: the universe as this toy',
    rows: [['idea', 'our universe is one icon on this menu, on a monitor on a desk at night']],
    wiki: null, light: null, ago: null,
  },
};

// True for a view past the web: its card has no article.
export const isShort = (id: string) => id in SHORT;

// The kit's record for one object; an object with no entry yet gives null.
export function factOf(id: string): CatalogFact | null {
  const sh = SHORT[id];
  if (sh) {
    return { id, name: sh.name, type: sh.type, place: null, latin: null, rows: sh.rows, wiki: sh.wiki,
      colour: colourOf('web', byId('web').colour), compare: null };
  }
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
  const e = ENTRIES[id] ?? SHORT[id];
  return e && e.light != null ? { light: e.light, ago: e.ago } : null;
}
