// Menu icon: ink. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"28 2 72 118"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'ink');
  // Ink Water: a clear tumbler of dark water with a glass dropper and blooming ink plume (icon spike ink-1, A).
  {
    const { f, clamp, lg, blur, light, clock, hook } = kit;
    const svg = $('ink').querySelector('svg'), u = 'ink-';
    const WATER = [[0, 'oklch(0.3 0.05 240)', 0.85], [1, 'oklch(0.14 0.04 255)', 0.95]];
    const GLASS = [[0, 'oklch(0.92 0.02 220)', 0.3], [0.25, 'oklch(0.85 0.02 220)', 0.06], [0.75, 'oklch(0.85 0.02 220)', 0.04], [1, 'oklch(0.92 0.02 220)', 0.24]];
    const BANDS = ['oklch(0.52 0.17 258)', 'oklch(0.66 0.17 254)', 'oklch(0.8 0.13 248)', 'oklch(0.96 0.04 245)'];
    const BILLOW = [[-0.62, 0.08, 0.5], [0, -0.22, 0.62], [0.58, 0.02, 0.52], [-0.22, 0.42, 0.46], [0.38, 0.48, 0.42], [-0.86, 0.5, 0.3], [0.9, 0.46, 0.26]];
    const plume = (x, y0, s) => {
      const cy = y0 + 12 + 44 * s, r = 6 + 18 * Math.sqrt(s), sw = Math.sin(s * 5) * 2, spread = 0.75 + 0.35 * s;
      const thread = `M${f(x - 1.3)} ${f(y0)}Q${f(x - 1.6 + sw)} ${f((y0 + cy) / 2)} ${f(x - 3)} ${f(cy - r * 0.5)}H${f(x + 3)}Q${f(x + 1.6 + sw)} ${f((y0 + cy) / 2)} ${f(x + 1.3)} ${f(y0)}Z`;
      const band = (q, lift) => BILLOW.map(([dx, dy, rr]) => `<circle cx="${f(x + dx * r * spread - lift * r * 0.12)}" cy="${f(cy + dy * r * spread - lift * r * 0.14)}" r="${f(rr * r * q)}"/>`).join('');
      const wisps = [-1, 1].map(dd => `<path d="M${f(x + dd * r * 0.3 - 1.6)} ${f(cy + r * 0.6)}Q${f(x + dd * r * 0.9)} ${f(cy + r * (1.1 + 0.6 * s))} ${f(x + dd * r * 0.4 + sw)} ${f(cy + r * (1.5 + 0.9 * s))}Q${f(x + dd * r * 0.7 + 1.6)} ${f(cy + r * (1.1 + 0.6 * s))} ${f(x + dd * r * 0.3 + 1.6)} ${f(cy + r * 0.6)}Z"/>`).join('');
      return [`<path d="${thread}"/>${band(1, 0)}${wisps}`, band(0.74, 1), band(0.48, 2), band(0.22, 3)];
    };
    const GL = 'M30 24H98L92 112Q91.6 118 86 118H42Q36.4 118 36 112Z', WAT = 'M32.2 36H95.8L90.8 107H37.2Z';
    const GEO = { x0: 58, xa: 44, xb: 84, y0: 36, tip: 20 };
    const DROPPER = `<path d="M55.6 2H60.4Q62.6 2 62.6 4.2V8H53.4V4.2Q53.4 2 55.6 2Z" fill="oklch(0.2 0.01 260)"/><path d="M54 8H62L60.4 12V19L58 22L55.6 19V12Z" fill="oklch(0.85 0.02 220)" opacity="0.55"/><path d="M56.6 12V18.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/><path d="M55.6 15H60.4V19L58 22L55.6 19Z" fill="${BANDS[1]}"/>`;
    const slot = i => `<g class="plume" data-i="${i}" filter="url(#${u}ink)"></g>`;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}
        <filter id="${u}goo" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.4" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/></filter>
        <filter id="${u}ink" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="0.9" result="b"/><feGaussianBlur in="b" stdDeviation="2.4" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="b"/></feMerge></filter>
        ${lg(`${u}water`, WATER)}${lg(`${u}glass`, GLASS, 'x1="0" y1="0" x2="1" y2="0"')}<clipPath id="${u}w"><path d="${WAT}"/></clipPath></defs>
      <ellipse cx="64" cy="119" rx="34" ry="3.4" fill="oklch(0.05 0.01 250)" opacity="0.6" filter="url(#${u}b)"/>
      <path d="${WAT}" fill="url(#${u}water)"/><g clip-path="url(#${u}w)">${slot(1)}${slot(0)}</g>
      <path d="M32.2 36H95.8" stroke="oklch(0.8 0.05 230)" stroke-width="2" opacity="0.7"/>
      <path d="${GL}" fill="url(#${u}glass)"/><path d="${GL}" fill="url(#${u}lit)" opacity="0.6"/>
      <path d="M37.2 107H90.8L90.4 112Q90 116 86 116H42Q38 116 37.6 112Z" fill="oklch(0.9 0.02 220)" opacity="0.28"/>
      <path d="${GL}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      <path d="M30 24H98" stroke="oklch(0.95 0.02 220)" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>
      <path d="M36.4 30L41 104" stroke="#fff" stroke-width="3.6" stroke-linecap="round" opacity="0.28"/>
      <circle class="drop" r="2.4" fill="${BANDS[2]}" opacity="0"/><g class="dropper">${DROPPER}</g>`;
    const slots = [...svg.querySelectorAll('.plume')], drop = svg.querySelector('.drop'), dropper = svg.querySelector('.dropper');
    const st = { live: false, last: 0, x: GEO.x0, tx: GEO.x0, next: 0, fall: -1, fx: 0, plumes: [{ x: GEO.x0, s: 0.65, o: 1 }] };
    const paint = () => {
      dropper.setAttribute('transform', `translate(${f(st.x - GEO.x0)} 0)`);
      if (st.fall >= 0) { drop.setAttribute('opacity', '1'); drop.setAttribute('cx', f(st.fx)); drop.setAttribute('cy', f(GEO.tip + (GEO.y0 - GEO.tip) * st.fall * st.fall)); } else drop.setAttribute('opacity', '0');
      slots.forEach((g, i) => {
        const p = st.plumes[i];
        if (!p || p.o <= 0.01) { g.setAttribute('opacity', '0'); return; }
        g.innerHTML = plume(p.x, GEO.y0, Math.min(p.s, 1.25)).map((m, b) => `<g fill="${BANDS[b]}" filter="url(#${u}goo)">${m}</g>`).join('');
        g.setAttribute('opacity', f(p.o));
      });
    };
    const lp = clock(time => {
      const dt = Math.min(0.05, time - (st.last || time)); st.last = time;
      st.x += (st.tx - st.x) * Math.min(1, dt * 6);
      if (st.live && time >= st.next && st.fall < 0) { st.fall = 0; st.fx = st.x; st.next = time + 2.6; }
      if (st.fall >= 0) { st.fall += dt * 2.6; if (st.fall >= 1) { st.fall = -1; st.plumes.unshift({ x: st.fx, s: 0, o: 1 }); st.plumes.length = Math.min(st.plumes.length, 2); } }
      st.plumes.forEach((p, i) => { p.s += dt * (i ? 0.12 : 0.34) * (1.2 - Math.min(1, p.s)); if (i) p.o = Math.max(0, p.o - dt * 0.35); });
      st.plumes = st.plumes.filter(p => p.o > 0.01);
      paint();
      if (!st.live && st.fall < 0 && Math.abs(st.tx - st.x) < 0.05 && st.plumes.length === 1 && st.plumes[0].s > 1.15) { st.last = 0; lp.stop(); }
    });
    paint();
    const aimI = p => { st.tx = p ? clamp(p[0], GEO.xa, GEO.xb) : GEO.x0; };
    hook('ink', { enter(p) { st.live = true; aimI(p); st.next = 0; lp.start(); }, move(p) { if (p) aimI(p); }, leave() { st.live = false; aimI(null); lp.start(); } });
  }
  return toys["ink"];
}
