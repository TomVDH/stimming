// Icon candidate: Star Chart, Earendel. A far galaxy bent into a long red arc; one tiny star rides it.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 10 108 108' };

// RE: the Einstein radius, where the arc forms round the lens.
const C = [64, 64], RE = 40;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
// An arc of the lensed galaxy: centred on angle a, span s, half width w, at radius r.
const arc = (a, s, w, r = RE) => {
  const out = [], back = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32, g = (a - s / 2 + s * t) * DEG, k = w * Math.sin(Math.PI * t) ** 0.6;
    out.push(`${f(C[0] + (r + k) * Math.cos(g))} ${f(C[1] + (r + k) * Math.sin(g))}`);
    back.unshift(`${f(C[0] + (r - k * 0.8) * Math.cos(g))} ${f(C[1] + (r - k * 0.8) * Math.sin(g))}`);
  }
  return `M${out.join('L')}L${back.join('L')}Z`;
};

export const markup = `<defs>
  <linearGradient id="sca-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.55"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="sca-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.24"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-arc" gradientUnits="userSpaceOnUse" cx="${C[0]}" cy="${C[1]}" r="${RE + 12}"><stop offset="0.6" style="stop-color: oklch(0.5 0.16 28)"/><stop offset="0.76" style="stop-color: oklch(0.72 0.17 42)"/><stop offset="0.84" style="stop-color: oklch(0.6 0.19 32)"/><stop offset="1" style="stop-color: oklch(0.36 0.13 25)"/></radialGradient>
  <radialGradient id="sca-lens"><stop offset="0" style="stop-color: oklch(0.98 0.04 90)"/><stop offset="0.2" style="stop-color: oklch(0.88 0.08 82); stop-opacity: 0.85"/><stop offset="0.55" style="stop-color: oklch(0.6 0.08 70); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.4 0.05 60); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-knot"><stop offset="0" style="stop-color: oklch(0.95 0.08 70); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.8 0.14 45); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-star"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.04 230); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.8 0.08 240); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-core"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.95 0.05 90); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sca-haze"><stop offset="0" style="stop-color: oklch(0.4 0.06 60); stop-opacity: 0.35"/><stop offset="0.6" style="stop-color: oklch(0.25 0.04 40); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.18 0.02 270); stop-opacity: 0"/></radialGradient>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#sca-haze)"/>
<ellipse class="lens" cx="${C[0]}" cy="${C[1]}" rx="30" ry="22" fill="url(#sca-lens)" transform="rotate(-24 ${C[0]} ${C[1]})"/>
<ellipse cx="${C[0]}" cy="${C[1]}" rx="9" ry="6.5" fill="url(#sca-core)" transform="rotate(-24 ${C[0]} ${C[1]})"/>
<!-- The full Einstein ring, only a faint wash. -->
<circle class="ering" cx="${C[0]}" cy="${C[1]}" r="${RE}" fill="none" stroke="oklch(0.8 0.12 45)" stroke-width="6" opacity="0.05"/>
<path class="ghost" fill="url(#sca-arc)" opacity="0.4"/>
<g class="main">
  <path class="veil" fill="url(#sca-arc)" opacity="0.3"/>
  <path class="band" fill="url(#sca-arc)"/>
  <g class="knots">${Array.from({ length: 5 }, () => '<ellipse class="knot" rx="4" ry="2.2" fill="url(#sca-knot)"/>').join('')}</g>
  <path class="band" fill="url(#sca-lit)"/>
  <path class="band" fill="none" stroke="url(#sca-rim)" stroke-width="2" stroke-linejoin="round" opacity="0.6"/>
</g>
<g class="pip">
  <circle class="glow" r="8" fill="url(#sca-star)"/>
  <circle r="1.8" fill="#fff"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bands = [...svg.querySelectorAll('.band')], ghost = svg.querySelector('.ghost'), veil = svg.querySelector('.veil');
  const knots = [...svg.querySelectorAll('.knot')], ering = svg.querySelector('.ering');
  const pip = svg.querySelector('.pip'), glow = svg.querySelector('.glow'), lens = svg.querySelector('.lens');
  // a: the arc's centre angle. s: its span; near alignment it wraps into a ring. mag: the star's magnification.
  // drift and tw belong to the loop while the pointer stays.
  const REST = { a: -55, s: 150, mag: 0 };
  const st = { ...REST, drift: 0, tw: 0 };
  const paint = () => {
    const w = 4.6 + 1.4 * (st.s - 90) / 170;
    const d = arc(st.a, st.s, w);
    bands.forEach(p => p.setAttribute('d', d));
    ering.setAttribute('opacity', f(0.05 + 0.04 * st.mag));
    veil.setAttribute('d', arc(st.a, st.s * 1.06, w * 2.6));
    // Star-forming knots stud the arc, stretched along it.
    knots.forEach((k, i) => {
      const g = st.a + st.s * (-0.36 + 0.18 * i + 0.04 * Math.sin(i * 2.3 + st.drift * 2 * Math.PI * st.mag)), r = g * DEG;
      k.setAttribute('transform', `translate(${f(C[0] + RE * Math.cos(r))} ${f(C[1] + RE * Math.sin(r))}) rotate(${f(g + 90)})`);
    });
    // The counter-image is small and faint, across the lens.
    ghost.setAttribute('d', arc(st.a + 180, Math.max(18, 70 - st.s * 0.25), 4, RE * 0.62));
    ghost.setAttribute('opacity', f(0.25 + 0.25 * (st.s - 90) / 170));
    // The star sits a little off the arc's middle, on the lens's critical curve.
    const g = (st.a + st.s * 0.08) * DEG;
    pip.setAttribute('transform', `translate(${f(C[0] + RE * Math.cos(g))} ${f(C[1] + RE * Math.sin(g))})`);
    // The star twinkles as the lens's grain crosses it.
    glow.setAttribute('r', f(7 + 7 * st.mag + 3.5 * st.tw * st.mag));
    lens.setAttribute('opacity', f(0.85 + 0.15 * st.mag));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  const near = (t, from) => {
    while (t - from > 180) t -= 360;
    while (t - from < -180) t += 360;
    return t;
  };
  // The pointer is the far galaxy behind the lens: the arc forms on its side, longer as it nears alignment.
  const aim = p => {
    if (!p) return;
    const dx = p[0] - C[0], dy = p[1] - C[1], r = Math.hypot(dx, dy);
    const to = { s: clamp(260 - r * 2.6, 90, 260) };
    if (r > 6) to.a = near(Math.atan2(dy, dx) / DEG, st.a);
    tw(to, 2.2, 'power2.inOut');
  };
  let run = null, live = false;
  return {
    enter(p) {
      live = true;
      tw({ mag: 1 }, 1.8, 'power1.inOut');
      aim(p);
      // While the pointer stays, the knots shimmer along the arc and the star twinkles.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .fromTo(st, { drift: 0 }, { drift: 1, duration: 10, ease: 'none' }, 0)
        .to(st, { tw: 1, duration: 1.25, ease: 'sine.inOut', yoyo: true, repeat: 7 }, 0);
    },
    move: aim,
    leave() {
      live = false;
      // The loop fades with the magnification, then stops.
      gsap.to(st, { ...REST, a: near(REST.a, st.a), duration: 2.4, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { if (!live) { run?.kill(); run = null; } } });
    },
  };
}
