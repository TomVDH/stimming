// Menu icon: jethover. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"1 2 128 128"};

export const markup = `<defs><linearGradient id="jethover-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="jethover-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="jethover-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="jethover-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.2"></feGaussianBlur></filter>
          <linearGradient id="jethover-hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.56 0.025 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.32 0.025 255); stop-opacity: 1"></stop></linearGradient><linearGradient id="jethover-hulld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.4 0.025 255); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.24 0.02 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="jethover-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.06 230); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.16 0.03 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="jethover-plume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.98 0.06 90); stop-opacity: 1"></stop><stop offset="0.18" style="stop-color: oklch(0.85 0.16 65); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.66 0.2 20); stop-opacity: 0.9"></stop><stop offset="0.8" style="stop-color: oklch(0.55 0.2 300); stop-opacity: 0.65"></stop><stop offset="1" style="stop-color: oklch(0.5 0.18 290); stop-opacity: 0"></stop></linearGradient>
          <radialGradient id="jethover-pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.95 0.09 80); stop-opacity: 1"></stop><stop offset="0.3" style="stop-color: oklch(0.78 0.16 55); stop-opacity: 0.85"></stop><stop offset="1" style="stop-color: oklch(0.5 0.16 35); stop-opacity: 0"></stop></radialGradient></defs>
        <ellipse class="pool" cx="48" cy="111" rx="28.8" ry="6" fill="url(#jethover-pool)" opacity="0.76"></ellipse>
        <g class="puffs"><circle r="4.95" fill="oklch(0.8 0.07 60)" opacity="0.24" filter="url(#jethover-b)" cx="24.9" cy="106.5"></circle><circle r="6.12" fill="oklch(0.8 0.07 60)" opacity="0.16" filter="url(#jethover-b)" cx="20.64" cy="105"></circle><circle r="4.95" fill="oklch(0.8 0.07 60)" opacity="0.24" filter="url(#jethover-b)" cx="71.1" cy="106.5"></circle><circle r="6.12" fill="oklch(0.8 0.07 60)" opacity="0.16" filter="url(#jethover-b)" cx="75.36" cy="105"></circle></g>
        <g class="jet" transform="translate(0 0) rotate(0 64 50)">
          <g class="plumes"><path fill="url(#jethover-plume)" d="M38.4 64L45.6 64L48.05 109.6L35.95 109.6Z"></path><path fill="url(#jethover-plume)" d="M51.4 64L58.6 64L61.05 109.6L48.95 109.6Z"></path></g>
          <g class="dias" filter="url(#jethover-g)"><path fill="oklch(0.99 0.05 85)" d="M42 67.59L44.05 70.19L42 72.79L39.95 70.19Z" opacity="0.28"></path><path fill="oklch(0.99 0.05 85)" d="M42 76.14L43.74 78.44L42 80.74L40.26 78.44Z" opacity="0.21"></path><path fill="oklch(0.99 0.05 85)" d="M42 84.69L43.42 86.69L42 88.69L40.58 86.69Z" opacity="0.14"></path><path fill="oklch(0.99 0.05 85)" d="M55 67.59L57.05 70.19L55 72.79L52.95 70.19Z" opacity="0.28"></path><path fill="oklch(0.99 0.05 85)" d="M55 76.14L56.74 78.44L55 80.74L53.26 78.44Z" opacity="0.21"></path><path fill="oklch(0.99 0.05 85)" d="M55 84.69L56.42 86.69L55 88.69L53.58 86.69Z" opacity="0.14"></path></g>
          <path d="M27 43L40 43L33 22L26 22Z" fill="url(#jethover-hulld)"></path><path d="M27 43L40 43L33 22L26 22Z" fill="url(#jethover-lit)"></path><path d="M27 43L40 43L33 22L26 22Z" fill="none" stroke="url(#jethover-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M86 55L34 55L20 64L48 64Z" fill="url(#jethover-hulld)"></path><path d="M86 55L34 55L20 64L48 64Z" fill="url(#jethover-lit)"></path><path d="M86 55L34 55L20 64L48 64Z" fill="none" stroke="url(#jethover-rim)" stroke-width="2" stroke-linejoin="round"></path>
      <path d="M37.4 54H46.6V64H37.4Z" fill="oklch(0.22 0.015 260)"></path><path d="M50.4 54H59.6V64H50.4Z" fill="oklch(0.22 0.015 260)"></path>
      <path d="M118 50Q106 43 92 42L56 41Q34 40 18 42L12 44L12 54Q38 59 68 58Q98 57 118 50Z" fill="url(#jethover-hull)"></path><path d="M118 50Q106 43 92 42L56 41Q34 40 18 42L12 44L12 54Q38 59 68 58Q98 57 118 50Z" fill="url(#jethover-lit)"></path><path d="M118 50Q106 43 92 42L56 41Q34 40 18 42L12 44L12 54Q38 59 68 58Q98 57 118 50Z" fill="none" stroke="url(#jethover-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M15 43L31 43L24 18L16 18Z" fill="url(#jethover-hull)"></path><path d="M15 43L31 43L24 18L16 18Z" fill="url(#jethover-lit)"></path><path d="M15 43L31 43L24 18L16 18Z" fill="none" stroke="url(#jethover-rim)" stroke-width="2" stroke-linejoin="round"></path>
      <path d="M84 47L93 47L91 54L84 54Z" fill="oklch(0.22 0.015 260)"></path>
      <path d="M99 44Q93 33 81 34.5Q71 36 65 42Z" fill="url(#jethover-glass)"></path><path d="M99 44Q93 33 81 34.5Q71 36 65 42Z" fill="url(#jethover-lit)"></path><path d="M99 44Q93 33 81 34.5Q71 36 65 42Z" fill="none" stroke="url(#jethover-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <ellipse cx="42" cy="64" rx="4.4" ry="1.8" fill="oklch(0.93 0.12 75)"></ellipse><ellipse cx="55" cy="64" rx="4.4" ry="1.8" fill="oklch(0.93 0.12 75)"></ellipse>
        </g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'jethover');
  // Jet hover: a dark jet side on, hovering on two lit plumes over a hot pool (icon spike jethover-1, A).
  // Play opens the throttle: the plumes whiten, diamonds show, the jet lifts and drifts to the pointer.
  {
    const tile = $('jethover'), svg = tile.querySelector('svg');
    const jet = svg.querySelector('.jet'), plumes = [...svg.querySelectorAll('.plumes path')], dias = [...svg.querySelectorAll('.dias path')];
    const pool = svg.querySelector('.pool'), puffs = [...svg.querySelectorAll('.puffs circle')];
    const NOZ = [42, 55], MOUTH = 64, GROUND = 112, REST = 0.3;
    const r2 = n => +n.toFixed(2);
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const poly = pts => 'M' + pts.map(p => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z';
    const plume = (x, k) => {
      const b = GROUND - 3 + 2 * k, w1 = 5 + 3.5 * k;
      return `M${r2(x - 3.6)} ${MOUTH}L${r2(x + 3.6)} ${MOUTH}L${r2(x + w1)} ${r2(b)}L${r2(x - w1)} ${r2(b)}Z`;
    };
    // Shock diamonds down the jet, each dimmer than the one above.
    const dia = (x, k, i) => {
      const S = 7.5 + 2.5 * k, y = MOUTH + S * (i + 0.75), h = 2.6 - i * 0.3, w = (2.3 - i * 0.35) * (0.8 + 0.3 * k);
      return poly([[x, y - h], [x + w, y], [x, y + h], [x - w, y]]);
    };
    const st = { k: REST, to: REST, dx: 0, tx: 0, t: 0, live: false };
    let at = null, sweep = null, ticking = false;
    const flick = i => (st.t ? 1 + 0.06 * Math.sin(st.t * 31 + i * 2.3) * Math.sin(st.t * 17 + i) : 1);
    const draw = () => {
      const k = st.k, dx = st.dx * 5;
      jet.setAttribute('transform', `translate(${r2(dx)} ${r2(-4 * (k - REST))}) rotate(${r2(st.dx * 2.5)} 64 50)`);
      NOZ.forEach((x, i) => {
        plumes[i].setAttribute('d', plume(x, k * flick(i)));
        for (let j = 0; j < 3; j++) {
          dias[i * 3 + j].setAttribute('d', dia(x, k, j));
          dias[i * 3 + j].setAttribute('opacity', r2(clamp((k - 0.1) * 1.4) * (1 - j * 0.25)));
        }
      });
      pool.setAttribute('cx', r2(48 + dx));
      pool.setAttribute('rx', r2(24 + 16 * k));
      pool.setAttribute('opacity', r2(0.65 + 0.35 * k));
      // Spray puffs roll out from the pool on both sides.
      puffs.forEach((c, i) => {
        const side = i < 2 ? -1 : 1, ph = st.t ? (st.t * 0.9 + i * 0.37) % 1 : 0.5 + (i % 2) * 0.3;
        c.setAttribute('cx', r2(48 + dx + side * (16 + (10 + 14 * k) * ph)));
        c.setAttribute('cy', r2(GROUND - 3 - 5 * ph));
        c.setAttribute('r', r2(3 + 5 * ph * (0.6 + 0.6 * k)));
        c.setAttribute('opacity', r2((0.25 + 0.4 * k) * (1 - ph * 0.7)));
      });
    };
    const tick = () => {
      st.t = gsap.ticker.time;
      // The engine spools up fast and runs down slower.
      st.k += (st.to - st.k) * (st.to > st.k ? 0.12 : 0.06);
      st.dx += (st.tx - st.dx) * 0.08;
      draw();
      // The clock stops once the jet settles on its low plume.
      if (!st.live && Math.abs(st.k - REST) < 0.005 && Math.abs(st.dx) < 0.05) {
        Object.assign(st, { k: REST, dx: 0, t: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    const aim = p => { st.tx = clamp((p[0] - 64) / 64, -1, 1); };
    const local = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
    };
    toys.jethover = {
      // A mouse steers the drift; with no pointer the jet drifts side to side.
      play() {
        st.live = true; st.to = 1; go();
        if (at) aim(at);
        else {
          const w = { a: 0 };
          sweep = gsap.to(w, { a: 2 * Math.PI, duration: 5, repeat: -1, ease: 'none', onUpdate: () => { st.tx = 0.7 * Math.sin(w.a); } });
        }
        return { kill() {} };
      },
      rest() {
        sweep?.kill(); sweep = null;
        at = null; st.live = false; st.to = REST; st.tx = 0; go();
      },
    };
    // This runs before the Lab's own enter, so play finds the point.
    tile.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') at = local(e); });
    tile.addEventListener('pointermove', e => {
      if (!st.live || e.pointerType === 'touch') return;
      sweep?.kill(); sweep = null;
      aim(local(e));
    });
  }
  return toys["jethover"];
}
