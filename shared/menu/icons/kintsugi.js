// Menu icon: kintsugi. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <defs>
                  <linearGradient id="kintsugi-body" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="oklch(0.78 0.06 170)"/>
                    <stop offset="1" stop-color="oklch(0.44 0.055 186)"/>
                  </linearGradient>
                  <linearGradient id="kintsugi-in" x1="0" y1="0" x2="1" y2="0.4">
                    <stop offset="0" stop-color="oklch(0.5 0.06 182)"/>
                    <stop offset="1" stop-color="oklch(0.86 0.05 166)"/>
                  </linearGradient>
                  <clipPath id="kintsugi-cl"><path d="M-10 -10H60V30.5L63.5 38L60.5 46L65 55L62 65.5L65.5 75L61 85L64.5 95L62.5 104L64 112V140H-10Z"/></clipPath>
                  <clipPath id="kintsugi-cr"><path d="M140 -10H60V30.5L63.5 38L60.5 46L65 55L62 65.5L65.5 75L61 85L64.5 95L62.5 104L64 112V140H140Z"/></clipPath>
                  <clipPath id="kintsugi-cb"><path d="M9 48C9 84 36 105 64 105C92 105 119 84 119 48Z"/></clipPath>
                  <!-- The bowl from its first frame: celadon, a pond in the well, a gold chip and two veins. -->
                  <g id="kintsugi-bowl">
                    <path d="M46 100H82L79 110H49Z" fill="oklch(0.62 0.05 62)"/>
                    <path d="M9 48C9 84 36 105 64 105C92 105 119 84 119 48Z" fill="url(#kintsugi-body)"/>
                    <path d="M9 48C9 84 36 105 64 105C92 105 119 84 119 48Z" fill="url(#lit)"/>
                    <ellipse cx="64" cy="48" rx="55" ry="18" fill="oklch(0.8 0.05 168)"/>
                    <ellipse cx="64" cy="49.5" rx="51" ry="15.5" fill="url(#kintsugi-in)"/>
                    <ellipse cx="70" cy="55" rx="17" ry="5.2" fill="oklch(0.72 0.08 182)" opacity="0.7"/>
                    <path d="M62.5 82L52 86.5L46 97M63 40L75 38.5L86 44" fill="none" stroke="oklch(0.83 0.135 83)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M80 50L89 47L94 52L85 56Z" fill="oklch(0.83 0.135 83)"/>
                    <ellipse cx="64" cy="48" rx="55" ry="18" fill="none" stroke="url(#rim)" stroke-width="2"/>
                  </g>
                </defs>
                <g id="kintsugi-l" clip-path="url(#kintsugi-cl)"><use href="#kintsugi-bowl"/></g>
                <g id="kintsugi-r" clip-path="url(#kintsugi-cr)"><use href="#kintsugi-bowl"/></g>
                <g clip-path="url(#kintsugi-cb)"><ellipse id="kintsugi-glint" cx="44" cy="76" rx="10" ry="5" fill="#fff" opacity="0.26"/></g>
                <path id="kintsugi-seam" d="M60 30.5L63.5 38L60.5 46L65 55L62 65.5L65.5 75L61 85L64.5 95L62.5 104L64 110" fill="none" stroke="oklch(0.83 0.135 83)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
              `;

export function draw(svg) {
  const { gsap, reduce, $, toys } = context(svg, 'kintsugi');
  // Kintsugi: a celadon bowl mended with one gold seam.
  // Hover breaks it along the seam; it closes and gold runs down the crack.
  // The pointer moves the light's glint over the glaze.
  {
    const L = $('kintsugi-l'), R = $('kintsugi-r'), seam = $('kintsugi-seam'), glint = $('kintsugi-glint');
    const LEN = seam.getTotalLength(), PIV = '64 110';
    gsap.set(seam, { strokeDasharray: LEN, strokeDashoffset: 0 });
    let tl = null;
    toys.kintsugi = {
      play() {
        tl?.kill();
        tl = gsap.timeline({ repeat: -1, repeatDelay: 0.7 })
          .to(seam, { opacity: 0, duration: 0.12 }, 0)
          .to(L, { rotation: -9, x: -2, svgOrigin: PIV, duration: 0.5, ease: 'power3.out' }, 0)
          .to(R, { rotation: 9, x: 2, svgOrigin: PIV, duration: 0.5, ease: 'power3.out' }, 0)
          .to([L, R], { rotation: 0, x: 0, svgOrigin: PIV, duration: 0.9, ease: 'power2.inOut' }, 0.8)
          .set(seam, { opacity: 1, strokeDashoffset: LEN }, 1.65)
          .to(seam, { strokeDashoffset: 0, duration: 1, ease: 'power1.inOut' }, 1.65);
        return tl;
      },
      rest() {
        tl?.kill();
        tl = null;
        gsap.to([L, R], { rotation: 0, x: 0, svgOrigin: PIV, duration: 0.4, ease: 'power2.out', overwrite: true });
        gsap.to(seam, { opacity: 1, strokeDashoffset: 0, duration: 0.4, overwrite: true });
        gsap.to(glint, { x: 0, duration: 0.6, ease: 'power2.out', overwrite: true });
      },
    };
    // The Lab calls only play and rest, so the glint follows the pointer itself.
    const tile = $('kintsugi'), svg = tile.querySelector('svg');
    if (!reduce) tile.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      const x = v.x + ((e.clientX - r.left) / r.width) * v.width;
      gsap.to(glint, { x: Math.max(-28, Math.min(52, (x - 44) * 0.7)), duration: 0.6, ease: 'power2.out', overwrite: true });
    });
  }
  return toys["kintsugi"];
}
