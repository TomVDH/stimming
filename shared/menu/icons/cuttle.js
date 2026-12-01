// Menu icon: cuttle. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                        <defs>
                          <linearGradient id="cuttle-flesh" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stop-color="oklch(0.92 0.025 80)"/>
                            <stop offset="1" stop-color="oklch(0.8 0.055 25)"/>
                          </linearGradient>
                          <linearGradient id="cuttle-sheen" x1="0" y1="1" x2="1" y2="0">
                            <stop offset="0" stop-color="oklch(0.78 0.09 195)" stop-opacity="0"/>
                            <stop offset="0.45" stop-color="oklch(0.78 0.09 195)" stop-opacity="0.55"/>
                            <stop offset="0.7" stop-color="oklch(0.7 0.11 300)" stop-opacity="0.45"/>
                            <stop offset="1" stop-color="oklch(0.7 0.11 300)" stop-opacity="0"/>
                          </linearGradient>
                          <clipPath id="cuttle-clip"><path d="M121 64C121.3 70 118 76.8 114.8 82.3C111.7 87.8 107.1 93 102 97.1C97 101.2 90.8 105.1 84.5 107C78.1 108.9 70.8 108.6 64 108.7C57.2 108.7 50.3 108.7 43.4 107.2C36.6 105.7 28 103.8 23 99.7C18 95.5 15 88.2 13.3 82.3C11.6 76.3 12.7 70 13 64C13.3 58 12.9 51.9 15.1 46.4C17.2 40.8 21 35 25.7 30.6C30.4 26.3 36.7 22.8 43.1 20.1C49.5 17.5 57.1 14.6 64 14.7C70.9 14.7 78.9 17.3 84.8 20.4C90.7 23.5 94.6 28.9 99.4 33.2C104.1 37.5 109.5 41.2 113.1 46.3C116.7 51.4 120.7 58 121 64Z"/></clipPath>
                        </defs>
                        <path d="M121 64C121.3 70 118 76.8 114.8 82.3C111.7 87.8 107.1 93 102 97.1C97 101.2 90.8 105.1 84.5 107C78.1 108.9 70.8 108.6 64 108.7C57.2 108.7 50.3 108.7 43.4 107.2C36.6 105.7 28 103.8 23 99.7C18 95.5 15 88.2 13.3 82.3C11.6 76.3 12.7 70 13 64C13.3 58 12.9 51.9 15.1 46.4C17.2 40.8 21 35 25.7 30.6C30.4 26.3 36.7 22.8 43.1 20.1C49.5 17.5 57.1 14.6 64 14.7C70.9 14.7 78.9 17.3 84.8 20.4C90.7 23.5 94.6 28.9 99.4 33.2C104.1 37.5 109.5 41.2 113.1 46.3C116.7 51.4 120.7 58 121 64Z" fill="url(#cuttle-flesh)"/>
                        <g clip-path="url(#cuttle-clip)">
                          <rect id="cuttle-sheen-band" x="-20" y="-20" width="168" height="168" fill="url(#cuttle-sheen)" opacity="0.55"/>
                          <g id="cuttle-cells">
                            <circle cx="110.1" cy="52.7" r="1.7" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="98.4" cy="43.7" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="94.8" cy="42.8" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="82.9" cy="31.6" r="2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="79.1" cy="24.7" r="1.4" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="111.8" cy="71.7" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="102.5" cy="65.5" r="1.2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="94.7" cy="51.1" r="1.3" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="88" cy="50.8" r="2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="77.2" cy="39.5" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="73.3" cy="30.3" r="1.8" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="58.4" cy="23.8" r="1.1" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="104.6" cy="79" r="1.1" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="91.2" cy="70.2" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="84.6" cy="62.3" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="79.3" cy="54.2" r="2.2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="65.1" cy="48.8" r="2.1" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="66.6" cy="39.4" r="1.9" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="53.8" cy="33.7" r="1.2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="43.7" cy="28.5" r="1.7" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="101.4" cy="86" r="1.1" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="85.4" cy="75.1" r="1.2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="79.3" cy="67.2" r="1.3" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="70.2" cy="63.7" r="2.2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="65.7" cy="52.9" r="1.8" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="55" cy="52.6" r="1.8" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="48.8" cy="39.7" r="1.7" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="41.6" cy="34.1" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="91" cy="97.6" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="85.3" cy="85.9" r="1.1" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="73" cy="73.7" r="1.4" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="69.9" cy="71.7" r="1.8" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="52.9" cy="62.8" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="51.6" cy="55.9" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="43.9" cy="49.2" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="35.5" cy="42.5" r="1.3" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="76.5" cy="101.5" r="1.5" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="69.9" cy="92.9" r="1.1" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="65.7" cy="86.3" r="1.2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="58.5" cy="84.4" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="51.4" cy="72.4" r="2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="42.9" cy="63.8" r="2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="31.2" cy="62.9" r="1.4" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="25.1" cy="54.1" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="59.6" cy="92.2" r="1.1" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="54.7" cy="89.2" r="1.2" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="44.1" cy="78" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="30.7" cy="72.6" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="26.3" cy="63.1" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="47.3" cy="96.3" r="1.7" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="35.9" cy="93.5" r="1.8" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="28.2" cy="80.5" r="1.9" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="34.3" cy="100" r="1.6" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="28.1" cy="94" r="1.9" data-open="3.8" fill="oklch(0.83 0.14 85)"/>
                            <circle cx="73.9" cy="23.7" r="1.7" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="60.9" cy="31.6" r="1.6" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="42.5" cy="32.9" r="1.3" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="76.3" cy="37.3" r="4.2" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="62.3" cy="35.6" r="1.9" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="43.9" cy="48.9" r="2.1" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="36.3" cy="51" r="1.5" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="26.9" cy="63.7" r="2.2" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="92.6" cy="44.4" r="5.7" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="84.3" cy="52.6" r="5.1" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="72.2" cy="57.6" r="6.2" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="50.9" cy="64.5" r="6.2" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="39.4" cy="64.6" r="3.5" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="30.1" cy="71.4" r="3.3" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="102.2" cy="59.3" r="1.7" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="85.3" cy="67.1" r="2.1" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="74.8" cy="68.1" r="2.9" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="56.2" cy="72.6" r="6" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="43.3" cy="80.1" r="5.4" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="33.5" cy="81.6" r="6.1" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="102.9" cy="64.9" r="1.3" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="94.2" cy="67.5" r="1.4" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="84.2" cy="80.2" r="1.5" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="68.1" cy="88.6" r="1.4" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="52" cy="97.4" r="1.5" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="40.1" cy="95.5" r="3.4" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="110.5" cy="76.1" r="1.2" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="98.3" cy="87" r="1.4" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="81.3" cy="92.2" r="1.6" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="72.7" cy="95.9" r="1.5" data-open="6.2" fill="oklch(0.62 0.17 38)"/>
                            <circle cx="21.8" cy="46.8" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="48.4" cy="26" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="42.2" cy="35.9" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="41.4" cy="57.3" r="3.8" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="26.3" cy="77.7" r="8.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="68.3" cy="32.4" r="2.9" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="64.3" cy="56.1" r="10.5" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="46.7" cy="71.7" r="10.5" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="36" cy="79.5" r="10.5" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="94.2" cy="35.8" r="10.5" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="85.7" cy="44" r="10.5" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="73.6" cy="65.1" r="6.9" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="67.5" cy="74.8" r="3.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="52.9" cy="99" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="110.4" cy="58.6" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="100.4" cy="73.1" r="1.8" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="89.7" cy="87.2" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="75.6" cy="102.8" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                            <circle cx="109.8" cy="70.1" r="1.6" data-open="10.5" fill="oklch(0.37 0.07 45)" fill-opacity="0.82"/>
                          </g>
                        </g>
                      `;

export function draw(svg) {
  const { gsap, el, d, $, $$, toys } = context(svg, 'cuttle');
  // Cuttlefish skin: a patch of skin; cells swell in a wave that runs out from the pointer.
  // With no pointer, waves rise from a point that wanders over the patch.
  {
    const cells = [...$$('#cuttle-cells circle')].map(el => ({
      el, x: +el.getAttribute('cx'), y: +el.getAttribute('cy'), r0: +el.getAttribute('r'), r1: +el.dataset.open,
    }));
    const sheen = $('cuttle-sheen-band');
    let last = null, lastAt = 0, demo = null;
    // One wave: each cell opens as the front reaches it, then eases shut.
    const wave = p => {
      cells.forEach(c => {
        const d = Math.hypot(c.x - p[0], c.y - p[1]);
        gsap.timeline({ delay: d * 0.0065 })
          .to(c.el, { attr: { r: Math.max(c.r1 * 0.9, c.r0) }, duration: 0.16, ease: 'power2.out', overwrite: 'auto' })
          .to(c.el, { attr: { r: c.r0 }, duration: 0.7, ease: 'sine.inOut' });
      });
      last = p;
      lastAt = performance.now();
    };
    // The sheen slides as the pointer moves, as if the light's angle turns.
    const tilt = p => gsap.to(sheen, { x: p ? (p[0] - 64) * 0.25 : 0, y: p ? (p[1] - 64) * 0.25 : 0, duration: 0.5, ease: 'power2.out', overwrite: true });
    toys.cuttle = {
      enter(p) {
        tilt(p);
        if (p) { wave(p); return; }
        demo?.kill();
        let k = 0;
        const go = () => { const a = k++ * 2.4; wave([64 + 26 * Math.cos(a), 62 + 20 * Math.sin(a)]); demo = gsap.delayedCall(1.3, go); };
        go();
      },
      // The pointer takes over from the demo; a new wave starts once it has moved far enough.
      move(p) {
        if (!p) return;
        if (demo) { demo.kill(); demo = null; }
        tilt(p);
        if (!last || (Math.hypot(p[0] - last[0], p[1] - last[1]) > 14 && performance.now() - lastAt > 220)) wave(p);
      },
      leave() {
        demo?.kill();
        demo = null;
        last = null;
        tilt(null);
        cells.forEach(c => gsap.to(c.el, { attr: { r: c.r0 }, duration: 0.5, ease: 'sine.out', overwrite: true }));
      },
      play() { toys.cuttle.enter(null); return { kill() {} }; },
      rest() { toys.cuttle.leave(); },
    };
    // The Lab calls play and rest only; the icon follows the pointer itself.
    const el = $('cuttle'), svg = el.querySelector('svg');
    el.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      toys.cuttle.move([v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height]);
    });
  }
  return toys["cuttle"];
}
