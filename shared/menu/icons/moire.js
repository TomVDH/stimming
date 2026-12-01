// Menu icon: moire. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"5.82 6.82 116.36 116.36"};

export const markup = '';

export function draw(svg) {
  const { TAU, d, $, toys, kit } = context(svg, 'moire');
  // Moire veils: two sheer veils on a bronze rod, backlit by a low sun (icon spike moire-1, A).
  // The pointer slides the front veil; the bands in the overlap race and bulge round it.
  {
    const { f, clamp, poly, lg, rg, blur, light, body, clock, hook } = kit;
    const svg = $('moire').querySelector('svg'), u = 'moire-';
    const TAU = Math.PI * 2;
    // The toy's tokens: an amber backlit veil, a pale front veil, a bronze rod.
    const ROD = [[0, 'oklch(0.7 0.07 70)'], [1, 'oklch(0.34 0.05 50)']];
    const BACK = [[0, 'oklch(0.46 0.12 28)'], [0.42, 'oklch(0.76 0.14 60)'], [1, 'oklch(0.52 0.14 42)']];
    const FRONT = [[0, 'oklch(0.95 0.03 82)', 0.5], [1, 'oklch(0.86 0.05 70)', 0.42]];
    const SUN = [[0, 'oklch(0.995 0.04 92)', 1], [0.16, 'oklch(0.96 0.1 85)', 0.85], [0.5, 'oklch(0.86 0.14 72)', 0.35], [1, 'oklch(0.8 0.15 65)', 0]];
    // The bands brighten toward the sun.
    const BANDG = [[0, 'oklch(0.995 0.05 92)', 1], [0.5, 'oklch(0.93 0.1 82)', 0.85], [1, 'oklch(0.82 0.13 68)', 0.6]];
    // The pleat period and the band spacing, in icon units.
    const PL = 16, SP = 11;
    const TOP = 27, BOT = 108, R0 = 22, R1 = 106, F0 = 54;
    const ROD_D = 'M16 21.5Q16 19 18.5 19H109.5Q112 19 112 21.5V24.5Q112 27 109.5 27H18.5Q16 27 16 24.5Z';
    // A panel with a pleated hem.
    const panelD = (x0, x1, yt, yb, ph) => {
      const pts = [[x0, yt], [x1, yt]];
      for (let x = x1; x >= x0 - 0.01; x -= 2) pts.push([x, yb + 2.4 * Math.sin((x - ph) * TAU / PL)]);
      return poly(pts);
    };
    // The moire: level lines of one phase, bent by the pleats and pulled at px.
    const bandsD = (ph, px, pull) => {
      let d = '';
      const fr = ((ph % 1) + 1) % 1;
      for (let n = -2; n < (BOT - TOP) / SP + 2; n++) {
        const top = [], bot = [];
        for (let x = R0; x <= R1 + 0.01; x += 3) {
          const yc = TOP + (n + fr) * SP + (x - 64) * 0.1 + 1.6 * Math.sin(x * TAU / PL + 1) + 4 * Math.exp(-((x - 80) ** 2) / 260) - pull * Math.exp(-((x - px) ** 2) / 160);
          const w = SP * (0.2 + 0.1 * Math.sin(x * 0.09 + n * 1.3));
          top.push([x, yc - w]);
          bot.push([x, yc + w]);
        }
        d += poly(top.concat(bot.reverse()));
      }
      return d;
    };
    const rearD = panelD(R0, R1, TOP, BOT, 3);
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 5)}${blur(`${u}s`, 1.1)}
        ${lg(`${u}back`, BACK)}${lg(`${u}front`, FRONT)}${lg(`${u}rod`, ROD)}${rg(`${u}sun`, SUN)}
        ${rg(`${u}bg`, BANDG, 'gradientUnits="userSpaceOnUse" cx="80" cy="54" r="58"')}
        <linearGradient id="${u}pl" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${PL}" y2="0" spreadMethod="repeat"><stop offset="0" style="stop-color: #000; stop-opacity: 0.34"/><stop offset="0.45" style="stop-color: #fff; stop-opacity: 0.2"/><stop offset="0.6" style="stop-color: #fff; stop-opacity: 0.12"/><stop offset="1" style="stop-color: #000; stop-opacity: 0.34"/></linearGradient>
        <linearGradient id="${u}plf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${PL}" y2="0" spreadMethod="repeat"><stop offset="0" style="stop-color: #000; stop-opacity: 0.16"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0.2"/><stop offset="1" style="stop-color: #000; stop-opacity: 0.16"/></linearGradient>
        <clipPath id="${u}rear"><path d="${rearD}"/></clipPath><clipPath id="${u}fr"><path class="frc"/></clipPath></defs>
      <ellipse cx="62" cy="66" rx="44" ry="40" fill="oklch(0.7 0.15 55)" opacity="0.32" filter="url(#${u}b)"/>
      <path d="${rearD}" fill="url(#${u}back)"/>
      <path d="${rearD}" fill="url(#${u}pl)"/>
      <g clip-path="url(#${u}rear)"><circle cx="80" cy="54" r="34" fill="url(#${u}sun)"/></g>
      <path d="${rearD}" fill="url(#${u}lit)"/>
      <path d="${rearD}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      <path class="fv" fill="url(#${u}front)"/>
      <path class="fp" fill="url(#${u}plf)"/>
      <g clip-path="url(#${u}rear)"><g clip-path="url(#${u}fr)">
        <rect x="${R0}" y="${TOP}" width="${R1 - R0}" height="${BOT - TOP + 4}" fill="oklch(0.3 0.08 32)" opacity="0.42"/>
        <path class="bd" fill="url(#${u}bg)" filter="url(#${u}s)"/>
      </g></g>
      <g clip-path="url(#${u}rear)"><circle cx="80" cy="54" r="7" fill="oklch(0.99 0.04 92)" opacity="0.9" filter="url(#${u}s)"/></g>
      <path class="fl" fill="url(#${u}lit)"/>
      <path class="fr" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      ${body(ROD_D, u, 'rod')}
      <circle cx="18" cy="23" r="4.2" fill="url(#${u}rod)"/><circle cx="110" cy="23" r="4.2" fill="url(#${u}rod)"/>`;
    const fronts = ['.fv', '.fl', '.fr', '.frc'].map(s => svg.querySelector(s));
    const bd = svg.querySelector('.bd'), fp = svg.querySelector('.fp');
    const st = { s: 0, v: 0, to: 0, ph: 0.35, pull: 0, px: 64, live: false };
    const draw = () => {
      const d = panelD(F0 + st.s, R1, TOP, BOT + 1, 3 + st.s);
      fronts.forEach(e => e.setAttribute('d', d));
      fp.setAttribute('transform', `translate(${f(st.s)} 0)`);
      fp.setAttribute('d', panelD(F0, R1 - st.s, TOP, BOT + 1, 3));
      bd.setAttribute('d', bandsD(st.ph, st.px, st.pull));
    };
    // The front veil swings after the pointer; the bands race far faster than the cloth.
    const tick = clock(() => {
      if (!st.live) st.to = 0;
      st.v = st.v * 0.78 + (st.to - st.s) * 0.07;
      st.s += st.v;
      st.ph += st.v * 0.5 + (st.live ? 0.006 : 0);
      st.pull += ((st.live ? 3 + Math.min(7, Math.abs(st.v) * 6) : 0) - st.pull) * 0.12;
      draw();
      // A settled veil stops its tick: an idle menu does no work.
      if (!st.live && Math.abs(st.v) < 0.005 && Math.abs(st.s) < 0.03 && st.pull < 0.03) { st.s = st.v = st.pull = 0; draw(); tick.stop(); }
    });
    draw();
    const aim = p => { st.px = p[0]; st.to = clamp((p[0] - 64) * 0.6, -18, 18); };
    const c = {
      enter(p) { st.live = true; if (p) aim(p); tick.start(); },
      move(p) { if (p) aim(p); },
      leave() { st.live = false; tick.start(); },
    };
    // The demo sweeps the pointer from side to side.
    hook('moire', c, { period: 3.2, at: a => [64 + 34 * Math.sin(a), 64] });
  }
  return toys["moire"];
}
