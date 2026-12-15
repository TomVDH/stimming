// Menu icon: sonder. The menu boot and mountIcon() draw it into an svg.
// Tom picked A of spike sonder-1 (2026-12-13).
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 -0.16 130.33 130.33"};

const f = n => +n.toFixed(2);
const stops = s => s.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('');
const lg = (id, s, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${stops(s)}</linearGradient>`;
const rg = (id, s, a) => `<radialGradient id="${id}" ${a}>${stops(s)}</radialGradient>`;
const U = 'sonder-';
const body = (d, fill) => `<path d="${d}" fill="url(#${U}${fill})"/><path d="${d}" fill="url(#${U}lit)"/><path d="${d}" fill="none" stroke="url(#${U}rim)" stroke-width="2" stroke-linejoin="round"/>`;
// A fixed seed: the same rooms are lit on every load.
let seed = 41;
const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// The toy's tokens: night glass, white slab edges, warm and cool rooms.
const SLAB = 'oklch(0.88 0.012 250)', SLAB_SIDE = 'oklch(0.62 0.015 250)';
const WARM = 'oklch(0.89 0.14 80)', AMBER = 'oklch(0.79 0.16 58)', COOL = 'oklch(0.84 0.05 230)';
const DARK = 'oklch(0.17 0.03 255)';
const lamp = () => { const v = r(); return v < 0.6 ? WARM : v < 0.82 ? AMBER : COOL; };

// A point tower: front face, narrow side, slab edges, corner balconies, podium, crown.
const FL = 9, FH = 9.4, Y1 = 106, Y0 = Y1 - FL * FH;
const FRONT = `M38 ${Y0}H76V${Y1}H38Z`;
const SIDE = `M76 ${Y0}L92 ${Y0 - 5}V${Y1 - 3}L76 ${Y1}Z`;
const CROWN = `M40 ${Y0}V${Y0 - 9}H70V${Y0}Z`;
const PODIUM = 'M30 106H98V120H30Z';

let win = '', slabs = '', bal = '';
for (let fl = 0; fl < FL; fl++) {
  const y = Y1 - (fl + 1) * FH;
  for (let k = 0; k < 3; k++) {
    const x = 40.5 + k * 11.6, on = r() < 0.58;
    win += `<rect x="${f(x)}" y="${f(y + 2.2)}" width="9.4" height="${f(FH - 3.4)}" fill="${DARK}"/>`;
    win += `<rect class="sn-w" data-fl="${fl}" data-k="${k}" data-on="${on ? 1 : 0}" x="${f(x)}" y="${f(y + 2.2)}" width="9.4" height="${f(FH - 3.4)}" fill="${lamp()}" opacity="${on ? 1 : 0}"/>`;
  }
  const on = r() < 0.5, y0 = y + 2.2, y1 = y + FH - 1.2;
  const sd = `M78.5 ${f(y0 - 0.8)}L89.5 ${f(y0 - 4.2)}V${f(y1 - 4.2)}L78.5 ${f(y1 - 0.8)}Z`;
  win += `<path d="${sd}" fill="${DARK}"/><path class="sn-w" data-fl="${fl}" data-k="3" data-on="${on ? 1 : 0}" d="${sd}" fill="${lamp()}" opacity="${on ? 0.8 : 0}"/>`;
}
for (let fl = 0; fl <= FL; fl++) {
  const y = Y1 - fl * FH;
  slabs += `<rect x="37" y="${f(y - 1.3)}" width="40" height="2.2" fill="${SLAB}"/>`;
  slabs += `<path d="M77 ${f(y - 1.3)}L92 ${f(y - 6)}V${f(y - 3.8)}L77 ${f(y + 0.9)}Z" fill="${SLAB_SIDE}"/>`;
}
for (let fl = 1; fl < FL; fl += 2) {
  const y = Y1 - fl * FH;
  bal += `<rect x="26" y="${f(y - 1.4)}" width="14" height="2.6" rx="0.6" fill="${SLAB}"/><rect x="26" y="${f(y - 5.6)}" width="14" height="4.2" fill="oklch(0.8 0.04 220)" opacity="0.35"/>`;
}

export const markup = `
              <defs>${lg(`${U}rim`, [[0, '#fff', 0.62], [0.5, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"')}${rg(`${U}lit`, [[0, '#fff', 0.38], [1, '#fff', 0]], 'cx="0.32" cy="0.26" r="0.7"')}<filter id="${U}b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter><filter id="${U}h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
              ${lg(`${U}glass`, [[0, 'oklch(0.44 0.07 235)'], [1, 'oklch(0.25 0.06 255)']], 'x1="0" y1="0" x2="0.4" y2="1"')}${lg(`${U}side`, [[0, 'oklch(0.26 0.04 245)'], [1, 'oklch(0.15 0.03 260)']])}${lg(`${U}pod`, [[0, 'oklch(0.5 0.02 250)'], [1, 'oklch(0.3 0.02 255)']])}${lg(`${U}top`, [[0, 'oklch(0.62 0.03 240)'], [1, 'oklch(0.44 0.03 245)']])}</defs>
              <ellipse cx="62" cy="66" rx="40" ry="50" fill="${AMBER}" opacity="0.22" filter="url(#${U}h)"/>
              <ellipse cx="64" cy="120" rx="40" ry="3.4" fill="oklch(0.05 0.01 275)" opacity="0.55" filter="url(#${U}b)"/>
              ${body(CROWN, 'top')}
              <path d="M44 ${Y0 - 9}V${Y0}M55 ${Y0 - 9}V${Y0}M66 ${Y0 - 9}V${Y0}" stroke="oklch(0.3 0.03 250)" stroke-width="2"/>
              ${body(FRONT, 'glass')}
              <path d="${SIDE}" fill="url(#${U}side)"/>
              ${win}
              <g style="mix-blend-mode: screen" opacity="0.5" filter="url(#${U}b)">${win.replace(/<(rect|path) [^>]*fill="oklch\(0\.17[^>]*\/>/g, '').replace(/class="sn-w" /g, '')}</g>
              ${slabs}${bal}
              ${body(PODIUM, 'pod')}
              <path d="M36 110H56V120H36ZM72 110H92V120H72Z" fill="${WARM}" opacity="0.85"/>
            `;

export function draw(svg) {
  const { gsap, toys, kit } = context(svg, 'sonder');
  // Sonder: the floor under the pointer flips its lights in a wave along it.
  {
    const W = [...svg.querySelectorAll('.sn-w')].map(e => ({ e, fl: +e.dataset.fl, k: +e.dataset.k, on: e.dataset.on === '1', cur: e.dataset.on === '1' }));
    const set = (w, v, t = 0) => gsap.to(w.e, { opacity: v ? 1 : 0, duration: 0.18, delay: t, overwrite: 'auto' });
    const floorAt = p => (p ? Math.max(0, Math.min(FL - 1, Math.floor((Y1 - p[1]) / FH))) : -1);
    let tl = null, last = -1;
    const wave = fl => {
      if (fl < 0 || fl === last) return;
      last = fl;
      W.filter(w => w.fl === fl).sort((a, b) => a.k - b.k).forEach((w, i) => { w.cur = !w.cur; set(w, w.cur, i * 0.07); });
    };
    const c = {
      enter(p) {
        // A light changes somewhere now and then.
        tl ??= gsap.timeline({ repeat: -1 }).call(() => { const w = W[Math.floor(Math.random() * W.length)]; w.cur = !w.cur; set(w, w.cur); }, null, 0.45);
        wave(floorAt(p));
      },
      move(p) { wave(floorAt(p)); },
      leave() {
        tl?.kill(); tl = null; last = -1;
        W.forEach((w, i) => { w.cur = w.on; set(w, w.on, (i % 7) * 0.03); });
      },
    };
    // With no pointer, the demo runs up and down the floors.
    kit.hook('sonder', c, { period: 6, at: a => [64, 60 - 40 * Math.sin(a)] });
  }
  return toys['sonder'];
}
