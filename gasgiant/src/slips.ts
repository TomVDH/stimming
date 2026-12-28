// The data line on the film's edge in some probe pictures of cut O. The device supplies the faces.
import type { CanvasTexture } from 'three/webgpu';

/** One data line. `x`: its middle's place across the frame, 0 left to 1 right. `box`: dark letters on a pale strip. */
interface Slip { text: string; face: string; x: number; rtl?: true; box?: true;
  // A coarse camera needs larger letters.
  big?: number }
/** By the camera's name in scope.ts. */
export const SLIPS: Record<string, Slip> = {
  'probe of 2084': { text: 'यान 4  चित्र 041  17 जनवरी 2084', face: '"Devanagari MT", "Kohinoor Devanagari", "Nirmala UI", serif', x: 1, big: 1.4 },
  'probe of 2091': { text: '5号探测器  第309帧  2091年6月8日', face: '"Songti SC", STSong, SimSun, "Noto Serif SC", serif', x: 0, big: 1.4 },
  'probe of 2112': { text: 'کاوشگر ۸  تصویر ۰۷۷  ۲۲ مهر ۱۴۹۱', face: '"Times New Roman", "Geeza Pro", "Noto Naskh Arabic", serif', x: 1, rtl: true, big: 1.15 },
  'probe of 2119': { text: 'Sonde 9  opname 212  3 februari 2119  16:40 UTC  filter 656 nm  belichting 0,8 s', face: '"Times New Roman", Times, serif', x: 0.5, box: true },
  'probe of 2127': { text: 'АМС-10  КАДР 117  14.03.2127  08:12 МСК', face: '"Courier New", Courier, monospace', x: 0, big: 1.2 },
  'probe of 2149': { text: '探査機12号　画像023　2149年11月2日', face: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif', x: 1, big: 1.05 },
};

const TALL = 80, SIZE = 56, PAD = 26;
const made = new Map<Slip, { map: CanvasTexture; wide: number }>();
/** The line as a strip: red is the ink's light, green the strip's cover. `wide`: its width in heights. */
export function slipOf(G: typeof import('three/webgpu'), slip: Slip) {
  const old = made.get(slip);
  if (old) return old;
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!, font = `400 ${SIZE}px ${slip.face}`;
  c.font = font;
  canvas.width = Math.ceil(c.measureText(slip.text).width) + 2 * PAD;
  canvas.height = TALL;
  // A new size clears the canvas's state.
  c.font = font;
  c.textBaseline = 'middle';
  c.direction = slip.rtl ? 'rtl' : 'ltr';
  c.textAlign = 'center';
  c.fillStyle = slip.box ? '#ff0' : '#000';
  c.fillRect(0, 0, canvas.width, TALL);
  c.fillStyle = c.strokeStyle = slip.box ? '#0f0' : '#ff0';
  // The camera's blur thins small letters.
  c.lineWidth = 2.2;
  c.fillText(slip.text, canvas.width / 2, TALL / 2 + 2);
  c.strokeText(slip.text, canvas.width / 2, TALL / 2 + 2);
  const map = new G.CanvasTexture(canvas), strip = { map, wide: canvas.width / TALL };
  made.set(slip, strip);
  return strip;
}
