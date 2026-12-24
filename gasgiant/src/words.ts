// The briefing's lines and years: the text, its type and its place. shared/burnin.ts draws them and puts them in the picture.
import { titlePlace, titleStrip, type TitlePlace, type TitleStrip } from '../../shared/burnin.js';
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
  // The camera takes the text with the picture: its blur, lines, grain and filter.
  inside?: boolean;
  // The letters keep their case. A planet's letter is small.
  cased?: boolean;
}
// Every line and year: one face from shared/fonts, in capitals, at one size. The size is a share of the frame, the tracking is in em.
const TYPE = { weight: 500, face: '"Iosevka Charon"' }, SIZE = 0.04, TRACK = 0.08;
/** The titles' look: the module's knobs, with this toy's values. */
export const TITLES = fxValues(BURNIN_FX, 'gasgiant');
// The titles' look in the camera's own picture. The filter takes light from the letters.
const INSIDE = { light: 1, tint: 1 };
/** True while letters fade in or out. A letter settles over eight fades. */
export const moving = ({ ink, typed, soft }: Said) => ink < 1 || (typed > 0 && typed < 1 + 8 * soft);
/** In order of time. A shot can hold more than one string. */
export const WORDS: Words[] = [
  { cut: 'splash', from: 0, lines: ['S 4417 b'], at: [0.06, -0.1], slim: [-0.8, -0.5], big: 2, inside: true, cased: true },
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

// The flash box: frames to open, seconds a frame, and its height in letter sizes.
// The camera's blur thins small letters. These strokes hold them, at rest and in the box.
const FLASH = { steps: 3, beat: 0.03, tall: 1.7, rest: 0.03, cut: 0.08 };
// The splash screen's buttons as one strip. It copies the place and type of the page's own.
function makeDoors(G: typeof import('three/webgpu')) {
  const doors = document.getElementById('doors')!, stage = doors.parentElement!, W = 1536, H = 256, EDGE = 24;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d')!;
  const map = new G.CanvasTexture(canvas), strip: TitleStrip = { map, px: 1, wide: 1, tall: 1, w: W, h: H, pad: 0 };
  const buttons = [...doors.querySelectorAll('button')], open = buttons.map(() => 0);
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  // A touch screen keeps :hover after a tap, so only a press counts there.
  const goal = (b: Element) => !doors.hidden && b.matches(mouse.matches ? ':hover, :active' : ':active') ? FLASH.steps : 0;
  let place: TitlePlace = [0, 0, 1, 1], key = '', beat = 0;
  // One frame of each flash. Reduced motion draws one frame, so it takes the last at once.
  function flash(still: boolean) {
    const now = performance.now() / 1000;
    if (!still && now - beat < FLASH.beat) return;
    beat = now;
    buttons.forEach((b, i) => { const to = goal(b); open[i] = still ? to : open[i] + Math.sign(to - open[i]); });
  }
  const keyNow = () => [doors.hidden, ...open, stage.clientWidth, stage.clientHeight, document.fonts.check(`${TYPE.weight} 64px ${TYPE.face}`)].join();
  function draw() {
    const all = stage.getBoundingClientRect(), box = doors.firstElementChild!.getBoundingClientRect();
    const left = box.left - EDGE, top = box.top - EDGE, w = box.width + 2 * EDGE, h = box.height + 2 * EDGE;
    place = [(left - all.left) / all.width, 1 - (top + h - all.top) / all.height, w / all.width, h / all.height];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    // Red holds the sharp shapes, green their glow. Blue 0 shows all at once.
    for (const [ink, blur] of [['#f00', 0], ['#0f0', 5]] as const) {
      c.setTransform(W / w, 0, 0, H / h, 0, 0);
      c.filter = blur ? `blur(${blur * W / w}px)` : 'none';
      c.fillStyle = c.strokeStyle = ink;
      for (const span of doors.querySelectorAll('span')) {
        const r = span.getBoundingClientRect(), s = getComputedStyle(span);
        c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        c.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        const text = span.textContent!.toUpperCase(), m = c.measureText(text);
        const x = r.left - left, y = r.top - top + (r.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
        c.lineWidth = parseFloat(s.fontSize) * (open[buttons.indexOf(span.closest('button')!)] ? FLASH.cut : FLASH.rest);
        c.fillText(text, x, y);
        c.strokeText(text, x, y);
      }
      const svg = doors.querySelector('svg')!, r = svg.getBoundingClientRect(), k = r.width / svg.viewBox.baseVal.width;
      c.translate(r.left - left, r.top - top);
      c.scale(k, k);
      c.fill(new Path2D(svg.querySelector('path')!.getAttribute('d')!));
      // The white box opens from its middle. The words under it turn dark.
      c.setTransform(W / w, 0, 0, H / h, 0, 0);
      const boxes = () => buttons.forEach((b, i) => {
        if (!open[i]) return;
        const r = b.getBoundingClientRect(), wide = (r.width - 4) * open[i] / FLASH.steps, tall = FLASH.tall * parseFloat(getComputedStyle(b).fontSize);
        c.fillRect(r.left - left + (r.width - wide) / 2, r.top - top + (r.height - tall) / 2, wide, tall);
      });
      c.globalCompositeOperation = 'difference';
      boxes();
      if (blur) {
        // The glow stays outside the box, so the words in it stay dark.
        c.filter = 'none';
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = '#f00';
        boxes();
      }
      c.globalCompositeOperation = 'lighter';
    }
    c.filter = 'none';
    map.needsUpdate = true;
  }
  return {
    /** True when the page's buttons changed after the last drawing. */
    stale: () => key !== keyNow() || buttons.some((b, i) => open[i] !== goal(b)),
    set(titles: BurnIn, still: boolean) {
      flash(still);
      const now = keyNow();
      if (now !== key) { key = now; if (!doors.hidden) draw(); }
      titles.layer(1, doors.hidden ? null : strip, place, 1, 9, 1, 0);
    },
    dispose() { map.dispose(); },
  };
}

/** Every line and year as a strip. */
export function makeWords(G: typeof import('three/webgpu'), years: number[]) {
  const strips = WORDS.map(w => titleStrip(G, w.cased ? w.lines : w.lines.map(l => l.toUpperCase()), { ...TYPE, track: TRACK }));
  const stamps = years.map(y => titleStrip(G, [String(y)], { ...TYPE, w: 256, h: 112, pad: 28 }));
  const doors = makeDoors(G);
  return {
    /** True when a held picture must take its letters again. */
    stale: (said: Said) => moving(said) || doors.stale(),
    /** Sets one frame's line and year. Without a frame there is no text. */
    set(titles: BurnIn, said: Said | undefined, year: number, asp: number, still = false) {
      const { inside } = WORDS[said?.n ?? 0];
      titles.set(said && inside ? { ...TITLES, ...INSIDE } : TITLES);
      const stamp = stamps[year], slim = asp < 1, w = WORDS[said?.n ?? 0], strip = strips[said?.n ?? 0], [x, y] = slim ? w.slim : w.at;
      // All lines shrink together until the longest one fits.
      const fits = (v: Words, n: number) => (slim ? 0.8 : Math.min(0.42, 0.46 - 0.5 * v.at[0])) * asp / strips[n].wide;
      const line = Math.min(SIZE, ...WORDS.map((v, n) => v.big ? SIZE : fits(v, n)));
      const size = w.big ? Math.min(w.big * line, fits(w, said!.n)) : line;
      titles.layer(0, said ? strip : null, titlePlace(strip, size, x, y, asp), said?.ink, said?.typed, said?.soft, inside ? 0 : 1);
      if (said && inside) return doors.set(titles, still);
      const small = SIZE * Math.min(1, Math.max(0.75, asp));
      titles.layer(1, stamp ?? null, stamp && titlePlace(stamp, small, STAMP[0], STAMP[1] + 1.6 * small, asp, true), 1, 9, 1, 0.5);
    },
    dispose() { for (const s of [...strips, ...stamps]) s.map.dispose(); doors.dispose(); },
  };
}
