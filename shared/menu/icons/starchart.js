// Menu icon: Star Chart. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 27 110 74"};

export const markup = `
              <!-- The black hole: a tilted disk with streaks, two jets and a shadow. -->
              <g class="gx-tilt" transform="rotate(-16 64 64)">
                <g clip-path="url(#c-gx-back)">
                  <path class="gx-disk" d="M9 64A55 13.2 0 1 0 119 64A55 13.2 0 1 0 9 64ZM43 64A21 5.04 0 1 0 85 64A21 5.04 0 1 0 43 64Z" fill="url(#g-gx-disk)" fill-rule="evenodd"/>
                  <g fill="none" stroke="oklch(0.99 0.02 90 / 0.55)" stroke-width="1.1" stroke-linecap="round">
                    <ellipse class="gx-sk" cx="64" cy="64" rx="28" ry="6.72" stroke-dasharray="5 9"/>
                    <ellipse class="gx-sk" cx="64" cy="64" rx="37" ry="8.88" stroke-dasharray="9 11"/>
                    <ellipse class="gx-sk" cx="64" cy="64" rx="47" ry="11.28" stroke-dasharray="6 14"/>
                  </g>
                </g>
                <path class="gx-jet" d="M61 64L64 31L67 64Z" fill="url(#g-gx-jet)"/>
                <path class="gx-jet" d="M61 64L64 31L67 64Z" fill="url(#g-gx-jet)" transform="rotate(180 64 64)"/>
              </g>
              <circle cx="64" cy="64" r="19.6" fill="none" stroke="oklch(0.9 0.1 80)" stroke-width="3.2"/>
              <circle cx="64" cy="64" r="16" fill="oklch(0.09 0.012 275)"/>
              <circle cx="64" cy="64" r="16.7" fill="none" stroke="oklch(0.97 0.03 230)" stroke-width="1.1"/>
              <!-- The near half of the disk crosses in front of the shadow. -->
              <g class="gx-tilt" transform="rotate(-16 64 64)">
                <g clip-path="url(#c-gx-front)">
                  <path class="gx-disk" d="M9 64A55 13.2 0 1 0 119 64A55 13.2 0 1 0 9 64ZM43 64A21 5.04 0 1 0 85 64A21 5.04 0 1 0 43 64Z" fill="url(#g-gx-disk)" fill-rule="evenodd"/>
                  <g fill="none" stroke="oklch(0.99 0.02 90 / 0.55)" stroke-width="1.1" stroke-linecap="round">
                    <ellipse class="gx-sk" cx="64" cy="64" rx="28" ry="6.72" stroke-dasharray="5 9"/>
                    <ellipse class="gx-sk" cx="64" cy="64" rx="37" ry="8.88" stroke-dasharray="9 11"/>
                    <ellipse class="gx-sk" cx="64" cy="64" rx="47" ry="11.28" stroke-dasharray="6 14"/>
                  </g>
                </g>
              </g>
            `;

export function draw(svg) {
  const { gsap, d, ring, $, $$, toys, loop } = context(svg, 'starchart');
  // Star Chart: the pointer tilts the black hole's disk; it feeds while hovered.
  {
    const f = n => +n.toFixed(2);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const R0 = 21, R1 = 55;
    const REST = { tilt: -16, incl: 0.24, jet: 0.5 };
    // Streak rings: radius, dash, gap, laps per flow loop.
    const STREAKS = [[28, 5, 9, 3], [37, 9, 11, 2], [47, 6, 14, 1]];
    // An elliptic ring: outer and inner edge, squashed by k.
    const annulus = (ro, ri, k) => `M${64 - ro} 64A${ro} ${f(ro * k)} 0 1 0 ${64 + ro} 64A${ro} ${f(ro * k)} 0 1 0 ${64 - ro} 64ZM${64 - ri} 64A${ri} ${f(ri * k)} 0 1 0 ${64 + ri} 64A${ri} ${f(ri * k)} 0 1 0 ${64 - ri} 64Z`;
    const jetD = (j, w) => { const L = 16 + 34 * j; return `M${64 - w} 64L64 ${f(64 - L)}L${64 + w} 64Z`; };
    const q = s => [...$$(`#starchart ${s}`)];
    const tilts = q('.gx-tilt'), disks = q('.gx-disk'), sks = q('.gx-sk'), jets = q('.gx-jet');
    const st = { ...REST, flow: 0 };
    const draw = () => {
      tilts.forEach(g => g.setAttribute('transform', `rotate(${f(st.tilt)} 64 64)`));
      const d = annulus(R1, R0, st.incl);
      disks.forEach(p => p.setAttribute('d', d));
      sks.forEach((e, i) => {
        const [r, da, ga, n] = STREAKS[i % STREAKS.length];
        e.setAttribute('ry', f(r * st.incl));
        // Whole dash periods keep the flow loop seamless.
        e.setAttribute('stroke-dashoffset', f(-st.flow * (da + ga) * n));
      });
      jets.forEach(j => j.setAttribute('d', jetD(st.jet, 3)));
    };
    let flow = null;
    const aim = p => p && gsap.to(st, {
      tilt: REST.tilt + clamp((p[0] - 64) * 0.3, -14, 14), incl: clamp(REST.incl - (p[1] - 64) * 0.005, 0.1, 0.46),
      duration: 0.5, ease: 'power3.out', overwrite: 'auto', onUpdate: draw,
    });
    toys.starchart = {
      enter(p) {
        aim(p || [52, 40]);
        gsap.to(st, { jet: 1, duration: 0.7, ease: 'power2.out', overwrite: 'auto', onUpdate: draw });
        if (!flow) flow = gsap.fromTo(st, { flow: 0 }, { flow: 1, duration: 2.2, ease: 'none', repeat: -1, onUpdate: draw });
      },
      move: aim,
      leave() {
        flow?.kill(); flow = null;
        gsap.to(st, { ...REST, flow: st.flow > 0.5 ? 1 : 0, duration: 1.1, ease: 'power3.out', overwrite: 'auto', onUpdate: draw, onComplete() { st.flow = 0; draw(); } });
      },
    };
  }
  return toys["starchart"];
}
