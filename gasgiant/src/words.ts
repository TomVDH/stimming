// The briefing's lines and years: the text, its type and its place. shared/burnin.ts draws them and puts them in the picture.
import { titlePlace, titleStrip, type TitlePlace, type TitleStrip } from '../../shared/burnin.js';
import { BURNIN_FX } from '../../shared/burnin-fx.js';
import type { BurnIn } from '../../shared/burnin-tsl.js';
import { fxValues } from '../../shared/fxrows.js';
import type { Said } from './brief.js';

/** The second of the briefing when the echo comes in, and each cut's start with the briefing's end last.
 *  The cuts page sets both for its own order. No cuts: the toy's own. */
export const MUSIC = { at: 0, cuts: [] as number[] };
/** How a paper stands in the picture: 0 full screen, 1 lamp at the right, 3 in a film reader, 4 full screen and moving in, 5 full screen and moving across, 6 a full-screen negative.
 *  `own`: one cut's way, by its id. `on`: a paper stands beside the text. */
export const FRAME = { is: 3, on: false, own: {} as Record<string, number> };
/** The dark haze behind each text and year. A text's own `haze` goes first. */
export const HAZE = { on: true };
/** True while letters fade in or out. A letter settles over eight fades. */
export const moving = ({ ink, typed, soft }: Said) => ink < 1 || (typed > 0 && typed < 1 + 8 * soft);

export interface Words {
  // The shot's id in CUTS, and the second in it when the string starts.
  cut: string; from: number;
  lines: string[];
  // The first line's left end in half frames, wide and narrow.
  at: [number, number]; slim: [number, number];
  // The size against the other lines.
  big?: number;
  // The letters keep their case. A planet's letter is small.
  cased?: boolean;
  // The dark haze behind this text.
  haze?: boolean;
}
// Every line and year: one face from shared/fonts, in capitals, at one size. The size is a share of the frame, the tracking is in em.
const TYPE = { weight: 500, face: '"Intro titles"' }, SIZE = 0.04, TRACK = 0.08;
/** The titles' look: the module's knobs, with this toy's values. */
export const TITLES = fxValues(BURNIN_FX, 'gasgiant');
// The text in the camera's own picture, the same under a filter, and the text on a finished picture.
export const INSIDE = { light: 0.85, pool: 0.82, spread: 140 }, FILTERED = { light: 1, tint: 1 }, OUTSIDE = { light: 0.62, tint: 0.8, soft: 1.5, glow: 0.7, grain: 0.55, grainSize: 2.4, through: 0.75 };
/** In order of time. A shot can hold more than one string. */
export const WORDS: Words[] = [
  { cut: 'splash', from: 0, lines: ['S 4417 b'], at: [0.06, -0.1], slim: [-0.8, -0.5], big: 2, cased: true, haze: false },
  // The intro that plays now.
  { cut: 'far@now', from: 1.5, lines: ['The ship leaves its cargo', 'and turns for home.', 'It does not wait.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'survey@now', from: 0, lines: ['Five hundred years ago,', 'we found something', 'in the light of a small star.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'log@now', from: 0, lines: ['We blamed the plate.', 'We blamed the lens.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'news@now', from: 0, lines: ['It was in the papers', 'for a day.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'print@now', from: 0, lines: ['The star kept wobbling.', 'Whatever pulls at it', 'is too small.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'notice@now', from: 0, lines: ['Every 258 days.', 'Never early. Never late.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'path@now', from: 0, lines: ['It circles a point', 'with nothing in it.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'chip@now', from: 0, lines: ['Worlds dim their star', 'when they pass.', 'This one made it brighter.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'paper@now', from: 0, lines: ['We checked the clocks.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'dot@now', from: 0, lines: ['A signal came with the light.', 'We thought it was the star.'], at: [-0.62, -0.5], slim: [-0.8, -0.6] },
  { cut: 'sent@now', from: 0, lines: ['We sent one to look.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'heat@now', from: 0, lines: ['It was not the star.', 'One place on it', 'stays warm.'], at: [0.3, -0.36], slim: [-0.8, -0.5] },
  { cut: 'violet@now', from: 0, lines: ['We sent probes', 'after probes.', 'The last picture', 'was always the same.'], at: [0.15, 0.23], slim: [-0.8, -0.36] },
  { cut: 'azure@now', from: 0, lines: ['An azure eye.', 'Under it, violet.'], at: [0.16, 0.3], slim: [-0.8, -0.38] },
  { cut: 'voyage@now', from: 0, lines: ['But the eye would close', 'each time a machine', 'came near.'], at: [-0.62, -0.4], slim: [-0.8, -0.44] },
  { cut: 'voyage@now', from: 4.4, lines: ['We stopped', 'sending machines.'], at: [-0.62, -0.4], slim: [-0.8, -0.44] },
  { cut: 'near@now', from: 0, lines: ['The cargo is asleep.', 'They think', 'they are going home.'], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'rim@now', from: 0, lines: ['The eye was open', 'when we arrived.'], at: [0.02, -0.26], slim: [-0.8, -0.2] },
  { cut: 'storm@now', from: 0, lines: ['We will answer.'], at: [0.14, -0.3], slim: [-0.8, -0.24] },
  // The cuts that wait for Tom's pick.
  { cut: 'far', from: 5.9, lines: ["This is as near", "as the ship will go."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'far', from: 11.5, lines: ["The rest of the way", "is yours."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'survey', from: 0, lines: ["It began as a fault", "on a glass plate."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'log', from: 0, lines: ["We changed the plate.", "We changed the lens."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'news', from: 0, lines: ["258 days later", "it came back."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'print', from: 0, lines: ["The star was moving.", "Something had hold of it."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'notice', from: 0, lines: ["Every 258 days.", "Never early. Never late."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'path', from: 0, lines: ["We looked for what held it.", "There was nothing there."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'chip', from: 0, lines: ["When a planet passes,", "its star goes dim.", "This one lit up."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'paper', from: 0, lines: ["We checked our clocks.", "The star was right."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'mag', from: 0, lines: ["By 2004 we had crossed out", "every cause but one."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'dot', from: 0, lines: ["It was never the star.", "It was the dot beside it."], at: [-0.62, -0.5], slim: [-0.8, -0.5] },
  { cut: 'ones', from: 0, lines: ["There were numbers", "in the light."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'dates', from: 0, lines: ["The numbers were dates.", "The dates were ours."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'dates', from: 3.6, lines: ["Some of them", "had not happened yet."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'bread', from: 0, lines: ["It had the price of bread.", "It had the births, the votes.", "Eleven years early."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'sent', from: 0, lines: ["So we sent machines.", "They took 139 years", "to get this close."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'white', from: 0, lines: ["The light came from", "one place on it."], at: [0.3, -0.36], slim: [-0.8, -0.5] },
  { cut: 'heat', from: 0, lines: ["One place was warm.", "As warm as a hand."], at: [0.3, -0.36], slim: [-0.8, -0.5] },
  { cut: 'violet', from: 0, lines: ["The next one saw violet.", "Then it saw nothing."], at: [0.15, 0.23], slim: [-0.8, -0.5] },
  { cut: 'azure', from: 0, lines: ["The last one", "saw an eye."], at: [0.16, 0.3], slim: [-0.8, -0.5] },
  { cut: 'symbol', from: 0, lines: ["We had seen it before."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'symbol', from: 3.8, lines: ["We had always seen it."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'voyage', from: 0, lines: ["It saw our machines coming.", "It closed."], at: [-0.62, -0.4], slim: [-0.8, -0.5] },
  { cut: 'voyage', from: 4.4, lines: ["It stayed closed", "for 119 years."], at: [-0.62, -0.4], slim: [-0.8, -0.5] },
  { cut: 'lines', from: 0, lines: ["Forty-one more went down.", "Each one stopped", "at the same height."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'crew', from: 0, lines: ["Then a ship went by", "with six people on it.", "The eye opened."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'list', from: 0, lines: ["So we sold tickets.", "We told them it was home."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'near', from: 0, lines: ["Everyone is asleep.", "Except you."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'near', from: 4.8, lines: ["Today is the last date", "on the list."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'rim', from: 0, lines: ["It is open."], at: [0.02, -0.26], slim: [-0.8, -0.5] },
  { cut: 'storm', from: 0, lines: ["It has called us", "for 499 years.", "Go down and answer."], at: [0.14, -0.3], slim: [-0.8, -0.5] },
  { cut: 'sleep', from: 0, lines: ["When the light came,", "eight people in eight cities", "had the same dream."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'field', from: 0, lines: ["The field looked back."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'port', from: 0, lines: ["They breathe", "twice a minute."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'early', from: 0, lines: ["A probe took this in 2203."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'early', from: 3.2, lines: ["We built that ship", "240 years later."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'faces', from: 0, lines: ["Four probes looked", "from four sides."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'faces', from: 3.6, lines: ["It faced all of them."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'seal', from: 0, lines: ["We sealed this in 1979.", "We opened it in 2058."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'seal', from: 3.4, lines: ["It had the date", "we opened it."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'cargo', from: 0, lines: ["The passenger list has names.", "The cargo list has weights."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'home', from: 0, lines: ["That dot is our Sun."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'home', from: 3.6, lines: ["From here it looks", "like any other star."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
  { cut: 'rooms', from: 0, lines: ["People came and went.", "It was never late."], at: [-0.62, -0.42], slim: [-0.8, -0.5] },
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
  // The titles have their own copy of Iosevka Charon Medium. A load that fails runs again, so no text stays away.
  const blank = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
  // A canvas with no context cannot upload.
  blank.getContext('2d');
  const none = { map: new G.CanvasTexture(blank), px: 0, wide: 1, tall: 1, w: 1, h: 1, pad: 0 };
  // `inked`: the last picture had its letters.
  let ready = false, inked = false;
  void (async () => {
    for (let n = 1; n <= 8 && !ready; n++) {
      try {
        document.fonts.add(await new FontFace('Intro titles', `url(../shared/fonts/IosevkaCharon-Medium.woff2${n > 1 ? `?${n}` : ''})`, { weight: '500' }).load());
        ready = true;
      } catch { await new Promise(r => setTimeout(r, 300 * n)); }
    }
  })();
  const textOf = (w: Words) => w.cased ? w.lines.join('\n') : w.lines.join('\n').toUpperCase();
  const strips = new Map<string, TitleStrip>();
  // The cuts page can change a line, so each text makes its strip at its first use.
  function stripOf(w: Words) {
    if (!ready) return none;
    const key = textOf(w), old = strips.get(key);
    if (old) return old;
    // Texts no longer in use go, so typing does not fill the memory.
    if (strips.size > WORDS.length + 12) {
      const live = new Set(WORDS.map(textOf));
      for (const [k, v] of strips) if (!live.has(k)) { v.map.dispose(); strips.delete(k); }
    }
    const strip = titleStrip(G, key.split('\n'), { ...TYPE, track: TRACK });
    strips.set(key, strip);
    return strip;
  }
  let stamps: TitleStrip[] = [];
  const dates = () => stamps.length || !ready ? stamps : stamps = years.map(y => titleStrip(G, [String(y)], { ...TYPE, w: 256, h: 112, pad: 28 }));
  // The lines that share one size: the intro that plays now, or the cuts that wait.
  const playing = (w: Words) => w.cut === 'splash' || w.cut.endsWith('@now');
  const doors = makeDoors(G);
  return {
    /** True when a held picture must take its letters again. */
    stale: (said: Said) => moving(said) || inked !== ready || (said.ink > 0 && WORDS[said.n].cut === 'splash' && doors.stale()),
    /** Sets one frame's line and year. Without a frame there is no text. */
    set(titles: BurnIn, said: Said | undefined, year: number, asp: number, own: Record<string, number> = {}, still = false) {
      titles.set({ ...TITLES, ...own });
      inked = ready;
      const stamp = dates()[year], slim = asp < 1, w = WORDS[said?.n ?? 0], strip = stripOf(w), [x0, y] = slim ? w.slim : w.at, x = FRAME.on && !slim ? x0 - 0.24 : x0;
      // All lines shrink together until the longest one fits.
      const fits = (v: Words) => (slim ? 0.8 : Math.min(0.42, 0.46 - 0.5 * v.at[0])) * asp / stripOf(v).wide;
      const line = Math.min(SIZE, ...WORDS.filter(v => !v.big && playing(v) === playing(w)).map(fits));
      const size = w.big ? Math.min(w.big * line, fits(w)) : line;
      titles.layer(0, said ? strip : null, titlePlace(strip, size, x, y, asp), said?.ink, said?.typed, said?.soft, w.haze ?? HAZE.on ? 1 : 0);
      // A cut with no text has no ink, and keeps its year.
      if (said?.ink && w.cut === 'splash') return doors.set(titles, still);
      const small = SIZE * Math.min(1, Math.max(0.75, asp));
      titles.layer(1, stamp ?? null, stamp && titlePlace(stamp, small, STAMP[0], STAMP[1] + 1.6 * small, asp, true), 1, 9, 1, HAZE.on ? 0.5 : 0);
    },
    dispose() { for (const s of [...strips.values(), ...stamps]) s.map.dispose(); doors.dispose(); },
  };
}
