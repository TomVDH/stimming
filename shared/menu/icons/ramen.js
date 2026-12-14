// Menu icon: ramen. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 3 115 110"};

// The bowl's outline: rim ellipse, then the belly down to the foot.
const BELLY = 'M10 54C11 84 33 104 64 104C95 104 117 84 118 54Z';
const RIM = 'M10 54a54 19 0 1 0 108 0a54 19 0 1 0 -108 0Z';
const HOLE = 'M17 55a47 15.5 0 1 0 94 0a47 15.5 0 1 0 -94 0Z';
const BROTH = 'M18 56.5a46 14.5 0 1 0 92 0a46 14.5 0 1 0 -92 0Z';

export const markup = `
                <defs>
                  <filter id="ramen-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter>
                  <!-- The glaze: deep space blue, a violet glow low on the belly. -->
                  <linearGradient id="ramen-glaze" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="oklch(0.34 0.12 280)"/>
                    <stop offset="0.6" stop-color="oklch(0.22 0.09 278)"/>
                    <stop offset="1" stop-color="oklch(0.36 0.16 305)"/>
                  </linearGradient>
                  <linearGradient id="ramen-lip" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="oklch(0.42 0.12 282)"/>
                    <stop offset="0.7" stop-color="oklch(0.78 0.08 290)"/>
                    <stop offset="1" stop-color="oklch(0.5 0.12 285)"/>
                  </linearGradient>
                  <radialGradient id="ramen-broth" cx="0.4" cy="0.32" r="0.8">
                    <stop offset="0" stop-color="oklch(0.88 0.1 82)"/>
                    <stop offset="0.6" stop-color="oklch(0.76 0.13 70)"/>
                    <stop offset="1" stop-color="oklch(0.6 0.13 55)"/>
                  </radialGradient>
                  <radialGradient id="ramen-planet" cx="0.36" cy="0.3" r="0.75">
                    <stop offset="0" stop-color="oklch(0.84 0.12 200)"/>
                    <stop offset="1" stop-color="oklch(0.5 0.15 245)"/>
                  </radialGradient>
                  <linearGradient id="ramen-stick" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="oklch(0.66 0.19 28)"/>
                    <stop offset="1" stop-color="oklch(0.42 0.16 25)"/>
                  </linearGradient>
                  <linearGradient id="ramen-nori" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="oklch(0.38 0.06 160)"/>
                    <stop offset="1" stop-color="oklch(0.2 0.04 170)"/>
                  </linearGradient>
                  <clipPath id="ramen-belly"><path d="${BELLY}"/></clipPath>
                  <clipPath id="ramen-clip"><path d="${HOLE}"/></clipPath>
                </defs>
                <!-- A soft violet halo lies under the bowl. -->
                <ellipse cx="64" cy="108" rx="42" ry="7" fill="oklch(0.6 0.2 300)" opacity="0.35" filter="url(#ramen-soft)"/>
                <!-- The foot ring. -->
                <path d="M44 100L47 112H81L84 100Z" fill="oklch(0.2 0.08 280)"/>
                <path d="M44 100L47 112H81L84 100Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
                <!-- The belly: space glaze, an orbit band with three planets, shared light, rim. -->
                <path d="${BELLY}" fill="url(#ramen-glaze)"/>
                <g clip-path="url(#ramen-belly)">
                  <ellipse cx="64" cy="58" rx="57" ry="33" fill="none" stroke="oklch(0.72 0.16 300)" stroke-width="5" opacity="0.85"/>
                  <circle cx="27" cy="76" r="4.5" fill="oklch(0.86 0.13 85)"/>
                  <circle cx="64" cy="91" r="5.5" fill="oklch(0.78 0.12 200)"/>
                  <circle cx="101" cy="76" r="4" fill="oklch(0.74 0.17 30)"/>
                </g>
                <path d="${BELLY}" fill="url(#lit)" opacity="0.55"/>
                <path d="${BELLY}" fill="none" stroke="url(#rim)" stroke-width="2"/>
                <!-- The lip: one ring, shared light, rim. -->
                <path d="${RIM}${HOLE}" fill="url(#ramen-lip)" fill-rule="evenodd"/>
                <path d="${RIM}${HOLE}" fill="url(#lit)" fill-rule="evenodd" opacity="0.6"/>
                <path d="${RIM}" fill="none" stroke="url(#rim)" stroke-width="2"/>
                <path d="${HOLE}" fill="oklch(0.16 0.06 280)"/>
                <!-- The broth and what floats in it. -->
                <g clip-path="url(#ramen-clip)">
                  <path d="${BROTH}" fill="url(#ramen-broth)"/>
                  <g class="ramen-noodles" fill="none" stroke="oklch(0.95 0.06 92)" stroke-width="3.4" stroke-linecap="round">
                    <path d="M26 58C32 54 36 62 42 58S52 54 58 58S68 62 74 58"/>
                    <path d="M30 64C36 60 40 68 46 64S56 60 62 64S72 68 78 64"/>
                    <path d="M40 69C46 65 50 73 56 69S66 65 72 69"/>
                  </g>
                  <path d="${BROTH}" fill="url(#lit)" opacity="0.6"/>
                  <!-- Half an egg, yolk up. -->
                  <g class="ramen-egg">
                    <ellipse cx="88" cy="60" rx="11" ry="6.5" fill="oklch(0.97 0.02 90)"/>
                    <ellipse cx="89" cy="59.5" rx="5.6" ry="3.4" fill="oklch(0.78 0.17 62)"/>
                    <ellipse cx="88" cy="60" rx="11" ry="6.5" fill="url(#lit)" opacity="0.7"/>
                  </g>
                </g>
                <!-- A nori sheet stands up at the back. -->
                <path d="M23 30L41 25L45 52L28 55Z" fill="url(#ramen-nori)"/>
                <path d="M23 30L41 25L45 52L28 55Z" fill="url(#lit)" opacity="0.5"/>
                <path d="M23 30L41 25L45 52L28 55Z" fill="none" stroke="url(#rim)" stroke-width="2" stroke-linejoin="round"/>
                <!-- A small ringed planet floats in the broth. -->
                <g class="ramen-planet" transform="translate(62 55)">
                  <g class="ramen-spin">
                    <path d="M-12 0a12 3.6 0 0 1 24 0" fill="none" stroke="oklch(0.84 0.12 70)" stroke-width="2.6"/>
                    <circle r="6.5" fill="url(#ramen-planet)"/>
                    <circle r="6.5" fill="url(#lit)" opacity="0.8"/>
                    <path d="M12 0a12 3.6 0 0 1 -24 0" fill="none" stroke="oklch(0.84 0.12 70)" stroke-width="2.6"/>
                  </g>
                </g>
                <!-- A lifted noodle hangs from the chopsticks on hover. -->
                <path class="ramen-lift" fill="none" stroke="oklch(0.95 0.06 92)" stroke-width="3.4" stroke-linecap="round" opacity="0"/>
                <!-- Two lacquered chopsticks; the pointer moves their tips. -->
                <g class="ramen-sticks">
                  <path class="ramen-s0" fill="url(#ramen-stick)"/>
                  <path class="ramen-s0l" fill="url(#lit)" opacity="0.55"/>
                  <path class="ramen-s0r" fill="none" stroke="url(#rim)" stroke-width="2"/>
                  <path class="ramen-s1" fill="url(#ramen-stick)"/>
                  <path class="ramen-s1l" fill="url(#lit)" opacity="0.55"/>
                  <path class="ramen-s1r" fill="none" stroke="url(#rim)" stroke-width="2"/>
                </g>
                <!-- Steam lifts off the broth on hover. -->
                <g class="ramen-steam" fill="oklch(0.96 0.01 280)" filter="url(#ramen-soft)">
                  <ellipse cx="50" cy="50" rx="7" ry="5" opacity="0"/>
                  <ellipse cx="74" cy="48" rx="8" ry="5.5" opacity="0"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, toys } = context(svg, 'ramen');
  // Intergalactic Ramen: a space-glazed bowl, broth, noodles, egg, nori and a ringed planet.
  // The pointer moves the chopstick tips over the broth; hover lifts a noodle and steam rises.
  {
    const q = s => svg.querySelector(s), qa = s => [...svg.querySelectorAll(s)];
    const lift = q('.ramen-lift'), planet = q('.ramen-planet'), spin = q('.ramen-spin'), puffs = qa('.ramen-steam ellipse');
    const sticks = [0, 1].map(i => ['', 'l', 'r'].map(c => q(`.ramen-s${i}${c}`)));
    // The broth's centre and radii, the tips' rest point, and the sticks' lean.
    const C = [64, 56.5], RX = 46, RY = 14.5, REST = [76, 50], LEAN = [42, -44];
    const n2 = v => +v.toFixed(2);
    // A capsule from a to b, w1 wide at a and w2 at b.
    const rod = (a, b, w1, w2) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const p = (o, s, w) => [o[0] + nx * w * s, o[1] + ny * w * s];
      const [a1, a2, b1, b2] = [p(a, 1, w1 / 2), p(a, -1, w1 / 2), p(b, 1, w2 / 2), p(b, -1, w2 / 2)];
      return `M${n2(a1[0])} ${n2(a1[1])}L${n2(b1[0])} ${n2(b1[1])}A${n2(w2 / 2)} ${n2(w2 / 2)} 0 0 0 ${n2(b2[0])} ${n2(b2[1])}L${n2(a2[0])} ${n2(a2[1])}A${n2(w1 / 2)} ${n2(w1 / 2)} 0 0 0 ${n2(a1[0])} ${n2(a1[1])}Z`;
    };
    // x, y: the tips; tx, ty: where they head. up: the noodle's lift, 0 to 1. a: the planet's turn.
    const st = { x: REST[0], y: REST[1], tx: REST[0], ty: REST[1], up: 0, a: 0, bob: 0 };
    const draw = () => {
      const tipY = st.y - st.up * 18;
      sticks.forEach((parts, i) => {
        const tip = [st.x + i * 5, tipY + i * 2.5], top = [tip[0] + LEAN[0] - i * 3, tip[1] + LEAN[1] + i * 4];
        const d = rod(tip, top, 3.6, 6);
        parts.forEach(e => e.setAttribute('d', d));
      });
      // The noodle runs from the broth up to the tips and sways.
      const bx = st.x - 6, by = C[1] + 6, tx = st.x + 2, ty = tipY + 1.5, sw = Math.sin(st.bob * 1.3) * 3;
      lift.setAttribute('d', `M${n2(bx)} ${n2(by)}C${n2(bx - 6 + sw)} ${n2(by - 8)} ${n2(tx + 5 - sw)} ${n2(ty + 8)} ${n2(tx)} ${n2(ty)}`);
      lift.setAttribute('opacity', n2(Math.min(1, st.up * 3)));
      planet.setAttribute('transform', `translate(${n2(50 + 3 * Math.cos(st.a * 0.02))} ${n2(57 + Math.sin(st.bob) * 0.8)})`);
      spin.setAttribute('transform', `rotate(${n2(-12 + 6 * Math.sin(st.a * 0.03))})`);
    };
    draw();
    let on = false, tl = null;
    const tick = (t, dt) => {
      const s = Math.min(dt, 50) / 1000;
      const k = 1 - Math.exp(-s / 0.12);
      st.x += (st.tx - st.x) * k; st.y += (st.ty - st.y) * k;
      st.bob += s * 4; st.a += s * 60;
      draw();
      if (!on && st.up < 0.01 && Math.hypot(st.tx - st.x, st.ty - st.y) < 0.05) gsap.ticker.remove(tick);
    };
    const ctl = {
      enter() {
        on = true;
        gsap.ticker.remove(tick); gsap.ticker.add(tick);
        tl?.kill();
        tl = gsap.timeline()
          .to(st, { up: 1, duration: 0.7, ease: 'power2.out' }, 0.1)
          .fromTo(puffs, { y: 0, opacity: 0 }, { keyframes: { y: [0, -8, -20], opacity: [0, 0.4, 0] }, duration: 1.6, ease: 'none', stagger: { each: 0.5, repeat: -1 } }, 0.2);
      },
      // The tips stay over the broth.
      move(p) {
        if (!on) return;
        let dx = (p[0] - C[0]) / RX, dy = (p[1] - C[1]) / RY;
        const r = Math.hypot(dx, dy);
        if (r > 0.7) { dx *= 0.7 / r; dy *= 0.7 / r; }
        st.tx = C[0] + dx * RX; st.ty = C[1] + dy * RY - 4;
      },
      leave() {
        on = false; st.tx = REST[0]; st.ty = REST[1];
        tl?.kill(); tl = null;
        gsap.to(st, { up: 0, duration: 0.5, ease: 'power2.in', overwrite: true });
        gsap.to(puffs, { opacity: 0, duration: 0.4, overwrite: true });
        gsap.ticker.remove(tick); gsap.ticker.add(tick);
      },
    };
    // The main shelf passes the pointer in viewBox units; focus passes none.
    toys.ramen = {
      enter(p) { ctl.enter(); if (p) ctl.move(p); },
      move(p) { if (p) ctl.move(p); },
      leave() { ctl.leave(); },
      play() { ctl.enter(); return { kill() { ctl.leave(); } }; },
      rest() { ctl.leave(); },
    };
  }
  return toys.ramen;
}
