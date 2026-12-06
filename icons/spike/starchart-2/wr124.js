// Icon candidate: Star Chart, WR 124. A hot stripped star throws a shell of pink knots on its wind.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '8 8 112 112' };

const C = [64, 64], RS = 11, AXIS = -32, N = 26;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// Knots crowd along one axis, as in the infrared picture; each has its own place in the shell.
const KNOTS = Array.from({ length: N }, (_, i) => {
  const side = i % 2 ? 0 : 180, a = side + (hash(i) - 0.5) * (i % 5 ? 120 : 260);
  return { a, r: 28 + 20 * hash(i + 4), w: 3 + 3.5 * hash(i + 9), ph: hash(i + 17), o: 0.55 + 0.45 * hash(i + 23) };
});

export const markup = `<defs>
  <linearGradient id="scw-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scw-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.4"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scw-body" cx="0.42" cy="0.4" r="0.66"><stop offset="0" style="stop-color: #fff"/><stop offset="0.45" style="stop-color: oklch(0.86 0.08 285)"/><stop offset="1" style="stop-color: oklch(0.55 0.16 290)"/></radialGradient>
  <radialGradient id="scw-wind"><stop offset="0.25" style="stop-color: oklch(0.8 0.1 290); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.45 0.12 300); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scw-knot" cx="0.3" cy="0.5" r="0.7"><stop offset="0" style="stop-color: oklch(0.92 0.08 350)"/><stop offset="0.45" style="stop-color: oklch(0.7 0.17 0); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.5 0.15 5); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scw-cell"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.9 0.06 285); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scw-limb"><stop offset="0.6" style="stop-color: oklch(0.35 0.14 292); stop-opacity: 0"/><stop offset="1" style="stop-color: oklch(0.32 0.14 295); stop-opacity: 0.45"/></radialGradient>
  <radialGradient id="scw-core" cx="0.42" cy="0.4" r="0.45"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.6"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scw-ring"><stop offset="0.66" style="stop-color: oklch(0.9 0.08 288); stop-opacity: 0"/><stop offset="0.75" style="stop-color: oklch(0.92 0.07 288); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.7 0.12 292); stop-opacity: 0"/></radialGradient>
  <clipPath id="scw-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${RS}"/></clipPath>
  <radialGradient id="scw-haze"><stop offset="0" style="stop-color: oklch(0.42 0.1 350); stop-opacity: 0.4"/><stop offset="0.6" style="stop-color: oklch(0.28 0.06 340); stop-opacity: 0.16"/><stop offset="1" style="stop-color: oklch(0.18 0.02 290); stop-opacity: 0"/></radialGradient>
</defs>
<ellipse cx="${C[0]}" cy="${C[1]}" rx="62" ry="48" fill="url(#scw-haze)" transform="rotate(${AXIS} ${C[0]} ${C[1]})"/>
<g class="shell">${KNOTS.map(() => '<ellipse class="knot" fill="url(#scw-knot)"/>').join('')}</g>
<circle class="wind" cx="${C[0]}" cy="${C[1]}" r="${RS * 2.6}" fill="url(#scw-wind)"/>
<circle class="ring" cx="${C[0]}" cy="${C[1]}" r="${RS / 0.75}" fill="url(#scw-ring)" opacity="0.6"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RS}" fill="url(#scw-body)"/>
<g clip-path="url(#scw-clip)"><g class="cells">
  <circle cx="${C[0] - 4}" cy="${C[1] - 4}" r="5" fill="url(#scw-cell)"/>
  <circle cx="${C[0] + 4}" cy="${C[1] + 2}" r="4" fill="url(#scw-cell)" opacity="0.7"/>
  <circle cx="${C[0] - 1}" cy="${C[1] + 6}" r="3.5" fill="url(#scw-cell)" opacity="0.6"/>
</g></g>
<circle cx="${C[0]}" cy="${C[1]}" r="${RS}" fill="url(#scw-limb)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RS}" fill="url(#scw-core)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RS}" fill="url(#scw-lit)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${RS}" fill="none" stroke="url(#scw-rim)" stroke-width="2"/>
<!-- A hard edge line, then a faint ring just outside it. -->
<circle cx="${C[0]}" cy="${C[1]}" r="${RS + 0.8}" fill="none" stroke="oklch(0.95 0.05 288)" stroke-width="0.8" opacity="0.45"/>
<circle class="ring2" cx="${C[0]}" cy="${C[1]}" r="${RS + 3.2}" fill="none" stroke="oklch(0.88 0.08 290)" stroke-width="0.8" opacity="0.2"/>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const knots = [...svg.querySelectorAll('.knot')], wind = svg.querySelector('.wind');
  const ring = svg.querySelector('.ring'), cells = svg.querySelector('.cells');
  // a: the shell's axis. blow: the wind's strength. t: the knots' drift clock.
  // gust: the wind's pulse while the pointer stays.
  const REST = { a: AXIS, blow: 0 };
  const st = { ...REST, t: 0, gust: 0 };
  const paint = () => {
    knots.forEach((k, i) => {
      const K = KNOTS[i];
      // Each knot drifts out along its own ray, fades at the shell's edge, and comes back in.
      const u = (K.ph + st.t) % 1, fade = Math.min(1, u * 5, (1 - u) * 4);
      const r = K.r + st.blow * (u - 0.5) * 16, g = (K.a + st.a) * DEG;
      const x = C[0] + r * Math.cos(g), y = C[1] + r * Math.sin(g) * 0.82;
      k.setAttribute('cx', f(x)); k.setAttribute('cy', f(y));
      k.setAttribute('rx', f(K.w * (1.3 + 0.9 * st.blow + 0.4 * st.gust * st.blow))); k.setAttribute('ry', f(K.w * 0.75));
      k.setAttribute('transform', `rotate(${f(Math.atan2(y - C[1], x - C[0]) / DEG)} ${f(x)} ${f(y)})`);
      k.setAttribute('opacity', f(K.o * (1 - st.blow + st.blow * fade)));
    });
    wind.setAttribute('opacity', f(0.7 + 0.3 * st.blow - 0.2 * st.gust * st.blow));
    wind.setAttribute('r', f(RS * (2.6 + 0.5 * st.gust * st.blow)));
    ring.setAttribute('opacity', f(0.6 + 0.3 * st.blow));
    // The surface boils a little in the wind's gusts.
    cells.setAttribute('transform', `translate(${f(1.5 * st.blow)} ${f(-st.gust * st.blow)})`);
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The shell's crowded axis turns toward the pointer.
  // A near pointer blows the wind harder.
  const aim = p => {
    if (!p) return;
    const dx = p[0] - C[0], dy = p[1] - C[1];
    if (live) tw({ blow: clamp(1.45 - Math.hypot(dx, dy) / 90, 0.75, 1.3) }, 2, 'power1.inOut');
    if (dx * dx + dy * dy < 100) return;
    let t = Math.atan2(dy, dx) / DEG;
    // Both ends of the axis are alike, so it turns the shorter way.
    while (t - st.a > 90) t -= 180;
    while (t - st.a < -90) t += 180;
    tw({ a: clamp(t, st.a - 90, st.a + 90) }, 2.4, 'power2.inOut');
  };
  let run = null, live = false;
  return {
    enter(p) {
      live = true;
      tw({ blow: 1 }, 2, 'power1.inOut');
      // The knots stream out on the wind while the pointer stays.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .to(st, { t: '+=1', duration: 7, ease: 'none' }, 0)
        // The wind gusts twice per cycle.
        .to(st, { gust: 1, duration: 1.75, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0);
      aim(p);
    },
    move: aim,
    leave() {
      live = false;
      // The axis comes home the shorter way.
      let a = AXIS;
      while (a - st.a > 90) a -= 180;
      while (a - st.a < -90) a += 180;
      gsap.to(st, { ...REST, a, duration: 2.2, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { if (!live) { run?.kill(); run = null; } } });
    },
  };
}
