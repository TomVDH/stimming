// Menu icon: tvtree. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <defs>
                <linearGradient id="tvt-bark" gradientUnits="userSpaceOnUse" x1="0" y1="124" x2="0" y2="8"><stop offset="0" stop-color="oklch(0.42 0.15 322)"/><stop offset="1" stop-color="oklch(0.72 0.2 348)"/></linearGradient>
                <linearGradient id="tvt-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.86 0.14 72)"/><stop offset="1" stop-color="oklch(0.64 0.18 40)"/></linearGradient>
                <linearGradient id="tvt-glare" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
              </defs>
              <!-- One tapered trunk; three limbs of the same arc end in the same hook. -->
              <path d="M47 122C56 119 58.5 110 58.5 98L60.25 30H67.75L69.5 98C69.5 110 72 119 81 122Z" fill="url(#tvt-bark)"/>
              <g fill="none" stroke="url(#tvt-bark)" stroke-width="7.5" stroke-linecap="round">
                <path d="M64 100A24 24 0 0 1 40 76A11 11 0 0 0 18 76V79"/>
                <path d="M64 84A24 24 0 0 0 88 60A11 11 0 0 1 110 60V63"/>
                <path d="M64 32V26A11 11 0 0 0 42 26V29"/>
              </g>
              <g id="tvt-sets">
                <g class="tvt-set" data-hang="18 79">
                  <path d="M18 79V85" stroke="oklch(0.9 0.02 300)" stroke-width="1.8"/>
                  <rect x="3" y="85" width="30" height="23" rx="6" fill="url(#tvt-case)"/>
                  <rect x="3" y="85" width="30" height="23" rx="6" fill="url(#lit)"/>
                  <rect class="tvt-scr" x="6.5" y="88.5" width="20.5" height="16" rx="3.2" style="fill: oklch(0.86 0.15 200)"/>
                  <rect x="6.5" y="88.5" width="20.5" height="7" rx="3.2" fill="url(#tvt-glare)"/>
                  <circle cx="29" cy="92.6" r="1.8" fill="oklch(0.34 0.09 38)"/><circle cx="29" cy="100.4" r="1.8" fill="oklch(0.34 0.09 38)"/>
                  <rect x="3" y="85" width="30" height="23" rx="6" fill="none" stroke="url(#rim)" stroke-width="1.5"/>
                </g>
                <g class="tvt-set" data-hang="110 63">
                  <path d="M110 63V69" stroke="oklch(0.9 0.02 300)" stroke-width="1.8"/>
                  <rect x="95" y="69" width="30" height="23" rx="6" fill="url(#tvt-case)"/>
                  <rect x="95" y="69" width="30" height="23" rx="6" fill="url(#lit)"/>
                  <rect class="tvt-scr" x="98.5" y="72.5" width="20.5" height="16" rx="3.2" style="fill: oklch(0.76 0.2 350)"/>
                  <rect x="98.5" y="72.5" width="20.5" height="7" rx="3.2" fill="url(#tvt-glare)"/>
                  <circle cx="121" cy="76.6" r="1.8" fill="oklch(0.34 0.09 38)"/><circle cx="121" cy="84.4" r="1.8" fill="oklch(0.34 0.09 38)"/>
                  <rect x="95" y="69" width="30" height="23" rx="6" fill="none" stroke="url(#rim)" stroke-width="1.5"/>
                </g>
                <g class="tvt-set" data-hang="42 29">
                  <path d="M42 29V35" stroke="oklch(0.9 0.02 300)" stroke-width="1.8"/>
                  <rect x="27" y="35" width="30" height="23" rx="6" fill="url(#tvt-case)"/>
                  <rect x="27" y="35" width="30" height="23" rx="6" fill="url(#lit)"/>
                  <rect class="tvt-scr" x="30.5" y="38.5" width="20.5" height="16" rx="3.2" style="fill: oklch(0.87 0.15 78)"/>
                  <rect x="30.5" y="38.5" width="20.5" height="7" rx="3.2" fill="url(#tvt-glare)"/>
                  <circle cx="53" cy="42.6" r="1.8" fill="oklch(0.34 0.09 38)"/><circle cx="53" cy="50.4" r="1.8" fill="oklch(0.34 0.09 38)"/>
                  <rect x="27" y="35" width="30" height="23" rx="6" fill="none" stroke="url(#rim)" stroke-width="1.5"/>
                </g>
              </g>
            `;

export function draw(svg) {
  const { gsap, $$, toys } = context(svg, 'tvtree');
  // TV tree: a brushed set swings on its thread; hover changes the channels.
  {
    const CH = ['oklch(0.86 0.15 200)', 'oklch(0.76 0.2 350)', 'oklch(0.87 0.15 78)', 'oklch(0.72 0.19 295)', 'oklch(0.9 0.17 128)'];
    const sets = [...$$('#tvt-sets .tvt-set')].map((g, i) => {
      const scr = g.querySelector('.tvt-scr'), b = scr.getBBox();
      return { g, scr, home: i, ch: i, c: [b.x + b.width / 2, b.y + b.height / 2], r: Math.max(b.width, b.height) / 2 + 6, at: 0 };
    });
    // A quick white flick, then the new channel.
    const tune = (s, ch) => {
      s.ch = ch;
      s.tl?.kill();
      s.tl = gsap.timeline().set(s.scr, { fill: 'oklch(0.97 0.01 250)' }).set(s.scr, { fill: CH[ch] }, 0.07);
    };
    const swing = (s, a) => {
      gsap.killTweensOf(s.g);
      gsap.timeline()
        .to(s.g, { rotation: a, svgOrigin: s.g.dataset.hang, duration: 0.18, ease: 'power2.out' })
        .to(s.g, { rotation: 0, svgOrigin: s.g.dataset.hang, duration: 1.6, ease: 'elastic.out(1, 0.25)' });
    };
    let last = null;
    toys.tvtree = {
      enter(p) {
        last = p;
        sets.forEach((s, i) => gsap.delayedCall(i * 0.08, () => tune(s, (s.ch + 1) % CH.length)));
        if (!p) sets.forEach((s, i) => swing(s, i % 2 ? 12 : -12));
      },
      // A fast brush across a set swings it and flips its channel.
      move(p) {
        if (!p) return;
        const vx = last ? p[0] - last[0] : 0, now = performance.now();
        last = p;
        if (Math.abs(vx) < 0.4) return;
        sets.forEach(s => {
          if (Math.hypot(p[0] - s.c[0], p[1] - s.c[1]) > s.r) return;
          swing(s, Math.max(-16, Math.min(16, vx * 3)));
          if (now - s.at > 350) { s.at = now; tune(s, (s.ch + 1) % CH.length); }
        });
      },
      leave() { last = null; sets.forEach(s => tune(s, s.home)); },
    };
  }
  return toys["tvtree"];
}
