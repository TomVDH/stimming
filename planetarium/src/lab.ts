// The synth lab's kit (lab.html): the toy's own sound chain, the worlds' scores, the score engine and its theory.
import { WORLDS, type WorldId } from './world/bodies.ts';
import { SCORE, SCORE_NORM, REF, hzOf, noteNames, singOf } from './voices.ts';
import { mixOf, STOPS } from './sound.ts';
import { score, MAX_CHORDS, MAX_BEATS, MAX_DISTINCT, PARTS, PAD_TONES, LEAD_TONES, ARP_TONES, ARP_PATTERNS, ARP_SPEEDS, BASS_PATTERNS, BEAT_PATTERNS } from './score.ts';
import { MODES, COLOURS, NUMERALS, PACES, voice, nameOf, solfa, readNotes } from './theory.ts';

export { SCORE, SCORE_NORM, REF, hzOf, noteNames, singOf, mixOf, STOPS, score, MAX_CHORDS, MAX_BEATS, MAX_DISTINCT, PARTS, PAD_TONES, LEAD_TONES, ARP_TONES, ARP_PATTERNS, ARP_SPEEDS, BASS_PATTERNS, BEAT_PATTERNS };
export { MODES, COLOURS, NUMERALS, PACES, voice, nameOf, solfa, readNotes };
// Every world in the tray's order, each world then its moons; `score` marks the revamped ones.
const all = Object.values(WORLDS);
export const LIST = all.filter(w => !w.parent).flatMap(w => [w, ...all.filter(m => m.parent === w.id)])
  .map(w => ({ id: w.id as WorldId, name: w.name, moon: !!w.parent, colour: w.colour, score: !!SCORE[w.id] }));
