// Menu icon: purr. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                        <defs>
                          <radialGradient id="purr-body" cx="0.34" cy="0.26" r="0.82">
                            <stop offset="0" stop-color="oklch(0.64 0.16 338)"/>
                            <stop offset="0.5" stop-color="oklch(0.47 0.18 334)"/>
                            <stop offset="1" stop-color="oklch(0.3 0.13 316)"/>
                          </radialGradient>
                          <radialGradient id="purr-palm-g" cx="0.5" cy="0.5" r="0.5">
                            <stop offset="0" stop-color="oklch(0.9 0.08 345)" stop-opacity="0.7"/>
                            <stop offset="1" stop-color="oklch(0.9 0.08 345)" stop-opacity="0"/>
                          </radialGradient>
                          <clipPath id="purr-clip"><path d="M108.5 68L111.5 67.5L108.1 65.3L110.7 64.6L107.4 62.7L110.6 62L106.4 60.2L108.6 59.3L105.2 57.8L108 56.9L103.8 55.6L106.2 54.5L102.2 53.5L104 52.4L100.5 51.6L102.9 50.3L98.7 49.8L100.4 48.5L97 48.1L99.1 46.6L95.2 46.5L96.8 45L93.4 45L95 43.4L91.6 43.5L93.6 41.7L89.8 42.2L92.2 40L88 41L89.4 38.9L86.1 39.8L87.5 37.5L84.2 38.8L85.9 35.9L82.2 37.9L84.1 34.4L80.2 37.2L81.4 33.8L78.1 36.6L78.8 33.3L76.1 36.1L76.7 31.8L74 35.8L73.7 32.9L72 35.6L71.4 31.3L70 35.5L68.8 32.2L68 35.4L66.4 32.6L66 35.4L64.2 32.8L64 35.3L61.9 32.7L62 35.3L59.3 32.3L60 35.3L57.7 33.1L58 35.4L55.2 32.8L56 35.4L52.9 32.9L53.9 35.6L50.9 33.5L51.8 35.9L48.5 33.8L49.7 36.2L46.8 34.8L47.6 36.8L44.6 35.5L45.5 37.4L42.3 36.3L43.5 38.2L39.5 37L41.4 39.2L37.8 38.3L39.5 40.3L35.9 39.7L37.5 41.5L33.5 41L35.7 42.9L31.8 42.6L33.8 44.4L30.1 44.4L32.1 46L27.6 46.1L30.4 47.7L26.1 48L28.8 49.5L25.1 50.1L27.4 51.5L23.2 52.3L26 53.6L21.9 54.6L24.8 55.8L20.3 57.1L23.8 58.1L19.5 59.6L22.9 60.5L19.4 62.1L22.2 62.9L17.8 65L21.7 65.4L18.7 67.4L21.4 68L18.1 70.3L21.3 70.6L17.6 73.2L21.5 73.2L18.8 75.6L21.8 75.7L18.8 78.6L22.3 78.3L20.1 80.9L23.1 80.8L20.2 84L24.1 83.1L21.3 86.6L25.3 85.4L23 88.8L26.8 87.5L24.3 91.3L28.5 89.5L26.9 92.7L30.4 91.2L28.6 94.9L32.4 92.8L30.9 96.4L34.5 94.1L33.3 97.7L36.7 95.3L35.7 98.7L39 96.3L37.8 100.3L41.2 97.1L40.1 101.4L43.4 97.9L42.8 101.5L45.5 98.6L44.9 102.5L47.6 99.2L47.6 102.3L49.7 99.8L49.4 103.9L51.7 100.4L51.6 104.5L53.7 100.9L53.7 105.6L55.8 101.4L56 105.8L57.8 101.8L58.4 105.3L59.9 102.1L60.6 105.7L61.9 102.3L62.8 106.3L64 102.3L65.1 105.2L66.1 102.2L67.3 105.8L68.1 102L69.5 105L70.2 101.7L71.6 104.5L72.2 101.2L73.8 103.9L74.2 100.7L76.2 104.4L76.2 100.1L78.1 102.7L78.2 99.5L80.3 102.2L80.2 98.8L82.5 101.7L82.2 98.1L85 101.6L84.2 97.3L86.7 99.5L86.3 96.5L89.2 99.1L88.4 95.5L91.5 98.2L90.5 94.5L94.1 97.4L92.6 93.4L96.3 96L94.8 92.1L98.6 94.5L96.8 90.7L100.2 92.2L98.8 89.1L102.4 90.5L100.7 87.3L104.3 88.4L102.5 85.3L106.8 86.8L104.1 83.2L108.5 84.5L105.6 80.9L108.9 81.2L106.7 78.5L110 78.6L107.7 76L110.9 75.9L108.3 73.4L111.4 73.1L108.6 70.7L111.9 70.4Z"/></clipPath>
                        </defs>
                        <ellipse cx="70" cy="104" rx="42" ry="7" fill="oklch(0.05 0.01 300)" opacity="0.55"/>
                        <g id="purr-all">
                          <path d="M108.5 68L111.5 67.5L108.1 65.3L110.7 64.6L107.4 62.7L110.6 62L106.4 60.2L108.6 59.3L105.2 57.8L108 56.9L103.8 55.6L106.2 54.5L102.2 53.5L104 52.4L100.5 51.6L102.9 50.3L98.7 49.8L100.4 48.5L97 48.1L99.1 46.6L95.2 46.5L96.8 45L93.4 45L95 43.4L91.6 43.5L93.6 41.7L89.8 42.2L92.2 40L88 41L89.4 38.9L86.1 39.8L87.5 37.5L84.2 38.8L85.9 35.9L82.2 37.9L84.1 34.4L80.2 37.2L81.4 33.8L78.1 36.6L78.8 33.3L76.1 36.1L76.7 31.8L74 35.8L73.7 32.9L72 35.6L71.4 31.3L70 35.5L68.8 32.2L68 35.4L66.4 32.6L66 35.4L64.2 32.8L64 35.3L61.9 32.7L62 35.3L59.3 32.3L60 35.3L57.7 33.1L58 35.4L55.2 32.8L56 35.4L52.9 32.9L53.9 35.6L50.9 33.5L51.8 35.9L48.5 33.8L49.7 36.2L46.8 34.8L47.6 36.8L44.6 35.5L45.5 37.4L42.3 36.3L43.5 38.2L39.5 37L41.4 39.2L37.8 38.3L39.5 40.3L35.9 39.7L37.5 41.5L33.5 41L35.7 42.9L31.8 42.6L33.8 44.4L30.1 44.4L32.1 46L27.6 46.1L30.4 47.7L26.1 48L28.8 49.5L25.1 50.1L27.4 51.5L23.2 52.3L26 53.6L21.9 54.6L24.8 55.8L20.3 57.1L23.8 58.1L19.5 59.6L22.9 60.5L19.4 62.1L22.2 62.9L17.8 65L21.7 65.4L18.7 67.4L21.4 68L18.1 70.3L21.3 70.6L17.6 73.2L21.5 73.2L18.8 75.6L21.8 75.7L18.8 78.6L22.3 78.3L20.1 80.9L23.1 80.8L20.2 84L24.1 83.1L21.3 86.6L25.3 85.4L23 88.8L26.8 87.5L24.3 91.3L28.5 89.5L26.9 92.7L30.4 91.2L28.6 94.9L32.4 92.8L30.9 96.4L34.5 94.1L33.3 97.7L36.7 95.3L35.7 98.7L39 96.3L37.8 100.3L41.2 97.1L40.1 101.4L43.4 97.9L42.8 101.5L45.5 98.6L44.9 102.5L47.6 99.2L47.6 102.3L49.7 99.8L49.4 103.9L51.7 100.4L51.6 104.5L53.7 100.9L53.7 105.6L55.8 101.4L56 105.8L57.8 101.8L58.4 105.3L59.9 102.1L60.6 105.7L61.9 102.3L62.8 106.3L64 102.3L65.1 105.2L66.1 102.2L67.3 105.8L68.1 102L69.5 105L70.2 101.7L71.6 104.5L72.2 101.2L73.8 103.9L74.2 100.7L76.2 104.4L76.2 100.1L78.1 102.7L78.2 99.5L80.3 102.2L80.2 98.8L82.5 101.7L82.2 98.1L85 101.6L84.2 97.3L86.7 99.5L86.3 96.5L89.2 99.1L88.4 95.5L91.5 98.2L90.5 94.5L94.1 97.4L92.6 93.4L96.3 96L94.8 92.1L98.6 94.5L96.8 90.7L100.2 92.2L98.8 89.1L102.4 90.5L100.7 87.3L104.3 88.4L102.5 85.3L106.8 86.8L104.1 83.2L108.5 84.5L105.6 80.9L108.9 81.2L106.7 78.5L110 78.6L107.7 76L110.9 75.9L108.3 73.4L111.4 73.1L108.6 70.7L111.9 70.4Z" fill="url(#purr-body)"/>
                          <g clip-path="url(#purr-clip)">
                            <path id="purr-track" d="M86.4 51L87 53.1L87.5 55.1L87.9 57.2L88.2 59.3L88.4 61.4L88.4 63.4L88.2 65.5L87.7 67.6L87 69.7L86.1 71.7L84.9 73.8L83.5 75.9L81.8 78L79.9 80L77.8 82.1L75.6 84.2L73.2 86.3L70.6 88.3L68 90.4L65.4 92.5" fill="none" stroke="oklch(0.78 0.11 345)" stroke-width="10" stroke-linecap="round" opacity="0.22"/>
                            <g id="purr-hair" stroke-linecap="round" fill="none" stroke-width="1.1">
                              <path d="M58.2 94.5L57.7 98.7M41.7 88.4L40.2 92.4M48.9 87.3L47.9 91M55.3 86.9L54.5 91.2M83.4 89L84.1 92.4M37 82.6L35.5 85.8M44.9 80.8L43.4 84.8M51.6 81.2L50.5 85.3M57.7 81.1L57 85.4M66 81.1L65.9 85M87.2 82L88.3 85.6M94.2 81.5L95.5 84.8M29 75.6L26.9 78.7M35 76.7L33.3 79.7M43 75.3L41.4 78.9M49.9 75.5L48.6 79.6M56.6 76.2L55.8 79.8M62.4 76L62 80M69.2 75.8L69.3 79.4M91.2 75.6L92.9 79.6M97.4 75.6L99.3 79.1M31.4 70.4L29.1 73.5M38.2 69.6L36.3 72.8M44.9 69.3L43 73.1M50.9 69.5L49.6 72.9M58.2 68.8L57.3 72.7M65.6 68.6L65.4 72.9M72.2 69.1L72.6 73M79.2 69L80.2 72.8M93.8 69L95.9 72.8M100.9 70.1L103.1 73.4M34.8 64.4L32.3 67.6M42.8 62.9L40.8 65.8M49.6 63.2L48 66.4M56.9 62.5L55.7 65.9M63.8 63.4L63.3 67.3M70.6 62.7L70.9 66.3M76.3 63.3L77.2 66.9M97.4 63.9L99.5 66.7M32.2 56.9L29.1 60M37.1 58.2L34.8 60.8M45.6 58.1L43.5 60.9M52 56.4L49.8 60M58.5 57.7L57 61.8M65.6 56.9L65.4 60.4M71.2 56.8L72 60.5M77.9 56.3L79.7 59.9M93.3 58.2L96 61.6M34.6 52.5L32 54.7M42 52L39.3 54.5M50.2 51.9L47.6 54.8M55.8 51.8L53.9 54.6M62.5 51.8L61.7 55.9M69.2 51.7L70.6 55.3M76.5 52L79.1 55.3M44.9 46.4L41.5 48.8M65.6 44.6L66.6 48.2M77.8 46.7L81.4 48.1M84.3 44.9L88.3 46.7M49.8 40.9L46.5 42.1M57 40.4L53.2 41.9M64.5 39.1L60.9 41.1M69.4 41.5L71 38.1" stroke="oklch(0.7 0.15 340)" opacity="0.55"/>
                              <path d="M67.4 93.8L65.3 98M64.4 87L62.3 91.2M71.5 87.1L69.4 91.3M77.4 87.6L75.3 91.8M72.9 80.9L70.8 85.1M80.4 80.8L78.2 85.1M78.8 75.6L76.7 79.9M85 75.2L82.9 79.4M87.9 69.2L85.8 73.5M84.5 63.4L82.4 67.6M92.7 64L90.6 68.3M88.5 57.7L86.3 62M85 50.8L82.9 55M93 51L90.8 55.2" stroke="oklch(0.84 0.1 345)" opacity="0.5"/>
                            </g>
                            <ellipse id="purr-palm" cx="64" cy="70" rx="22" ry="16" fill="url(#purr-palm-g)" opacity="0"/>
                          </g>
                          <g id="purr-eye-l"><ellipse cx="54.8" cy="47.6" rx="3.4" ry="3" fill="oklch(0.1 0.01 300)"/><circle cx="53.8" cy="46.5" r="1" fill="oklch(0.97 0.01 90)"/></g>
                          <g id="purr-eye-r"><ellipse cx="73.2" cy="47.6" rx="3.4" ry="3" fill="oklch(0.1 0.01 300)"/><circle cx="72.2" cy="46.5" r="1" fill="oklch(0.97 0.01 90)"/></g>
                        </g>
                      `;

export function draw(svg) {
  const { gsap, reduce, el, $, toys } = context(svg, 'purr');
  // Purr: the velvet blob from the toy's first frame.
  // Hover opens its eyes; the pointer strokes it and a palm of sheen follows.
  // The coat leans with the hand; after a moment it shuts its eyes and purrs.
  {
    const all = $('purr-all'), hair = $('purr-hair'), palm = $('purr-palm'), track = $('purr-track');
    const eyes = [$('purr-eye-l'), $('purr-eye-r')];
    const LIDS = { scaleY: 0.22, transformOrigin: '50% 50%' };
    gsap.set(eyes, LIDS);
    let breath = null, purr = null, bliss = null;
    const stroke = p => {
      const k = Math.max(-1, Math.min(1, (p[0] - 64) / 44));
      gsap.to(palm, { attr: { cx: p[0], cy: p[1] }, opacity: 1, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      gsap.to(hair, { skewX: -9 * k, svgOrigin: '64 104', duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
      gsap.to(track, { opacity: 0.22 + 0.25 * Math.abs(k), duration: 0.4, overwrite: 'auto' });
    };
    toys.purr = {
      enter(p) {
        gsap.to(eyes, { scaleY: 1, transformOrigin: '50% 50%', duration: 0.16, ease: 'back.out(2.5)', overwrite: true });
        breath?.kill();
        breath = gsap.to(all, { scale: 1.035, svgOrigin: '64 104', duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        bliss?.kill();
        bliss = gsap.delayedCall(1.2, () => {
          gsap.to(eyes, { scaleY: 0.12, transformOrigin: '50% 50%', duration: 0.35, ease: 'power2.in', overwrite: true });
          purr = gsap.fromTo(all, { x: -0.25 }, { x: 0.25, duration: 0.04, ease: 'none', yoyo: true, repeat: -1 });
        });
        if (p) stroke(p);
      },
      move(p) { if (p) stroke(p); },
      leave() {
        bliss?.kill();
        purr?.kill();
        breath?.kill();
        bliss = purr = breath = null;
        gsap.to(all, { scale: 1, x: 0, svgOrigin: '64 104', duration: 0.6, ease: 'power2.out', overwrite: true });
        gsap.to(eyes, { ...LIDS, duration: 0.5, ease: 'power2.inOut', overwrite: true });
        gsap.to(palm, { opacity: 0, duration: 0.5, overwrite: 'auto' });
        gsap.to(hair, { skewX: 0, svgOrigin: '64 104', duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
        gsap.to(track, { opacity: 0.22, duration: 0.5, overwrite: 'auto' });
      },
      play() { toys.purr.enter(null); return { kill() {} }; },
      rest() { toys.purr.leave(); },
    };
    // The Lab calls play and rest only; the icon follows the pointer itself.
    const el = $('purr'), svg = el.querySelector('svg');
    el.addEventListener('pointermove', e => {
      if (reduce) return;
      const r = svg.getBoundingClientRect();
      toys.purr.move([((e.clientX - r.left) / r.width) * 128, ((e.clientY - r.top) / r.height) * 128]);
    });
  }
  return toys["purr"];
}
