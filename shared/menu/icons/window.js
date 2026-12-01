// Menu icon: window. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs>
                  <linearGradient id="window-bz" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="oklch(0.93 0.01 80)"/><stop offset="1" stop-color="oklch(0.66 0.014 75)"/></linearGradient>
                  <linearGradient id="window-rc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.42 0.012 75)"/><stop offset="1" stop-color="oklch(0.74 0.014 80)"/></linearGradient>
                  <linearGradient id="window-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.24 0.08 285)"/><stop offset="0.55" stop-color="oklch(0.5 0.15 340)"/><stop offset="0.82" stop-color="oklch(0.83 0.13 70)"/></linearGradient>
                  <radialGradient id="window-sun"><stop offset="0" stop-color="oklch(0.99 0.04 95)"/><stop offset="0.3" stop-color="oklch(0.92 0.11 80)" stop-opacity="0.7"/><stop offset="1" stop-color="oklch(0.8 0.14 60)" stop-opacity="0"/></radialGradient>
                  <linearGradient id="window-wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.9 0.025 75)"/><stop offset="1" stop-color="oklch(0.5 0.014 270)"/></linearGradient>
                  <clipPath id="window-g"><rect x="37" y="23" width="50" height="78" rx="23"/></clipPath>
                  <filter id="window-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="oklch(0.05 0.01 260)" flood-opacity="0.55"/></filter>
                </defs>
                <g filter="url(#window-sh)">
                  <rect x="28" y="12" width="68" height="100" rx="32" fill="url(#window-bz)"/>
                  <rect x="33" y="18" width="58" height="88" rx="27.5" fill="url(#window-rc)"/>
                  <rect x="37" y="23" width="50" height="78" rx="23" fill="oklch(0.14 0.02 280)"/>
                  <g clip-path="url(#window-g)">
                    <g id="window-view">
                      <rect x="18" y="10" width="94" height="72" fill="url(#window-sky)"/>
                      <circle cx="72" cy="63" r="12" fill="url(#window-sun)"/>
                      <circle cx="72" cy="63" r="2.4" fill="oklch(0.99 0.03 95)"/>
                      <path d="M18 68C34 64 46 67 58 65C72 63 88 66 112 64V112H18Z" fill="oklch(0.36 0.08 320)"/>
                      <path d="M18 68C34 64 46 67 58 65C72 63 88 66 112 64" fill="none" stroke="oklch(0.82 0.1 55)" stroke-width="0.8"/>
                      <path d="M18 80C40 78 70 81 112 79V112H18Z" fill="oklch(0.22 0.05 290)"/>
                    </g>
                    <g id="window-wing">
                      <path d="M104 74L57 61.5Q51.5 60 50 54.5L52 46.5H55.2L54.6 56.5Q55.5 63.5 61.5 65.5L104 97Z" fill="url(#window-wg)"/>
                      <path d="M57 61.5Q51.5 60 50 54.5L52 46.5H55.2L54.6 56.5Q55.5 63.5 61.5 65.5Z" fill="oklch(0.56 0.014 270)"/>
                      <path d="M104 91.5L63.5 66.5L61.5 65.5L104 97Z" fill="oklch(0.42 0.014 270)"/>
                      <path d="M104 74L57 61.5Q51.5 60 50 54.5L52 46.5" fill="none" stroke="oklch(0.97 0.04 75)" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
                      <circle cx="53.6" cy="47.6" r="1.6" fill="oklch(0.68 0.24 25)"/>
                      <circle id="window-strobe" cx="53.6" cy="47.6" r="5.5" fill="oklch(0.99 0.01 250)" opacity="0"/>
                    </g>
                    <rect id="window-shade" x="36" y="22" width="52" height="10" fill="oklch(0.87 0.01 80)"/>
                    <rect id="window-lip" x="36" y="29" width="52" height="3.2" fill="oklch(0.64 0.014 78)"/>
                  </g>
                  <path d="M42 34C44 28 49 25.5 55 25" fill="none" stroke="oklch(1 0 0)" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'window');
  // Window seat: a moulded cabin window with its shade.
  {
    // Left and right lean the head: the view shifts, and the wing, nearer, shifts more.
    // Up and down pull the shade; a quick move is turbulence that flexes the wing.
    // While the pointer stays, the wingtip strobe double-flashes.
    const winControl = (q, gsap) => {
      const view = q('view'), wing = q('wing'), sun = q('sun'), strobe = q('strobe'), shade = q('shade'), lip = q('lip');
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const REST = 10, sh = { h: REST };
      const drawShade = () => { shade.setAttribute('height', sh.h.toFixed(2)); lip.setAttribute('y', (22 + sh.h - 3.2).toFixed(2)); };
      let last = null, flash = null, demo = null;
      const aim = p => {
        const dx = clamp((p[0] - 62) / 40, -1, 1);
        gsap.to(view, { x: -dx * 4, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(wing, { x: -dx * 10, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(sun, { attr: { r: 12 + 6 * Math.max(0, 1 - Math.abs(dx - 0.35) * 1.6) }, duration: 0.5, overwrite: 'auto' });
        gsap.to(sh, { h: clamp(p[1] - 24, 4, 66), duration: 0.35, ease: 'power2.out', overwrite: 'auto', onUpdate: drawShade });
        if (last) {
          const kick = clamp((p[1] - last[1]) * 0.45, -6, 6);
          if (Math.abs(kick) > 0.7) gsap.fromTo(wing, { rotation: kick, svgOrigin: '104 92' }, { rotation: 0, svgOrigin: '104 92', duration: 1.1, ease: 'elastic.out(1, 0.35)' });
        }
        last = p;
      };
      return {
        enter(p) {
          if (!flash) flash = gsap.timeline({ repeat: -1, repeatDelay: 0.9 })
            .to(strobe, { opacity: 1, duration: 0.03 }).to(strobe, { opacity: 0, duration: 0.1 })
            .to(strobe, { opacity: 1, duration: 0.03 }, '+=0.08').to(strobe, { opacity: 0, duration: 0.12 });
          if (p) { aim(p); return; }
          // With no pointer, the head sways and the shade bobs.
          const d = { t: 0 };
          demo = gsap.to(d, { t: 1, duration: 5, repeat: -1, ease: 'none', onUpdate: () => aim([62 + 34 * Math.sin(d.t * Math.PI * 2), 46 + 14 * Math.sin(d.t * Math.PI * 4)]) });
        },
        move(p) { if (p && !demo) aim(p); },
        leave() {
          last = null; flash?.kill(); flash = null; demo?.kill(); demo = null;
          gsap.to(strobe, { opacity: 0, duration: 0.2, overwrite: 'auto' });
          gsap.to([view, wing], { x: 0, rotation: 0, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
          gsap.to(sun, { attr: { r: 12 }, duration: 0.6, overwrite: 'auto' });
          gsap.to(sh, { h: REST, duration: 0.9, ease: 'elastic.out(1, 0.5)', overwrite: 'auto', onUpdate: drawShade });
        },
      };
    };
    const c = winControl(k => $(`window-${k}`), gsap);
    toys.window = { ...c, play() { c.enter(null); return { kill() {} }; }, rest() { c.leave(); } };
  }
  return toys["window"];
}
