// The briefing's lines: the text, its type and place, and the ink each shot's light falls on.
import type { CanvasTexture } from 'three/webgpu';

export interface Words {
  // The shot's id in CUTS, and the second in it when the string starts.
  cut: string; from: number;
  // The last shot the string runs into. Without it, the string ends with its own.
  to?: string;
  lines: string[];
  // A CSS weight and family, both from shared/fonts.
  face: string;
  // Letter height as a share of the frame, and tracking in em.
  size: number; track: number;
  // The first line's left end in half frames, wide and narrow.
  at: [number, number]; slim: [number, number];
}
const SANS = '"B612"', SLAB = '"Iosevka Term Slab"';
/** In order of time. A shot can hold more than one string. */
export const WORDS: Words[] = [
  { cut: 'dot', from: 0.2, lines: ['Far longer than we can remember,'], face: `400 ${SANS}`, size: 0.042, track: 0.03, at: [-0.62, -0.5], slim: [-0.8, -0.6] },
  { cut: 'dot', from: 4.8, lines: ['we sought to understand'], face: `400 ${SANS}`, size: 0.042, track: 0.03, at: [-0.62, -0.5], slim: [-0.8, -0.6] },
  { cut: 'violet', from: 0, lines: ['where we came from'], face: `400 ${SLAB}`, size: 0.046, track: 0.04, at: [0.1, 0.23], slim: [-0.8, -0.36] },
  { cut: 'azure', from: 0, lines: ['An azure world,', 'said to carry answers', 'in its violet underbelly'], face: `500 ${SLAB}`, size: 0.046, track: 0.02, at: [0.16, 0.3], slim: [-0.8, -0.38] },
  { cut: 'swarm', to: 'shut', from: 0, lines: ['We sent machines first.'], face: `400 ${SANS}`, size: 0.046, track: 0.03, at: [-0.62, -0.68], slim: [-0.8, -0.6] },
  { cut: 'rim', from: 0, lines: ['Three went before you.', 'We are still listening.'], face: `400 ${SANS}`, size: 0.04, track: 0.02, at: [0.02, -0.26], slim: [-0.8, -0.2] },
  { cut: 'storm', from: 0, lines: ['You were not asked.'], face: `700 ${SLAB}`, size: 0.056, track: 0.02, at: [0.14, -0.3], slim: [-0.8, -0.24] },
];
// Seconds a letter, a space, and the rests after a comma, a full stop and a line.
const KEY = 0.07, SPACE = 0.05, REST: Record<string, number> = { ',': 0.3, '.': 0.4 }, TURN = 0.22;
/** When each letter of a string is typed, in seconds, and the whole time. */
export function typing(lines: string[]) {
  let t = 0;
  const at = lines.map(line => [...line].map((letter, i) => {
    const now = t;
    // A hand is not even: each key takes its own time.
    t += letter === ' ' ? SPACE : KEY * (0.75 + 0.5 * ((i * 7 + line.length * 3) % 11) / 10);
    if (i === line.length - 1) t += TURN;
    t += REST[letter] ?? 0;
    return now;
  }));
  return { at, secs: at.at(-1)!.at(-1)! };
}
const W = 1536, H = 384, PAD = 48, LEAD = 1.5;
/** The strips in the frame, 0 to 1: left, bottom, width, height. */
export type Place = [number, number, number, number];

export function makeWords(G: typeof import('three/webgpu')) {
  const strips = WORDS.map(w => {
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const map: CanvasTexture = new G.CanvasTexture(canvas);
    // Until the font loads, the strip stays empty.
    const strip = { map, px: 0, wide: 1 };
    void document.fonts.load(`${w.face.replace(' ', ' 64px ')}`, w.lines.join('')).then(() => {
      const c = canvas.getContext('2d')!;
      const face = (px: number) => { c.font = w.face.replace(' ', ` ${px}px `); c.letterSpacing = `${w.track * px}px`; };
      face(100);
      strip.wide = Math.max(...w.lines.map(l => c.measureText(l).width)) / 100;
      strip.px = Math.min((W - 2 * PAD) / strip.wide, (H - 2 * PAD) / (1 + LEAD * (w.lines.length - 1)));
      face(strip.px);
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      const line = (l: string, i: number, off: number) => c.fillText(l, PAD - off, PAD + strip.px * (0.8 + LEAD * i));
      // Blue holds each letter's turn, 0 the first, 1 the last.
      const { at, secs } = typing(w.lines);
      w.lines.forEach((l, i) => [...l].forEach((_, j) => {
        const from = j ? PAD + c.measureText(l.slice(0, j)).width : 0;
        const to = j < l.length - 1 ? PAD + c.measureText(l.slice(0, j + 1)).width : W;
        c.fillStyle = `rgb(0 0 ${Math.round(255 * at[i][j] / secs)})`;
        c.fillRect(from, i ? PAD + strip.px * (LEAD * i - 0.4) : 0, to - from, i < w.lines.length - 1 ? strip.px * LEAD + (i ? 0 : PAD - 0.4 * strip.px) : H);
      }));
      // Red holds the sharp letters. Green holds their glow.
      c.fillStyle = '#f00';
      w.lines.forEach((l, i) => line(l, i, 0));
      c.fillStyle = c.shadowColor = '#0f0';
      c.shadowBlur = strip.px * 0.3;
      c.shadowOffsetX = 2 * W;
      w.lines.forEach((l, i) => line(l, i, 2 * W));
      map.needsUpdate = true;
    }, () => {});
    return strip;
  });
  return {
    /** A string's strip. */
    map: (i: number) => strips[i].map,
    place(i: number, asp: number): Place {
      const w = WORDS[i], s = strips[i], slim = asp < 1, [x, y] = slim ? w.slim : w.at;
      if (!s.px) return [0, 0, 1, 1];
      // A narrow frame shrinks the letters until the longest line fits.
      const size = Math.min(w.size, (slim ? 0.8 : 0.42) * asp / s.wide), k = size / s.px;
      return [0.5 + 0.5 * x - PAD * k / asp, 0.5 + 0.5 * y + PAD * k - H * k, W * k / asp, H * k];
    },
    dispose() { strips.forEach(s => s.map.dispose()); },
  };
}
