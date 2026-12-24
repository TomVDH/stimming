// Burnt-in titles: the letters. Each title is one strip, and its letters are typed one by one.
// burnin-tsl.ts puts the strips into the picture. burnin-fx.ts holds the knobs.
import type { CanvasTexture } from 'three/webgpu';

export interface TitleStyle {
  // The CSS family in quotes, the weight, the tracking in em and the line height in em.
  face: string; weight: number; track?: number; lead?: number;
  // The strip and its margin, in pixels.
  w?: number; h?: number; pad?: number;
}
/** One title on its canvas. px is 0 until the font loads; wide and tall are the text's size, in em. */
export interface TitleStrip { map: CanvasTexture; px: number; wide: number; tall: number; w: number; h: number; pad: number }
/** A strip's place in the frame, 0 to 1 from the foot: left, bottom, width, height. */
export type TitlePlace = [number, number, number, number];

// Seconds a letter, a space, and the rests after a comma, a full stop and a line.
const KEY = 0.07, SPACE = 0.05, REST: Record<string, number> = { ',': 0.3, '.': 0.4 }, TURN = 0.22;
/** When each letter of a title is typed, in seconds, and the whole time. */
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
  return { at, secs: at.at(-1)?.at(-1) || 1 };
}

/** Draws a title. Red holds the sharp letters, green their glow, blue each letter's turn from 0 to 1. */
export function titleStrip(G: typeof import('three/webgpu'), lines: string[], { face, weight, track = 0, lead = 1.5, w = 1536, h = 384, pad = 48 }: TitleStyle): TitleStrip {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const map: CanvasTexture = new G.CanvasTexture(canvas);
  // A canvas with no context cannot upload.
  canvas.getContext('2d');
  const strip: TitleStrip = { map, px: 0, wide: 1, tall: 1 + lead * (lines.length - 1), w, h, pad };
  void document.fonts.load(`${weight} 64px ${face}`, lines.join('')).then(() => {
    const c = canvas.getContext('2d')!;
    const font = (px: number) => { c.font = `${weight} ${px}px ${face}`; c.letterSpacing = `${track * px}px`; };
    font(100);
    strip.wide = Math.max(...lines.map(l => c.measureText(l).width)) / 100;
    const px = strip.px = Math.min((w - 2 * pad) / strip.wide, (h - 2 * pad) / strip.tall);
    font(px);
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    const { at, secs } = typing(lines);
    lines.forEach((l, i) => [...l].forEach((_, j) => {
      const from = j ? pad + c.measureText(l.slice(0, j)).width : 0;
      const to = j < l.length - 1 ? pad + c.measureText(l.slice(0, j + 1)).width : w;
      const top = i ? pad + px * (lead * i - 0.4) : 0;
      c.fillStyle = `rgb(0 0 ${Math.round(255 * at[i][j] / secs)})`;
      c.fillRect(from, top, to - from, i < lines.length - 1 ? pad + px * (lead * (i + 1) - 0.4) - top : h);
    }));
    const write = (off: number) => lines.forEach((l, i) => c.fillText(l, pad - off, pad + px * (0.8 + lead * i)));
    c.fillStyle = '#f00';
    write(0);
    c.fillStyle = c.shadowColor = '#0f0';
    c.shadowBlur = px * 0.3;
    c.shadowOffsetX = 2 * w;
    write(2 * w);
    map.needsUpdate = true;
  }, () => {});
  return strip;
}

/** Puts a strip in the frame. size: a letter's height, 1 is the frame. x and y: the first line's top corner, in half frames from the centre. */
export function titlePlace({ px, wide, w, h, pad }: TitleStrip, size: number, x: number, y: number, asp: number, right = false): TitlePlace {
  if (!px) return [0, 0, 1, 1];
  const k = size / px;
  return [0.5 + 0.5 * x - (right ? pad + wide * px : pad) * k / asp, 0.5 + 0.5 * y + (pad - h) * k, w * k / asp, h * k];
}
