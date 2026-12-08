// A song per world, on the Planetarium's score engine (score.ts).
// Tom (2026-12-07): 'gentle yet striking vangelis - bladerunner / jackwall/samhulcik like synths';
// (2026-12-08): 'up to 5 chords -- using classical musical progressions, mass effect, vangelis inspired', no saw, no warble.
// Each world's key and song come from its story, not its size ('planets have stories, vibes and legacies').
// A song is up to five chords and eight bars; notes are semitones over the key.
// Tune them in the synth lab (planetarium/lab.html); its Copy gives blocks for SCORE below.
import type { WorldId } from './world/bodies.ts';
import type { Chord, Part, Score } from './score.ts';
import { voice, nameOf, type Colour, type Mode } from './theory.ts';

// A note name to Hz: 'A#3' is 233.08.
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const hzOf = (n: string) => {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  if (!m) return 220;
  return 440 * 2 ** ((NAMES.indexOf(m[1]) - 9) / 12 + (+m[2] - 4));
};
export const noteNames = () => { const out: string[] = []; for (let o = 2; o <= 4; o++) for (const n of NAMES) out.push(n + o); return out; };

export interface WorldScore { key: string; story: string; s: Omit<Score, 'norm'> }
const _ = null;
// Chords by numeral and colour, each voiced near the last (theory.ts).
type Step = [roman: string, colour: Colour, beats: number, lead?: (number | null)[]];
// A form: the song's chords played once per section, each section leaving some parts out.
// Up to 24 bars (Tom, 2026-12-08: 'Up to 24 bars -- more variation').
export type Form = Part[][];
// Rise: an intro of pad, bass and chime, then everything.
const RISE: Form = [['lead', 'arp', 'beat'], []];
// Build: the intro, then the tune joins, then the arpeggio and the drums.
const BUILD: Form = [['lead', 'arp', 'beat'], ['arp', 'beat'], []];
// Wave: everything, a breakdown of pad, lead and chime, then everything again.
const WAVE: Form = [[], ['bass', 'arp', 'beat'], []];
function song(mode: Mode, steps: Step[], form: Form = [[]]): Chord[] {
  let prev: number[] | null = null;
  return form.flatMap(off => steps.map(([roman, colour, beats, lead]) => {
    const v = voice(roman, colour, mode, prev)!;
    prev = v.pad;
    return { name: nameOf(roman, colour), roman, colour, beats, pad: v.pad, bass: v.bass, ...(lead ? { lead } : {}), ...(off.length ? { off } : {}) };
  }));
}
// A song from its tempo, mode and chords, each part a patch on a quiet base: a warm pad, a bass, no arpeggio.
type Parts = Omit<Score, 'norm' | 'bpm' | 'mode' | 'chords'>;
const BASE: Parts = {
  pad: { tone: 'warm', level: 1, attack: 2, release: 4, bright: 0.5, swell: 0.4, width: 0.8 },
  bass: { level: 0.7, pattern: 'hold' },
  beat: { level: 0, pattern: 'motorik' },
  arp: { level: 0, tone: 'harp', pattern: 'up', per: 2, oct: 1, decay: 0.4, echo: 0.35 },
  lead: { level: 0.8, tone: 'epiano', oct: 0, glide: 0 },
  chime: { level: 0.2 },
  room: { size: 9, wet: 0.9 },
  gain: 1,
};
type Patch = { form?: Form; beat?: Partial<NonNullable<Parts['beat']>>; pad?: Partial<Parts['pad']>; bass?: Partial<Parts['bass']>; arp?: Partial<Parts['arp']>; lead?: Partial<Parts['lead']>; chime?: Partial<Parts['chime']>; room?: Partial<Parts['room']> };
const S = (bpm: number, mode: Mode, steps: Step[], o: Patch = {}): Omit<Score, 'norm'> => ({
  bpm, mode, chords: song(mode, steps, o.form ?? RISE),
  pad: { ...BASE.pad, ...o.pad }, bass: { ...BASE.bass, ...o.bass }, beat: { ...BASE.beat!, ...o.beat }, arp: { ...BASE.arp, ...o.arp },
  lead: { ...BASE.lead, ...o.lead }, chime: { ...BASE.chime, ...o.chime }, room: { ...BASE.room, ...o.room }, gain: 1,
});

// Earth sits in the Sun's key, A sharp; many keys are set against it, or against the world a moon serves.
export const SCORE: Partial<Record<WorldId, WorldScore>> = {
  earth: {
    key: 'A#3', story: "Home, the Pale Blue Dot. The Baroque circle of fifths in A sharp minor: i, iv, VII, III, VI, each chord a fifth below the last, as Bach and Vivaldi walk it. It builds as Vangelis does: a warm pad alone, then an electric piano line, then a harp cascading in triplets over a soft heartbeat. In the Sun's key.",
    s: S(48, 'minor', [['i', 'add9', 6, [19, 17, 15]], ['iv', '7', 6, [17, _, 15]], ['VII', 'add9', 6, [14, 15, 17]], ['III', '7', 6, [20, 19, _]], ['VI', '7', 6, [17, 15, _]]],
      { form: BUILD, pad: { attack: 2.5, swell: 0.5 }, bass: { level: 0.8 }, arp: { level: 0.45, tone: 'harp', pattern: 'cascade', per: 3, decay: 0.5, echo: 0.3 }, beat: { level: 0.45, pattern: 'heart' }, lead: { level: 0.9 }, chime: { level: 0.3 }, room: { size: 8 } }),
  },
  pluto: {
    key: 'B3', story: "The loved underdog: demoted in 2006, a heart on its face (New Horizons, 2015). The opening of Pachelbel's Canon, I, V, vi, iii, IV, in glass, far and tender; a slow twinkle and a bell that sings now and then, after an intro of glass alone.",
    s: S(54, 'major', [['I', 'add9', 6, [19, _, 16]], ['V', 'triad', 6, [14, _, _]], ['vi', 'triad', 6, [16, _, 12]], ['iii', 'triad', 6, [11, _, _]], ['IV', 'add9', 6, [12, 14, _]]],
      { pad: { tone: 'glass', attack: 3, release: 5, bright: 0.6, swell: 0.3, width: 1 }, arp: { level: 0.5, tone: 'bell', pattern: 'updown', per: 2, decay: 0.6, echo: 0.4 }, lead: { tone: 'bell' }, room: { size: 11, wet: 1.1 } }),
  },
  jupiter: {
    key: 'C3', story: "The giant: more than twice the mass of every other planet together, a storm wider than Earth raging for centuries, a core no probe has seen. C minor at Largo: i, VI, the Neapolitan flat II that Beethoven and Chopin used for shadow, then V held and released. A dark organ and a deep bass; a horn joins, then a slow harp and a half-time drum like timpani.",
    s: S(50, 'minor', [['i', 'add9', 8, [19, _, 20, 19]], ['VI', '7', 6, [15, _]], ['♭II', 'triad', 6, [20, _, 17]], ['V', 'sus4', 4, [17, _]], ['V', 'triad', 4, [14, 11]]],
      { form: BUILD, pad: { tone: 'organ', attack: 3.5, release: 6, bright: 0.25, swell: 0.7, width: 1 }, bass: { level: 1.2 }, beat: { level: 0.5, pattern: 'half' }, arp: { level: 0.3, tone: 'harp', pattern: 'down', per: 1, oct: 0, decay: 1.2, echo: 0.5 }, lead: { tone: 'horn', glide: 0.25 }, chime: { level: 0.15 }, room: { size: 14, wet: 1.3 } }),
  },
  mercury: {
    key: 'E3', story: "The messenger, scorched at the Sun's door, the quickest world. The Andalusian cadence, i, VII, VI, V, falling step by step like Spanish heat. It builds like a Kraftwerk track: the pad, then the flute, then an octave bass, a sixteenth-note pluck and a motorik drum.",
    s: S(120, 'minor', [['i', 'add9', 8, [19, _]], ['VII', 'triad', 8], ['VI', 'triad', 8], ['V', 'triad', 8, [23, _]]],
      { form: BUILD, pad: { tone: 'hollow', level: 0.8, attack: 0.6, release: 1.5, bright: 0.9, swell: 0.6 }, bass: { pattern: 'octave' }, beat: { level: 0.5, pattern: 'motorik' }, arp: { level: 0.9, tone: 'pluck', pattern: 'rise', per: 4, decay: 0.18, echo: 0.35 }, lead: { level: 0.6, tone: 'flute', glide: 0.08 }, chime: { level: 0.3 }, room: { size: 6, wet: 0.7 } }),
  },
  moon: {
    key: 'F3', story: "The one other world we walked on: 'magnificent desolation'. A fifth over home, Adagio in F: I add9, vi, IV add9, V sus4. A glass pad, a bell that steps like boots in dust, a wide empty room.",
    s: S(60, 'major', [['I', 'add9', 8, [19, _, 16, _]], ['vi', 'triad', 6, [14, _]], ['IV', 'add9', 8, [12, 17, _]], ['V', 'sus4', 6, [19, _]]],
      { pad: { tone: 'glass', bright: 0.5, attack: 3, release: 5, width: 1 }, lead: { tone: 'bell' }, chime: { level: 0.3 }, room: { size: 12, wet: 1.1 } }),
  },
  venus: {
    key: 'A#3', story: "Earth's twin gone wrong: beauty from afar, an acid furnace under it that killed every lander within hours. Earth's own key turned Phrygian: i, II, VI, i. Breath through a veil, a flute that sings like a siren.",
    s: S(56, 'phrygian', [['i', 'add9', 8, [7, 8, 7, _]], ['II', 'triad', 8, [8, 5, _]], ['VI', '7', 8, [3, 1, _]], ['i', 'sus2', 8, [0, _]]],
      { pad: { tone: 'air', bright: 0.35, swell: 0.5, attack: 3 }, bass: { level: 0.9 }, lead: { tone: 'flute', oct: 1, glide: 0.15 }, chime: { level: 0.1 }, room: { size: 10 } }),
  },
  mars: {
    key: 'D3', story: "The next frontier, and Opportunity's last words: 'my battery is low and it's getting dark'. D Dorian, minor with a hopeful lift: i, IV, VII, v. A plucked sequence runs ahead, as on a frontier world; an electric piano remembers.",
    s: S(96, 'dorian', [['i', 'add9', 8, [14, 15, 17, _]], ['IV', 'triad', 8, [19, 17]], ['VII', 'add9', 8, [12, 14]], ['v', 'triad', 4, [12, 10]], ['i', 'sus2', 4]],
      { form: BUILD, pad: { bright: 0.6, swell: 0.6 }, bass: { pattern: 'pulse' }, beat: { level: 0.4, pattern: 'half' }, arp: { level: 0.6, tone: 'pluck', pattern: 'rise', per: 4, decay: 0.15, echo: 0.4 }, room: { size: 9 } }),
  },
  phobos: {
    key: 'G#3', story: "Fear: the moon spiralling down, to be torn into a ring. A tritone off Mars, in Phrygian: i, II, i, v°. A marimba ticks downward like a clock running out.",
    s: S(72, 'phrygian', [['i', 'triad', 8], ['II', 'triad', 8], ['i', 'triad', 8], ['v°', 'triad', 8]],
      { beat: { level: 0.45, pattern: 'heart' }, pad: { tone: 'hollow', bright: 0.3 }, arp: { level: 0.6, tone: 'marimba', pattern: 'down', per: 3, oct: 0, decay: 0.2, echo: 0.3 }, room: { size: 6 } }),
  },
  io: {
    key: 'F#3', story: "Tidal torture: four hundred volcanoes, lakes of lava, sulphur snow. A tritone off Jupiter's C, in F sharp minor: i, the Neapolitan II that Jupiter uses, V7, VI. Hard plucks erupt over a hollow pad that flares on each chord.",
    s: S(108, 'minor', [['i', '5', 8], ['♭II', 'triad', 8], ['V', '7', 8], ['VI', 'triad', 8]],
      { form: BUILD, bass: { level: 1, pattern: 'pulse' }, beat: { level: 0.5, pattern: 'four' }, pad: { tone: 'hollow', bright: 0.8, swell: 0.8, attack: 0.8 }, arp: { level: 0.7, tone: 'pluck', pattern: 'rise', per: 4, decay: 0.14, echo: 0.4 }, chime: { level: 0.3 }, room: { size: 7 } }),
  },
  europa: {
    key: 'E3', story: "An ocean under the ice, the best hope for life beyond Earth; 'attempt no landing there'. E Dorian, hope inside the dark: i, IV, i, VII. Glass, ice crystals in a high bell, a flute that slides.",
    s: S(54, 'dorian', [['i', 'add9', 8, [19, _, 17, _]], ['IV', 'add9', 8, [21, _]], ['i', 'add9', 8, [19, 14]], ['VII', 'sus2', 8, [17, _]]],
      { pad: { tone: 'glass', bright: 0.6, attack: 3, width: 1 }, arp: { level: 0.4, tone: 'bell', pattern: 'updown', per: 1, oct: 2, decay: 0.8, echo: 0.5 }, lead: { tone: 'flute', glide: 0.2 }, room: { size: 12 } }),
  },
  ganymede: {
    key: 'G3', story: "The largest moon, bigger than Mercury, with a magnetic field of its own: the king's steady second, on the dominant of Jupiter's C. Mixolydian, heroic: I, VII, IV, I. A horn over a warm pad.",
    s: S(72, 'mixolydian', [['I', 'triad', 8, [12, 16, 19]], ['VII', 'triad', 8, [17, 14]], ['IV', 'add9', 8, [12, 9, _]], ['I', 'sus4', 4, [12, _]], ['I', 'triad', 4]],
      { form: BUILD, beat: { level: 0.45, pattern: 'half' }, pad: { bright: 0.55 }, lead: { tone: 'horn', glide: 0.12 }, room: { size: 10 } }),
  },
  callisto: {
    key: 'A2', story: "The most cratered face in the Solar System, unchanged for four billion years. Grave, the slowest pace: two bare chords, i and VI, held for four bars each. Breath and a deep bass, nothing else moves.",
    s: S(40, 'minor', [['i', '5', 16], ['VI', '5', 16]],
      { form: [[]], pad: { tone: 'air', bright: 0.3, attack: 6, release: 8, swell: 0.2 }, bass: { level: 0.8 }, chime: { level: 0.12 }, room: { size: 14, wet: 1.2 } }),
  },
  saturn: {
    key: 'D#3', story: "The jewel; old Kronos and time; Cassini's last dive into it in 2017. D sharp Lydian, weightless and wondering: I, II, vii, I. Glass, a harp turning like the rings, a flute's farewell.",
    s: S(60, 'lydian', [['I', 'add9', 8, [16, 18, 19, _]], ['II', 'triad', 8, [21, 18, _]], ['vii', 'triad', 8, [14, _, 11]], ['I', 'add9', 8, [16, 14, 12]]],
      { pad: { tone: 'glass', bright: 0.6, width: 1, attack: 3 }, arp: { level: 0.35, tone: 'harp', pattern: 'cascade', per: 3, decay: 0.6 }, lead: { tone: 'flute', glide: 0.15 }, chime: { level: 0.3 }, room: { size: 12 } }),
  },
  titan: {
    key: 'A#2', story: "An orange haze over methane seas, the early Earth; Huygens spoke from its ground in 2005. Earth's key an octave down, its circle of fifths half-remembered: i, VI, III, VII. Breath through haze, an electric piano far above.",
    s: S(50, 'minor', [['i', 'add9', 8, [26, 24, 22]], ['VI', '7', 8, [24, _]], ['III', '7', 8, [22, 19]], ['VII', 'triad', 8, [26, _]]],
      { beat: { level: 0.35, pattern: 'heart' }, pad: { tone: 'air', bright: 0.35, attack: 3 }, bass: { level: 0.8 }, room: { size: 11 } }),
  },
  rhea: {
    key: 'B3', story: "Quiet and pale, Saturn's second moon, perhaps with a faint ring of its own. B major, held open: I sus2, IV sus2, vi, V sus4. Glass and a glockenspiel, rarely.",
    s: S(60, 'major', [['I', 'sus2', 8, [12, _, _, 7]], ['IV', 'sus2', 8], ['vi', 'triad', 8, [9, _]], ['V', 'sus4', 8]],
      { pad: { tone: 'glass', bright: 0.5 }, lead: { tone: 'glock' }, room: { size: 9 } }),
  },
  dione: {
    key: 'D3', story: "It shares its orbit with two small moons, one ahead and one behind. D major: I, iii, IV, V. A kalimba and its echoes follow one another round, as the three moons do.",
    s: S(76, 'major', [['I', 'add9', 8], ['iii', 'triad', 8], ['IV', 'triad', 8], ['V', 'sus4', 4], ['V', 'triad', 4]],
      { beat: { level: 0.3, pattern: 'four' }, arp: { level: 0.5, tone: 'kalimba', pattern: 'updown', per: 2, decay: 0.5, echo: 0.6 }, room: { size: 9 } }),
  },
  enceladus: {
    key: 'F#3', story: "The bright moon that sprays its ocean into space from cracks at its south pole. F sharp Lydian: I, II, I, vii, II. Glass, and a quick rising bell for the geysers.",
    s: S(100, 'lydian', [['I', 'add9', 6], ['II', 'triad', 6], ['I', 'add9', 6], ['vii', 'triad', 6], ['II', 'triad', 8]],
      { beat: { level: 0.3, pattern: 'four' }, pad: { tone: 'glass', bright: 0.8 }, arp: { level: 0.7, tone: 'bell', pattern: 'rise', per: 4, decay: 0.3, echo: 0.45 }, chime: { level: 0.35 }, room: { size: 10 } }),
  },
  uranus: {
    key: 'E3', story: "Knocked on its side; found in 1781 by William Herschel, an oboist, organist and composer. The Baroque circle in E major, as Herschel's own music walks it: I, IV, vii°, iii, vi. An organ, a plucked continuo, a flute.",
    s: S(76, 'major', [['I', 'triad', 6, [16, 14]], ['IV', 'triad', 6, [12, 9]], ['vii°', 'triad', 6, [11, 14]], ['iii', 'triad', 6, [16, 11]], ['vi', 'triad', 8, [12, _]]],
      { form: WAVE, pad: { tone: 'organ', bright: 0.55, attack: 0.8, release: 2 }, arp: { level: 0.5, tone: 'pluck', pattern: 'alberti', per: 4, decay: 0.25, echo: 0.2 }, lead: { tone: 'flute' }, room: { size: 8 } }),
  },
  neptune: {
    key: 'C#3', story: "Found by mathematics before any eye saw it; Voyager 2's last world; the fastest winds known. C sharp minor, solemn: i, iv7, VI, V held and released. A horn that slides, and far bells like signals.",
    s: S(54, 'minor', [['i', 'add9', 8, [15, 14, _]], ['iv', '7', 8, [17, _]], ['VI', 'add9', 8, [19, 15]], ['V', 'sus4', 4, [14, _]], ['V', 'triad', 4, [11, _]]],
      { form: BUILD, beat: { level: 0.4, pattern: 'half' }, pad: { bright: 0.4 }, arp: { level: 0.3, tone: 'bell', per: 1, oct: 2, decay: 1, echo: 0.6 }, lead: { tone: 'horn', glide: 0.3 }, room: { size: 13 } }),
  },
  triton: {
    key: 'G#3', story: "Neptune's captured moon, the only big moon that orbits backward, with nitrogen geysers on the coldest surface measured. A fifth over Neptune: i, VII, VI, VII. A kalimba runs downward, against the grain.",
    s: S(66, 'minor', [['i', 'sus2', 8], ['VII', 'triad', 8], ['VI', 'add9', 8], ['VII', 'triad', 8]],
      { pad: { tone: 'glass', bright: 0.45 }, arp: { level: 0.5, tone: 'kalimba', pattern: 'down', per: 2, decay: 0.4, echo: 0.4 }, room: { size: 10 } }),
  },
  mimas: {
    key: 'D3', story: "A small icy moon with one giant crater, Herschel, a third of its width; it may hide an ocean. D minor: i, iv, i, V. A hollow pad, a single chime for the impact.",
    s: S(70, 'minor', [['i', 'triad', 8], ['iv', 'triad', 8], ['i', 'triad', 8], ['V', 'triad', 8]],
      { beat: { level: 0.4, pattern: 'half' }, pad: { tone: 'hollow', bright: 0.45 }, chime: { level: 0.35 }, room: { size: 8 } }),
  },
  charon: {
    key: 'F#3', story: "Pluto's partner: the two turn face to face forever, round a point between them. Charon answers Pluto from its dominant, F sharp: I add9, vi, IV add9, V. Glass, and a bell that replies.",
    s: S(54, 'major', [['I', 'add9', 8, [16, _, 12]], ['vi', 'triad', 8, [12, _]], ['IV', 'add9', 8, [14, 16, _]], ['V', 'triad', 8, [14, _]]],
      { pad: { tone: 'glass', bright: 0.55, attack: 3, width: 1 }, lead: { tone: 'bell' }, room: { size: 11, wet: 1.1 } }),
  },
  kelt9b: {
    key: 'F#3', story: "The hottest planet known, hotter than most stars, boiling away into space. F sharp Lydian, searing: I, II, I, vii. A bright flaring pad and a fast rising pluck.",
    s: S(132, 'lydian', [['I', 'add9', 8], ['II', 'triad', 8], ['I', 'add9', 8], ['vii', 'triad', 8]],
      { form: BUILD, bass: { pattern: 'octave' }, beat: { level: 0.5, pattern: 'motorik' }, pad: { tone: 'hollow', bright: 1.2, swell: 0.9, attack: 0.5 }, arp: { level: 0.6, tone: 'pluck', pattern: 'octave', per: 4, oct: 2, decay: 0.12, echo: 0.3 }, chime: { level: 0.4 }, room: { size: 7 } }),
  },
  tres2b: {
    key: 'G#2', story: "The darkest planet known, blacker than coal; it reflects almost no light. Grave in G sharp minor: i, VI, iv, V. Breath and bass, and almost no room: the sound, like the light, does not come back.",
    s: S(40, 'minor', [['i', 'triad', 8], ['VI', 'triad', 8], ['iv', 'triad', 8], ['V', 'triad', 8]],
      { pad: { tone: 'air', bright: 0.15 }, bass: { level: 1 }, chime: { level: 0 }, room: { size: 4, wet: 0.3 } }),
  },
  ltt9779b: {
    key: 'E3', story: "The brightest mirror known, with clouds of metal that reflect four fifths of its star's light. E Lydian: I, II, iii, II. Glass and high bells with long echoes, a room full of reflections.",
    s: S(80, 'lydian', [['I', 'add9', 8], ['II', 'add9', 8], ['iii', 'triad', 8], ['II', 'triad', 8]],
      { form: BUILD, bass: { pattern: 'octave' }, beat: { level: 0.4, pattern: 'four' }, pad: { tone: 'glass', bright: 1.2 }, arp: { level: 0.6, tone: 'bell', per: 2, oct: 2, decay: 0.5, echo: 0.7 }, chime: { level: 0.5 }, room: { size: 10, wet: 1.4 } }),
  },
  wasp12b: {
    key: 'G2', story: "Stretched into an egg and spiralling into its star, to be swallowed in a few million years. G Phrygian: i, II, i, II, round and round. A pluck spins downward over a hollow pad.",
    s: S(112, 'phrygian', [['i', 'triad', 8], ['II', 'triad', 8], ['i', 'triad', 8], ['II', '7', 8]],
      { form: BUILD, pad: { tone: 'hollow', bright: 0.5 }, bass: { level: 1, pattern: 'pulse' }, beat: { level: 0.45, pattern: 'motorik' }, arp: { level: 0.6, tone: 'pluck', pattern: 'down', per: 4, decay: 0.15, echo: 0.35 }, room: { size: 8 } }),
  },
};

// Each world's level against Earth, measured in the lab with every part on, 2026-12-08.
export const SCORE_NORM: Partial<Record<WorldId, number>> = { mercury: 1.51, venus: 1.08, earth: 1, moon: 0.93, mars: 1.24, phobos: 1.28, jupiter: 0.48, io: 1.19, europa: 1.18, ganymede: 1.15, callisto: 1.09, saturn: 0.94, titan: 1.52, rhea: 1.18, dione: 1.06, enceladus: 1.05, mimas: 1.2, uranus: 1.14, neptune: 0.92, triton: 1.18, pluto: 0.87, charon: 0.97, kelt9b: 1.11, tres2b: 1.78, ltt9779b: 0.79, wasp12b: 1.06 };
// The world every other is measured against.
export const REF: WorldId = 'earth';

// Every song is a draft until Tom signs it off; the toy plays drafts very quietly
// (Tom, 2026-12-08: 'add all temporary songs but at a very very low volume'). The lab plays them at full level.
// A world Tom signs off joins FINAL and plays at its measured level.
export const DRAFT_LEVEL = 0.1;
export const FINAL = new Set<WorldId>();

// What a world sings in the toy: its key in Hz and its score. A world with no song keeps the last one.
export type Sing = { kind: 'score'; key: number; s: Score };
export function singOf(id: WorldId): Sing | null {
  const w = SCORE[id];
  return w ? { kind: 'score', key: hzOf(w.key), s: { ...w.s, norm: (SCORE_NORM[id] ?? 1) * (FINAL.has(id) ? 1 : DRAFT_LEVEL) } } : null;
}
