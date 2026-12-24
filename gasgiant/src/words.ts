// The briefing's lines and years: the text, its type and its place. shared/burnin.ts draws them and puts them in the picture.
import { titlePlace, titleStrip } from '../../shared/burnin.js';
import { BURNIN_FX } from '../../shared/burnin-fx.js';
import type { BurnIn } from '../../shared/burnin-tsl.js';
import { fxValues } from '../../shared/fxrows.js';
import type { Said } from './brief.js';

export interface Words {
  // The shot's id in CUTS, and the second in it when the string starts.
  cut: string; from: number;
  lines: string[];
  // The first line's left end in half frames, wide and narrow.
  at: [number, number]; slim: [number, number];
  // The size against the other lines.
  big?: number;
}
// Every line and year: one face from shared/fonts, in capitals, at one size. The size is a share of the frame, the tracking is in em.
const TYPE = { weight: 500, face: '"Iosevka Charon"' }, SIZE = 0.04, TRACK = 0.08;
/** The titles' look: the module's knobs, with this toy's values. */
export const TITLES = fxValues(BURNIN_FX, 'gasgiant');
/** In order of time. A shot can hold more than one string. */
export const WORDS: Words[] = [
  { cut: 'splash', from: 0, lines: ['Gas giant dive'], at: [0.06, -0.1], slim: [-0.8, -0.5], big: 2 },
  { cut: 'far', from: 1.5, lines: ['The ship leaves its cargo', 'and turns for home.', 'It does not wait.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'survey', from: 0, lines: ['Five hundred years ago,', 'we found something', 'in the light of a small star.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'log', from: 0, lines: ['We blamed the plate.', 'We blamed the lens.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'news', from: 0, lines: ['It was in the papers', 'for a day.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'print', from: 0, lines: ['The star kept wobbling.', 'Whatever pulls at it', 'is too small.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'notice', from: 0, lines: ['Every 258 days.', 'Never early. Never late.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'path', from: 0, lines: ['It circles a point', 'with nothing in it.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'chip', from: 0, lines: ['Worlds dim their star', 'when they pass.', 'This one made it brighter.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'paper', from: 0, lines: ['We checked the clocks.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'dot', from: 0, lines: ['A signal came with the light.', 'We thought it was the star.'], at: [-0.62, -0.5], slim: [-0.8, -0.6] },
  { cut: 'sent', from: 0, lines: ['We sent one to look.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'heat', from: 0, lines: ['It was not the star.', 'One place on it', 'stays warm.'], at: [0.3, -0.36], slim: [-0.8, -0.5] },
  { cut: 'violet', from: 0, lines: ['We sent probes', 'after probes.', 'The last picture', 'was always the same.'], at: [0.15, 0.23], slim: [-0.8, -0.36] },
  { cut: 'azure', from: 0, lines: ['An azure eye.', 'Under it, violet.'], at: [0.16, 0.3], slim: [-0.8, -0.38] },
  { cut: 'voyage', from: 0, lines: ['But the eye would close', 'each time a machine', 'came near.'], at: [-0.62, -0.4], slim: [-0.8, -0.44] },
  { cut: 'voyage', from: 4.4, lines: ['We stopped', 'sending machines.'], at: [-0.62, -0.4], slim: [-0.8, -0.44] },
  { cut: 'near', from: 0, lines: ['The cargo is asleep.', 'They think', 'they are going home.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'rim', from: 0, lines: ['The eye was open', 'when we arrived.'], at: [0.02, -0.26], slim: [-0.8, -0.2] },
  { cut: 'storm', from: 0, lines: ['We will answer.'], at: [0.14, -0.3], slim: [-0.8, -0.24] },
];
// A year's right end and its foot, in half frames.
const STAMP = [0.9, -0.88];

/** Every line and year as a strip. */
export function makeWords(G: typeof import('three/webgpu'), years: number[]) {
  const strips = WORDS.map(w => titleStrip(G, w.lines.map(l => l.toUpperCase()), { ...TYPE, track: TRACK }));
  const stamps = years.map(y => titleStrip(G, [String(y)], { ...TYPE, w: 256, h: 112, pad: 28 }));
  return {
    /** Sets one frame's line and year. Without a frame there is no text. */
    set(titles: BurnIn, said: Said | undefined, year: number, asp: number) {
      titles.set(TITLES);
      const stamp = stamps[year], slim = asp < 1, w = WORDS[said?.n ?? 0], strip = strips[said?.n ?? 0], [x, y] = slim ? w.slim : w.at;
      // All lines shrink together until the longest one fits.
      const fits = (v: Words, n: number) => (slim ? 0.8 : Math.min(0.42, 0.46 - 0.5 * v.at[0])) * asp / strips[n].wide;
      const line = Math.min(SIZE, ...WORDS.map((v, n) => v.big ? SIZE : fits(v, n)));
      const size = w.big ? Math.min(w.big * line, fits(w, said!.n)) : line;
      titles.layer(0, said ? strip : null, titlePlace(strip, size, x, y, asp), said?.ink, said?.typed, said?.soft);
      const small = SIZE * Math.min(1, Math.max(0.75, asp));
      titles.layer(1, stamp ?? null, stamp && titlePlace(stamp, small, STAMP[0], STAMP[1] + 1.6 * small, asp, true), 1, 9, 1, 0.5);
    },
    dispose() { for (const s of [...strips, ...stamps]) s.map.dispose(); },
  };
}
