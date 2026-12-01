// Menu icon: eventhorizon. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-2.33 -6.33 132.65 132.65"};

export const markup = `<defs><linearGradient id="eventhorizon-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="eventhorizon-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="eventhorizon-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter><filter id="eventhorizon-f" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"></feGaussianBlur></filter>
          <radialGradient id="eventhorizon-sh" cx="0.4" cy="0.35" r="0.7"><stop offset="0" style="stop-color: oklch(0.2 0.02 280); stop-opacity: 1"></stop><stop offset="0.7" style="stop-color: oklch(0.07 0.008 280); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.03 0.004 280); stop-opacity: 1"></stop></radialGradient>
          <linearGradient id="eventhorizon-disc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.48 0.15 36); stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.7 0.16 55); stop-opacity: 1"></stop><stop offset="0.65" style="stop-color: oklch(0.9 0.1 78); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.99 0.02 95); stop-opacity: 1"></stop></linearGradient><linearGradient id="eventhorizon-arc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.52 0.16 40); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.78 0.14 64); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.98 0.04 92); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="eventhorizon-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.75 0.15 60); stop-opacity: 0.55"></stop><stop offset="1" style="stop-color: oklch(0.5 0.15 40); stop-opacity: 0"></stop></radialGradient>
          <clipPath id="eventhorizon-back"><rect x="0" y="0" width="128" height="66"></rect></clipPath>
          <clipPath id="eventhorizon-front"><rect x="0" y="66" width="128" height="64"></rect></clipPath></defs>
        <ellipse class="flare" cx="64" cy="64" rx="50" ry="30" fill="url(#eventhorizon-glow)" opacity="0" filter="url(#eventhorizon-f)"></ellipse>
        <ellipse cx="64" cy="64" rx="44" ry="24" fill="url(#eventhorizon-glow)" opacity="0.45" filter="url(#eventhorizon-f)"></ellipse>
        <g clip-path="url(#eventhorizon-back)"><path d="M7 66A57 12.5 0 1 1 121 66A57 12.5 0 1 1 7 66ZM39 66A25 4.8 0 1 0 89 66A25 4.8 0 1 0 39 66Z" fill="url(#eventhorizon-disc)" fill-rule="evenodd"></path><path d="M7 66A57 12.5 0 1 1 121 66A57 12.5 0 1 1 7 66ZM39 66A25 4.8 0 1 0 89 66A25 4.8 0 1 0 39 66Z" fill="url(#eventhorizon-lit)"></path><path d="M7 66A57 12.5 0 1 1 121 66A57 12.5 0 1 1 7 66ZM39 66A25 4.8 0 1 0 89 66A25 4.8 0 1 0 39 66Z" fill="none" stroke="url(#eventhorizon-rim)" stroke-width="2" stroke-linejoin="round"></path></g>
        <path d="M23 66A41 36 0 0 1 105 66L86.5 66A22.5 22 0 0 0 41.5 66Z" fill="url(#eventhorizon-arc)"></path><path d="M23 66A41 36 0 0 1 105 66L86.5 66A22.5 22 0 0 0 41.5 66Z" fill="url(#eventhorizon-lit)"></path><path d="M23 66A41 36 0 0 1 105 66L86.5 66A22.5 22 0 0 0 41.5 66Z" fill="none" stroke="url(#eventhorizon-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <circle cx="64" cy="64" r="19" fill="url(#eventhorizon-sh)"></circle>
        <circle cx="64" cy="64" r="19.6" fill="none" stroke="oklch(0.97 0.04 85)" stroke-width="2" opacity="0.9"></circle>
        <path d="M39 66A25 21 0 0 0 89 66L84.5 66A20.5 16.5 0 0 1 43.5 66Z" fill="url(#eventhorizon-arc)" opacity="0.95"></path>
        <g clip-path="url(#eventhorizon-front)"><path d="M7 66A57 12.5 0 1 1 121 66A57 12.5 0 1 1 7 66ZM39 66A25 4.8 0 1 0 89 66A25 4.8 0 1 0 39 66Z" fill="url(#eventhorizon-disc)" fill-rule="evenodd"></path><path d="M7 66A57 12.5 0 1 1 121 66A57 12.5 0 1 1 7 66ZM39 66A25 4.8 0 1 0 89 66A25 4.8 0 1 0 39 66Z" fill="url(#eventhorizon-lit)"></path><path d="M7 66A57 12.5 0 1 1 121 66A57 12.5 0 1 1 7 66ZM39 66A25 4.8 0 1 0 89 66A25 4.8 0 1 0 39 66Z" fill="none" stroke="url(#eventhorizon-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <ellipse class="streak" cx="64" cy="66" rx="47" ry="10" fill="none" stroke="oklch(0.5 0.14 42)" stroke-width="3" stroke-dasharray="34 22 12 26" opacity="0.3"></ellipse><ellipse class="streak" cx="64" cy="66" rx="36" ry="7.6" fill="none" stroke="oklch(0.5 0.14 42)" stroke-width="3" stroke-dasharray="22 30 40 18" opacity="0.24"></ellipse></g>
        <path class="stream" d="M112 14C104 30 96 50 86 64C76 76 52 78 38 70C28 64 34 58 46 57" fill="none" stroke="oklch(0.97 0.03 220)" stroke-width="3.4" stroke-linecap="round" opacity="0" style="stroke-dasharray: 0, 132.27; stroke-dashoffset: 0;"></path>
        <circle class="star" cx="112" cy="14" r="4" fill="#fff" opacity="0"></circle>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'eventhorizon');
  // Event horizon: a black hole and its lensed disc (icon spike eventhorizon-1, A).
  // Play drops a star in: it streams round the hole and the disc flares. Rest lets the flare fade.
  {
    const svg = $('eventhorizon').querySelector('svg');
    const star = svg.querySelector('.star'), path = svg.querySelector('.stream'), flare = svg.querySelector('.flare');
    const streaks = svg.querySelectorAll('.streak');
    const r2 = n => +n.toFixed(2);
    const L = path.getTotalLength(), SEG = 30;
    const p = { v: 0 };
    const draw = () => {
      const at = path.getPointAtLength(p.v * L);
      star.setAttribute('cx', r2(at.x)); star.setAttribute('cy', r2(at.y));
      path.style.strokeDasharray = `${r2(Math.min(SEG, p.v * L))} ${r2(L)}`;
      path.style.strokeDashoffset = r2(-Math.max(0, p.v * L - SEG));
    };
    draw();
    let tl = null, spin = null;
    toys.eventhorizon = {
      play() {
        if (tl) tl.kill();
        if (spin) spin.kill();
        p.v = 0; draw();
        spin = gsap.to(streaks, { strokeDashoffset: '-=120', duration: 3, repeat: -1, ease: 'none' });
        tl = gsap.timeline();
        tl.set([star, path], { opacity: 1 })
          .to(star, { attr: { r: 2.6 }, duration: 0.5, ease: 'power1.in' }, 0)
          .to(p, { v: 1, duration: 1.1, ease: 'power2.in', onUpdate: draw }, 0)
          .to(star, { opacity: 0, duration: 0.15 }, 0.95)
          .to(path, { opacity: 0, duration: 0.5 }, 1.0)
          .to(flare, { opacity: 1, duration: 0.25, ease: 'power2.out' }, 0.95)
          .to(flare, { opacity: 0.55, duration: 1.2, ease: 'sine.inOut' }, 1.25);
        return { kill() {} };
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to([star, path], { opacity: 0, duration: 0.2 });
        gsap.to(flare, { opacity: 0, duration: 0.9, ease: 'power2.out' });
        if (spin) { spin.kill(); spin = null; }
        gsap.to(streaks, { strokeDashoffset: '-=12', duration: 0.8, ease: 'power2.out' });
        gsap.set(star, { attr: { r: 4 }, delay: 0.2 });
      },
    };
  }
  return toys["eventhorizon"];
}
