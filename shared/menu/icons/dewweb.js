// Menu icon: dewweb. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-0.67 4.11 126.58 126.58"};

export const markup = '';

export function draw(svg) {
  const { gsap, $, toys, kit } = context(svg, 'dewweb');
  // Dew web: a beaded orb web at dawn (icon spike dewweb-1, A).
  // Enter plucks: the rings ring out; the big drop falls and grows again.
  // The glints lean toward the pointer.
  {
    const { f, clamp, lg, rg, blur, light, hook } = kit;
    const svg = $('dewweb').querySelector('svg'), u = 'dewweb-';
    const SA = 50;
    const PA = (x, y) => [64 + x * SA, 60 - y * SA];
    // The toy's tokens: warm dawn light, pale silk, lens drops, moss.
    const DROPC = [[0, 'oklch(0.97 0.07 84)'], [0.32, 'oklch(0.8 0.08 76)'], [0.72, 'oklch(0.42 0.03 160)'], [1, 'oklch(0.3 0.025 168)']];
    const HALOC = [[0, 'oklch(0.86 0.09 72)', 0.55], [1, 'oklch(0.6 0.06 70)', 0]];
    const SILK = 'oklch(0.93 0.02 90)';

    // The web in plane units: v points up, the radius is 1.
    const N = 10, RINGS = [0.4, 0.66, 0.92], DROPR = [0.06, 0.075, 0.09], HERO = 0.16;
    const webGeo = P => {
      const g = { radials: [], rings: [], drops: [] };
      const ends = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + 0.2, L = 1 + 0.07 * Math.sin(i * 2.7);
        ends.push([Math.cos(a) * L, Math.sin(a) * L]);
      }
      g.hub = P(0, 0);
      g.radials = ends.map(([x, y]) => [P(0, 0), P(x, y)]);
      let low = null;
      RINGS.forEach((k, ri) => {
        let d = '';
        const drops = [];
        for (let i = 0; i < N; i++) {
          const a = ends[i], b = ends[(i + 1) % N];
          const p = [a[0] * k, a[1] * k], q = [b[0] * k, b[1] * k];
          // Each rung sags down under its drop.
          const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05 * k];
          const c = [2 * m[0] - (p[0] + q[0]) / 2, 2 * m[1] - (p[1] + q[1]) / 2];
          const P0 = P(...p), C = P(...c), P1 = P(...q), M = P(...m);
          d += `M${f(P0[0])} ${f(P0[1])}Q${f(C[0])} ${f(C[1])} ${f(P1[0])} ${f(P1[1])}`;
          drops.push({ c: M, r: DROPR[ri] });
          if (ri === RINGS.length - 1 && (!low || m[1] < low.m[1])) low = { m, i };
        }
        g.rings.push({ d, drops });
      });
      // The big drop hangs from the lowest rung.
      g.rings[2].drops = g.rings[2].drops.filter((_, i) => i !== low.i);
      g.hang = P(low.m[0], low.m[1]);
      g.hero = P(low.m[0], low.m[1] - HERO);
      return g;
    };
    const defs = u => `${light(u)}${blur(`${u}h`, 10)}${rg(`${u}drop`, DROPC, 'cx="0.5" cy="0.74" r="0.7"')}${rg(`${u}halo`, HALOC)}`;
    // One lens drop: the body, the light, a rim, a glint, a warm caustic.
    const drop = (u, c, r, cls = '') => {
      const [x, y] = c;
      return `<g class="${cls}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${u}drop)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${u}lit)"/>` +
        `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="url(#${u}rim)" stroke-width="${f(Math.min(2, r * 0.45))}"/>` +
        `<ellipse cx="${f(x + r * 0.12)}" cy="${f(y + r * 0.5)}" rx="${f(r * 0.42)}" ry="${f(r * 0.2)}" fill="oklch(0.98 0.08 86)" opacity="0.8"/>` +
        `<circle class="glint" cx="${f(x - r * 0.36)}" cy="${f(y - r * 0.38)}" r="${f(Math.max(0.9, r * 0.26))}" fill="#fff"/></g>`;
    };
    // The web in the menu's language. Classes: ring0 to ring2, hero, glint.
    const webArt = (u, G, S) => {
      const ln = ([a, b]) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;
      return `<g class="web"><path d="${G.radials.map(ln).join('')}" stroke="${SILK}" stroke-width="2" stroke-linecap="round" opacity="0.55" fill="none"/>
        <circle cx="${f(G.hub[0])}" cy="${f(G.hub[1])}" r="${f(S * 0.07)}" fill="${SILK}"/>
        ${G.rings.map((R, i) => `<g class="ring${i}"><path d="${R.d}" stroke="${SILK}" stroke-width="2" stroke-linecap="round" opacity="0.6" fill="none"/>${R.drops.map(D => drop(u, D.c, D.r * S)).join('')}</g>`).join('')}
        <g class="hero"><path d="M${f(G.hang[0])} ${f(G.hang[1])}L${f(G.hero[0])} ${f(G.hero[1] - HERO * S * 0.7)}" stroke="${SILK}" stroke-width="2" opacity="0.85"/>${drop(u, G.hero, HERO * S)}</g></g>`;
    };
    // The shared motion: a pluck rings the web; the big drop falls and grows again.
    const run = (svg, G, S) => {
      const rings = [2, 1, 0].map(i => svg.querySelector(`.ring${i}`)), hero = svg.querySelector('.hero');
      const glints = svg.querySelectorAll('.glint');
      const k = S / 50;
      let tl = null;
      return {
        enter() {
          if (tl) tl.kill();
          tl = gsap.timeline();
          tl.to(rings, { keyframes: { y: [0, 3.2 * k, -2.2 * k, 1.1 * k, -0.4 * k, 0] }, duration: 0.9, ease: 'sine.out', stagger: 0.06 }, 0)
            .to(hero, { scaleY: 1.3, scaleX: 0.88, svgOrigin: `${G.hang[0]} ${G.hang[1]}`, duration: 0.18, ease: 'sine.out' }, 0)
            .to(hero, { y: 48 * k, opacity: 0, scaleY: 1.1, scaleX: 0.95, duration: 0.45, ease: 'power2.in' }, 0.2)
            .set(hero, { y: 0, scale: 0.15, opacity: 1 }, 0.75)
            .to(hero, { scale: 1, duration: 1.4, ease: 'sine.out' }, 0.8);
        },
        move(p) {
          if (!p) return;
          // The glints lean toward the pointer, as a sun would.
          const dx = clamp((p[0] - G.hub[0]) / (S * 1.2), -1, 1), dy = clamp((p[1] - G.hub[1]) / (S * 1.2), -1, 1);
          gsap.to(glints, { x: dx * 1.3, y: dy * 1.3, duration: 0.25, overwrite: 'auto' });
        },
        leave() {
          if (tl) tl.progress(1).kill();
          tl = null;
          gsap.to(glints, { x: 0, y: 0, duration: 0.4 });
        },
      };
    };
    const GA = webGeo(PA);
    svg.innerHTML = `<defs>${defs(u)}</defs>
        <circle cx="${f(PA(-0.5, 0.5)[0])}" cy="${f(PA(-0.5, 0.5)[1])}" r="${SA * 0.9}" fill="url(#${u}halo)" filter="url(#${u}h)"/>
        ${webArt(u, GA, SA)}`;
    const c = run(svg, GA, SA);
    // The demo moves the sun round the web.
    hook('dewweb', c, { period: 3.6, at: a => [64 + 40 * Math.cos(a), 60 + 30 * Math.sin(a)] });
  }
  return toys["dewweb"];
}
