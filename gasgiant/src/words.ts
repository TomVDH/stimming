// The briefing's lines: the text, its type and place, and the ink each shot's light falls on.
import type { CanvasTexture } from 'three/webgpu';
import type { Said } from './brief.js';

export interface Words {
  // The shot's id in CUTS, and the second in it when the string starts.
  cut: string; from: number;
  lines: string[];
  // The first line's left end in half frames, wide and narrow.
  at: [number, number]; slim: [number, number];
}
// Every line and year: one face from shared/fonts, in capitals, at one size. The size is a share of the frame, the tracking is in em.
const WEIGHT = 500, FACE = '"Iosevka Charon"', SIZE = 0.04, TRACK = 0.08;
/** In order of time. A shot can hold more than one string. */
export const WORDS: Words[] = [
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
/** True while letters fade in or out. A letter settles over eight fades. */
export const moving = ({ ink, typed, soft }: Said) => ink < 1 || (typed > 0 && typed < 1 + 8 * soft);
const W = 1536, H = 384, PAD = 48, LEAD = 1.5;
/** The strips in the frame, 0 to 1: left, bottom, width, height. */
export type Place = [number, number, number, number];

// A year's cell in its sheet, in pixels: size, letter height, margin and baseline.
const YW = 256, YH = 112, YPX = 64, YPAD = 28, YBASE = 78;
// A year's letter height as a share of the frame, and its right end in half frames.
const STAMP = { size: SIZE, at: [0.9, -0.88] };

export function makeWords(G: typeof import('three/webgpu'), years: number[]) {
  const sheet = Object.assign(document.createElement('canvas'), { width: YW, height: YH * years.length }), stamps: CanvasTexture = new G.CanvasTexture(sheet);
  // A canvas with no context cannot upload.
  sheet.getContext('2d');
  void document.fonts.load(`${WEIGHT} ${YPX}px ${FACE}`, '0123456789').then(() => {
    const c = sheet.getContext('2d')!;
    c.font = `${WEIGHT} ${YPX}px ${FACE}`;
    c.textAlign = 'right';
    c.fillStyle = '#000';
    c.fillRect(0, 0, YW, sheet.height);
    c.globalCompositeOperation = 'lighter';
    // Red holds the sharp figures. Green holds their glow.
    years.forEach((y, i) => {
      c.shadowColor = 'transparent';
      c.fillStyle = '#f00';
      c.fillText(String(y), YW - YPAD, YH * i + YBASE);
      c.fillStyle = c.shadowColor = '#0f0';
      c.shadowBlur = YPX * 0.3;
      c.shadowOffsetX = 2 * YW;
      c.fillText(String(y), -YW - YPAD, YH * i + YBASE);
    });
    stamps.needsUpdate = true;
  }, () => {});
  const strips = WORDS.map(w => {
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const map: CanvasTexture = new G.CanvasTexture(canvas);
    // Until the font loads, the strip stays empty. A canvas with no context cannot upload.
    canvas.getContext('2d');
    const strip = { map, px: 0, wide: 1 };
    const lines = w.lines.map(l => l.toUpperCase());
    void document.fonts.load(`${WEIGHT} 64px ${FACE}`, lines.join('')).then(() => {
      const c = canvas.getContext('2d')!;
      const face = (px: number) => { c.font = `${WEIGHT} ${px}px ${FACE}`; c.letterSpacing = `${TRACK * px}px`; };
      face(100);
      strip.wide = Math.max(...lines.map(l => c.measureText(l).width)) / 100;
      strip.px = Math.min((W - 2 * PAD) / strip.wide, (H - 2 * PAD) / (1 + LEAD * (lines.length - 1)));
      face(strip.px);
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      const line = (l: string, i: number, off: number) => c.fillText(l, PAD - off, PAD + strip.px * (0.8 + LEAD * i));
      // Blue holds each letter's turn, 0 the first, 1 the last.
      const { at, secs } = typing(lines);
      lines.forEach((l, i) => [...l].forEach((_, j) => {
        const from = j ? PAD + c.measureText(l.slice(0, j)).width : 0;
        const to = j < l.length - 1 ? PAD + c.measureText(l.slice(0, j + 1)).width : W;
        c.fillStyle = `rgb(0 0 ${Math.round(255 * at[i][j] / secs)})`;
        c.fillRect(from, i ? PAD + strip.px * (LEAD * i - 0.4) : 0, to - from, i < lines.length - 1 ? strip.px * LEAD + (i ? 0 : PAD - 0.4 * strip.px) : H);
      }));
      // Red holds the sharp letters. Green holds their glow.
      c.fillStyle = '#f00';
      lines.forEach((l, i) => line(l, i, 0));
      c.fillStyle = c.shadowColor = '#0f0';
      c.shadowBlur = strip.px * 0.3;
      c.shadowOffsetX = 2 * W;
      lines.forEach((l, i) => line(l, i, 2 * W));
      map.needsUpdate = true;
    }, () => {});
    return strip;
  });
  return {
    /** The sheet of years, one a row. */
    stamps, rows: years.length,
    /** Where a year sits in the frame. */
    stamp(asp: number): Place {
      const k = STAMP.size / YPX * Math.min(1, Math.max(0.75, asp));
      return [0.5 + 0.5 * STAMP.at[0] - (YW - YPAD) * k / asp, 0.5 + 0.5 * STAMP.at[1] - (YH - YBASE) * k, YW * k / asp, YH * k];
    },
    /** A string's strip. */
    map: (i: number) => strips[i].map,
    place(i: number, asp: number): Place {
      const w = WORDS[i], s = strips[i], slim = asp < 1, [x, y] = slim ? w.slim : w.at;
      if (!s.px) return [0, 0, 1, 1];
      // All lines shrink together until the longest one fits.
      const size = Math.min(SIZE, ...WORDS.map((v, n) => (slim ? 0.8 : Math.min(0.42, 0.46 - 0.5 * v.at[0])) * asp / strips[n].wide)), k = size / s.px;
      return [0.5 + 0.5 * x - PAD * k / asp, 0.5 + 0.5 * y + PAD * k - H * k, W * k / asp, H * k];
    },
    dispose() { strips.forEach(s => s.map.dispose()); stamps.dispose(); },
  };
}

/** The letters of one frame, for a pass: how each pixel is covered, and the uniforms behind it. p is the place in the frame, 0 to 1 from the foot. */
export function makeLetters(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), words: ReturnType<typeof makeWords>, p: any) {
  const { uniform, texture, vec2, smoothstep, exp, float } = T;
  // The text's strip; its light, the typing's place and a letter's fade. The year's place, its row and its light.
  const strip = uniform(new G.Vector4(0, 0, 1, 1)), ink = uniform(new G.Vector3()), corner = uniform(new G.Vector4(0, 0, 1, 1)), row = uniform(0), lit = uniform(0);
  const inside = (at: any) => at.x.greaterThan(0).and(at.x.lessThan(1)).and(at.y.greaterThan(0)).and(at.y.lessThan(1)).select(1, 0);
  const at = p.sub(strip.xy).div(strip.zw), page = texture(words.map(0), at);
  const spot = p.sub(corner.xy).div(corner.zw);
  const year = texture(words.stamps, vec2(spot.x, float(1).sub(row.add(1).sub(spot.y).div(words.rows)))).mul(inside(spot)).mul(lit);
  return {
    /** Call it inside the pass's function. */
    cover() {
      // A letter's age, in fades. It comes up warm, then settles.
      const age = ink.y.sub(page.b).div(ink.z).toVar(), fresh = exp(age.max(0).mul(-0.8)).toVar();
      const held = smoothstep(0, 1, age).mul(inside(at)).mul(ink.x).toVar();
      return { fresh, sharp: held.mul(page.r), halo: held.mul(page.g), year };
    },
    set(said: Said, stamp: number, light: number, asp: number) {
      page.value = words.map(said.n);
      strip.value.set(...words.place(said.n, asp));
      ink.value.set(said.ink * light, said.typed, said.soft);
      corner.value.set(...words.stamp(asp));
      row.value = Math.max(0, stamp);
      lit.value = stamp < 0 ? 0 : light;
    },
  };
}
