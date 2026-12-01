// Menu icon: cloudbottle. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"1.75 0.25 124.51 124.51"};

export const markup = `<defs><linearGradient id="cloudbottle-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="cloudbottle-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="cloudbottle-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="cloudbottle-s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.3"></feGaussianBlur></filter><filter id="cloudbottle-w" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"></feGaussianBlur></filter>
          <linearGradient id="cloudbottle-glass" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" style="stop-color: oklch(0.36 0.03 215); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.025 230); stop-opacity: 1"></stop></linearGradient><linearGradient id="cloudbottle-rubber" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.52 0.15 28); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.32 0.11 25); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="cloudbottle-puff" gradientUnits="userSpaceOnUse" x1="34" y1="48" x2="96" y2="108"><stop offset="0" style="stop-color: oklch(0.99 0.004 240); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.92 0.008 240); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.74 0.014 240); stop-opacity: 1"></stop></linearGradient><linearGradient id="cloudbottle-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.48 0.06 200); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.3 0.05 210); stop-opacity: 1"></stop></linearGradient></defs>
        <ellipse cx="64" cy="115" rx="44" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#cloudbottle-b)"></ellipse>
        <g>
        <g class="wisp" opacity="0" filter="url(#cloudbottle-w)"><circle cx="64" cy="5" r="5" fill="oklch(0.97 0.005 240)"></circle><circle cx="61" cy="-1" r="4" fill="oklch(0.97 0.005 240)"></circle><circle cx="66" cy="-6" r="3.2" fill="oklch(0.97 0.005 240)"></circle></g>
        <path d="M36 114C28 114 24 110 24 102L24 68C24 50 40 41 53 37L53 25L75 25L75 37C88 41 104 50 104 68L104 102C104 110 100 114 92 114Z" fill="url(#cloudbottle-glass)"></path><path d="M36 114C28 114 24 110 24 102L24 68C24 50 40 41 53 37L53 25L75 25L75 37C88 41 104 50 104 68L104 102C104 110 100 114 92 114Z" fill="url(#cloudbottle-lit)"></path><path d="M36 114C28 114 24 110 24 102L24 68C24 50 40 41 53 37L53 25L75 25L75 37C88 41 104 50 104 68L104 102C104 110 100 114 92 114Z" fill="none" stroke="url(#cloudbottle-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <clipPath id="cloudbottle-in"><path d="M38 110C32 110 28 107 28 101L28 69C28 53 43 45 57 40L57 28L71 28L71 40C85 45 100 53 100 69L100 101C100 107 96 110 90 110Z"></path></clipPath>
        <g clip-path="url(#cloudbottle-in)">
          <rect x="20" y="99" width="90" height="16" fill="url(#cloudbottle-water)"></rect>
          <g class="cloud" filter="url(#cloudbottle-s)"><circle cx="50" cy="60" r="10" fill="url(#cloudbottle-puff)"></circle><circle cx="64" cy="52" r="11" fill="url(#cloudbottle-puff)"></circle><circle cx="78" cy="58" r="10" fill="url(#cloudbottle-puff)"></circle><circle cx="40" cy="70" r="9" fill="url(#cloudbottle-puff)"></circle><circle cx="90" cy="70" r="9" fill="url(#cloudbottle-puff)"></circle><circle cx="64" cy="64" r="14" fill="url(#cloudbottle-puff)"></circle><circle cx="70" cy="72" r="13" fill="url(#cloudbottle-puff)"></circle><circle cx="52" cy="76" r="12" fill="url(#cloudbottle-puff)"></circle><circle cx="44" cy="84" r="16" fill="url(#cloudbottle-puff)"></circle><circle cx="64" cy="78" r="18" fill="url(#cloudbottle-puff)"></circle><circle cx="84" cy="84" r="15" fill="url(#cloudbottle-puff)"></circle><circle cx="56" cy="96" r="14" fill="url(#cloudbottle-puff)"></circle><circle cx="76" cy="96" r="14" fill="url(#cloudbottle-puff)"></circle><circle cx="38" cy="96" r="10" fill="url(#cloudbottle-puff)"></circle><circle cx="92" cy="96" r="9" fill="url(#cloudbottle-puff)"></circle></g>
          <path d="M28 99L100 99" stroke="oklch(0.9 0.03 200)" stroke-width="1.6" opacity="0.6"></path>
        </g>
        <path d="M31 66C31 54 38 48 46 45" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity="0.55"></path>
        <path d="M30 76L30 100" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.35"></path>
        <path d="M50 26Q50 23 53 23L75 23Q78 23 78 26Q78 29 75 29L53 29Q50 29 50 26Z" fill="url(#cloudbottle-glass)"></path><path d="M50 26Q50 23 53 23L75 23Q78 23 78 26Q78 29 75 29L53 29Q50 29 50 26Z" fill="none" stroke="url(#cloudbottle-rim)" stroke-width="2"></path>
        <g class="stop"><path d="M55 28L73 28L77 12Q77 9 74 9L54 9Q51 9 51 12Z" fill="url(#cloudbottle-rubber)"></path><path d="M55 28L73 28L77 12Q77 9 74 9L54 9Q51 9 51 12Z" fill="url(#cloudbottle-lit)"></path><path d="M55 28L73 28L77 12Q77 9 74 9L54 9Q51 9 51 12Z" fill="none" stroke="url(#cloudbottle-rim)" stroke-width="2" stroke-linejoin="round"></path></g>
      </g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'cloudbottle');
  // Cloud in a bottle: a glass jug full of cloud, sealed with a red stopper (icon spike cloudbottle-1, A).
  // Play pops the stopper and puffs a wisp from the mouth, again and again. Rest seats the stopper.
  {
    const svg = $('cloudbottle').querySelector('svg');
    const stop = svg.querySelector('.stop'), wisp = svg.querySelector('.wisp'), cloud = svg.querySelector('.cloud');
    let tl = null;
    toys.cloudbottle = {
      play() {
        if (tl) tl.kill();
        tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
        tl.to(stop, { y: -9, rotation: -16, transformOrigin: '50% 100%', duration: 0.22, ease: 'power3.out' })
          .fromTo(wisp, { opacity: 0, y: 6, scale: 0.6, transformOrigin: '50% 100%' }, { opacity: 0.85, y: -4, scale: 1, duration: 0.35, ease: 'power2.out' }, '<0.04')
          .fromTo(cloud, { scale: 0.94, opacity: 0.75, transformOrigin: '50% 70%' }, { scale: 1, opacity: 1, duration: 0.25, ease: 'power2.out' }, '<')
          .to(stop, { y: -3, rotation: -10, duration: 0.3, ease: 'bounce.out' })
          .to(wisp, { opacity: 0, y: -14, duration: 0.7, ease: 'sine.in' }, '<');
        return { kill() {} };
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to(stop, { y: 0, rotation: 0, duration: 0.3, ease: 'power2.out' });
        gsap.to(wisp, { opacity: 0, duration: 0.3 });
        gsap.to(cloud, { scale: 1, opacity: 1, duration: 0.3 });
      },
    };
  }
  return toys["cloudbottle"];
}
