// A voice per world, on Star Chart's choir engine (starchart/src/choir.ts).
// Tom (2026-12-07): 'gentle yet striking vangelis - bladerunner / jackwall/samhulcik like synths'.
// Each world's key, song and sound come from its story, not its size (Tom, 2026-12-07:
// 'planets have stories, vibes and legacies -- its not just small vs giant').
// Tune them in the synth lab (planetarium/lab.html); its Copy gives lines for SCORE below.
// The engine runs from Star Chart's build; its types come from the source.
import * as engine from '../../starchart/dist/choir.js';
import type * as Engine from '../../starchart/src/choir.ts';
import type { ChordKind, ChordStep, FxKey, FxMap, VoicePatch, VoicePreset } from '../../starchart/src/choir.ts';
import type { WorldId } from './world/bodies.ts';
import type { Chord, Score } from './score.ts';
import { voice, nameOf, type Colour, type Mode } from './theory.ts';

const { SUN, FX } = engine as unknown as typeof Engine;

const fxOf = (o: Partial<Record<FxKey, number>> = {}): FxMap => Object.fromEntries(FX.map(([k]) => [k, { on: k in o, amt: o[k] ?? 0.5 }])) as FxMap;
// A preset: the engine's base settings with a patch on top.
export const P = (o: VoicePatch): VoicePreset => ({ ...SUN, ...o, oct: o.oct || SUN.oct, fx: fxOf(o.fx) });

// A note name to Hz: 'A#3' is 233.08.
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const hzOf = (n: string) => {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  if (!m) return 220;
  return 440 * 2 ** ((NAMES.indexOf(m[1]) - 9) / 12 + (+m[2] - 4));
};
export const noteNames = () => { const out: string[] = []; for (let o = 2; o <= 4; o++) for (const n of NAMES) out.push(n + o); return out; };

// A chord of a song: its scale degree from 0, its kind, its length in s, and a shift in semitones.
const C = (deg: number, kind: ChordKind, len: number, shift?: number): ChordStep => (shift ? { deg, kind, len, shift } : { deg, kind, len });
// Harmonies: 0 is major (Ionian), 2 is harmonic minor.
const MAJOR = 0, MINOR = 2;

// The instruments.
// Brass: the polysynth of the rain-city film. Detuned saw and pulse, a filter swell on each chord, a slow vibrato.
// No slow layer: the low octave carries the body, at a third of the oscillators.
const BRASS: VoicePatch = { wave: 'cs80', voice: 0, slowed: false, det: 8, res: 4, aDrift: 5, chorus: 0.4, swellA: 3, swellAmt: 0.8, vib: 8, vibR: 5.2, bright: 0.85, rev: 12, mix: 1.4, width: 1.6, oct: [1, 0.6, 0.7] };
// Ensemble: a string machine, wide chorus, a soft swell.
const ENSEMBLE: VoicePatch = { wave: 'strings', voice: 0.15, vowel: 0.9, det: 14, res: 1, chorus: 0.8, aDrift: 4, swellA: 4, swellAmt: 0.4, bright: 0.75, rev: 13, mix: 1.6, width: 1.9 };
// Glass: an FM bell pad, cold and far. No slow layer: each FM note already runs two oscillators.
const GLASS: VoicePatch = { wave: 'bell', voice: 0, slowed: false, det: 5, res: 1, chorus: 0.3, bright: 1.1, rev: 14, mix: 1.7, width: 1.8, oct: [1, 0.5, 0.3] };
// The melodies. Sequence: quick plucked notes, an octave up. Glide: the lead slides between chord notes.
// A motif is the world's own phrase, in semitones over its key; null rests.
const SEQ: VoicePatch = { melody: 'seq', step: 8, leadOct: 1 };
const GLIDE: VoicePatch = { melody: 'glide', move: 'glide' };
const MOTIF: VoicePatch = { melody: 'motif', move: 'glide' };

export interface WorldVoice { key: string; story: string; p: VoicePatch }

// The older voices on Star Chart's engine; each moves to SCORE in its turn (Tom, 2026-12-08).
export const WORLD: Partial<Record<WorldId, WorldVoice>> = {
  moon: {
    key: 'F4', story: "The one other world we walked on. A glass bell a fifth over home, Apollo's crackle, a phrase like footsteps.",
    p: { ...GLASS, ...MOTIF, harmony: MAJOR, prog: [C(0, 'add9', 16), C(3, 'add9', 16), C(5, 'triad', 16), C(3, 'sus2', 16)], step: 12, dist: 0.3, motif: [12, null, 7, null, 9, 7, null, 4], fx: { radio: 0.2 } },
  },
  venus: {
    key: 'A#3', story: "Earth's twin that went wrong: beauty from afar, an acid furnace under it that killed every lander in hours. Earth's key, turned dark.",
    p: { ...ENSEMBLE, ...MOTIF, harmony: MINOR, prog: [C(0, 'minor', 12), C(1, 'major', 12, -1), C(0, 'minor', 12), C(4, 'major', 12)], step: 12, bright: 0.6, motif: [7, 3, 1, 0, null, null, 8, 7], fx: { dark: 0.35, sweep: 0.3 } },
  },
  mars: {
    key: 'D3', story: "The next frontier, and Opportunity's last words: 'my battery is low and it's getting dark'. Hopeful brass, a plucked sequence.",
    p: { ...BRASS, ...SEQ, harmony: MAJOR, prog: [C(5, 'triad', 10), C(3, 'add9', 10), C(0, 'major', 10), C(4, 'sus4', 5), C(4, 'major', 5)], voicing: 'score' },
  },
  phobos: {
    key: 'G#3', story: 'Fear: the moon spiralling down to break into a ring. A tritone off Mars, ominous glass, a machine ring.',
    p: { ...GLASS, ...SEQ, harmony: MINOR, prog: [C(0, 'triad', 8), C(5, 'triad', 8), C(6, 'triad', 8), C(4, 'triad', 8)], fx: { machine: 0.25 } },
  },
  io: {
    key: 'F#3', story: 'Tidal torture, four hundred volcanoes, sulphur. A tritone off the king, a hard pulse that sweeps.',
    p: { ...BRASS, harmony: MINOR, prog: [C(0, 'triad', 10), C(5, 'triad', 10), C(3, 'triad', 10), C(4, 'triad', 10)], wave: 'pulse', res: 5, fmot: 0.4, fx: { sweep: 0.35, screech: 0.15 } },
  },
  europa: {
    key: 'E3', story: "An ocean under the ice, the best hope for life; 'attempt no landing there'. Ice, and a lead that slides.",
    p: { ...GLASS, ...GLIDE, harmony: MINOR, prog: [C(0, 'add9', 14), C(5, 'add9', 14), C(3, 'add9', 14), C(4, 'sus4', 14)], step: 11 },
  },
  ganymede: {
    key: 'G3', story: "The largest moon, with a magnetic field of its own: the king's steady second. Strings on Jupiter's fifth.",
    p: { ...ENSEMBLE, harmony: MAJOR, prog: [C(0, 'major', 12), C(2, 'triad', 12), C(3, 'major', 12), C(0, 'sus2', 12)] },
  },
  callisto: {
    key: 'A2', story: 'The most cratered face, unchanged for four billion years. Low, still, dark strings; no melody.',
    p: { ...ENSEMBLE, harmony: MINOR, prog: [C(0, 'power', 20), C(5, 'power', 20)], melody: 'off', step: 16, bright: 0.6, fx: { dark: 0.3 } },
  },
  saturn: {
    key: 'D#3', story: "The jewel; old Kronos and time; Cassini's last dive into it in 2017. Strings in a slow farewell.",
    p: { ...ENSEMBLE, ...MOTIF, harmony: MAJOR, prog: [C(3, 'add9', 12), C(4, 'major', 12), C(2, 'triad', 12), C(5, 'triad', 12)], voicing: 'score', step: 12, motif: [7, 5, 4, null, 2, 4, 0, null, -1, 0] },
  },
  titan: {
    key: 'A#2', story: "An orange haze over methane seas, the early Earth; Huygens spoke from its ground. Earth's brass an octave down, through a far radio.",
    p: { ...BRASS, harmony: MINOR, prog: [C(0, 'add9', 14), C(5, 'major', 14), C(0, 'add9', 14), C(3, 'triad', 14)], bright: 0.65, fx: { radio: 0.3, echo: 0.3 } },
  },
  rhea: {
    key: 'B3', story: 'Quiet and pale, perhaps a faint ring of its own. Suspended glass.',
    p: { ...GLASS, harmony: MAJOR, prog: [C(0, 'sus2', 12), C(3, 'sus2', 12)] },
  },
  dione: {
    key: 'D4', story: 'It shares its orbit with two small moons. Light glass that lifts.',
    p: { ...GLASS, harmony: MAJOR, prog: [C(0, 'major', 10), C(1, 'major', 10)] },
  },
  enceladus: {
    key: 'F#4', story: 'The bright moon that sprays its ocean into space. Sparkling glass, a quick sequence for the geysers.',
    p: { ...GLASS, ...SEQ, harmony: MAJOR, prog: [C(0, 'add9', 8), C(1, 'major', 8), C(5, 'triad', 8), C(3, 'major', 8)], step: 7 },
  },
  uranus: {
    key: 'E3', story: 'Knocked on its side; found in 1781 by William Herschel, an organist and composer. An organ on a baroque ground, a falling canon line.',
    p: { ...MOTIF, harmony: MAJOR, prog: [C(0, 'major', 6), C(4, 'major', 6), C(5, 'triad', 6), C(2, 'triad', 6), C(3, 'major', 6), C(0, 'major', 6), C(3, 'major', 6), C(4, 'major', 6)], wave: 'organ', voice: 0.3, step: 6, rev: 13, mix: 1.5, width: 1.7, vib: 4, motif: [12, 11, 9, 7, 5, 4, 2, 4] },
  },
  neptune: {
    key: 'C#3', story: "Found by mathematics before any eye saw it; Voyager 2's last world; the fastest winds. Solemn brass, a strange augmented chord, a long echo.",
    p: { ...BRASS, ...GLIDE, harmony: MINOR, prog: [C(0, 'add9', 14), C(5, 'major', 14), C(2, 'triad', 14), C(4, 'major', 14)], bright: 0.7, fx: { echo: 0.4 } },
  },
  kelt9b: {
    key: 'F#3', story: 'The hottest planet known, hotter than most stars, boiling away. Searing brass.',
    p: { ...BRASS, harmony: MAJOR, prog: [C(0, 'sus2', 8), C(1, 'major', 8, -1)], bright: 1.3, fx: { screech: 0.15, sweep: 0.3 } },
  },
  tres2b: {
    key: 'G#2', story: 'The darkest planet known, blacker than coal. The lowest, darkest strings.',
    p: { ...ENSEMBLE, harmony: MINOR, prog: [C(0, 'minor', 9), C(6, 'major', 9, -1), C(5, 'major', 9), C(4, 'major', 9)], bright: 0.45, fx: { dark: 0.5 } },
  },
  ltt9779b: {
    key: 'E4', story: 'The brightest mirror known, with clouds of metal. Bright glass, a sequence.',
    p: { ...GLASS, ...SEQ, harmony: MAJOR, prog: [C(5, 'triad', 10), C(3, 'add9', 10), C(0, 'major', 10), C(4, 'sus4', 10)], bright: 1.3 },
  },
  wasp12b: {
    key: 'G2', story: 'Stretched to an egg and falling into its star. Ominous brass, a restless sequence.',
    p: { ...BRASS, ...SEQ, harmony: MINOR, prog: [C(0, 'triad', 10), C(5, 'triad', 10), C(3, 'triad', 10), C(4, 'triad', 10)], fx: { echo: 0.35 } },
  },
};

// Each older voice's level against the older Earth voice, measured 2026-12-08.
export const NORM: Partial<Record<WorldId, number>> = {
  venus: 0.46, moon: 0.32, mars: 1.11, phobos: 1.05,
  io: 1.33, europa: 0.79, ganymede: 0.64, callisto: 0.59,
  saturn: 0.49, titan: 0.58, rhea: 0.84, dione: 0.91, enceladus: 0.92,
  uranus: 0.41, neptune: 1.03,
  kelt9b: 1.17, tres2b: 0.41, ltt9779b: 0.91, wasp12b: 1.42,
};

// What the toy plays for the worlds not yet on the score engine: a key in Hz and a full preset.
// A world with no entry keeps the last voice.
export const ROOT: Partial<Record<WorldId, number>> = {};
export const VOICES: Partial<Record<WorldId, VoicePreset>> = {};
for (const [id, w] of Object.entries(WORLD) as [WorldId, WorldVoice][]) {
  ROOT[id] = hzOf(w.key);
  VOICES[id] = { ...P(w.p), norm: NORM[id] ?? 1 };
}

// The score engine (score.ts): the revamp (Tom, 2026-12-08: 'up to 5 chords -- using classical musical progressions,
// mass effect, vangelis inspired'; then 'about 8 beats / measures max'). No saw and no warble.
// A song is up to five chords and eight bars; notes are semitones over the key.
export interface WorldScore { key: string; story: string; s: Omit<Score, 'norm'> }
const _ = null;
// Chords by numeral and colour, each voiced near the last (theory.ts).
type Step = [roman: string, colour: Colour, beats: number, lead?: (number | null)[]];
function song(mode: Mode, steps: Step[]): Chord[] {
  let prev: number[] | null = null;
  return steps.map(([roman, colour, beats, lead]) => {
    const v = voice(roman, colour, mode, prev)!;
    prev = v.pad;
    return { name: nameOf(roman, colour), roman, colour, beats, pad: v.pad, bass: v.bass, ...(lead ? { lead } : {}) };
  });
}

export const SCORE: Partial<Record<WorldId, WorldScore>> = {
  earth: {
    key: 'A#3', story: "Home, the Pale Blue Dot. The Baroque circle of fifths in A sharp minor: i, iv, VII, III, VI, each chord a fifth below the last, as Bach and Vivaldi walk it. A warm pad, an electric piano line over it, in the Sun's key.",
    s: {
      bpm: 48, mode: 'minor',
      chords: song('minor', [['i', 'add9', 6, [19, 17, 15]], ['iv', '7', 6, [17, _, 15]], ['VII', 'add9', 6, [14, 15, 17]], ['III', '7', 6, [20, 19, _]], ['VI', '7', 6, [17, 15, _]]]),
      pad: { tone: 'warm', level: 1, attack: 2.5, release: 4, bright: 0.5, swell: 0.5, width: 0.8 },
      bass: { level: 0.8 },
      arp: { level: 0, tone: 'harp', pattern: 'up', per: 2, oct: 1, decay: 0.4, echo: 0.35 },
      lead: { level: 0.9, tone: 'epiano', oct: 0, glide: 0 },
      chime: { level: 0.3 },
      room: { size: 8, wet: 0.9 },
      gain: 1,
    },
  },
  pluto: {
    key: 'B3', story: "The loved underdog: demoted in 2006, a heart on its face (New Horizons, 2015). The opening of Pachelbel's Canon, I, V, vi, iii, IV, in glass, far and tender; a slow twinkle and a bell that sings now and then.",
    s: {
      bpm: 54, mode: 'major',
      chords: song('major', [['I', 'add9', 6, [19, _, 16]], ['V', 'triad', 6, [14, _, _]], ['vi', 'triad', 6, [16, _, 12]], ['iii', 'triad', 6, [11, _, _]], ['IV', 'add9', 6, [12, 14, _]]]),
      pad: { tone: 'glass', level: 1, attack: 3, release: 5, bright: 0.6, swell: 0.3, width: 1 },
      bass: { level: 0.5 },
      arp: { level: 0.5, tone: 'bell', pattern: 'updown', per: 2, oct: 1, decay: 0.6, echo: 0.4 },
      lead: { level: 0.8, tone: 'bell', oct: 0, glide: 0 },
      chime: { level: 0.2 },
      room: { size: 11, wet: 1.1 },
      gain: 1,
    },
  },
  jupiter: {
    key: 'C3', story: "The giant: more than twice the mass of every other planet together, a storm wider than Earth raging for centuries, a core no probe has seen. C minor at Largo, low and slow: i, VI, the Neapolitan flat II that Beethoven and Chopin used for shadow, then V held and released. A dark organ, a deep bass, a horn that slides, a cavern of a room.",
    s: {
      bpm: 50, mode: 'minor',
      chords: song('minor', [['i', 'add9', 8, [19, _, 20, 19]], ['VI', '7', 6, [15, _]], ['♭II', 'triad', 6, [20, _, 17]], ['V', 'sus4', 4, [17, _]], ['V', 'triad', 4, [14, 11]]]),
      pad: { tone: 'organ', level: 1, attack: 3.5, release: 6, bright: 0.25, swell: 0.7, width: 1 },
      bass: { level: 1.2 },
      arp: { level: 0.3, tone: 'harp', pattern: 'down', per: 1, oct: 0, decay: 1.2, echo: 0.5 },
      lead: { level: 0.8, tone: 'horn', oct: 0, glide: 0.25 },
      chime: { level: 0.15 },
      room: { size: 14, wet: 1.3 },
      gain: 1,
    },
  },
  mercury: {
    key: 'E3', story: "The messenger, scorched at the Sun's door, the quickest world. The Andalusian cadence, i, VII, VI, V, falling step by step like Spanish heat; a fast plucked sequence runs over it.",
    s: {
      bpm: 120, mode: 'minor',
      chords: song('minor', [['i', 'add9', 8, [19, _]], ['VII', 'triad', 8], ['VI', 'triad', 8], ['V', 'triad', 8, [23, _]]]),
      pad: { tone: 'hollow', level: 0.8, attack: 0.6, release: 1.5, bright: 0.9, swell: 0.6, width: 0.8 },
      bass: { level: 0.7 },
      arp: { level: 0.9, tone: 'pluck', pattern: 'rise', per: 4, oct: 1, decay: 0.18, echo: 0.35 },
      lead: { level: 0.6, tone: 'flute', oct: 0, glide: 0.08 },
      chime: { level: 0.3 },
      room: { size: 6, wet: 0.7 },
      gain: 1,
    },
  },
};
// Each score world's level against Earth, measured in the lab, 2026-12-08.
export const SCORE_NORM: Partial<Record<WorldId, number>> = { mercury: 1.55, earth: 1, jupiter: 0.48, pluto: 0.97 };
// The world every other is measured against.
export const REF: WorldId = 'earth';

// What a world sings: its score, or its older voice.
export type Sing = { kind: 'score'; key: number; s: Score } | { kind: 'choir'; key: number; p: VoicePreset };
export function singOf(id: WorldId): Sing | null {
  const w = SCORE[id];
  if (w) return { kind: 'score', key: hzOf(w.key), s: { ...w.s, norm: SCORE_NORM[id] ?? 1 } };
  if (VOICES[id]) return { kind: 'choir', key: ROOT[id]!, p: VOICES[id]! };
  return null;
}
