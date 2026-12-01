// Menu icon: soap. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <!-- A rounded bar diced four by four; the offset slab is its depth. -->
              <clipPath id="soap-skin"><rect x="12" y="12" width="104" height="104" rx="18"/></clipPath>
              <rect x="18" y="18" width="104" height="104" rx="18" fill="oklch(0.46 0.16 345)"/>
              <g clip-path="url(#soap-skin)">
                <rect x="12" y="12" width="104" height="104" fill="oklch(0.4 0.14 330)"/>
                <g class="soap-cube" data-k="0"><rect x="13.5" y="13.5" width="23" height="23" fill="oklch(0.74 0.18 300)"/><rect x="13.5" y="13.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="1"><rect x="39.5" y="13.5" width="23" height="23" fill="oklch(0.74 0.18 315)"/><rect x="39.5" y="13.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="2"><rect x="65.5" y="13.5" width="23" height="23" fill="oklch(0.74 0.18 330)"/><rect x="65.5" y="13.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="3"><rect x="91.5" y="13.5" width="23" height="23" fill="oklch(0.74 0.18 345)"/><rect x="91.5" y="13.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="1"><rect x="13.5" y="39.5" width="23" height="23" fill="oklch(0.74 0.18 315)"/><rect x="13.5" y="39.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="2"><rect x="39.5" y="39.5" width="23" height="23" fill="oklch(0.74 0.18 330)"/><rect x="39.5" y="39.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="3"><rect x="65.5" y="39.5" width="23" height="23" fill="oklch(0.74 0.18 345)"/><rect x="65.5" y="39.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="4"><rect x="91.5" y="39.5" width="23" height="23" fill="oklch(0.74 0.18 0)"/><rect x="91.5" y="39.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="2"><rect x="13.5" y="65.5" width="23" height="23" fill="oklch(0.74 0.18 330)"/><rect x="13.5" y="65.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="3"><rect x="39.5" y="65.5" width="23" height="23" fill="oklch(0.74 0.18 345)"/><rect x="39.5" y="65.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="4"><rect x="65.5" y="65.5" width="23" height="23" fill="oklch(0.74 0.18 0)"/><rect x="65.5" y="65.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="5"><rect x="91.5" y="65.5" width="23" height="23" fill="oklch(0.74 0.18 15)"/><rect x="91.5" y="65.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="3"><rect x="13.5" y="91.5" width="23" height="23" fill="oklch(0.74 0.18 345)"/><rect x="13.5" y="91.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="4"><rect x="39.5" y="91.5" width="23" height="23" fill="oklch(0.74 0.18 0)"/><rect x="39.5" y="91.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="5"><rect x="65.5" y="91.5" width="23" height="23" fill="oklch(0.74 0.18 15)"/><rect x="65.5" y="91.5" width="23" height="23" fill="url(#lit)"/></g><g class="soap-cube" data-k="6"><rect x="91.5" y="91.5" width="23" height="23" fill="oklch(0.74 0.18 30)"/><rect x="91.5" y="91.5" width="23" height="23" fill="url(#lit)"/></g>
              </g>
              <!-- The cleaver, seen from above, rides the middle cut. -->
              <g id="soap-blade" opacity="0"><path d="M0 60.5H46L52 64L46 67.5H0Z" fill="oklch(0.86 0.01 260)"/><path d="M0 60.5H46" stroke="oklch(0.98 0 0)" stroke-width="1.2"/></g>
            `;

export function draw(svg) {
  const { gsap, $, $$, toys, loop } = context(svg, 'soap');
  // Soap cutting: a cleaver sweeps the middle cut; the cubes pop free in a diagonal wave.
  const soapCubes = [...$$('#soap .soap-cube')], soapBlade = $('soap-blade');
  toys.soap = {
    play: () => loop({ repeatDelay: 0.4 })
      .fromTo(soapBlade, { x: -56, opacity: 1 }, { x: 134, duration: 0.5, ease: 'power2.in' })
      .to(soapCubes, { scale: 1.14, y: -4, transformOrigin: '50% 50%', duration: 0.16, ease: 'power2.out', stagger: i => +soapCubes[i].dataset.k * 0.06 }, 0.22)
      .to(soapCubes, { scale: 1, y: 0, duration: 0.45, ease: 'back.out(3)', stagger: i => +soapCubes[i].dataset.k * 0.06 }, 0.38)
      .set(soapBlade, { opacity: 0 }),
    rest: () => { gsap.to(soapCubes, { scale: 1, y: 0, duration: 0.3, overwrite: true }); gsap.set(soapBlade, { opacity: 0, x: -56 }); },
  };
  return toys["soap"];
}
