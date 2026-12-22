// Regenerate flareproof.webp after a recipe or shader edit. From the FX lab console:
// await (await import('./flareproof.js')).download()
// One offline contact sheet keeps the lab from opening another GL context per thumbnail.
import { makeFilmcam } from '../shared/filmcam-gl.js';
import { FILM, FILM_MEDIUM } from '../shared/film.js';
import { lensLook } from '../shared/lens-fx.js';
import { COLUMNS, FIRST, LAMP_X, SAMPLES } from './flarelooks.js';

export async function proof(samples = SAMPLES, at = [LAMP_X, 0.5]) {
  const w = 352, h = 168, cols = COLUMNS;
  const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const sheet = canvas(cols * w, Math.ceil(samples.length / cols) * h), pen = sheet.getContext('2d');
  const screen = canvas(w, h), gl = screen.getContext('webgl2', { antialias: false });
  gl.getExtension('EXT_color_buffer_float');
  const cam = makeFilmcam(gl), src = gl.createTexture(), vao = gl.createVertexArray();
  const pixels = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot(x + 0.5 - w * at[0], y + 0.5 - h * at[1]);
    const k = Math.min(243, 255 * Math.exp(-0.11 * d ** 2) + 36 * Math.exp(-0.3 * d));
    pixels.set([k + 6, k + 8, k + 12, 255], (y * w + x) * 4);
  }
  gl.bindTexture(gl.TEXTURE_2D, src);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  gl.generateMipmap(gl.TEXTURE_2D);
  const frame = { src, w, h, ratio: 2, look: FILM, finish: { grain: 0, hal: 0, dirt: 0, split: 0, roll: 0 },
    lights: [{ at, k: 1, col: [1, 0.96, 0.89] }], tint: [1, 1, 1], knee: 1, dirt: src, vao, now: 0, still: true };
  try {
    await cam.ready;
    samples.forEach(({ values, glass }, i) => {
      cam.draw(frame, FILM_MEDIUM, lensLook({ ...FIRST, ...values, ...glass }));
      pen.drawImage(screen, i % cols * w, Math.floor(i / cols) * h);
    });
    if (gl.getError()) throw Error('Flare proof failed');
    // Lift faint reflections equally across the sheet. Keep the highlights.
    const image = pen.getImageData(0, 0, sheet.width, sheet.height);
    const lift = Uint8ClampedArray.from({ length: 256 }, (_, x) => x + 1.8 * Math.max(0, x - 10) * Math.exp(-x / 42));
    for (let i = 0; i < image.data.length; i++) image.data[i] = lift[image.data[i]];
    pen.putImageData(image, 0, 0);
    return sheet;
  } finally {
    cam.dispose();
    gl.deleteTexture(src);
    gl.deleteVertexArray(vao);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
export async function download() {
  const sheet = await proof();
  Object.assign(document.createElement('a'), { download: 'flareproof.webp', href: sheet.toDataURL('image/webp', 0.97) }).click();
}
