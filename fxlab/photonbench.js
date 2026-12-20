// FX lab's Photon2D card: shared/photon2d.js on its own WebGL2 canvas.
// The scenes are the spike's prism, a single slit and a double slit.
// It builds on change and does no work once settled.
import { createPhoton2D, PHOTON2D_DEFAULTS } from '../shared/photon2d.js';

const W = 640, H = 400;
// The spike's white light: nine wavelengths in nm.
const LAMS = [420, 450, 480, 510, 545, 580, 615, 650, 690];
// Dispersion is wider than real crown, so the colours separate.
const nOf = um => [1.44 + 0.1 * (0.55 / um) ** 2];
const KEYS = Object.keys(PHOTON2D_DEFAULTS);

/** Draws one scene's medium and returns its beam: x, y, direction and width. */
function scene(c, name, cells) {
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  if (name === 'prism') {
    // Apex up; the beam enters at minimum deviation.
    const cx = 330, cy = 200, R = 110;
    c.fillStyle = 'rgb(255,0,0)';
    c.beginPath();
    for (const a of [-90, 30, 150]) c.lineTo(cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180));
    c.fill();
    const t = Math.asin(nOf(0.55)[0] / 2) - Math.PI / 6, dx = Math.cos(t), dy = -Math.sin(t);
    return { x: cx - R * Math.sqrt(3) / 4 - dx * 230, y: cy - R / 4 - dy * 230, dx, dy, width: 2.6 * cells };
  }
  // A mirror wall; each gap is [top, height] in cells.
  const gaps = name === 'slit' ? [[192, 16]] : [[165, 10], [225, 10]];
  c.fillStyle = 'rgb(0,0,255)';
  c.fillRect(220, 0, 4, H);
  c.fillStyle = '#000';
  for (const [y, h] of gaps) c.fillRect(220, y, 4, h);
  // A louder source shows the faint light past the wall.
  return { x: 100, y: H / 2, dx: 1, dy: 0, width: 60, amp: 2.5 };
}

/**
 * Builds the Photon2D card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function photonBench(after) {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  canvas.style.objectFit = 'contain';
  after.after(canvas);
  const wv = createPhoton2D(canvas, { width: W, height: H });
  if (!wv) return null;
  const med = document.createElement('canvas');
  med.width = W; med.height = H;
  const c = med.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = false, raf = 0, key = '';

  function frame() {
    raf = 0;
    if (shown && wv.step(reduced ? 600 : 200)) kick();
  }
  function kick() {
    if (!raf && shown && !wv.settled) raf = requestAnimationFrame(frame);
  }
  return {
    canvas,
    /** Sets the knob values and the scene; a change builds again. */
    set(v) {
      const { view, exposure, ...physics } = v;
      const next = JSON.stringify(physics);
      if (next === key) {
        if (wv.params.view !== view || wv.params.exposure !== exposure) {
          Object.assign(wv.params, { view, exposure });
          wv.step(0);
        }
        return;
      }
      key = next;
      for (const k of KEYS) if (k in v) wv.params[k] = v[k];
      if (reduced) Object.assign(wv.params, { live: 0, show: 0, pulse: 0 });
      const beam = scene(c, v.call, wv.params.cellsPerWave);
      wv.medium(med);
      wv.glass(nOf);
      wv.sources([beam]);
      wv.spectrum(v.light ? [{ um: v.nm / 1000, weight: 1 }] : LAMS.map(l => ({ um: l / 1000, weight: 1 })), { white: !v.light });
      wv.restart();
      kick();
    },
    /** Shows or hides the card; the build only runs while it is open. */
    show(on) {
      shown = on;
      canvas.style.display = on ? '' : 'none';
      if (on) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
  };
}
