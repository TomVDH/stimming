// Menu icon: rosewindow. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0.58 0.08 126.84 126.84"};

export const markup = `<defs><linearGradient id="rosewindow-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="rosewindow-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="rosewindow-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="rosewindow-p" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"></feGaussianBlur></filter>
        <linearGradient id="rosewindow-stone" x1="0.1" y1="0" x2="0.7" y2="1"><stop offset="0" style="stop-color: oklch(0.88 0.022 82); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.03 70); stop-opacity: 1"></stop></linearGradient><linearGradient id="rosewindow-trac" x1="0.2" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.34 0.02 262); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.018 268); stop-opacity: 1"></stop></linearGradient>
        <linearGradient id="rosewindow-blue" x1="0.2" y1="0" x2="0.7" y2="1"><stop offset="0" style="stop-color: oklch(0.68 0.16 252); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.38 0.19 266); stop-opacity: 1"></stop></linearGradient><linearGradient id="rosewindow-ruby" x1="0.2" y1="0" x2="0.7" y2="1"><stop offset="0" style="stop-color: oklch(0.66 0.22 27); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.42 0.18 22); stop-opacity: 1"></stop></linearGradient><linearGradient id="rosewindow-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.9 0.14 88); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.7 0.15 66); stop-opacity: 1"></stop></linearGradient>
        <radialGradient id="rosewindow-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.6 0.17 285); stop-opacity: 0.75"></stop><stop offset="1" style="stop-color: oklch(0.5 0.17 285); stop-opacity: 0"></stop></radialGradient><radialGradient id="rosewindow-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.85"></stop><stop offset="0.45" style="stop-color: #fff; stop-opacity: 0.25"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><linearGradient id="rosewindow-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.7 0.12 280); stop-opacity: 0.32"></stop><stop offset="1" style="stop-color: oklch(0.6 0.15 280); stop-opacity: 0.04"></stop></linearGradient></defs>
      <path class="shaft" d="M46 76L82 76L102 110L54 110Z" fill="url(#rosewindow-shaft)" filter="url(#rosewindow-p)"></path>
      <g class="pool" data-base="translate(64 110)" transform="translate(64 110) translate(14 0)">
        <ellipse cx="0" cy="0" rx="30" ry="6.2" fill="oklch(0.55 0.18 268)" opacity="0.75" filter="url(#rosewindow-p)"></ellipse>
        <ellipse cx="-9" cy="0.4" rx="9" ry="3" fill="oklch(0.62 0.22 27)" opacity="0.85" filter="url(#rosewindow-p)"></ellipse>
        <ellipse cx="10" cy="-0.4" rx="8" ry="2.6" fill="oklch(0.62 0.22 27)" opacity="0.8" filter="url(#rosewindow-p)"></ellipse>
        <ellipse cx="0" cy="0" rx="4.4" ry="1.8" fill="oklch(0.9 0.14 85)" opacity="0.9" filter="url(#rosewindow-p)"></ellipse>
        <ellipse cx="-22" cy="0.6" rx="4" ry="1.6" fill="oklch(0.85 0.14 85)" opacity="0.6" filter="url(#rosewindow-p)"></ellipse></g>
      
      <circle class="halo" cx="64" cy="55" r="47" fill="url(#rosewindow-halo)" opacity="0.45" filter="url(#rosewindow-b)"></circle>
      <path d="M20 55a44 44 0 1 0 88 0a44 44 0 1 0 -88 0Z" fill="url(#rosewindow-stone)"></path><path d="M20 55a44 44 0 1 0 88 0a44 44 0 1 0 -88 0Z" fill="url(#rosewindow-lit)"></path><path d="M20 55a44 44 0 1 0 88 0a44 44 0 1 0 -88 0Z" fill="none" stroke="url(#rosewindow-rim)" stroke-width="2" stroke-linejoin="round"></path>
      <path d="M24.4 55a39.6 39.6 0 1 0 79.2 0a39.6 39.6 0 1 0 -79.2 0Z" fill="url(#rosewindow-trac)"></path>
      <circle cx="69.43" cy="13.76" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="79.92" cy="16.57" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="89.32" cy="22" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="97" cy="29.68" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="102.43" cy="39.08" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="105.24" cy="49.57" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="105.24" cy="60.43" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="102.43" cy="70.92" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="97" cy="80.32" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="89.32" cy="88" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="79.92" cy="93.43" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="69.43" cy="96.24" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="58.57" cy="96.24" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="48.08" cy="93.43" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="38.68" cy="88" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="31" cy="80.32" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="25.57" cy="70.92" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="22.76" cy="60.43" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="22.76" cy="49.57" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="25.57" cy="39.08" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="31" cy="29.68" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="38.68" cy="22" r="1.55" fill="url(#rosewindow-ruby)"></circle><circle cx="48.08" cy="16.57" r="1.55" fill="url(#rosewindow-blue)"></circle><circle cx="58.57" cy="13.76" r="1.55" fill="url(#rosewindow-ruby)"></circle>
      <clipPath id="rosewindow-gl"><path d="M61.7 40.5L57.8 26.5Q58.11 21.5 64 17Q69.89 21.5 70.2 26.5L66.3 40.5ZM69.26 41.29L72.88 27.22Q75.65 23.04 83 22.09Q85.85 28.93 83.62 33.42L73.24 43.59ZM75.41 45.76L85.58 35.38Q90.07 33.15 96.91 36Q95.96 43.35 91.78 46.12L77.71 49.74ZM78.5 52.7L92.5 48.8Q97.5 49.11 102 55Q97.5 60.89 92.5 61.2L78.5 57.3ZM77.71 60.26L91.78 63.88Q95.96 66.65 96.91 74Q90.07 76.85 85.58 74.62L75.41 64.24ZM73.24 66.41L83.62 76.58Q85.85 81.07 83 87.91Q75.65 86.96 72.88 82.78L69.26 68.71ZM66.3 69.5L70.2 83.5Q69.89 88.5 64 93Q58.11 88.5 57.8 83.5L61.7 69.5ZM58.74 68.71L55.12 82.78Q52.35 86.96 45 87.91Q42.15 81.07 44.38 76.58L54.76 66.41ZM52.59 64.24L42.42 74.62Q37.93 76.85 31.09 74Q32.04 66.65 36.22 63.88L50.29 60.26ZM49.5 57.3L35.5 61.2Q30.5 60.89 26 55Q30.5 49.11 35.5 48.8L49.5 52.7ZM50.29 49.74L36.22 46.12Q32.04 43.35 31.09 36Q37.93 33.15 42.42 35.38L52.59 45.76ZM54.76 43.59L44.38 33.42Q42.15 28.93 45 22.09Q52.35 23.04 55.12 27.22L58.74 41.29ZM70.27 20.03a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM86.5 29.4a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM95.87 45.63a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM95.87 64.37a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM86.5 80.6a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM70.27 89.97a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM51.53 89.97a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM35.3 80.6a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM25.93 64.37a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM25.93 45.63a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM35.3 29.4a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM51.53 20.03a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0 -6.2 0ZM54.4 55a9.6 9.6 0 1 0 19.2 0a9.6 9.6 0 1 0 -19.2 0Z"></path></clipPath>
      <g clip-path="url(#rosewindow-gl)">
        <rect x="24" y="15" width="80" height="80" fill="url(#rosewindow-blue)"></rect>
        <circle cx="73.37" cy="20.03" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="73.37" cy="20.03" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="89.6" cy="29.4" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="89.6" cy="29.4" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="98.97" cy="45.63" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="98.97" cy="45.63" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="98.97" cy="64.37" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="98.97" cy="64.37" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="89.6" cy="80.6" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="89.6" cy="80.6" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="73.37" cy="89.97" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="73.37" cy="89.97" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="54.63" cy="89.97" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="54.63" cy="89.97" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="38.4" cy="80.6" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="38.4" cy="80.6" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="29.03" cy="64.37" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="29.03" cy="64.37" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="29.03" cy="45.63" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="29.03" cy="45.63" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="38.4" cy="29.4" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="38.4" cy="29.4" r="1.2" fill="url(#rosewindow-gold)"></circle><circle cx="54.63" cy="20.03" r="3.1" fill="url(#rosewindow-ruby)"></circle><circle cx="54.63" cy="20.03" r="1.2" fill="url(#rosewindow-gold)"></circle>
        <circle cx="64" cy="30" r="4.2" fill="url(#rosewindow-ruby)"></circle><circle cx="76.5" cy="33.35" r="4.2" fill="url(#rosewindow-gold)"></circle><circle cx="85.65" cy="42.5" r="4.2" fill="url(#rosewindow-ruby)"></circle><circle cx="89" cy="55" r="4.2" fill="url(#rosewindow-ruby)"></circle><circle cx="85.65" cy="67.5" r="4.2" fill="url(#rosewindow-gold)"></circle><circle cx="76.5" cy="76.65" r="4.2" fill="url(#rosewindow-ruby)"></circle><circle cx="64" cy="80" r="4.2" fill="url(#rosewindow-ruby)"></circle><circle cx="51.5" cy="76.65" r="4.2" fill="url(#rosewindow-gold)"></circle><circle cx="42.35" cy="67.5" r="4.2" fill="url(#rosewindow-ruby)"></circle><circle cx="39" cy="55" r="4.2" fill="url(#rosewindow-ruby)"></circle><circle cx="42.35" cy="42.5" r="4.2" fill="url(#rosewindow-gold)"></circle><circle cx="51.5" cy="33.35" r="4.2" fill="url(#rosewindow-ruby)"></circle>
        <circle cx="64" cy="55" r="9.6" fill="url(#rosewindow-ruby)"></circle>
        <circle cx="66.4" cy="52.6" r="2.7" fill="url(#rosewindow-gold)"></circle><circle cx="66.4" cy="57.4" r="2.7" fill="url(#rosewindow-gold)"></circle><circle cx="61.6" cy="57.4" r="2.7" fill="url(#rosewindow-gold)"></circle><circle cx="61.6" cy="52.6" r="2.7" fill="url(#rosewindow-gold)"></circle>
        <circle cx="64" cy="55" r="1.9" fill="url(#rosewindow-blue)"></circle>
        <circle class="sun" data-k="1" cx="34" cy="41" r="34" fill="url(#rosewindow-sun)" opacity="0.5"></circle>
      </g>
      <path d="M20 55a44 44 0 1 0 88 0a44 44 0 1 0 -88 0Z" fill="url(#rosewindow-lit)"></path>
      <path d="M20 55a44 44 0 1 0 88 0a44 44 0 1 0 -88 0Z" fill="none" stroke="url(#rosewindow-rim)" stroke-width="2"></path>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'rosewindow');
  // Rose window: a Gothic rose, its light pooled below (icon spike rosewindow-1, A).
  // Play moves the sun behind the glass: the panes glow, the pool slides and stretches. Rest eases back.
  {
    const svg = $('rosewindow').querySelector('svg');
    const sun = svg.querySelector('.sun'), halo = svg.querySelector('.halo'), pl = svg.querySelector('.pool'), sh = svg.querySelector('.shaft');
    const r2 = n => +n.toFixed(2);
    const cx0 = +sun.getAttribute('cx');
    const st = { s: 0 };
    const draw = () => {
      const s = st.s, x = 78 - 28 * s, w = 30 * (1 + 0.25 * s);
      sun.setAttribute('cx', r2(cx0 + 60 * s));
      sun.setAttribute('opacity', r2(0.5 + 0.35 * Math.sin(Math.PI * s)));
      halo.setAttribute('opacity', r2(0.45 + 0.4 * Math.sin(Math.PI * Math.min(1, s * 1.4))));
      pl.setAttribute('transform', `translate(64 110) translate(${r2(14 - 28 * s)} 0) scale(${r2(1 + 0.25 * s)} 1)`);
      sh.setAttribute('d', `M46 76L82 76L${r2(x + w * 0.8)} 110L${r2(x - w * 0.8)} 110Z`);
    };
    let tl = null;
    toys.rosewindow = {
      play() {
        if (tl) tl.kill();
        tl = gsap.timeline({ repeat: -1, yoyo: true });
        tl.to(st, { s: 1, duration: 3.2, ease: 'sine.inOut', onUpdate: draw });
        return { kill() {} };
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to(st, { s: 0, duration: 1.1, ease: 'power2.inOut', onUpdate: draw });
      },
    };
  }
  return toys["rosewindow"];
}
