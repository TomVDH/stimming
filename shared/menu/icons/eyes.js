// Menu icon: eyes. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"17 25 102 88"};

export const markup = '';

export function draw(svg) {
  const { gsap, TAU, d, $, toys, kit } = context(svg, 'eyes');
  // Googly eyes: three domed eyes with loose rolling pupils (icon spike eyes-1, A).
  {
    const { f, lg, rg, blur, light, clock, hook } = kit;
    const svg = $('eyes').querySelector('svg'), u = 'eye-';
    const WHITE = [[0, 'oklch(0.99 0.004 80)'], [0.7, 'oklch(0.95 0.008 330)'], [1, 'oklch(0.8 0.02 300)']];
    const PUPIL = [[0, 'oklch(0.3 0.01 270)'], [1, 'oklch(0.08 0.01 270)']];
    const RIM = { yellow: [[0, 'oklch(0.92 0.16 98)'], [1, 'oklch(0.66 0.15 80)']], teal: [[0, 'oklch(0.85 0.12 195)'], [1, 'oklch(0.55 0.1 200)']] };
    const circ = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;
    const EYES = [{ c: [96, 48], R: 22 }, { c: [52, 66], R: 34, rim: 'yellow' }, { c: [93, 95], R: 17, lid: 'teal' }];
    const reachOf = e => (e.rim ? e.R - 6 : e.R - 1.6) * 0.48 - 1;
    const eyeArt = (e, i) => {
      const [cx, cy] = e.c, W = e.rim ? e.R - 6 : e.R - 1.6, r = W * 0.52;
      const lid = e.lid ? `<g class="lid" data-i="${i}"><path d="M${f(cx - e.R)} ${f(cy)}A${e.R} ${e.R} 0 0 1 ${f(cx + e.R)} ${f(cy)}Q${cx} ${f(cy + e.R * 0.14)} ${f(cx - e.R)} ${f(cy)}Z" fill="url(#${u}${e.lid})"/><path d="M${f(cx - e.R)} ${f(cy)}A${e.R} ${e.R} 0 0 1 ${f(cx + e.R)} ${f(cy)}Q${cx} ${f(cy + e.R * 0.14)} ${f(cx - e.R)} ${f(cy)}Z" fill="url(#${u}lit)"/><path d="M${f(cx - e.R + 2)} ${f(cy + 0.6)}Q${cx} ${f(cy + e.R * 0.16)} ${f(cx + e.R - 2)} ${f(cy + 0.6)}" fill="none" stroke="oklch(0.95 0.06 190)" stroke-width="2" stroke-linecap="round" opacity="0.8"/></g>` : '';
      return `<g class="eye" data-i="${i}"><path d="${circ(cx, cy, e.R)}" fill="url(#${u}${e.rim || 'base'})"/><path d="${circ(cx, cy, W)}" fill="url(#${u}white)"/>
        <g class="pupil"><path d="${circ(cx, cy, r)}" fill="url(#${u}pupil)"/><circle cx="${f(cx - r * 0.32)}" cy="${f(cy - r * 0.38)}" r="${f(r * 0.16)}" fill="#fff" opacity="0.9"/></g>
        <path d="${circ(cx, cy, e.R)}" fill="url(#${u}lit)"/>
        <ellipse cx="${f(cx - e.R * 0.36)}" cy="${f(cy - e.R * 0.44)}" rx="${f(e.R * 0.34)}" ry="${f(e.R * 0.17)}" transform="rotate(-30 ${f(cx - e.R * 0.36)} ${f(cy - e.R * 0.44)})" fill="#fff" opacity="0.7"/>
        ${lid}<path d="${circ(cx, cy, e.R - 1)}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/></g>`;
    };
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}${rg(`${u}white`, WHITE, 'cx="0.42" cy="0.38" r="0.62"')}${rg(`${u}pupil`, PUPIL, 'cx="0.36" cy="0.3" r="0.7"')}
        ${lg(`${u}yellow`, RIM.yellow, 'x1="0" y1="0" x2="0.6" y2="1"')}${lg(`${u}teal`, RIM.teal)}${lg(`${u}base`, [[0, 'oklch(0.9 0.01 300)'], [1, 'oklch(0.62 0.03 300)']])}</defs>
      ${EYES.map(e => `<ellipse cx="${e.c[0] + 2}" cy="${e.c[1] + e.R * 0.9}" rx="${f(e.R * 0.85)}" ry="${f(e.R * 0.22)}" fill="oklch(0.05 0.01 300)" opacity="0.55" filter="url(#${u}b)"/>`).join('')}
      ${EYES.map(eyeArt).join('')}`;
    const pupils = [...svg.querySelectorAll('.pupil')], lids = [...svg.querySelectorAll('.lid')];
    const st = { live: false, p: null, last: 0, s: EYES.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 })) };
    const rest = e => [reachOf(e) * 0.15, reachOf(e) * 0.85];
    st.s.forEach((s, i) => { [s.x, s.y] = rest(EYES[i]); pupils[i].setAttribute('transform', `translate(${f(s.x)} ${f(s.y)})`); });
    const lp = clock(time => {
      const dt = Math.min(0.05, time - (st.last || time)); st.last = time;
      let moving = false;
      EYES.forEach((e, i) => {
        const s = st.s[i], R = reachOf(e);
        let [tx, ty] = rest(e);
        if (st.p) { const dx = st.p[0] - e.c[0], dy = st.p[1] - e.c[1], dist = Math.hypot(dx, dy) || 1; tx = (dx / dist) * R; ty = (dy / dist) * R; }
        s.vx += ((tx - s.x) * 70 - s.vx * 7) * dt; s.vy += ((ty - s.y) * 70 - s.vy * 7) * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        const dist = Math.hypot(s.x, s.y);
        if (dist > R) { const nx = s.x / dist, ny = s.y / dist, dot = s.vx * nx + s.vy * ny; s.x = nx * R; s.y = ny * R; if (dot > 0) { s.vx -= 1.6 * dot * nx; s.vy -= 1.6 * dot * ny; } }
        pupils[i].setAttribute('transform', `translate(${f(s.x)} ${f(s.y)})`);
        if (Math.abs(s.vx) + Math.abs(s.vy) > 0.4 || Math.hypot(tx - s.x, ty - s.y) > 0.2) moving = true;
      });
      if (!st.live && !moving) { st.last = 0; lp.stop(); }
    });
    const shake = () => st.s.forEach(s => { const a = Math.random() * TAU, v = 90 + Math.random() * 60; s.vx += Math.cos(a) * v; s.vy += Math.sin(a) * v; });
    const blink = () => lids.forEach(l => gsap.fromTo(l, { scaleY: 1 }, { scaleY: 1.9, svgOrigin: `${EYES[l.dataset.i].c[0]} ${EYES[l.dataset.i].c[1] - EYES[l.dataset.i].R}`, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.in' }));
    hook('eyes', { enter(p) { st.live = true; st.p = p; shake(); blink(); lp.start(); }, move(p) { st.p = p; }, leave() { st.live = false; st.p = null; lp.start(); } }, { period: 4, at: a => [64 + 38 * Math.cos(a), 64 + 30 * Math.sin(a)] });
  }
  return toys["eyes"];
}
