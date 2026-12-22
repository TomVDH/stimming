// Load order: gpu runs first.
import './gpu.ts';
import { state } from './state.ts';
import { gl } from './gl.ts';
import { draw } from './draw.ts';

// One atlas: hand-painted words in red; the pylon's neon tubes in three channels.
// Twelve station cells, then the pylon's name, the prices, the side wall, the neon.
const SIGN_WORDS = ['SOAK', 'SUDS', 'CLOTH', 'BRUSHES', 'RINSE', 'HOT WAX', 'SPOT RINSE', 'BLOWER', 'EXIT', 'NEUTRAL', '', 'ENTER'];
export const signTex = gl.createTexture();
export const dialTex = gl.createTexture();

// Narrow signwriter strokes compensate for the oval dial's horizontal stretch.
const dialMarks: Record<string, string> = {
  0: 'M0 -20 Q10 -20 10 -9 V9 Q10 20 0 20 Q-10 20 -10 9 V-9 Q-10 -20 0 -20Z',
  1: 'M-7 -13 L2 -20 V22',
  2: 'M-10 -9 Q-10 -20 0 -20 Q10 -20 10 -10 Q10 -4 4 2 L-10 18 V20 H12',
  3: 'M-11 -20 H10 L-2 -3 Q11 -4 10 9 Q10 20 0 20 Q-10 20 -10 10',
  4: 'M6 22 V-20 H3 L-12 8 H13',
  6: 'M9 -13 Q8 -20 0 -20 Q-10 -20 -10 -7 V10 Q-10 20 0 20 Q10 20 10 9 Q10 -2 0 -2 Q-6 -2 -10 4',
  7: 'M-12 -20 H10 L-5 22',
  8: 'M0 -1 C-13 -1 -13 -20 0 -20 C13 -20 13 -1 0 -1 C-14 -1 -14 20 0 20 C14 20 14 -1 0 -1Z',
  M: 'M-13 22 V-20 L0 6 L13 -20 V22',
  P: 'M-10 22 V-20 H1 C15 -20 15 2 1 2 H-10',
  H: 'M-10 -22 V22 M10 -22 V22 M-10 0 H10',
};
function dialLabel(g: CanvasRenderingContext2D, text: string, x: number, y: number, scale: number, spacing: number) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.translate(-spacing * (text.length - 1) / 2, 0);
  g.lineWidth = 4.6;
  g.lineJoin = 'round';
  for (const mark of text) {
    g.stroke(new Path2D(dialMarks[mark]));
    g.translate(spacing, 0);
  }
  g.restore();
}

// The dial artwork stays fixed behind the moving needle.
function drawDial() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  g.translate(512, 512);
  g.strokeStyle = '#a6e0bf';
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60 - 0.5) * 2.58;
    const x = Math.sin(a), y = -Math.cos(a);
    const r = i % 5 === 0 ? 405 : 435;
    g.lineWidth = i % 5 === 0 ? 9 : 4;
    g.beginPath();
    g.moveTo(x * r, y * r);
    g.lineTo(x * 456, y * 456);
    g.stroke();
    if (i % 10 === 0) dialLabel(g, String(i * 2), x * 343, y * 343, 1.23, 32);
  }
  dialLabel(g, 'MPH', 0, -259, 0.63, 51);
  g.strokeStyle = '#ebd6a4';
  dialLabel(g, '083427', 0, -171, 0.88, 42);
  gl.bindTexture(gl.TEXTURE_2D, dialTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
}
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
// The sign painter and the glass bender use different alphabets.
function roadside(g: CanvasRenderingContext2D) {
  g.save();
  g.translate(0, 768);
  g.transform(1, 0, -0.16, 1, 20, 0);
  g.strokeStyle = '#f00';
  g.lineWidth = 24;
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  g.stroke(new Path2D(`
    M199 53 C199 18 122 23 122 70 C122 119 199 112 199 82
    M215 110 L249 32 H269 L300 110 M228 84 H287
    M327 107 V34 H373 C410 34 404 72 372 72 H329 M362 73 L398 109
    M51 144 L68 222 H82 L104 167 L121 222 H134 L157 144
    M162 226 L195 151 H211 L241 226 M173 201 H232
    M334 167 C324 136 251 144 266 172 C276 190 341 178 332 205 C326 228 265 226 259 204
    M368 145 V226 M445 145 V226 M368 184 H445`));
  for (const side of [1, -1]) {
    g.save();
    if (side < 0) g.transform(-1, 0, 0, 1, 512, 0);
    g.fill(new Path2D('M26 47 H93 V59 H40 Z M44 67 H93 V77 H56 Z M61 85 H93 V93 H71 Z'));
    g.restore();
  }
  g.restore();
  g.save();
  g.translate(0, 1152);
  g.lineWidth = 10;
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#0f0';
  g.stroke(new Path2D(`
    M194 24 C93 24 92 108 197 108 C303 108 299 24 205 24
    M343 106 V26 H426 C508 26 507 72 425 72 H358
    M678 26 H547 V106 H678 M548 65 H655
    M744 106 V26 L893 106 V26`));
  g.strokeStyle = '#00f';
  g.stroke(new Path2D(`
    M88 173 C94 141 239 143 222 176 L90 230 H230
    M367 231 V152 L277 207 H408
    M659 231 V153 H728 C794 153 794 194 729 194 H674 M717 195 L777 231
    M936 166 C918 143 809 149 818 173 C828 195 954 183 937 215 C927 237 820 236 810 218`));
  g.strokeStyle = '#f00';
  g.stroke(new Path2D('M478 153 V231 M594 153 V231 M479 192 H593'));
  g.restore();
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
  roadside(g);
  paintWord(g, 'WASH 1.25', 768, 838, 80, 440, 105);
  paintWord(g, 'WAX .50', 768, 954, 80, 440, 107);
  paintWord(g, 'WASH · WAX · DRY', 512, 1092, 92, 960, 109);
  gl.bindTexture(gl.TEXTURE_2D, signTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
drawDial();
drawAtlas();
// The page font may land late; the words redraw with it.
document.fonts?.load('800 84px B612').then(() => { drawAtlas(); if (state.ready) draw(); }).catch(() => {});
