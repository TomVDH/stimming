// Handwriting on a canvas: words in a pen's font, and figures, rings and lines drawn in code. The ink is worn.

// The three faces of the old papers. They load with the briefing.
export const FACES = { 1957: '"La Belle Aurore"', later: '"Nothing You Could Do"', data: '"Workbench"' };
const FILES: [string, string][] = [['La Belle Aurore', 'LaBelleAurore'], ['Nothing You Could Do', 'NothingYouCouldDo'], ['Workbench', 'Workbench']];
let loading: Promise<unknown> | null = null;
/** Loads the faces once. A face that fails leaves the device's own. */
export const loadFaces = () => loading ??= Promise.all(FILES.map(([name, file]) =>
  new FontFace(name, `url(${new URL(`fonts/${file}.woff2`, document.baseURI)})`).load().then(face => document.fonts.add(face), () => {})));

// Figures as pen strokes, in a box 0.6 wide and 1 high. Each digit has more than one form.
// The last form is the second hand's own: a crossed 7, a 1 with a foot, a shut 4.
const FIGURES: Record<string, number[][][][]> = {
  0: [[[[0.36, 0.98], [0.1, 0.8], [0.04, 0.4], [0.2, 0.02], [0.42, 0.12], [0.54, 0.55], [0.42, 0.95], [0.27, 0.97]]],
    [[[0.42, 0.93], [0.16, 0.86], [0.05, 0.42], [0.2, 0.02], [0.45, 0.14], [0.55, 0.6], [0.45, 0.86]]],
    [[[0.3, 0.9], [0.07, 0.68], [0.08, 0.2], [0.3, 0.01], [0.53, 0.3], [0.5, 0.8], [0.3, 0.99], [0.18, 0.88], [0.34, 0.8]]]],
  1: [[[[0.34, 1], [0.27, 0.5], [0.22, 0]]], [[[0.1, 0.72], [0.36, 1], [0.29, 0.5], [0.25, 0]]],
    [[[0.12, 0.74], [0.36, 1], [0.3, 0.5], [0.27, 0.02]], [[0.08, 0.02], [0.3, 0], [0.48, 0.03]]]],
  2: [[[[0.08, 0.76], [0.26, 0.99], [0.47, 0.82], [0.38, 0.48], [0.06, 0.03], [0.06, 0.02], [0.3, 0.05], [0.56, 0.03]]],
    [[[0.1, 0.84], [0.3, 0.96], [0.46, 0.8], [0.26, 0.38], [0.04, 0], [0.05, 0], [0.32, 0], [0.58, 0.06]]],
    [[[0.07, 0.74], [0.28, 0.99], [0.48, 0.78], [0.32, 0.4], [0.08, 0.06], [0.1, 0.17], [0.28, 0.1], [0.56, 0.02]]]],
  3: [[[[0.08, 0.86], [0.3, 1], [0.46, 0.8], [0.22, 0.55], [0.23, 0.54], [0.48, 0.36], [0.36, 0.04], [0.04, 0.08]]],
    [[[0.12, 0.9], [0.36, 0.94], [0.38, 0.7], [0.18, 0.54], [0.42, 0.44], [0.44, 0.14], [0.2, -0.04], [0.02, 0.12]]],
    [[[0.08, 0.97], [0.48, 0.97], [0.48, 0.96], [0.24, 0.6], [0.25, 0.59], [0.5, 0.38], [0.36, 0.02], [0.03, 0.1]]]],
  4: [[[[0.18, 0.98], [0.1, 0.62], [0.05, 0.38], [0.06, 0.37], [0.32, 0.38], [0.58, 0.41]], [[0.46, 0.86], [0.38, 0.4], [0.33, -0.04]]],
    [[[0.12, 0.94], [0.08, 0.6], [0.18, 0.42], [0.46, 0.52]], [[0.52, 0.94], [0.42, 0.4], [0.36, -0.08]]],
    [[[0.36, -0.02], [0.41, 0.5], [0.46, 1], [0.45, 1], [0.22, 0.65], [0.02, 0.34], [0.03, 0.33], [0.3, 0.34], [0.58, 0.36]]]],
  5: [[[[0.54, 0.98], [0.18, 0.94], [0.17, 0.93], [0.11, 0.56], [0.12, 0.55], [0.4, 0.56], [0.46, 0.24], [0.24, 0], [0.02, 0.12]]],
    [[[0.16, 0.82], [0.1, 0.54], [0.34, 0.58], [0.47, 0.3], [0.28, 0], [0.02, 0.06]], [[0.22, 0.98], [0.42, 0.95], [0.6, 0.99]]],
    [[[0.17, 0.95], [0.12, 0.58], [0.13, 0.57], [0.38, 0.6], [0.48, 0.32], [0.3, 0.02], [0.03, 0.08]], [[0.16, 0.96], [0.34, 0.95], [0.58, 1]]]],
  6: [[[[0.44, 0.98], [0.18, 0.66], [0.05, 0.24], [0.22, 0], [0.45, 0.2], [0.32, 0.46], [0.08, 0.24]]],
    [[[0.48, 0.9], [0.3, 0.98], [0.08, 0.5], [0.14, 0.04], [0.42, 0.06], [0.44, 0.36], [0.22, 0.44], [0.08, 0.26]]]],
  7: [[[[0.04, 0.92], [0.3, 0.95], [0.56, 0.96], [0.55, 0.95], [0.34, 0.5], [0.2, 0]]],
    [[[0.05, 0.8], [0.09, 0.96], [0.1, 0.96], [0.34, 0.9], [0.57, 0.98], [0.56, 0.97], [0.32, 0.46], [0.26, 0]]],
    [[[0.05, 0.94], [0.3, 0.93], [0.56, 0.97], [0.55, 0.96], [0.34, 0.5], [0.2, -0.02]], [[0.14, 0.48], [0.32, 0.5], [0.52, 0.54]]]],
  8: [[[[0.46, 0.88], [0.26, 1], [0.1, 0.8], [0.28, 0.54], [0.45, 0.24], [0.26, 0], [0.06, 0.2], [0.26, 0.5], [0.46, 0.76], [0.44, 0.92]]],
    [[[0.5, 0.94], [0.24, 0.96], [0.14, 0.74], [0.36, 0.48], [0.42, 0.16], [0.2, -0.02], [0.06, 0.18], [0.3, 0.52], [0.5, 0.82]]],
    [[[0.27, 0.55], [0.1, 0.76], [0.28, 1], [0.44, 0.78], [0.27, 0.54]], [[0.27, 0.54], [0.05, 0.28], [0.24, -0.01], [0.48, 0.22], [0.28, 0.55]]]],
  9: [[[[0.46, 0.86], [0.24, 0.98], [0.08, 0.72], [0.26, 0.5], [0.46, 0.74], [0.47, 0.88], [0.46, 0.6], [0.36, 0.1], [0.12, 0]]],
    [[[0.48, 0.95], [0.2, 0.92], [0.1, 0.66], [0.3, 0.52], [0.48, 0.8], [0.42, 0.4], [0.28, -0.02]]],
    [[[0.44, 0.82], [0.24, 0.96], [0.08, 0.7], [0.24, 0.5], [0.44, 0.74], [0.48, 0.94], [0.47, 0.93], [0.38, 0.4], [0.33, -0.04]]]],
};

/** A hand that draws on a canvas. The same seed gives the same marks. `size` is a capital's height in pixels. `worn` sets how far the ink has gone, and how loose the letters are. */
export function makeHand(c: CanvasRenderingContext2D, seed: number, face = FACES.later, worn = 1) {
  let n = seed * 7919 + 1;
  const jit = (k: number) => {
    n = (n * 48271) % 2147483647;
    return k * (2 * n / 2147483647 - 1);
  };
  // A Catmull-Rom line through the points. The pencil's weight changes along it.
  function line(p: number[][], width: number) {
    c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, d, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
      if (b[0] === d[0] && b[1] === d[1]) continue;
      c.lineWidth = width * (1 + jit(0.22));
      c.beginPath();
      c.moveTo(b[0], b[1]);
      c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
      c.stroke();
    }
  }
  const ink = document.createElement('canvas'), own = face === FACES.later;
  const any = (k: number) => 0.5 * k * (1 + jit(1));
  // Draws one figure in one of its forms. Returns its width.
  function figure(p: CanvasRenderingContext2D, digit: string, x: number, y: number, size: number, pen: number) {
    const forms = FIGURES[digit], form = forms[own ? forms.length - 1 : Math.min(forms.length - 1, Math.floor(any(forms.length)))];
    const lean = 0.15 + jit(0.12), wide = 1 + jit(0.16), tall = 1 + jit(0.14), tilt = jit(0.08), lift = jit(0.06), press = any(6);
    for (const stroke of form) {
      const at = stroke.map(([a, b]) => {
        const u = a * wide + jit(0.03) + b * lean, v = b * tall + jit(0.032) - u * tilt;
        return [x + size * u, y + size * (lift - v)];
      });
      for (let i = 0; i < at.length - 1; i++) {
        const [a, b, d, e] = [at[Math.max(0, i - 1)], at[i], at[i + 1], at[Math.min(at.length - 1, i + 2)]];
        let last = b;
        for (let k = 1; k <= 8; k++) {
          const t = k / 8, next = [0, 1].map(j => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t));
          // The pen presses harder on the way down.
          const down = (next[1] - last[1]) / (Math.hypot(next[0] - last[0], next[1] - last[1]) + 0.01);
          p.lineWidth = size * pen * (1 + 0.18 * down + 0.12 * Math.sin(press + i * 1.3 + k * 0.2) + jit(0.05));
          p.beginPath();
          p.moveTo(last[0], last[1]);
          p.lineTo(next[0], next[1]);
          p.stroke();
          last = next;
        }
      }
    }
    return size * (0.6 * wide + 0.1 + jit(0.05));
  }
  // Writes letters from the face. Each one leans and grows by itself.
  function letters(p: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
    let end = 0;
    const loose = 0.4 + 0.6 * worn;
    for (let i = 0; i < text.length; i++) {
      const k = 1 + jit(0.09 * loose);
      p.setTransform(k, jit(0.05 * loose), jit(0.12 * loose), k, x + end, y + jit(0.045 * size * loose));
      p.lineWidth = size * (0.03 + any(0.03));
      p.fillText(text[i], 0, 0);
      p.strokeText(text[i], 0, 0);
      end = p.measureText(text.slice(0, i + 1)).width;
    }
    p.setTransform(1, 0, 0, 1, 0, 0);
    return end;
  }
  // Fades the ink in patches, lifts the pen in places, and drops a few blots.
  function wear(p: CanvasRenderingContext2D, x: number, wide: number, y: number, size: number) {
    const long = wide / size * worn;
    p.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < long * 24; i++) {
      const r = size * (0.05 + any(0.16)), u = x + any(wide), v = y - size * (any(1.3) - 0.25), patch = p.createRadialGradient(u, v, 0, u, v, r);
      patch.addColorStop(0, `rgba(0,0,0,${any(0.7)})`);
      patch.addColorStop(1, 'rgba(0,0,0,0)');
      p.fillStyle = patch;
      p.fillRect(u - r, v - r, 2 * r, 2 * r);
    }
    p.strokeStyle = '#000';
    for (let i = 0; i < long * 4; i++) {
      const u = x + any(wide), v = y - size * (any(1.1) - 0.1), far = size * (0.1 + any(0.25));
      p.lineWidth = size * (0.012 + any(0.028));
      p.beginPath();
      p.moveTo(u, v);
      p.lineTo(u + 0.6 * far, v - 0.7 * far);
      p.stroke();
    }
    p.globalCompositeOperation = 'source-over';
    p.fillStyle = c.strokeStyle;
    for (let i = 0; i < long * 0.18; i++) {
      const r = size * (0.03 + any(0.04));
      p.beginPath();
      p.ellipse(x + any(wide), y - any(0.5 * size), r, 0.8 * r, 1, 0, 7);
      p.fill();
    }
  }
  return {
    line,
    /** Writes from a foot point, in the stroke's colour. Returns the right end. `~21` writes a 1 over a 2. */
    write(text: string, x: number, y: number, size: number) {
      const pad = Math.ceil(size), foot = 2 * pad, paint = ink.getContext('2d')!;
      paint.font = `${size * 1.3}px ${face}, cursive`;
      ink.width = Math.ceil(paint.measureText(text).width * 1.4 + 3 * pad);
      ink.height = 3.4 * pad;
      paint.font = `${size * 1.3}px ${face}, cursive`;
      paint.fillStyle = paint.strokeStyle = c.strokeStyle;
      paint.lineCap = 'round';
      let at = pad;
      for (const part of text.match(/~\d\d|\d|[^\d~]+/g) ?? []) {
        const [wrong, right] = part.startsWith('~') ? part.slice(1) : ['', part];
        if (wrong) figure(paint, wrong, at, foot, size * 0.92, 0.095);
        at += FIGURES[right] ? figure(paint, right, at, foot, size * (wrong ? 1.15 : 1), wrong ? 0.15 : 0.095) : letters(paint, part, at, foot, size);
      }
      wear(paint, pad, at - pad, foot, size);
      const left = x - pad, top = y - foot, alpha = c.globalAlpha;
      // The ink soaks into the paper round each stroke.
      c.globalAlpha = 0.07 * worn * alpha;
      for (let i = 0; i < 6; i++) c.drawImage(ink, left + 0.055 * size * Math.cos(i * 1.047), top + 0.055 * size * Math.sin(i * 1.047));
      // The writer's hand drags it to the right.
      for (let i = 1; i < 8; i++) {
        c.globalAlpha = 0.035 * worn * (1 - i / 8) * alpha;
        c.drawImage(ink, left + i * 0.06 * size, top - i * 0.3);
      }
      c.globalAlpha = alpha;
      c.drawImage(ink, left, top);
      return x + at - pad;
    },
    /** A ring by hand: it overshoots its start. */
    ring(x: number, y: number, rx: number, ry: number, width: number) {
      const from = -2 + jit(0.4), lean = jit(0.05);
      line(Array.from({ length: 15 }, (_, i) => {
        const a = from + i * 0.485, r = 1 + 0.012 * (i - 7) / 2 + jit(0.02);
        return [x + rx * r * Math.cos(a + lean), y + ry * r * Math.sin(a)];
      }), width);
    },
    /** A straight stroke, as straight as a hand draws it. */
    rule(x0: number, y0: number, x1: number, y1: number, width: number) {
      const bow = 0.012 * Math.hypot(x1 - x0, y1 - y0);
      line([0, 0.33, 0.67, 1].map(k => [x0 + (x1 - x0) * k + jit(bow) , y0 + (y1 - y0) * k + jit(bow)]), width);
    },
  };
}

/** A pen, and the person who holds it. */
export interface Pen {
  // The light through one full stroke: red, green and blue, 0 to 1.
  ink: [number, number, number];
  face?: string;
  // The stroke's width against a capital's height.
  width?: number;
  // The letters' slope to the right, and their width.
  lean?: number; wide?: number;
  // How far each mark strays.
  loose?: number;
  // 1 is a dip pen, which runs dry and pools. 0 is a pencil or a ballpoint.
  flow?: number;
  // The figures keep the last form in FIGURES.
  own?: boolean;
}
/** How one entry is written. load: the ink on the pen at its start, 0 to 1.2. tired: 0 to 1. room: the width it must fit, in page pixels. */
export interface Mood { load?: number; tired?: number; smear?: boolean; bleed?: boolean; room?: number }

/** One person's hand. Each word has its own size, slope, height, speed and ink. The ink darkens what is under it. */
export function makeWriter(c: CanvasRenderingContext2D, seed: number, { ink, face = FACES.later, width = 0.05, lean = 0, wide = 1, loose = 1, flow = 1, own = false }: Pen) {
  let n = seed * 7919 + 1, marks = 0, load = 0.8;
  // Each mark has its own row of chances, so one mark never changes the next.
  const fresh = () => { n = (seed * 7919 + ++marks * 104729) % 2147483646 + 1; for (let i = 0; i < 3; i++) jit(1); };
  const jit = (k: number) => {
    n = (n * 48271) % 2147483647;
    return k * (2 * n / 2147483647 - 1);
  };
  const any = (k: number) => 0.5 * k * (1 + jit(1));
  const sheet = document.createElement('canvas'), rub = document.createElement('canvas');
  // More ink lets less light through, by Beer's law.
  const shade = (much: number, alpha = 1) => `rgba(${ink.map(v => Math.round(255 * v ** Math.max(0.2, much))).join(',')},${alpha})`;
  const depth = () => 0.9 * (1 - flow) + (0.4 + 0.75 * load) * flow;
  // Clears the scratch sheet to a size.
  function clear(at: HTMLCanvasElement, w: number, h: number) {
    at.width = Math.ceil(w);
    at.height = Math.ceil(h);
    const p = at.getContext('2d')!;
    p.lineCap = p.lineJoin = 'round';
    return p;
  }
  // Draws one stroke. The weight and the ink wander along it, and a wet pen pools at its ends.
  function trace(p: CanvasRenderingContext2D, at: number[][], wide: number, much: number, press = 0.3) {
    let sway = jit(0.12), tone = 0;
    const total = (at.length - 1) * 7;
    for (let i = 0, step = 0; i < at.length - 1; i++) {
      const [a, b, d, e] = [at[Math.max(0, i - 1)], at[i], at[i + 1], at[Math.min(at.length - 1, i + 2)]];
      let last = b;
      for (let k = 1; k <= 7; k++, step++) {
        const t = k / 7, next = [0, 1].map(j => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t));
        const down = (next[1] - last[1]) / (Math.hypot(next[0] - last[0], next[1] - last[1]) + 0.01), end = Math.max(0, 1 - Math.min(step, total - 1 - step) / 2);
        sway = 0.86 * sway + jit(0.09);
        tone = 0.86 * tone + jit(0.1);
        p.lineWidth = Math.max(0.6, wide * (1 + press * down + sway + end * (0.35 * flow * load - 0.2)));
        p.strokeStyle = shade(much + tone + 0.12 * down + 0.5 * end * flow * load);
        p.beginPath();
        p.moveTo(last[0], last[1]);
        p.lineTo(next[0], next[1]);
        p.stroke();
        last = next;
      }
    }
  }
  // Draws one figure. Returns its width.
  function figure(p: CanvasRenderingContext2D, digit: string, x: number, y: number, size: number, slope: number, weight: number) {
    const forms = FIGURES[digit], form = forms[own ? forms.length - 1 : Math.min(forms.length - 1, Math.floor(any(forms.length)))];
    const slant = 0.12 + slope + jit(0.07 * loose), over = wide * (1 + jit(0.15 * loose)), tall = 1 + jit(0.13 * loose), tilt = jit(0.07 * loose), lift = jit(0.05 * loose);
    for (const stroke of form) trace(p, stroke.map(([a, b]) => {
      const u = a * over + jit(0.026 * loose) + b * slant, v = b * tall + jit(0.028 * loose) - u * tilt;
      return [x + size * u, y + size * (lift - v)];
    }), size * width * weight, depth() + jit(0.1));
    return size * (0.6 * over + 0.09 + jit(0.05));
  }
  // Writes letters from the face. A quick word is wide, and its end is low.
  function letters(p: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, slope: number, press: number, fast: number) {
    let end = 0;
    const over = wide * (0.96 + 0.14 * fast);
    for (let i = 0; i < text.length; i++) {
      const k = 1 + jit(0.06 * loose), low = 1 - 0.16 * fast * i / text.length;
      p.setTransform(k * over, jit(0.04 * loose), -slope + jit(0.07 * loose), k * low, x + end, y + jit(0.035 * size * loose));
      p.fillStyle = p.strokeStyle = shade(depth() + jit(0.16));
      p.lineWidth = Math.max(0.2, size * width * (0.45 + 0.6 * press + jit(0.2)));
      p.fillText(text[i], 0, 0);
      p.strokeText(text[i], 0, 0);
      end = p.measureText(text.slice(0, i + 1)).width * over + jit(0.02 * size * loose);
    }
    p.setTransform(1, 0, 0, 1, 0, 0);
    return end;
  }
  // Makes the ink on the scratch sheet uneven: pools, thin places, and gaps where the pen runs dry.
  function settle(p: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, size: number) {
    const long = Math.max(w, h) / size, dry = flow * Math.max(0, 0.6 - load) / 0.6;
    p.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < long * 5; i++) {
      const r = size * (0.1 + any(0.3)), u = x + any(w), v = y + any(h), wet = any(1) < 0.2 + 0.5 * load * flow, patch = p.createRadialGradient(u, v, 0, u, v, r);
      const [much, alpha] = wet ? [1.15 + 0.6 * load * flow, 0.8] : [0.35, 0.3 + 0.35 * dry];
      patch.addColorStop(0, shade(much, alpha));
      patch.addColorStop(1, shade(much, 0));
      p.fillStyle = patch;
      p.fillRect(u - r, v - r, 2 * r, 2 * r);
    }
    p.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < long * (2.5 + 34 * dry); i++) {
      const u = x + any(w), v = y + any(h), far = size * (0.08 + any(0.3));
      p.strokeStyle = `rgba(0,0,0,${0.3 + any(0.65)})`;
      p.lineWidth = size * (0.01 + any(0.026));
      p.beginPath();
      p.moveTo(u, v);
      p.lineTo(u + (0.16 + lean + jit(0.2)) * far, v - far);
      p.stroke();
    }
    p.globalCompositeOperation = 'source-over';
  }
  // Takes ink away in soft patches, `share` to a square of the size.
  function patchy(p: CanvasRenderingContext2D, w: number, h: number, size: number, share: number) {
    p.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < share * w * h / size ** 2; i++) {
      const r = size * (0.14 + any(0.42)), u = any(w), v = any(h), hole = p.createRadialGradient(u, v, 0, u, v, r);
      hole.addColorStop(0, `rgba(0,0,0,${0.35 + any(0.65)})`);
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      p.fillStyle = hole;
      p.fillRect(u - r, v - r, 2 * r, 2 * r);
    }
  }
  function over(at: HTMLCanvasElement, left: number, top: number, alpha: number) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = alpha;
    c.drawImage(at, left, top);
    c.restore();
  }
  // Lays the scratch sheet on the page. Wet ink creeps out along the paper's fibres, farther in some places.
  function lay(left: number, top: number, size: number, bleed = false) {
    if (flow * load > 0.35 || bleed) {
      const p = clear(rub, sheet.width, sheet.height), far = size * (bleed ? 0.085 : 0.035);
      p.globalAlpha = bleed ? 0.13 : 0.09;
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4 + jit(0.5), r = far * (0.3 + any(0.9));
        p.drawImage(sheet, 0.6 * r * Math.cos(a), 1.3 * r * Math.sin(a));
      }
      p.globalAlpha = 1;
      patchy(p, rub.width, rub.height, size, 3);
      over(rub, left, top, 0.8);
    }
    over(sheet, left, top, 1);
  }
  // The side of the hand drags wet ink to the right. Its skin leaves streaks.
  function drag(left: number, top: number, size: number, foot: number) {
    const p = clear(rub, sheet.width + 3 * size, sheet.height), far = size * (1.2 + any(1)), fall = size * (0.1 + jit(0.14));
    for (let i = 1; i <= 26; i++) {
      p.globalAlpha = 0.19 * (1 - i / 27) ** 1.4;
      p.drawImage(sheet, far * i / 26, fall * (i / 26) ** 2);
    }
    p.globalAlpha = 1;
    patchy(p, rub.width, rub.height, 1.6 * size, 5);
    for (let i = 0; i < 26; i++) {
      const v = foot - size * (any(1.5) - 0.3);
      p.strokeStyle = `rgba(0,0,0,${0.2 + any(0.7)})`;
      p.lineWidth = size * (0.012 + any(0.05));
      p.beginPath();
      p.moveTo(0, v);
      p.lineTo(rub.width, v + fall + jit(0.06 * size));
      p.stroke();
    }
    over(rub, left, top, 1);
  }
  /** Draws lines by hand, each a list of points in units of `size` from (x, y). `wide` is in page pixels. */
  function sketch(lines: number[][][], x: number, y: number, size: number, wide: number, much = 1) {
    fresh();
    const all = lines.flat(), pad = 3 * wide + 6, [x0, y0, x1, y1] = [Math.min(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[0])), Math.max(...all.map(p => p[1]))];
    const w = size * (x1 - x0), h = size * (y1 - y0), p = clear(sheet, w + 2 * pad, h + 2 * pad), stray = 0.012 * size * loose;
    for (const line of lines) trace(p, line.map(([a, b]) => [pad + size * (a - x0) + jit(stray), pad + size * (b - y0) + jit(stray)]), wide, much * depth());
    settle(p, pad, pad, w, h, Math.min(42, 12 * wide));
    lay(x + size * x0 - pad, y + size * y0 - pad, 8 * wide);
  }
  return {
    sketch,
    /** Writes from a foot point. Returns the right end. `~21` writes a 1 over a 2. */
    write(text: string, x: number, y: number, size: number, { load: full, tired = 0, smear = false, bleed = false, room = 1e4 }: Mood = {}) {
      if (full != null) load = full;
      fresh();
      // The letters close up where the space is short.
      const ruler = clear(sheet, 1, 1), words = text.split(' ');
      ruler.font = `${size * 1.3}px ${face}, cursive`;
      const tight = Math.min(1, room / (ruler.measureText(text.replace(/~\d/g, '')).width * wide * 1.06 + 0.25 * size * (words.length - 1)));
      const rise = jit(0.022 * loose) - 0.015 * tired;
      let at = x;
      for (const word of words) {
        fresh();
        const big = size * tight * (1 + jit(0.08 * loose) + 0.07 * tired), pad = Math.ceil(1.3 * size), foot = 2 * pad, fast = Math.min(1, any(0.7) + 0.6 * tired);
        const slope = lean + jit(0.08 * loose) + 0.06 * tired, press = Math.min(1, any(1) + 0.3 * tired);
        let p = clear(sheet, 1, 1);
        const font = `${big * 1.3}px ${face}, cursive`;
        p.font = font;
        p = clear(sheet, p.measureText(word).width * 1.5 + 3 * pad, 3.4 * pad);
        p.font = font;
        let end = pad;
        for (const part of word.match(/~\d\d|\d|[^\d~]+/g) ?? []) {
          const [wrong, right] = part.startsWith('~') ? part.slice(1) : ['', part];
          // A point stands close to its figure.
          if (part[0] === '.' && end > pad) end -= 0.1 * big;
          if (wrong) figure(p, wrong, end, foot, big * 0.94, slope, 1.7);
          // The correction is in wet ink.
          if (wrong) load = Math.max(load, 1);
          end += FIGURES[right] ? figure(p, right, end, foot, big * (wrong ? 1.14 : 1), slope, (wrong ? 2.7 : 1.6) + 0.4 * press) : letters(p, part, end, foot, big, slope, press, fast);
        }
        const spent = flow * (0.07 + 0.025 * word.length + any(0.09)), dip = 0.08 + any(0.2), next = 0.85 + any(0.3);
        const space = tight * size * (0.42 + jit(0.09 * loose) + 0.08 * fast), off = jit(0.05 * size * loose);
        settle(p, pad, foot - 1.1 * size, end - pad, 1.4 * size, size);
        const left = at - pad, top = y + (at - x) * -rise + off - foot;
        if (smear) drag(left, top, size, foot);
        lay(left, top, size, bleed);
        at += end - pad + space;
        // The pen runs out, then takes new ink.
        load -= spent;
        if (load < dip) load = next;
      }
      return at - 0.42 * size;
    },
    /** A ring by hand, in turns. It drifts, and it overshoots its start. */
    ring(x: number, y: number, rx: number, ry: number, wide: number, turns = 1.15) {
      const from = -2 + jit(0.4), slant = jit(0.05), count = Math.round(13 * turns), out = jit(0.03);
      sketch([Array.from({ length: count + 1 }, (_, i) => {
        const a = from + i * 2 * Math.PI / 13, r = 1 + (0.012 + out) * (i - count / 2) / 7 + jit(0.018);
        return [rx * r * Math.cos(a + slant), ry * r * Math.sin(a)];
      })], x, y, 1, wide);
    },
    /** A straight stroke, as straight as a hand draws it. */
    rule(x0: number, y0: number, x1: number, y1: number, wide: number) {
      const bow = 0.012 * Math.hypot(x1 - x0, y1 - y0);
      sketch([[0, 0.33, 0.67, 1].map(k => [(x1 - x0) * k + jit(bow), (y1 - y0) * k + jit(bow)])], x0, y0, 1, wide);
    },
  };
}
