// The picture: a toy's still, full height, fed in from the right edge.
// Its front breaks into dots, as on the share cards. At rest it draws nothing.
import type { CRTClock } from '../../shared/menu/crt.js';

// CSS pixels for a dot's cell; the front is this many cells wide.
const CELL = 9, FRONT = 15;
const IN = 235, OUT = 130;

type Layer = HTMLCanvasElement;

export function makePicture(canvas: HTMLCanvasElement, clock: CRTClock, pace: () => number) {
  const g = canvas.getContext('2d')!;
  let W = 0, H = 0, cell = 0, front: Layer, tmp: Layer;
  let src: HTMLImageElement | null = null, now: Layer | null = null, last: Layer | null = null;
  let t = 1, long = IN, turn = 0;

  const layer = (w: number, h: number): Layer => Object.assign(document.createElement('canvas'), { width: w, height: h });
  // On a phone the picture is as wide as the screen, with no dots at rest.
  const home = () => (matchMedia('(max-width: 860px)').matches ? -FRONT * cell : 0);

  /** The still, cropped to fill, and cut by the dots with their front at x. */
  function cut(pic: Layer, x: number): Layer {
    const c = tmp.getContext('2d')!;
    c.globalCompositeOperation = 'copy';
    c.drawImage(pic, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(front, Math.round(x / cell) * cell, 0);
    return tmp;
  }
  function crop(img: HTMLImageElement): Layer {
    const out = layer(W, H), c = out.getContext('2d')!, k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, (W - img.naturalWidth * k) / 2, (H - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    return out;
  }

  function draw() {
    const q = 1 - (1 - t) ** 2.2, x0 = home();
    g.clearRect(0, 0, W, H);
    if (now) {
      if (last && t < 1) g.drawImage(cut(last, x0), 0, 0);
      g.drawImage(cut(now, W + (x0 - W) * q), 0, 0);
    } else if (last && t < 1) g.drawImage(cut(last, x0 + (W - x0) * q), 0, 0);
  }
  function step(_: number, dt: number): boolean {
    t = Math.min(1, t + dt * 1000 * pace() / long);
    draw();
    if (t === 1) last = null;
    return t < 1;
  }
  function run(next: Layer | null, ms: number, still: boolean) {
    last = now ?? last;
    now = next;
    long = ms;
    t = still ? 1 : 0;
    clock.remove(step);
    if (still) { last = null; draw(); } else clock.add(step);
  }

  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.width = Math.round(canvas.clientWidth * dpr);
    H = canvas.height = Math.round(canvas.clientHeight * dpr);
    cell = Math.round(CELL * dpr);
    tmp = layer(W, H);
    front = layer(W + FRONT * cell * 2, H);
    const c = front.getContext('2d')!;
    c.fillRect(FRONT * cell, 0, front.width, H);
    // Rows stand half a cell apart, so the dots close into a solid.
    for (let i = 0; i <= FRONT; i++) for (let j = -1; j * cell / 2 < H + cell; j++) {
      const at = i + (j % 2 ? 0.5 : 0);
      c.beginPath();
      c.arc(at * cell, j * cell / 2, cell * 0.56 * Math.min(1, (at + 0.5) / FRONT) ** 0.8, 0, 7);
      c.fill();
    }
    if (src && now) run(crop(src), 0, true);
  }

  return {
    size,
    async show(url: string | null, still: boolean) {
      const mine = ++turn;
      if (!url) { src = null; run(null, OUT, still); return; }
      const img = new Image();
      img.src = url;
      await img.decode().catch(() => null);
      if (mine !== turn || !img.naturalWidth) return;
      if (!W) size();
      src = img;
      run(crop(img), IN, still);
    },
    clear() {
      turn++;
      src = null;
      if (now) run(null, OUT, false);
    },
  };
}
