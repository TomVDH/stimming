// Music theory for the score and its lab: Roman numerals to chords, smooth voicing, solfège.
// Notes are semitones over the key throughout: 0 is the key note, 12 an octave up.

export type Mode = 'major' | 'minor' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian';
export type Colour = 'triad' | '7' | 'add9' | 'sus2' | 'sus4' | '5';
// The four church modes came with Tom (2026-12-08: 'i'd like 4 more modes to pick from').
export const MODES: Record<Mode, string> = {
  major: 'Major: bright, settled', minor: 'Minor: dark, longing',
  dorian: 'Dorian: minor with a hopeful lift', phrygian: 'Phrygian: dark, ancient, Spanish',
  lydian: 'Lydian: dreamy, weightless, film wonder', mixolydian: 'Mixolydian: major with a heroic, bluesy edge',
};
export const COLOURS: Record<Colour, string> = { triad: 'Plain (three notes)', '7': 'Seventh (soft, jazzy)', add9: 'Add 9 (open, shimmering)', sus2: 'Sus 2 (floating, no third)', sus4: 'Sus 4 (waiting to resolve)', '5': 'Power (root and fifth)' };
// The chords a learner reaches for first in each mode; the borrowed ones come after.
export const NUMERALS: Record<Mode, string[]> = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°', '♭VII', '♭VI', 'iv'],
  minor: ['i', 'ii°', 'III', 'iv', 'v', 'V', 'VI', 'VII', '♭II'],
  dorian: ['i', 'ii', 'III', 'IV', 'v', 'vi°', 'VII', 'V'],
  phrygian: ['i', 'II', 'III', 'iv', 'v°', 'VI', 'vii'],
  lydian: ['I', 'II', 'iii', '#iv°', 'V', 'vi', 'vii'],
  mixolydian: ['I', 'ii', 'iii°', 'IV', 'v', 'vi', 'VII', 'V'],
};
const SCALE: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
};
// Tempo markings, slow to fast, with what each feels like.
export const PACES: [number, string][] = [[40, 'Grave: very slow, solemn'], [50, 'Largo: slow and broad'], [60, 'Adagio: slow, at ease'], [76, 'Andante: a walking pace'], [96, 'Moderato: moderate'], [120, 'Allegro: quick and bright'], [144, 'Presto: very fast']];
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];

// A numeral's root over the key, and its quality: capitals are major, small letters minor, ° diminished.
export function rootOf(numeral: string, mode: Mode) {
  const m = /^([♭b#♯]?)([ivIV]+)(°?)$/.exec(numeral.trim());
  if (!m) return null;
  const deg = ROMAN.indexOf(m[2].toLowerCase());
  if (deg < 0) return null;
  const acc = m[1] === '♭' || m[1] === 'b' ? -1 : m[1] ? 1 : 0;
  // A flat numeral counts from the major scale, as borrowed chords do.
  const root = (acc ? SCALE.major[deg] : SCALE[mode][deg]) + acc;
  const quality = m[3] ? 'dim' : m[2] === m[2].toUpperCase() ? 'major' : 'minor';
  return { root, quality: quality as 'major' | 'minor' | 'dim' };
}
// A chord's notes as intervals over its root.
export function shapeOf(quality: 'major' | 'minor' | 'dim', colour: Colour, dominant: boolean) {
  const third = quality === 'major' ? 4 : 3, fifth = quality === 'dim' ? 6 : 7;
  if (colour === 'sus2') return [0, 2, 7];
  if (colour === 'sus4') return [0, 5, 7];
  if (colour === '5') return [0, 7, 12];
  const triad = [0, third, fifth];
  if (colour === 'add9') return [...triad, 14];
  if (colour === '7') return [...triad, quality === 'major' && !dominant ? 11 : 10];
  return triad;
}
export function nameOf(numeral: string, colour: Colour) {
  return numeral + ({ triad: '', '7': '7', add9: ' add9', sus2: ' sus2', sus4: ' sus4', '5': '5' } as Record<Colour, string>)[colour];
}

// Voices a chord near the last one, so each note moves as little as it can: the way a choir or a pianist would.
// The pad sits between -3 and 21; the bass takes the root an octave or two below the key.
export function voice(numeral: string, colour: Colour, mode: Mode, prev: number[] | null) {
  const r = rootOf(numeral, mode);
  if (!r) return null;
  const pcs = shapeOf(r.quality, colour, numeral.replace(/[♭b#♯]/, '') === 'V').map(i => r.root + i);
  const target = prev && prev.length ? [...prev].sort((a, b) => a - b) : [0, 4, 7, 12];
  let best: number[] = [], cost = Infinity;
  const pick = (i: number, acc: number[]) => {
    if (i === pcs.length) {
      const s = [...acc].sort((a, b) => a - b);
      if (s[s.length - 1] - s[0] > 19) return;
      // Each note against the nearest note of the last chord; seconds muddy a pad; a slow pull keeps it centred.
      let c = s.reduce((t, n) => t + Math.min(...target.map(p => Math.abs(p - n))), 0);
      for (let k = 1; k < s.length; k++) if (s[k] - s[k - 1] < 3) c += 6;
      c += 0.5 * Math.abs(s.reduce((t, n) => t + n, 0) / s.length - 7);
      if (c < cost) { cost = c; best = s; }
      return;
    }
    const pc = ((pcs[i] % 12) + 12) % 12;
    // An added ninth stays on top, where it shimmers.
    const lo = colour === 'add9' && i === pcs.length - 1 ? Math.max(...acc) + 1 : -3;
    for (const o of [-12, 0, 12, 24]) { const n = pc + o; if (n >= lo && n <= 21 && !acc.includes(n)) pick(i + 1, [...acc, n]); }
  };
  pick(0, []);
  const root = ((r.root % 12) + 12) % 12;
  return { pad: best, bass: root - (root > 4 ? 24 : 12) };
}

// Solfège, movable do: do is the key. Lowered steps (ra, me, le, te) serve minor keys; fi raises the fourth.
const SOLFA = ['do', 'ra', 're', 'me', 'mi', 'fa', 'fi', 'sol', 'le', 'la', 'te', 'ti'];
// An octave above the middle takes a ', one below a , as in Kodály teaching.
export function solfa(n: number) {
  const pc = ((n % 12) + 12) % 12, o = Math.floor(n / 12);
  return SOLFA[pc] + (o > 0 ? "'".repeat(o) : ','.repeat(-o));
}
// Reads notes split by spaces, as numbers or solfège: "7 8 - do' te"; a dash rests.
export function readNotes(txt: string, rests: boolean): (number | null)[] {
  const out: (number | null)[] = [];
  for (const t of txt.trim().split(/\s+/).filter(Boolean)) {
    if (rests && /^[-–_]$/.test(t)) { out.push(null); continue; }
    if (/^-?\d+$/.test(t)) { out.push(+t); continue; }
    const m = /^([a-z]+)([',]*)$/i.exec(t);
    const i = m ? SOLFA.indexOf(m[1].toLowerCase() === 'so' ? 'sol' : m[1].toLowerCase()) : -1;
    if (i >= 0) out.push(i + 12 * ((m![2].match(/'/g) || []).length - (m![2].match(/,/g) || []).length));
  }
  return out;
}
