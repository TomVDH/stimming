// Captures one rendered frame and measures it. Method proven by dev/smoke.js.

export interface StillOpts {
  canvas: HTMLCanvasElement;
  setSize: (w: number, h: number) => unknown;
  getSize: () => { w: number; h: number };
  render: () => void;
  w: number;
  h: number;
  withJpeg?: boolean;
  withBlob?: boolean;
}

export interface StillStats {
  w: number;
  h: number;
  meanRGB: number[];
  lumaStd: number;
  sharp: number[];
  zeroPx: number;
  blackFrac: number;
}

export interface Still {
  stats: StillStats;
  data: Uint8ClampedArray;
  width: number;
  height: number;
  blob?: Blob;
  jpeg?: string;
}

// Returns the mean absolute luma gradient of each horizontal third.
// Values are |dx| + |dy| on 8-bit luma, divided by 255.
export function bandSharpness(luma: ArrayLike<number>, w: number, h: number) {
  const sum = [0, 0, 0], count = [0, 0, 0];
  for (let y = 0; y < h - 1; y++) {
    const band = Math.min(2, Math.floor((3 * y) / h));
    const row = y * w;
    let s = 0;
    for (let x = 0; x < w - 1; x++) {
      const i = row + x;
      s += Math.abs(luma[i + 1] - luma[i]) + Math.abs(luma[i + w] - luma[i]);
    }
    sum[band] += s;
    count[band] += w - 1;
  }
  return sum.map((s, b) => +(count[b] ? s / count[b] / 255 : 0).toFixed(5));
}

export async function captureStill({ canvas, setSize, getSize, render, w, h, withJpeg = false, withBlob = false }: StillOpts) {
  const prev = getSize();
  setSize(w, h);
  render();
  // The bitmap must be taken in the same task as the render.
  const bmp = await createImageBitmap(canvas);
  setSize(prev.w, prev.h);
  const oc = new OffscreenCanvas(bmp.width, bmp.height);
  const g = oc.getContext('2d');
  if (!g) throw new Error('no 2D canvas for the still');
  g.drawImage(bmp, 0, 0);
  const data = g.getImageData(0, 0, bmp.width, bmp.height).data;

  let r = 0, gr = 0, b = 0, sum = 0, sum2 = 0, black = 0, zeroPx = 0;
  const n = data.length / 4;
  const luma8 = new Float32Array(n);
  for (let i = 0; i < data.length; i += 4) {
    const R = data[i] / 255, G = data[i + 1] / 255, B = data[i + 2] / 255;
    r += R; gr += G; b += B;
    const l = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    luma8[i / 4] = 255 * l;
    sum += l; sum2 += l * l;
    if (l < 0.02) black++;
    // Exact black: NaN shading shows this way, but so does a dark night.
    // An 8-bit capture cannot tell them apart; compare with a lit frame.
    if (data[i] === 0 && data[i + 1] === 0 && data[i + 2] === 0) zeroPx++;
  }
  const mean = sum / n;
  const stats = {
    w: bmp.width, h: bmp.height,
    meanRGB: [r / n, gr / n, b / n].map((v) => +v.toFixed(4)),
    lumaStd: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(4),
    // Top, middle and bottom thirds; tilt-shift blur lowers top and bottom.
    sharp: bandSharpness(luma8, bmp.width, bmp.height),
    zeroPx,
    blackFrac: +(black / n).toFixed(4),
  };
  const out: Still = { stats, data, width: bmp.width, height: bmp.height };
  if (!withJpeg && !withBlob) return out;
  const blob = await oc.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
  out.blob = blob;
  if (withJpeg) {
    out.jpeg = await new Promise<string>((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.readAsDataURL(blob);
    });
  }
  return out;
}
