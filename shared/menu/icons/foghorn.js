// Menu icon: foghorn. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <!-- A ship's bow in fog, between the green and the red harbour light. -->
                <defs>
                  <radialGradient id="foghorn-gw"><stop offset="0" stop-color="oklch(0.97 0.07 85)" stop-opacity="0.9"/><stop offset="0.3" stop-color="oklch(0.9 0.1 80)" stop-opacity="0.4"/><stop offset="1" stop-color="oklch(0.9 0.1 80)" stop-opacity="0"/></radialGradient>
                  <radialGradient id="foghorn-gg"><stop offset="0" stop-color="oklch(0.9 0.2 150)" stop-opacity="0.9"/><stop offset="0.3" stop-color="oklch(0.8 0.2 150)" stop-opacity="0.4"/><stop offset="1" stop-color="oklch(0.8 0.2 150)" stop-opacity="0"/></radialGradient>
                  <radialGradient id="foghorn-gr"><stop offset="0" stop-color="oklch(0.78 0.2 28)" stop-opacity="0.9"/><stop offset="0.3" stop-color="oklch(0.66 0.22 28)" stop-opacity="0.4"/><stop offset="1" stop-color="oklch(0.66 0.22 28)" stop-opacity="0"/></radialGradient>
                </defs>
                <g id="foghorn-fog-b">
                  <rect x="26" y="20" width="70" height="17" rx="8.5" fill="oklch(0.33 0.03 252)"/>
                  <rect x="12" y="35" width="96" height="20" rx="10" fill="oklch(0.38 0.035 248)"/>
                  <rect x="22" y="53" width="98" height="20" rx="10" fill="oklch(0.43 0.035 244)"/>
                  <rect x="8" y="71" width="104" height="21" rx="10.5" fill="oklch(0.37 0.035 250)"/>
                </g>
                <rect x="14" y="88" width="100" height="22" rx="9" fill="oklch(0.2 0.035 255)"/>
                <g id="foghorn-ship">
                  <path d="M63 28H65V42H63ZM58 33H70V34.6H58Z" fill="oklch(0.24 0.02 250)"/>
                  <path d="M54 42H74V60H54Z" fill="oklch(0.29 0.02 250)"/>
                  <rect x="49" y="46" width="30" height="5" fill="oklch(0.26 0.02 250)"/>
                  <path d="M51.5 47.4h4v2.2h-4zM57 47.4h4v2.2h-4zM62.5 47.4h3v2.2h-3zM67 47.4h4v2.2h-4zM72.5 47.4h4v2.2h-4z" fill="oklch(0.88 0.1 82)"/>
                  <path d="M45 60H83L74 90H54Z" fill="oklch(0.19 0.025 255)"/>
                  <path d="M45 60H83L81.5 65H46.5Z" fill="oklch(0.27 0.025 252)"/>
                  <path d="M52.2 84H75.8L74 90H54Z" fill="oklch(0.42 0.12 28)"/>
                  <path d="M64 60V90" stroke="oklch(0.34 0.025 250)" stroke-width="1.4"/>
                  <circle cx="55" cy="71" r="1.4" fill="oklch(0.12 0.02 255)"/><circle cx="73" cy="71" r="1.4" fill="oklch(0.12 0.02 255)"/>
                </g>
                <path d="M19.5 71H24.5V90H19.5ZM103.5 71H108.5V90H103.5Z" fill="oklch(0.15 0.02 255)"/>
                <g id="foghorn-fog-f">
                  <rect x="4" y="77" width="60" height="10" rx="5" fill="oklch(0.52 0.03 244)" opacity="0.55"/>
                  <rect x="60" y="67" width="62" height="10" rx="5" fill="oklch(0.56 0.03 240)" opacity="0.4"/>
                  <rect x="34" y="84" width="74" height="7" rx="3.5" fill="oklch(0.47 0.03 246)" opacity="0.6"/>
                </g>
                <g id="foghorn-refl">
                  <rect x="59" y="94" width="10" height="2" rx="1" fill="oklch(0.9 0.1 82)" opacity="0.8"/><rect x="60.5" y="99" width="7" height="2" rx="1" fill="oklch(0.9 0.1 82)" opacity="0.55"/><rect x="62" y="104" width="4" height="2" rx="1" fill="oklch(0.9 0.1 82)" opacity="0.35"/>
                  <rect x="18.5" y="94" width="7" height="2" rx="1" fill="oklch(0.85 0.2 150)" opacity="0.8"/><rect x="19.5" y="99" width="5" height="2" rx="1" fill="oklch(0.85 0.2 150)" opacity="0.5"/>
                  <rect x="102.5" y="94" width="7" height="2" rx="1" fill="oklch(0.7 0.22 28)" opacity="0.8"/><rect x="103.5" y="99" width="5" height="2" rx="1" fill="oklch(0.7 0.22 28)" opacity="0.5"/>
                </g>
                <g id="foghorn-mast"><circle cx="64" cy="27" r="13" fill="url(#foghorn-gw)"/><circle cx="64" cy="27" r="2.3" fill="oklch(0.98 0.04 90)"/></g>
                <g id="foghorn-green"><circle cx="22" cy="68" r="11" fill="url(#foghorn-gg)"/><circle cx="22" cy="68" r="2.6" fill="oklch(0.92 0.18 150)"/></g>
                <g id="foghorn-red"><circle cx="106" cy="68" r="11" fill="url(#foghorn-gr)"/><circle cx="106" cy="68" r="2.6" fill="oklch(0.8 0.2 28)"/></g>
              `;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'foghorn');
  // Fog horn: the horn holds both harbour lights on, and the ship comes out of the fog.
  // Then the lights flash in turn. The fog parts round the pointer.
  {
    const ship = $('foghorn-ship'), mast = $('foghorn-mast'), green = $('foghorn-green'), red = $('foghorn-red');
    const back = $('foghorn-fog-b'), front = $('foghorn-fog-f'), refl = [...$('foghorn-refl').children];
    const AWAY = { opacity: 0.5, scale: 0.84, svgOrigin: '64 90' };
    gsap.set(ship, AWAY);
    gsap.set(mast, { opacity: 0.7 });
    let tl = null;
    const part = p => {
      const k = p ? Math.max(-1, Math.min(1, (p[0] - 64) / 64)) : 0;
      gsap.to(back, { x: -5 * k, duration: 0.6, ease: 'power2.out', overwrite: true });
      gsap.to(front, { x: 9 * k, duration: 0.6, ease: 'power2.out', overwrite: true });
    };
    toys.foghorn = {
      enter(p) {
        part(p);
        tl?.kill();
        tl = gsap.timeline()
          .to([green, red], { opacity: 1, duration: 0.12 }, 0)
          .to(ship, { opacity: 1, scale: 1, svgOrigin: '64 90', duration: 1.8, ease: 'power2.out' }, 0.15)
          .to(mast, { opacity: 1, scale: 1.3, svgOrigin: '64 27', duration: 1.2, ease: 'power2.out' }, 0.15)
          .to(refl, { scaleX: 1.5, transformOrigin: '50% 50%', duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.12, repeat: -1, yoyo: true } }, 0.2)
          // Each light is dark while the other shines.
          .add(gsap.timeline({ repeat: -1 })
            .to(red, { opacity: 0.15, duration: 0.15 }, 0).to(red, { opacity: 1, duration: 0.15 }, 0.9)
            .to(green, { opacity: 0.15, duration: 0.15 }, 0.9).to(green, { opacity: 1, duration: 0.15 }, 1.8), 1.1);
      },
      move(p) { part(p); },
      leave() {
        tl?.kill(); tl = null;
        part(null);
        gsap.to(ship, { ...AWAY, duration: 0.7, ease: 'power2.inOut', overwrite: true });
        gsap.to(mast, { opacity: 0.7, scale: 1, svgOrigin: '64 27', duration: 0.5, overwrite: true });
        gsap.to([green, red], { opacity: 1, duration: 0.3, overwrite: true });
        gsap.to(refl, { scaleX: 1, duration: 0.3, overwrite: true });
      },
      play() { toys.foghorn.enter(null); return { kill() {} }; },
      rest() { toys.foghorn.leave(); },
    };
  }
  return toys["foghorn"];
}
