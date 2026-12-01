// Menu icon: icebreach. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-10.47 -17.47 148.95 148.95"};

export const markup = `<defs><linearGradient id="icebreach-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="icebreach-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="icebreach-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter>
    <linearGradient id="icebreach-sail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.36 0.012 255); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.13 0.01 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="icebreach-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.98 0.008 240); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.84 0.025 245); stop-opacity: 1"></stop></linearGradient><linearGradient id="icebreach-cut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.74 0.09 215); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.48 0.1 232); stop-opacity: 1"></stop></linearGradient><linearGradient id="icebreach-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.26 0.03 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.1 0.02 260); stop-opacity: 1"></stop></linearGradient>
    <linearGradient id="icebreach-pow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.99 0.006 240); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.84 0.02 245); stop-opacity: 1"></stop></linearGradient><linearGradient id="icebreach-powd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.72 0.02 245); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.58 0.03 250); stop-opacity: 1"></stop></linearGradient>
    <radialGradient id="icebreach-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.62 0.07 245); stop-opacity: 0.5"></stop><stop offset="0.55" style="stop-color: oklch(0.42 0.06 250); stop-opacity: 0.18"></stop><stop offset="1" style="stop-color: oklch(0.3 0.05 255); stop-opacity: 0"></stop></radialGradient>
    <linearGradient id="icebreach-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: #fff; stop-opacity: 0"></stop><stop offset="0.45" style="stop-color: #fff; stop-opacity: 0.32"></stop><stop offset="0.55" style="stop-color: #fff; stop-opacity: 0.32"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient></defs>
        <ellipse cx="66" cy="58" rx="60" ry="46" fill="url(#icebreach-halo)"></ellipse>
        <ellipse cx="64" cy="100" rx="62" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#icebreach-b)"></ellipse>
        <path d="M24 86Q64 82 106 86L106 96Q64 100 24 96Z" fill="url(#icebreach-water)"></path><path d="M24 86Q64 82 106 86L106 96Q64 100 24 96Z" fill="url(#icebreach-lit)"></path><path d="M24 86Q64 82 106 86L106 96Q64 100 24 96Z" fill="none" stroke="url(#icebreach-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <g class="sail" transform="translate(0 0)">
          <path d="M66 40L66 26M74 40L74 30M84 40L84 22M91 40L91 31" stroke="oklch(0.3 0.012 258)" stroke-width="3" stroke-linecap="round"></path>
          <path d="M8 84L34 70Q44 64 52 60L56 44Q57 40 61 40L98 40Q103 40 104 45L112 84Z" fill="url(#icebreach-sail)"></path><path d="M8 84L34 70Q44 64 52 60L56 44Q57 40 61 40L98 40Q103 40 104 45L112 84Z" fill="url(#icebreach-lit)"></path><path d="M8 84L34 70Q44 64 52 60L56 44Q57 40 61 40L98 40Q103 40 104 45L112 84Z" fill="none" stroke="url(#icebreach-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M58 47Q60 43 64 43L96 43Q99 43 100 46L101 52L58 52Z" fill="url(#icebreach-sheen)" opacity="0.7"></path>
          <path d="M40 66L54 58L55 63L42 70Z" fill="#fff" opacity="0.12"></path>
        </g>
        <g class="cap" transform="translate(0 0) rotate(0 70 40)"><path d="M60 40L78 34L80 39L62 45Z" fill="url(#icebreach-snow)"></path><path d="M62 45L80 39L80.5 42L62.5 48Z" fill="url(#icebreach-cut)"></path></g>
        <g class="slL" transform="rotate(0 20 92)" data-o="20 92"><path d="M14 84L44 66L48 72L20 92Z" fill="url(#icebreach-snow)"></path><path d="M14 84L44 66L48 72L20 92Z" fill="url(#icebreach-lit)"></path><path d="M14 84L44 66L48 72L20 92Z" fill="none" stroke="url(#icebreach-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M20 92L48 72L49 77L22 96Z" fill="url(#icebreach-cut)"></path></g>
        <g class="slR" transform="rotate(0 114 92)" data-o="114 92"><path d="M86 70L118 82L114 92L84 78Z" fill="url(#icebreach-snow)"></path><path d="M86 70L118 82L114 92L84 78Z" fill="url(#icebreach-lit)"></path><path d="M86 70L118 82L114 92L84 78Z" fill="none" stroke="url(#icebreach-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M84 78L114 92L112 96L83 83Z" fill="url(#icebreach-cut)"></path></g>
        <path d="M0 80L28 80L26 92L0 93ZM102 80L128 79L128 93L104 92Z" fill="url(#icebreach-snow)"></path><path d="M0 80L28 80L26 92L0 93ZM102 80L128 79L128 93L104 92Z" fill="url(#icebreach-lit)"></path><path d="M0 80L28 80L26 92L0 93ZM102 80L128 79L128 93L104 92Z" fill="none" stroke="url(#icebreach-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M28 80L26 92L22 92L24 80ZM102 80L104 92L108 92L106 80Z" fill="url(#icebreach-cut)"></path>
        <g class="pow" opacity="0"><path class="sp" fill="url(#icebreach-powd)" opacity="0.9" d="M19.48 83.4A5.63 5.63 0 1 0 8.23 83.4A5.63 5.63 0 1 0 19.48 83.4ZM29.13 79.02A6.75 6.75 0 1 0 15.63 79.02A6.75 6.75 0 1 0 29.13 79.02ZM33.76 81.12A3.6 3.6 0 1 0 26.56 81.12A3.6 3.6 0 1 0 33.76 81.12ZM45.31 80.01A8.17 8.17 0 1 0 28.96 80.01A8.17 8.17 0 1 0 45.31 80.01ZM47.04 73.63A3.05 3.05 0 1 0 40.94 73.63A3.05 3.05 0 1 0 47.04 73.63ZM59.24 76.97A7.73 7.73 0 1 0 43.77 76.97A7.73 7.73 0 1 0 59.24 76.97ZM64.26 80.17A4.38 4.38 0 1 0 55.49 80.17A4.38 4.38 0 1 0 64.26 80.17ZM74.25 73.61A5.76 5.76 0 1 0 62.73 73.61A5.76 5.76 0 1 0 74.25 73.61ZM83.15 74.72A6.63 6.63 0 1 0 69.9 74.72A6.63 6.63 0 1 0 83.15 74.72ZM87.36 80.94A3.68 3.68 0 1 0 80 80.94A3.68 3.68 0 1 0 87.36 80.94ZM98.61 77.65A8.14 8.14 0 1 0 82.34 77.65A8.14 8.14 0 1 0 98.61 77.65ZM100.78 76.87A3.03 3.03 0 1 0 94.73 76.87A3.03 3.03 0 1 0 100.78 76.87ZM113.72 82.57A7.81 7.81 0 1 0 98.1 82.57A7.81 7.81 0 1 0 113.72 82.57ZM118.82 83.87A4.27 4.27 0 1 0 110.28 83.87A4.27 4.27 0 1 0 118.82 83.87Z"></path><path class="sq" fill="url(#icebreach-pow)" opacity="0.92" d="M17.04 81.8A4.39 4.39 0 1 0 8.27 81.8A4.39 4.39 0 1 0 17.04 81.8ZM26.44 77.42A5.26 5.26 0 1 0 15.92 77.42A5.26 5.26 0 1 0 26.44 77.42ZM31.76 79.52A2.81 2.81 0 1 0 26.15 79.52A2.81 2.81 0 1 0 31.76 79.52ZM42.31 78.41A6.37 6.37 0 1 0 29.56 78.41A6.37 6.37 0 1 0 42.31 78.41ZM45.17 72.03A2.38 2.38 0 1 0 40.41 72.03A2.38 2.38 0 1 0 45.17 72.03ZM56.34 75.37A6.03 6.03 0 1 0 44.27 75.37A6.03 6.03 0 1 0 56.34 75.37ZM62.09 78.57A3.42 3.42 0 1 0 55.25 78.57A3.42 3.42 0 1 0 62.09 78.57ZM71.78 72.01A4.49 4.49 0 1 0 62.8 72.01A4.49 4.49 0 1 0 71.78 72.01ZM80.49 73.12A5.17 5.17 0 1 0 70.15 73.12A5.17 5.17 0 1 0 80.49 73.12ZM85.35 79.34A2.87 2.87 0 1 0 79.61 79.34A2.87 2.87 0 1 0 85.35 79.34ZM95.62 76.05A6.35 6.35 0 1 0 82.93 76.05A6.35 6.35 0 1 0 95.62 76.05ZM98.92 75.27A2.36 2.36 0 1 0 94.19 75.27A2.36 2.36 0 1 0 98.92 75.27ZM110.81 80.97A6.09 6.09 0 1 0 98.62 80.97A6.09 6.09 0 1 0 110.81 80.97ZM116.68 82.27A3.33 3.33 0 1 0 110.02 82.27A3.33 3.33 0 1 0 116.68 82.27Z"></path><path class="sq" fill="url(#icebreach-lit)" d="M17.04 81.8A4.39 4.39 0 1 0 8.27 81.8A4.39 4.39 0 1 0 17.04 81.8ZM26.44 77.42A5.26 5.26 0 1 0 15.92 77.42A5.26 5.26 0 1 0 26.44 77.42ZM31.76 79.52A2.81 2.81 0 1 0 26.15 79.52A2.81 2.81 0 1 0 31.76 79.52ZM42.31 78.41A6.37 6.37 0 1 0 29.56 78.41A6.37 6.37 0 1 0 42.31 78.41ZM45.17 72.03A2.38 2.38 0 1 0 40.41 72.03A2.38 2.38 0 1 0 45.17 72.03ZM56.34 75.37A6.03 6.03 0 1 0 44.27 75.37A6.03 6.03 0 1 0 56.34 75.37ZM62.09 78.57A3.42 3.42 0 1 0 55.25 78.57A3.42 3.42 0 1 0 62.09 78.57ZM71.78 72.01A4.49 4.49 0 1 0 62.8 72.01A4.49 4.49 0 1 0 71.78 72.01ZM80.49 73.12A5.17 5.17 0 1 0 70.15 73.12A5.17 5.17 0 1 0 80.49 73.12ZM85.35 79.34A2.87 2.87 0 1 0 79.61 79.34A2.87 2.87 0 1 0 85.35 79.34ZM95.62 76.05A6.35 6.35 0 1 0 82.93 76.05A6.35 6.35 0 1 0 95.62 76.05ZM98.92 75.27A2.36 2.36 0 1 0 94.19 75.27A2.36 2.36 0 1 0 98.92 75.27ZM110.81 80.97A6.09 6.09 0 1 0 98.62 80.97A6.09 6.09 0 1 0 110.81 80.97ZM116.68 82.27A3.33 3.33 0 1 0 110.02 82.27A3.33 3.33 0 1 0 116.68 82.27Z"></path></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'icebreach');
  // Ice breach: the black Akula sail broken up through a floe (icon spike icebreach-1, A).
  // Play surfaces her: the sail and its snow cap rise, the slabs tip back, powder puffs up. Rest takes her down.
  {
    const svg = $('icebreach').querySelector('svg');
    const sail = svg.querySelector('.sail'), cap = svg.querySelector('.cap'), pow = svg.querySelector('.pow');
    const sl = svg.querySelector('.slL'), sr = svg.querySelector('.slR');
    const ol = sl.dataset.o, or = sr.dataset.o;
    let tl = null;
    toys.icebreach = {
      play() {
        if (tl) tl.kill();
        tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8, yoyo: true })
          .to([sail, cap], { y: -11, duration: 1.1, ease: 'power2.out' })
          .to(sl, { rotation: -9, svgOrigin: ol, duration: 0.9, ease: 'back.out(2)' }, 0.15)
          .to(sr, { rotation: 9, svgOrigin: or, duration: 0.9, ease: 'back.out(2)' }, 0.2)
          .fromTo(pow, { opacity: 0, scaleY: 0.4, svgOrigin: '64 86' }, { opacity: 1, scaleY: 1, svgOrigin: '64 86', duration: 0.7, ease: 'power2.out' }, 0.2);
        return tl;
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to([sail, cap], { y: 0, duration: 0.5, ease: 'power2.inOut' });
        gsap.to(sl, { rotation: 0, svgOrigin: ol, duration: 0.45 });
        gsap.to(sr, { rotation: 0, svgOrigin: or, duration: 0.45 });
        gsap.to(pow, { opacity: 0, duration: 0.3 });
      },
    };
  }
  return toys["icebreach"];
}
