// Menu icon: tesseract. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <g id="tess-edges" fill="none" stroke-linecap="round"></g>
              `;

export function draw(svg) {
  const { gsap, el, $, toys, loop } = context(svg, 'tesseract');
  // Tesseract: sixteen corners of a 4D cube, turned in the XW plane and projected twice.
  const TV = Array.from({ length: 16 }, (_, k) => [0, 1, 2, 3].map(b => ((k >> b) & 1 ? 1 : -1)));
  const TE = [];
  TV.forEach((_, a) => [1, 2, 4, 8].forEach(bit => { if (!(a & bit)) TE.push([a, a | bit]); }));
  const tLines = TE.map(() => el('line', {}, $('tess-edges')));
  const tess = { a: 0.35 };
  const drawTess = () => {
    const c = Math.cos(tess.a), sn = Math.sin(tess.a), tilt = 0.5;
    const P = TV.map(([x, y, z, w]) => {
      // Turn in XW, then a fixed tilt in YZ shows the depth.
      const x2 = x * c - w * sn, w2 = x * sn + w * c;
      const y2 = y * Math.cos(tilt) - z * Math.sin(tilt), z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      const k4 = 1 / (2.4 - w2), X = x2 * k4, Y = y2 * k4, Z = z2 * k4;
      const k3 = 1 / (2.8 - Z * 0.9);
      return [64 + X * k3 * 98, 64 + Y * k3 * 98, w2];
    });
    TE.forEach(([a, b], i) => {
      const [x1, y1, wa] = P[a], [x2, y2, wb] = P[b], w = (wa + wb) / 2;
      // Near edges in W run cyan and thick; far ones magenta and thin.
      const t = (w + 1.42) / 2.84;
      const l = tLines[i];
      l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1));
      l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1));
      l.setAttribute('stroke', `oklch(${(0.66 + 0.2 * t).toFixed(3)} ${(0.2 - 0.06 * t).toFixed(3)} ${Math.round(340 - 145 * t)})`);
      l.setAttribute('stroke-width', (1.6 + 2.6 * t).toFixed(2));
    });
  };
  drawTess();
  toys.tesseract = {
    // A quarter turn in XW lands every corner on another, so the loop is seamless.
    play: () => gsap.timeline({ repeat: -1 }).to(tess, { a: '+=' + Math.PI / 2, duration: 2.6, ease: 'none', onUpdate: drawTess }),
    rest: () => gsap.to(tess, { a: 0.35 + Math.round((tess.a - 0.35) / (Math.PI / 2)) * (Math.PI / 2), duration: 0.4, onUpdate: drawTess, overwrite: true }),
  };
  return toys["tesseract"];
}
