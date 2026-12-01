// Menu icon: honey. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"14 -2 100 118"};

export const markup = `
                        <defs>
                          <linearGradient id="honey-g" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stop-color="oklch(0.86 0.16 80)"/>
                            <stop offset="0.5" stop-color="oklch(0.71 0.18 60)"/>
                            <stop offset="1" stop-color="oklch(0.5 0.16 44)"/>
                          </linearGradient>
                          <linearGradient id="honey-t" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0" stop-color="oklch(0.84 0.17 78)"/>
                            <stop offset="1" stop-color="oklch(0.64 0.18 54)"/>
                          </linearGradient>
                          <radialGradient id="honey-p" cx="0.45" cy="0.4" r="0.7">
                            <stop offset="0" stop-color="oklch(0.63 0.17 56)"/>
                            <stop offset="1" stop-color="oklch(0.38 0.13 42)"/>
                          </radialGradient>
                        </defs>
                        <!-- The pool the coil stands in. -->
                        <ellipse cx="64" cy="104" rx="50" ry="12" fill="url(#honey-p)"/>
                        <ellipse cx="64" cy="104" rx="50" ry="12" fill="url(#lit)"/>
                        <ellipse cx="64" cy="104" rx="50" ry="12" fill="none" stroke="url(#rim)" stroke-width="2"/>
                        <!-- The stack: five rings, the lowest first. The top one waits hidden. -->
                        <!-- Each ring holds dark honey inside, so the gaps read as creases. -->
                        <!-- The top ring waits hidden until the coil turns. -->
                        <g id="honey-stack">
                          <g id="honey-r4"><ellipse cx="64" cy="91" rx="18" ry="4" fill="oklch(0.36 0.12 44)"/><path d="M33 91a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 91a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#honey-g)" fill-rule="evenodd"/><path d="M33 91a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 91a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#lit)" fill-rule="evenodd"/><path d="M33 91a31 11 0 1 0 62 0a31 11 0 1 0-62 0Z" fill="none" stroke="url(#rim)" stroke-width="2"/></g>
                          <g id="honey-r3"><ellipse cx="64" cy="82" rx="18" ry="4" fill="oklch(0.36 0.12 44)"/><path d="M33 82a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 82a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#honey-g)" fill-rule="evenodd"/><path d="M33 82a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 82a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#lit)" fill-rule="evenodd"/><path d="M33 82a31 11 0 1 0 62 0a31 11 0 1 0-62 0Z" fill="none" stroke="url(#rim)" stroke-width="2"/></g>
                          <g id="honey-r2"><ellipse cx="64" cy="73" rx="18" ry="4" fill="oklch(0.36 0.12 44)"/><path d="M33 73a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 73a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#honey-g)" fill-rule="evenodd"/><path d="M33 73a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 73a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#lit)" fill-rule="evenodd"/><path d="M33 73a31 11 0 1 0 62 0a31 11 0 1 0-62 0Z" fill="none" stroke="url(#rim)" stroke-width="2"/></g>
                          <g id="honey-r1"><ellipse cx="64" cy="64" rx="18" ry="4" fill="oklch(0.36 0.12 44)"/><path d="M33 64a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 64a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#honey-g)" fill-rule="evenodd"/><path d="M33 64a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 64a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#lit)" fill-rule="evenodd"/><path d="M33 64a31 11 0 1 0 62 0a31 11 0 1 0-62 0Z" fill="none" stroke="url(#rim)" stroke-width="2"/></g>
                          <g id="honey-r0" opacity="0"><ellipse cx="64" cy="55" rx="18" ry="4" fill="oklch(0.36 0.12 44)"/><path d="M33 55a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 55a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#honey-g)" fill-rule="evenodd"/><path d="M33 55a31 11 0 1 0 62 0a31 11 0 1 0-62 0ZM46 55a18 4 0 1 0 36 0a18 4 0 1 0-36 0Z" fill="url(#lit)" fill-rule="evenodd"/><path d="M33 55a31 11 0 1 0 62 0a31 11 0 1 0-62 0Z" fill="none" stroke="url(#rim)" stroke-width="2"/></g>
                        </g>
                        <!-- The thread falls from above and lays the top ring. -->
                        <g id="honey-pour">
                          <path id="honey-thread" d="M64 2C64 34 80 36 84 70" fill="none" stroke="url(#honey-t)" stroke-width="9" stroke-linecap="round"/>
                          <path id="honey-shine" d="M64 2C64 34 80 36 84 70" fill="none" stroke="url(#rim)" stroke-width="2" stroke-linecap="round" transform="translate(-2.4 0)"/>
                        </g>
                      `;

export function draw(svg) {
  const { gsap, reduce, d, ring, $, toys, loop } = context(svg, 'honey');
  // Honey coil: a thread of honey lays rings on a stack in its pool.
  // Hover turns the coil: each turn lays a ring, and the stack sinks.
  // The pointer moves the pour, and the thread leans after it.
  {
    const tile = $('honey'), svg = tile.querySelector('svg');
    const thread = $('honey-thread'), shine = $('honey-shine'), pour = $('honey-pour'), stack = $('honey-stack');
    const top = $('honey-r0'), low = $('honey-r4');
    const S = { ph: 0.9, x: 64 };
    // The thread runs from the pour to a point on the top ring.
    // On the far side of the ring, it passes behind the stack.
    const draw = () => {
      const cx = 64 + 24 * Math.cos(S.ph), cy = 64 + 8 * Math.sin(S.ph);
      const d = `M${S.x.toFixed(1)} 2C${S.x.toFixed(1)} 34 ${(cx + (S.x - cx) * 0.35).toFixed(1)} ${(cy - 30).toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
      thread.setAttribute('d', d);
      shine.setAttribute('d', d);
      const behind = Math.sin(S.ph) < -0.2;
      if (behind && !pour.nextElementSibling) stack.before(pour);
      else if (!behind && pour.nextElementSibling) svg.append(pour);
    };
    const REST = () => {
      gsap.set(stack, { y: 0, x: 0 });
      gsap.set(top, { opacity: 0 });
      gsap.set(low, { opacity: 1, scaleY: 1, svgOrigin: '64 91' });
    };
    REST();
    draw();
    let spin = null;
    toys.honey = {
      // One turn lays one ring: the stack sinks by a ring, seamlessly.
      play() {
        spin?.kill();
        spin = loop()
          .to(S, { ph: `+=${Math.PI * 2}`, duration: 1.6, ease: 'none', onUpdate: draw }, 0)
          .fromTo(stack, { y: 0 }, { y: 9, duration: 1.6, ease: 'none' }, 0)
          .fromTo(top, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.out' }, 0)
          .fromTo(low, { opacity: 1, scaleY: 1, svgOrigin: '64 91' }, { opacity: 0, scaleY: 0.5, svgOrigin: '64 91', duration: 1.6, ease: 'power1.in' }, 0);
        return spin;
      },
      rest() {
        spin?.kill();
        spin = null;
        gsap.to(S, { x: 64, duration: 0.6, ease: 'power2.out', overwrite: 'auto', onUpdate: draw });
        gsap.to(stack, { y: 0, x: 0, duration: 0.45, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(top, { opacity: 0, duration: 0.3, overwrite: 'auto' });
        gsap.to(low, { opacity: 1, scaleY: 1, svgOrigin: '64 91', duration: 0.3, overwrite: 'auto' });
      },
    };
    // The Lab calls only play and rest; the icon follows the pointer itself.
    if (!reduce) tile.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      const x = Math.max(30, Math.min(98, v.x + ((e.clientX - r.left) / r.width) * v.width));
      gsap.to(S, { x, duration: 0.5, ease: 'power2.out', overwrite: 'auto', onUpdate: draw });
      gsap.to(stack, { x: (x - 64) * 0.12, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
    });
  }
  return toys["honey"];
}
