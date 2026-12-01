// Menu icon: oilslick. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"27 9 74 110"};

export const markup = `
                <defs>
                  <linearGradient id="oilslick2-body" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="oklch(0.34 0.06 290)"/><stop offset="0.6" stop-color="oklch(0.18 0.035 270)"/><stop offset="1" stop-color="oklch(0.12 0.02 255)"/></linearGradient>
                  <linearGradient id="oilslick2-sheen" gradientUnits="userSpaceOnUse" x1="35.4" y1="36.0" x2="92.6" y2="108.0"><stop offset="0.000" stop-color="oklch(0.820 0.140 85.0)"/><stop offset="0.167" stop-color="oklch(0.685 0.185 6.3)"/><stop offset="0.333" stop-color="oklch(0.590 0.185 304.0)"/><stop offset="0.500" stop-color="oklch(0.598 0.158 251.0)"/><stop offset="0.667" stop-color="oklch(0.770 0.120 200.0)"/><stop offset="0.833" stop-color="oklch(0.823 0.150 146.0)"/><stop offset="1.000" stop-color="oklch(0.830 0.150 106.5)"/></linearGradient>
                  <radialGradient id="oilslick2-halo" cx="0.5" cy="0.62" r="0.5"><stop offset="0" stop-color="oklch(0.6 0.2 320)" stop-opacity="0.32"/><stop offset="0.6" stop-color="oklch(0.6 0.16 220)" stop-opacity="0.12"/><stop offset="1" stop-color="oklch(0.6 0.16 220)" stop-opacity="0"/></radialGradient>
                  <radialGradient id="oilslick2-fade" gradientUnits="userSpaceOnUse" cx="54" cy="66" r="52"><stop offset="0" stop-color="#fff"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
                  <mask id="oilslick2-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect width="128" height="128" fill="url(#oilslick2-fade)"/></mask>
                </defs>
                <!-- A soft halo lifts the dark drop off the ground. -->
                <ellipse cx="64" cy="80" rx="58" ry="52" fill="url(#oilslick2-halo)"/>
                <!-- One drop of oil: a dark body, an iridescent sheen, the shared light and rim. -->
                <g class="oil2-drop">
                  <path d="M64 9C70 31 101 52 101 82C101 103 84 119 64 119C44 119 27 103 27 82C27 52 58 31 64 9Z" fill="url(#oilslick2-body)"/>
                  <path d="M64 9C70 31 101 52 101 82C101 103 84 119 64 119C44 119 27 103 27 82C27 52 58 31 64 9Z" fill="url(#oilslick2-sheen)" mask="url(#oilslick2-mask)" opacity="0.78"/>
                  <path d="M64 9C70 31 101 52 101 82C101 103 84 119 64 119C44 119 27 103 27 82C27 52 58 31 64 9Z" fill="url(#lit)"/>
                  <ellipse class="oil2-glint" cx="46" cy="60" rx="4.6" ry="8" fill="#fff" fill-opacity="0.85"/>
                  <path d="M64 9C70 31 101 52 101 82C101 103 84 119 64 119C44 119 27 103 27 82C27 52 58 31 64 9Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, $, $1, toys } = context(svg, 'oilslick');
  // Oil slick: one dark drop of oil under a soft iridescent sheen.
  // The pointer is the light: the sheen turns and its hues shift.
  // The glint leans toward the light; leave lets all settle.
  {
    const sheen = $('oilslick2-sheen');
    const stops = [...sheen.querySelectorAll('stop')];
    const glint = $1('#oilslick .oil2-glint');
    const fade = $('oilslick2-fade');
    const drop = $1('#oilslick .oil2-drop');
    const f = n => n.toFixed(1);
    // Thin-film hues in order: gold, magenta, blue, cyan, lime.
    const PAL = [[0.82, 0.14, 85], [0.64, 0.2, 340], [0.54, 0.17, 268], [0.77, 0.12, 200], [0.84, 0.16, 128]];
    const N = PAL.length;
    // A hue between two film colours takes the short way round.
    const mix = t => {
      const u = ((t % N) + N) % N, i = Math.floor(u), k = u - i, a = PAL[i], b = PAL[(i + 1) % N];
      let dh = b[2] - a[2]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
      return `oklch(${(a[0] + (b[0] - a[0]) * k).toFixed(3)} ${(a[1] + (b[1] - a[1]) * k).toFixed(3)} ${(a[2] + dh * k).toFixed(1)})`;
    };
    const REST = { ang: 0.9, ph: 0, gx: 46, gy: 60, fx: 54, fy: 66 };
    const st = { ...REST };
    const draw = () => {
      // The sheen runs across the drop at the light's angle.
      const c = Math.cos(st.ang) * 46, s = Math.sin(st.ang) * 46;
      sheen.setAttribute('x1', f(64 - c)); sheen.setAttribute('y1', f(72 - s));
      sheen.setAttribute('x2', f(64 + c)); sheen.setAttribute('y2', f(72 + s));
      stops.forEach((e, i) => e.setAttribute('stop-color', mix(i * 0.75 + st.ph)));
      fade.setAttribute('cx', f(st.fx)); fade.setAttribute('cy', f(st.fy));
      glint.setAttribute('cx', f(st.gx)); glint.setAttribute('cy', f(st.gy));
    };
    draw();
    // An angle turns the short way from the current one.
    const near = a => a + Math.PI * 2 * Math.round((st.ang - a) / (Math.PI * 2));
    // The light sets the sheen's angle, its patch and the glint.
    const aim = ([x, y]) => {
      const dx = (x - 64) / 64, dy = (y - 80) / 64;
      return { ang: near(Math.atan2(y - 72, x - 64) + Math.PI / 2), gx: 49 + dx * 18, gy: 65 + dy * 18, fx: 58 + dx * 20, fy: 70 + dy * 18 };
    };
    let last = null, demo = null;
    const light = p => {
      // Light that moves shifts the hues along the film.
      if (last) st.ph += Math.hypot(p[0] - last[0], p[1] - last[1]) * 0.03;
      last = p;
      gsap.to(st, { ...aim(p), duration: 0.5, ease: 'power2.out', onUpdate: draw, overwrite: 'auto' });
    };
    // The drop wobbles once as the light finds it.
    const wobble = () => gsap.fromTo(drop, { scaleX: 1.06, scaleY: 0.94 },
      { scaleX: 1, scaleY: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)', transformOrigin: '50% 100%', overwrite: true });
    toys.oilslick = {
      enter(p) {
        last = null;
        wobble();
        if (p) { light(p); return; }
        // Keyboard focus has no pointer, so the light circles the drop.
        const o = { a: 0 };
        demo = gsap.to(o, { a: Math.PI * 2, duration: 3.6, ease: 'none', repeat: -1, onUpdate() {
          Object.assign(st, aim([64 + 40 * Math.cos(o.a), 76 + 34 * Math.sin(o.a)]));
          st.ph += 0.02; draw();
        } });
      },
      move(p) { if (p && !demo) light(p); },
      leave() {
        demo?.kill(); demo = null; last = null;
        gsap.killTweensOf(st);
        // The hues settle on a whole cycle, so rest looks as before.
        gsap.to(st, { ...REST, ang: near(REST.ang), ph: Math.round(st.ph / N) * N, duration: 1.1, ease: 'power3.out', onUpdate: draw,
          onComplete() { st.ph = 0; st.ang = REST.ang; draw(); } });
      },
      // Paths with no pointer run the circling light; rest lets go.
      play() { toys.oilslick.enter(null); return { kill() {} }; },
      rest() { toys.oilslick.leave(); },
    };
  }
  return toys["oilslick"];
}
