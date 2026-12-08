// Load order: gpu runs first.
import './gpu.ts';
import { state } from './state.ts';
import { gl } from './gl.ts';
import { draw } from './draw.ts';

// One atlas: hand-painted words in red; the pylon's neon tubes in three channels.
// Twelve station cells, then the pylon's name, the prices, the side wall, the neon.
const SIGN_WORDS = ['SOAK', 'SUDS', 'CLOTH', 'BRUSHES', 'RINSE', 'HOT WAX', 'SPOT RINSE', 'BLOWER', 'EXIT', 'NEUTRAL', '', 'ENTER'];
export const signTex = gl.createTexture();
// Letters laid one by one, each a little off, as a brush lays them.
function paintWord(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, size: number, maxW: number, seed: number) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.font = `800 ${size}px B612, sans-serif`;
  const k = Math.min(1, maxW / Math.max(1, g.measureText(text).width));
  g.font = `800 ${Math.floor(size * k)}px B612, sans-serif`;
  let x = cx - g.measureText(text).width / 2;
  for (const ch of text) {
    const w = g.measureText(ch).width;
    g.save();
    g.translate(x + w / 2, cy + (rnd() - 0.5) * size * k * 0.07);
    g.rotate((rnd() - 0.5) * 0.09);
    g.scale(1 + (rnd() - 0.5) * 0.08, 1 + (rnd() - 0.5) * 0.12);
    g.fillText(ch, 0, 0);
    g.restore();
    x += w;
  }
}
// Neon: each circuit's tubes as round strokes in its own channel.
function tubeWord(g: CanvasRenderingContext2D, parts: [string, string][], cx: number, cy: number, size: number) {
  g.font = `600 ${size}px B612, sans-serif`;
  let x = cx - g.measureText(parts.map(p => p[0]).join('')).width / 2;
  for (const [text, colour] of parts) {
    g.strokeStyle = colour;
    g.strokeText(text, x, cy);
    x += g.measureText(text).width;
  }
}
function drawAtlas() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 1408;
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#000';
  g.fillRect(0, 0, cv.width, cv.height);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f00';
  SIGN_WORDS.forEach((w, i) => paintWord(g, w, (i % 2) * 512 + 256, Math.floor(i / 2) * 128 + 68, 84, 440, 11 + i * 7));
  // A sign nobody can read: strokes like letters that spell nothing.
  g.strokeStyle = '#f00';
  g.lineWidth = 11;
  g.lineCap = 'round';
  let q = 977;
  const rq = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    for (let j = 0; j < 3; j++) { g.moveTo(80 + i * 62 + rq() * 36, 672 + rq() * 64); g.lineTo(80 + i * 62 + rq() * 36, 672 + rq() * 64); }
    g.stroke();
  }
  paintWord(g, 'CAR', 256, 834, 118, 420, 101);
  paintWord(g, 'WASH', 256, 958, 118, 460, 103);
  paintWord(g, 'WASH 1.25', 768, 838, 80, 440, 105);
  paintWord(g, 'WAX .50', 768, 954, 80, 440, 107);
  paintWord(g, 'WASH · WAX · DRY', 512, 1092, 92, 960, 109);
  g.lineWidth = 11;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.textAlign = 'left';
  g.globalCompositeOperation = 'lighter';
  tubeWord(g, [['OPEN', '#0f0']], 512, 1218, 104);
  tubeWord(g, [['24 ', '#00f'], ['H', '#f00'], ['RS', '#00f']], 512, 1342, 104);
  g.globalCompositeOperation = 'source-over';
  gl.bindTexture(gl.TEXTURE_2D, signTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
drawAtlas();
// The page font may land late; the words redraw with it.
document.fonts?.load('800 84px B612').then(() => { drawAtlas(); if (state.ready) draw(); }).catch(() => {});
