// Menu icon: sorting. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"3.49 3.49 121.02 121.02"};

export const markup = `<defs><linearGradient id="sorting-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="sorting-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="sorting-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="sorting-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"></feGaussianBlur></filter><linearGradient id="sorting-c0" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" style="stop-color: oklch(0.6 0.13 278); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.5 0.18 278); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.34 0.17 278); stop-opacity: 1"></stop></linearGradient><linearGradient id="sorting-m0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.6 0.17 278); stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: oklch(0.6 0.17 278); stop-opacity: 0"></stop></linearGradient><linearGradient id="sorting-c1" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" style="stop-color: oklch(0.67 0.13 310.4); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.57 0.18 310.4); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.41 0.17 310.4); stop-opacity: 1"></stop></linearGradient><linearGradient id="sorting-m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.65 0.17 310.4); stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: oklch(0.65 0.17 310.4); stop-opacity: 0"></stop></linearGradient><linearGradient id="sorting-c2" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" style="stop-color: oklch(0.74 0.13 342.8); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.64 0.18 342.8); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.48 0.17 342.8); stop-opacity: 1"></stop></linearGradient><linearGradient id="sorting-m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.7 0.17 342.8); stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: oklch(0.7 0.17 342.8); stop-opacity: 0"></stop></linearGradient><linearGradient id="sorting-c3" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" style="stop-color: oklch(0.82 0.13 15.2); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.72 0.18 15.2); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.56 0.17 15.2); stop-opacity: 1"></stop></linearGradient><linearGradient id="sorting-m3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.75 0.17 15.2); stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: oklch(0.75 0.17 15.2); stop-opacity: 0"></stop></linearGradient><linearGradient id="sorting-c4" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" style="stop-color: oklch(0.89 0.13 47.6); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.79 0.18 47.6); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.63 0.17 47.6); stop-opacity: 1"></stop></linearGradient><linearGradient id="sorting-m4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.8 0.17 47.6); stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: oklch(0.8 0.17 47.6); stop-opacity: 0"></stop></linearGradient><linearGradient id="sorting-c5" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" style="stop-color: oklch(0.96 0.13 80); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.86 0.18 80); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.7 0.17 80); stop-opacity: 1"></stop></linearGradient><linearGradient id="sorting-m5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.85 0.17 80); stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: oklch(0.85 0.17 80); stop-opacity: 0"></stop></linearGradient></defs>
        <ellipse cx="64" cy="70" rx="44" ry="34" fill="oklch(0.55 0.15 330)" opacity="0.2" filter="url(#sorting-h)"></ellipse>
        <g class="rod" data-v="0"><ellipse cx="22.5" cy="96" rx="13.8" ry="5.17" fill="oklch(0.6 0.17 278)" opacity="0.5" filter="url(#sorting-g)"></ellipse><rect x="16.75" y="98" width="11.5" height="7.2" rx="1.5" fill="url(#sorting-m0)"></rect><path d="M16.75 96L16.75 77.75A5.75 5.75 0 0 1 28.25 77.75L28.25 96Z" fill="url(#sorting-c0)"></path><path d="M16.75 96L16.75 77.75A5.75 5.75 0 0 1 28.25 77.75L28.25 96Z" fill="url(#sorting-lit)"></path><path d="M16.75 96L16.75 77.75A5.75 5.75 0 0 1 28.25 77.75L28.25 96Z" fill="none" stroke="url(#sorting-rim)" stroke-width="2" stroke-linejoin="round"></path><path class="hot" d="M16.75 96L16.75 77.75A5.75 5.75 0 0 1 28.25 77.75L28.25 96Z" fill="#fff" opacity="0"></path><circle class="hot" cx="22.5" cy="78.33" r="7.13" fill="#fff" opacity="0"></circle></g><g class="rod" data-v="1"><ellipse cx="39.1" cy="96" rx="13.8" ry="5.17" fill="oklch(0.65 0.17 310.4)" opacity="0.5" filter="url(#sorting-g)"></ellipse><rect x="33.35" y="98" width="11.5" height="11.28" rx="1.5" fill="url(#sorting-m1)"></rect><path d="M33.35 96L33.35 64.15A5.75 5.75 0 0 1 44.85 64.15L44.85 96Z" fill="url(#sorting-c1)"></path><path d="M33.35 96L33.35 64.15A5.75 5.75 0 0 1 44.85 64.15L44.85 96Z" fill="url(#sorting-lit)"></path><path d="M33.35 96L33.35 64.15A5.75 5.75 0 0 1 44.85 64.15L44.85 96Z" fill="none" stroke="url(#sorting-rim)" stroke-width="2" stroke-linejoin="round"></path><path class="hot" d="M33.35 96L33.35 64.15A5.75 5.75 0 0 1 44.85 64.15L44.85 96Z" fill="#fff" opacity="0"></path><circle class="hot" cx="39.1" cy="64.72" r="7.13" fill="#fff" opacity="0"></circle></g><g class="rod" data-v="2"><ellipse cx="55.7" cy="96" rx="13.8" ry="5.17" fill="oklch(0.7 0.17 342.8)" opacity="0.5" filter="url(#sorting-g)"></ellipse><rect x="49.95" y="98" width="11.5" height="15.36" rx="1.5" fill="url(#sorting-m2)"></rect><path d="M49.95 96L49.95 50.55A5.75 5.75 0 0 1 61.45 50.55L61.45 96Z" fill="url(#sorting-c2)"></path><path d="M49.95 96L49.95 50.55A5.75 5.75 0 0 1 61.45 50.55L61.45 96Z" fill="url(#sorting-lit)"></path><path d="M49.95 96L49.95 50.55A5.75 5.75 0 0 1 61.45 50.55L61.45 96Z" fill="none" stroke="url(#sorting-rim)" stroke-width="2" stroke-linejoin="round"></path><path class="hot" d="M49.95 96L49.95 50.55A5.75 5.75 0 0 1 61.45 50.55L61.45 96Z" fill="#fff" opacity="0"></path><circle class="hot" cx="55.7" cy="51.13" r="7.13" fill="#fff" opacity="0"></circle></g><g class="rod" data-v="3"><ellipse cx="72.3" cy="96" rx="13.8" ry="5.17" fill="oklch(0.75 0.17 15.2)" opacity="0.5" filter="url(#sorting-g)"></ellipse><rect x="66.55" y="98" width="11.5" height="19.44" rx="1.5" fill="url(#sorting-m3)"></rect><path d="M66.55 96L66.55 36.95A5.75 5.75 0 0 1 78.05 36.95L78.05 96Z" fill="url(#sorting-c3)"></path><path d="M66.55 96L66.55 36.95A5.75 5.75 0 0 1 78.05 36.95L78.05 96Z" fill="url(#sorting-lit)"></path><path d="M66.55 96L66.55 36.95A5.75 5.75 0 0 1 78.05 36.95L78.05 96Z" fill="none" stroke="url(#sorting-rim)" stroke-width="2" stroke-linejoin="round"></path><path class="hot" d="M66.55 96L66.55 36.95A5.75 5.75 0 0 1 78.05 36.95L78.05 96Z" fill="#fff" opacity="0"></path><circle class="hot" cx="72.3" cy="37.53" r="7.13" fill="#fff" opacity="0"></circle></g><g class="rod" data-v="4"><ellipse cx="88.9" cy="96" rx="13.8" ry="5.17" fill="oklch(0.8 0.17 47.6)" opacity="0.5" filter="url(#sorting-g)"></ellipse><rect x="83.15" y="98" width="11.5" height="23.52" rx="1.5" fill="url(#sorting-m4)"></rect><path d="M83.15 96L83.15 23.35A5.75 5.75 0 0 1 94.65 23.35L94.65 96Z" fill="url(#sorting-c4)"></path><path d="M83.15 96L83.15 23.35A5.75 5.75 0 0 1 94.65 23.35L94.65 96Z" fill="url(#sorting-lit)"></path><path d="M83.15 96L83.15 23.35A5.75 5.75 0 0 1 94.65 23.35L94.65 96Z" fill="none" stroke="url(#sorting-rim)" stroke-width="2" stroke-linejoin="round"></path><path class="hot" d="M83.15 96L83.15 23.35A5.75 5.75 0 0 1 94.65 23.35L94.65 96Z" fill="#fff" opacity="0"></path><circle class="hot" cx="88.9" cy="23.92" r="7.13" fill="#fff" opacity="0"></circle></g><g class="rod" data-v="5"><ellipse cx="105.5" cy="96" rx="13.8" ry="5.17" fill="oklch(0.85 0.17 80)" opacity="0.5" filter="url(#sorting-g)"></ellipse><rect x="99.75" y="98" width="11.5" height="27.6" rx="1.5" fill="url(#sorting-m5)"></rect><path d="M99.75 96L99.75 9.75A5.75 5.75 0 0 1 111.25 9.75L111.25 96Z" fill="url(#sorting-c5)"></path><path d="M99.75 96L99.75 9.75A5.75 5.75 0 0 1 111.25 9.75L111.25 96Z" fill="url(#sorting-lit)"></path><path d="M99.75 96L99.75 9.75A5.75 5.75 0 0 1 111.25 9.75L111.25 96Z" fill="none" stroke="url(#sorting-rim)" stroke-width="2" stroke-linejoin="round"></path><path class="hot" d="M99.75 96L99.75 9.75A5.75 5.75 0 0 1 111.25 9.75L111.25 96Z" fill="#fff" opacity="0"></path><circle class="hot" cx="105.5" cy="10.32" r="7.13" fill="#fff" opacity="0"></circle></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'sorting');
  // Sorting sounds: six glass rods in a dusk ramp, one swap from sorted (icon spike sorting-1, A).
  // Play deals the rods; they sort one swap at a time, each swap a white flash.
  // Rest glides them back to the rest pose.
  {
    const svg = $('sorting').querySelector('svg');
    const rods = [...svg.querySelectorAll('.rod')];
    const hots = rods.map(r => [...r.querySelectorAll('.hot')]);
    const STEP = 16.6, COUNT = rods.length;
    // At rest rods 2 and 3 trade slots; their tips glint.
    const REST = [0, 1, 3, 2, 4, 5], GLINT = 0.85;
    let tl = null, wait = null, live = false;
    const to = (v, s, dur) => gsap.to(rods[v], { x: (s - v) * STEP, duration: dur, ease: 'power2.inOut' });
    const flash = (v, k = 1) => gsap.fromTo(hots[v], { opacity: 0.95 * k }, { opacity: 0, duration: 0.42, ease: 'power2.out', immediateRender: false });
    // A new order that is never the sorted one.
    const deal = () => {
      let p;
      do { p = Array.from({ length: COUNT }, (_, i) => i).sort(() => Math.random() - 0.5); } while (p.every((s, i) => s === i));
      return p;
    };
    const cycle = () => {
      if (!live) return;
      tl = gsap.timeline({ onComplete: () => { wait = gsap.delayedCall(0.5, cycle); } });
      const p = deal();
      p.forEach((s, v) => tl.add(to(v, s, 0.42), v * 0.03));
      tl.addLabel('sort', '+=0.15');
      // Bubble sort on the dealt order; each swap is one beat.
      const order = [];
      p.forEach((s, v) => { order[s] = v; });
      let beat = 0;
      for (let end = COUNT - 1; end > 0; end--) {
        for (let i = 0; i < end; i++) {
          if (order[i] > order[i + 1]) {
            const a = order[i], b = order[i + 1];
            order[i] = b; order[i + 1] = a;
            const at = `sort+=${(beat * 0.26).toFixed(2)}`;
            tl.add(to(a, i + 1, 0.22), at).add(to(b, i, 0.22), at).add(flash(a), at).add(flash(b), at);
            beat++;
          }
        }
      }
      tl.addLabel('done', `sort+=${(beat * 0.26 + 0.2).toFixed(2)}`);
      for (let v = 0; v < COUNT; v++) tl.add(flash(v, 0.7), `done+=${(v * 0.07).toFixed(2)}`);
    };
    toys.sorting = {
      play() { if (!live) { live = true; cycle(); } return { kill() {} }; },
      rest() {
        live = false;
        tl?.kill(); tl = null;
        wait?.kill(); wait = null;
        gsap.killTweensOf(rods);
        rods.forEach((_, v) => to(v, REST[v], 0.35));
        hots.forEach((h, v) => h.forEach((e, i) => gsap.to(e, { opacity: i && REST[v] !== v ? GLINT : 0, duration: 0.3 })));
      },
    };
  }
  return toys["sorting"];
}
