// Menu icon: cauldron. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 4 110 116"};

export const markup = `
                <defs>
                  <filter id="cauldron-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter>
                  <!-- The belly: black iron, warm where the glow under it reaches. -->
                  <linearGradient id="cauldron-iron" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="oklch(0.3 0.012 260)"/>
                    <stop offset="0.5" stop-color="oklch(0.18 0.01 260)"/>
                    <stop offset="0.8" stop-color="oklch(0.24 0.05 40)"/>
                    <stop offset="1" stop-color="oklch(0.56 0.17 45)"/>
                  </linearGradient>
                  <linearGradient id="cauldron-lip" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="oklch(0.34 0.01 260)"/>
                    <stop offset="0.45" stop-color="oklch(0.48 0.012 260)"/>
                    <stop offset="0.8" stop-color="oklch(0.8 0.01 250)"/>
                    <stop offset="1" stop-color="oklch(0.52 0.012 260)"/>
                  </linearGradient>
                  <radialGradient id="cauldron-warm">
                    <stop offset="0" stop-color="oklch(0.8 0.17 62)" stop-opacity="0.85"/>
                    <stop offset="0.55" stop-color="oklch(0.66 0.2 42)" stop-opacity="0.4"/>
                    <stop offset="1" stop-color="oklch(0.6 0.2 38)" stop-opacity="0"/>
                  </radialGradient>
                  <radialGradient id="cauldron-soup" cx="0.4" cy="0.32" r="0.78">
                    <stop offset="0" stop-color="oklch(0.87 0.11 84)"/>
                    <stop offset="0.55" stop-color="oklch(0.73 0.14 68)"/>
                    <stop offset="1" stop-color="oklch(0.56 0.13 55)"/>
                  </radialGradient>
                  <radialGradient id="cauldron-glow">
                    <stop offset="0" stop-color="oklch(0.74 0.19 52)" stop-opacity="0.62"/>
                    <stop offset="1" stop-color="oklch(0.74 0.19 52)" stop-opacity="0"/>
                  </radialGradient>
                  <linearGradient id="cauldron-wood" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="oklch(0.74 0.09 70)"/>
                    <stop offset="0.5" stop-color="oklch(0.6 0.09 62)"/>
                    <stop offset="1" stop-color="oklch(0.44 0.07 55)"/>
                  </linearGradient>
                  <linearGradient id="cauldron-carrot" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="oklch(0.8 0.16 62)"/>
                    <stop offset="1" stop-color="oklch(0.62 0.19 42)"/>
                  </linearGradient>
                  <radialGradient id="cauldron-tomato" cx="0.38" cy="0.32" r="0.7">
                    <stop offset="0" stop-color="oklch(0.72 0.2 30)"/>
                    <stop offset="1" stop-color="oklch(0.5 0.2 25)"/>
                  </radialGradient>
                  <clipPath id="cauldron-belly"><path d="M11 60C8 88 30 114 60 114C90 114 112 88 109 60Z"/></clipPath>
                  <clipPath id="cauldron-clip"><path d="M17 59a43 15.4 0 1 0 86 0a43 15.4 0 1 0 -86 0Z"/></clipPath>
                </defs>
                <!-- A warm glow lies under the pot. -->
                <ellipse class="cauldron-glow" cx="60" cy="117" rx="46" ry="9" fill="url(#cauldron-glow)"/>
                <!-- One round iron belly: gradient, warm light below, shared light, rim. -->
                <path d="M11 60C8 88 30 114 60 114C90 114 112 88 109 60Z" fill="url(#cauldron-iron)"/>
                <g clip-path="url(#cauldron-belly)"><ellipse cx="60" cy="116" rx="42" ry="18" fill="url(#cauldron-warm)"/></g>
                <path d="M11 60C8 88 30 114 60 114C90 114 112 88 109 60Z" fill="url(#lit)" opacity="0.55"/>
                <path d="M11 60C8 88 30 114 60 114C90 114 112 88 109 60Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
                <!-- The rolled lip: one ring, shared light, rim. -->
                <path d="M10 58a50 21 0 1 0 100 0a50 21 0 1 0 -100 0ZM17 59a43 15.4 0 1 0 86 0a43 15.4 0 1 0 -86 0Z" fill="url(#cauldron-lip)" fill-rule="evenodd"/>
                <path d="M10 58a50 21 0 1 0 100 0a50 21 0 1 0 -100 0ZM17 59a43 15.4 0 1 0 86 0a43 15.4 0 1 0 -86 0Z" fill="url(#lit)" fill-rule="evenodd" opacity="0.6"/>
                <path d="M10 58a50 21 0 1 0 100 0a50 21 0 1 0 -100 0Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
                <path d="M17 59a43 15.4 0 1 0 86 0a43 15.4 0 1 0 -86 0Z" fill="oklch(0.12 0.01 260)"/>
                <!-- The soup: caramel, marbled red and cream, a carrot afloat. -->
                <g clip-path="url(#cauldron-clip)">
                  <path d="M18 60.5a42 14.4 0 1 0 84 0a42 14.4 0 1 0 -84 0Z" fill="url(#cauldron-soup)"/>
                  <g transform="translate(60 60.5) scale(1.11 0.38)">
                    <g class="cauldron-swirl" fill="none" stroke-linecap="round">
                      <path d="M0 0C8-8 20-4 20 6C20 18 4 26-10 22C-28 16-30-6-18-20C-4-34 24-32 36-14" stroke="oklch(0.55 0.18 32)" stroke-width="4.7" opacity="0.72"/>
                      <path d="M0 0C-8 8-20 4-20-6C-20-18-4-26 10-22C28-16 30 6 18 20C4 34-24 32-36 14" stroke="oklch(0.94 0.06 88)" stroke-width="3.8" opacity="0.62"/>
                    </g>
                  </g>
                  <path d="M18 60.5a42 14.4 0 1 0 84 0a42 14.4 0 1 0 -84 0Z" fill="url(#lit)" opacity="0.7"/>
                  <ellipse class="cauldron-wake" cx="72" cy="61" rx="9" ry="3.4" fill="oklch(0.5 0.12 50)" opacity="0.45"/>
                  <ellipse class="cauldron-splash" rx="6" ry="2.4" fill="none" stroke="oklch(0.95 0.06 88)" stroke-width="2" opacity="0"/>
                  <g class="cauldron-carrot">
                    <g transform="scale(1.15)">
                      <path d="M-11-1C-16-6-20-6-21-3C-18-2-15-1-11-1ZM-11 1C-16 5-20 6-21 3C-18 2-15 1-11 1Z" fill="oklch(0.66 0.16 140)"/>
                      <path d="M-11-3C-6-5 6-3 14 0C6 3-6 5-11 3C-13 1.5-13-1.5-11-3Z" fill="url(#cauldron-carrot)"/>
                      <path d="M-11-3C-6-5 6-3 14 0C6 3-6 5-11 3C-13 1.5-13-1.5-11-3Z" fill="url(#lit)" opacity="0.6"/>
                    </g>
                  </g>
                </g>
                <!-- A tomato lobs in on hover. -->
                <g class="cauldron-tomato" opacity="0">
                  <g transform="scale(1.15)">
                    <circle r="6.5" fill="url(#cauldron-tomato)"/>
                    <circle r="6.5" fill="url(#lit)" opacity="0.7"/>
                    <path d="M0-6.5L-3-9L0-7.6L3-9.4Z" fill="oklch(0.66 0.16 140)"/>
                  </g>
                </g>
                <!-- The wooden ladle leans out over the back rim; the pointer swings its foot round the soup. -->
                <g class="cauldron-ladle">
                  <path class="cauldron-lh" fill="url(#cauldron-wood)"/>
                  <path class="cauldron-ll" fill="url(#lit)" opacity="0.55"/>
                  <path class="cauldron-lr" fill="none" stroke="url(#rim)" stroke-width="2"/>
                  <circle class="cauldron-lk" r="6.5" fill="url(#cauldron-wood)"/>
                </g>
                <!-- Steam lifts off the soup on hover. -->
                <g class="cauldron-steam" fill="oklch(0.96 0.01 80)" filter="url(#cauldron-soft)">
                  <ellipse cx="47.4" cy="56.5" rx="7" ry="5" opacity="0"/>
                  <ellipse cx="70.5" cy="54.5" rx="8" ry="5.5" opacity="0"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'cauldron');
  // Soup cauldron (icon spike cauldron-3, A): the pot and its wooden ladle.
  // The pointer swings the ladle's foot round the soup; circling stirs the swirl and the carrot rides it.
  // Hover lobs a tomato in with a splash, and steam lifts.
  {
    const svg = $('cauldron').querySelector('svg');
    const q = s => svg.querySelector(s), qa = s => [...svg.querySelectorAll(s)];
    const swirl = q('.cauldron-swirl'), carrot = q('.cauldron-carrot'), wake = q('.cauldron-wake'), splash = q('.cauldron-splash'), tom = q('.cauldron-tomato');
    const [lh, ll, lr, lk] = ['lh', 'll', 'lr', 'lk'].map(c => q(`.cauldron-${c}`)), puffs = qa('.cauldron-steam ellipse');
    // The soup's centre and radii, the ladle's resting foot, and its lean.
    const C = [60, 60.5], RX = 42, RY = 14.4, SQ = RY / RX, DEG = Math.PI / 180, FOOT = [72, 60], LEAN = [44, -54];
    const n2 = v => +v.toFixed(2);
    // A capsule from a to b, w1 wide at a and w2 at b.
    const rod = (a, b, w1, w2) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const p = (o, s, w) => [o[0] + nx * w * s, o[1] + ny * w * s];
      const [a1, a2, b1, b2] = [p(a, 1, w1 / 2), p(a, -1, w1 / 2), p(b, 1, w2 / 2), p(b, -1, w2 / 2)];
      return `M${n2(a1[0])} ${n2(a1[1])}L${n2(b1[0])} ${n2(b1[1])}A${n2(w2 / 2)} ${n2(w2 / 2)} 0 0 0 ${n2(b2[0])} ${n2(b2[1])}L${n2(a2[0])} ${n2(a2[1])}A${n2(w1 / 2)} ${n2(w1 / 2)} 0 0 0 ${n2(a1[0])} ${n2(a1[1])}Z`;
    };
    // a: the swirl's turn in degrees; w: its speed. fx, fy: the ladle's foot; tx, ty: where it heads.
    const st = { a: 0, w: 0, last: null, bob: 0, fx: FOOT[0], fy: FOOT[1], tx: FOOT[0], ty: FOOT[1] };
    const draw = () => {
      swirl.setAttribute('transform', `rotate(${n2(st.a)})`);
      const ang = st.a * 0.7 + 200, r = RX * 0.42;
      carrot.setAttribute('transform', `translate(${n2(C[0] + r * Math.cos(ang * DEG))} ${n2(C[1] + r * SQ * Math.sin(ang * DEG) + Math.sin(st.bob) * 0.6)}) rotate(${n2(-14 + 18 * Math.sin(ang * DEG))})`);
      // The handle leans out over the back right rim, away from the middle.
      const top = [st.fx + LEAN[0] + (st.fx - C[0]) / RX * 10, st.fy + LEAN[1]], d = rod([st.fx, st.fy], top, 9.5, 7.5);
      [lh, ll, lr].forEach(e => e.setAttribute('d', d));
      lk.setAttribute('cx', n2(top[0])); lk.setAttribute('cy', n2(top[1]));
      wake.setAttribute('cx', n2(st.fx)); wake.setAttribute('cy', n2(st.fy + 1));
    };
    draw();
    let on = false, fx = null;
    const tick = (t, dt) => {
      const s = Math.min(dt, 50) / 1000;
      // A stir coasts on, then the soup settles.
      st.w += -st.w * (1 - Math.exp(-s / 1.1));
      st.a += st.w * s;
      st.bob += s * 5;
      const k = 1 - Math.exp(-s / 0.12);
      st.fx += (st.tx - st.fx) * k; st.fy += (st.ty - st.fy) * k;
      draw();
      if (!on && Math.abs(st.w) < 0.5 && Math.hypot(st.tx - st.fx, st.ty - st.fy) < 0.05) gsap.ticker.remove(tick);
    };
    // A tomato lobs in from below the tile and lands with a splash, then rides low.
    const toss = () => {
      const land = [C[0] - RX * 0.2, C[1] + RY * 0.25], from = [land[0] - 34, land[1] + 60], H = 50;
      // One arc: a straight run across, a parabola up and down; the tomato turns about its own middle.
      const fly = { u: 0, v: 0 };
      const place = (u, sink) => {
        const x = from[0] + (land[0] - from[0]) * u, y = from[1] + (land[1] - from[1]) * u - H * 4 * u * (1 - u) + sink;
        tom.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-40 + 60 * u).toFixed(1)})`);
      };
      fx?.kill();
      place(0, 0);
      fx = gsap.timeline()
        .fromTo(tom, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'none' }, 0)
        .to(fly, { u: 1, duration: 0.6, ease: 'none', onUpdate: () => place(fly.u, 0) }, 0)
        .set(splash, { attr: { cx: land[0], cy: land[1] + 2 } }, 0.6)
        .fromTo(splash, { scale: 0.4, opacity: 1, transformOrigin: '50% 50%' }, { scale: 2.6, opacity: 0, duration: 0.5, ease: 'power2.out' }, 0.6)
        // It dips in, then rides back up a little.
        .to(fly, { v: 1, duration: 0.5, ease: 'none', onUpdate() { const p = this.progress(); place(1, 3 * Math.sin(Math.PI * p) * (1 - p * 0.5) + 1.5 * p); } }, 0.6)
        .fromTo(puffs, { y: 0, opacity: 0 }, { keyframes: { y: [0, -8, -20], opacity: [0, 0.4, 0] }, duration: 1.6, ease: 'none', stagger: { each: 0.5, repeat: -1 } }, 0.3);
    };
    const ctl = {
      enter() { on = true; st.last = null; gsap.ticker.remove(tick); gsap.ticker.add(tick); toss(); },
      // The foot stays inside the soup; circling it round the middle stirs.
      move(p) {
        if (!on) return;
        let dx = (p[0] - C[0]) / RX, dy = (p[1] - C[1]) / RY;
        const r = Math.hypot(dx, dy);
        if (r > 0.72) { dx *= 0.72 / r; dy *= 0.72 / r; }
        st.tx = C[0] + dx * RX; st.ty = C[1] + dy * RY;
        const a = Math.atan2(dy, dx) / DEG;
        if (st.last != null) { let d = a - st.last; d -= Math.round(d / 360) * 360; st.w = Math.max(-600, Math.min(600, st.w + d * 6)); }
        st.last = a;
      },
      leave() {
        on = false; st.last = null; st.tx = FOOT[0]; st.ty = FOOT[1];
        fx?.kill(); fx = null;
        gsap.to(tom, { opacity: 0, duration: 0.5, overwrite: true });
        gsap.to(puffs, { opacity: 0, duration: 0.4, overwrite: true });
        gsap.ticker.remove(tick);
        gsap.ticker.add(tick);
      },
    };
    // The main shelf passes the pointer in viewBox units; focus passes none.
    toys.cauldron = {
      enter(p) { ctl.enter(); if (p) ctl.move(p); },
      move(p) { if (p) ctl.move(p); },
      leave() { ctl.leave(); },
      play() { ctl.enter(); return { kill() { ctl.leave(); } }; },
      rest() { ctl.leave(); },
    };
  }
  return toys["cauldron"];
}
