// The Shader bench's grading chart: scene light at known values, far past white.
// Colour patches and skin tones: hue and saturation at a normal exposure.
// Hue sweep: each hue from 6 stops under white to 6 stops over it.
// Grey steps and colour ramps: 18 % grey from 8 stops under to 8 stops over.
// Nothing here takes light or tone mapping, so each area leaves the renderer at its own value.
import { PATCHES } from './testchart.js';

/** The Monk skin tones, sRGB, light to dark. */
export const SKIN = ['f6ede4', 'f3e7db', 'f7ead0', 'eadaba', 'd7bd96', 'a07e56', '825c43', '604134', '3a312a', '292420'];
/** Stops from 18 % grey at the ends of the ramps, and from white at the ends of the sweep. */
export const RAMP = 8, SWEEP = 6;
/** The part of the chart that each framing shows: centre x and y, then width and height. */
const PARTS = [[0, 0, 8.29, 4.66], [-2.45, 0.78, 3.2, 2.75], [1.6, 0.78, 4.9, 2.75], [0, -1.45, 8.1, 1.75]];
const AWAY = 5;
/** A hue's colour at full saturation, linear. @param {number} h Turns. */
const hue = h => [0, 2 / 3, 1 / 3].map(o => Math.min(1, Math.max(0, Math.abs(((h + o) % 1) * 6 - 3) - 1)));

/**
 * Builds the grading chart.
 * @param {typeof import('three')} THREE
 */
export function buildGradeChart(THREE) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color().setRGB(0.006, 0.006, 0.006);
  const put = (mat, x, y, w, h, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x + w / 2, y + h / 2, z - AWAY); scene.add(m); };
  const flat = () => new THREE.MeshBasicMaterial({ toneMapped: false });
  const box = (x, y, w, h, rgb) => { const m = flat(); m.color.setRGB(...rgb); put(m, x, y, w, h); };
  const shown = rgb => new THREE.Color().setRGB(...rgb.map(c => c / 255), THREE.SRGBColorSpace).toArray();
  /** A smooth area: f gives the light at u and v, 0 to 1. */
  const area = (x, y, w, h, nu, nv, f) => {
    const px = new Uint16Array(nu * nv * 4);
    for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++) { for (const c of f(i / (nu - 1), j / (nv - 1))) px[k++] = THREE.DataUtils.toHalfFloat(c); px[k++] = THREE.DataUtils.toHalfFloat(1); }
    const t = new THREE.DataTexture(px, nu, nv, THREE.RGBAFormat, THREE.HalfFloatType), m = flat();
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    m.map = t;
    put(m, x, y, w, h);
  };
  const S = 0.42, GAP = 0.06, L = -3.9, TOP = 2.1;
  PATCHES.forEach((c, i) => box(L + (i % 6) * (S + GAP), TOP - S - Math.floor(i / 6) * (S + GAP), S, S, shown(c)));
  SKIN.forEach((c, i) => box(L + i * 0.282, -0.46, 0.282, 0.5, shown([0, 2, 4].map(k => parseInt(c.slice(k, k + 2), 16)))));
  area(-0.72, -0.46, 4.62, 2.56, 360, 128, (u, v) => hue(u).map(c => c * 2 ** ((v * 2 - 1) * SWEEP)));
  // Seventeen steps of one stop, then the same span without steps in seven colours.
  const n = RAMP * 2 + 1, w = 7.8 / n;
  for (let i = 0; i < n; i++) { const g = 0.18 * 2 ** (i - RAMP); box(L + i * w, -1.32, w - 0.02, 0.5, [g, g, g]); }
  [[1, 1, 1], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]].forEach((c, i) =>
    area(L, -1.72 - i * 0.085, 7.78, 0.075, 512, 1, u => c.map(x => x * 0.18 * 2 ** ((u * 2 - 1) * RAMP))));

  /* ---------- the stops under the steps, and beside the sweep ---------- */
  const cv = document.createElement('canvas'), W = PARTS[0][2], H = PARTS[0][3], k = 2048 / W;
  cv.width = 2048; cv.height = Math.round(H * k);
  const g = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  const say = (x, y, s, at) => { g.textAlign = at; g.fillText(s, (x + W / 2) * k, (H / 2 - y) * k); };
  const stop = x => `${x < 0 ? '\u2212' : x > 0 ? '+' : ''}${Math.abs(x)}`;
  g.fillStyle = '#9a9a9a';
  g.font = '500 24px "JetBrains Mono", ui-monospace, monospace';
  g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) say(L + (i + 0.5) * w - 0.01, -1.47, stop(i - RAMP), 'center');
  for (const s of [-SWEEP, -3, 0, 3, SWEEP]) say(-0.78, 0.82 + s / SWEEP * 1.2, stop(s), 'right');
  const text = new THREE.CanvasTexture(cv), ink = new THREE.MeshBasicMaterial({ map: text, transparent: true, toneMapped: false });
  text.colorSpace = THREE.SRGBColorSpace;
  put(ink, -W / 2, -H / 2, W, H, 0.001);
  return {
    scene,
    /** Points the camera at one framing. @param {import('three').PerspectiveCamera} camera @param {number} part */
    frame(camera, part) {
      const [x, y, pw, ph] = PARTS[part];
      camera.fov = 2 * Math.atan(Math.max(ph, pw / camera.aspect) / 2 / AWAY) * 180 / Math.PI;
      camera.position.set(x, y, 0);
      camera.lookAt(x, y, -AWAY);
    },
  };
}
