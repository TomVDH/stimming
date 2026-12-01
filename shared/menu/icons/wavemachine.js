// Menu icon: wavemachine. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-5.37 -21.16 138.73 138.73"};

export const markup = `<defs><linearGradient id="wavemachine-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="wavemachine-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="wavemachine-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2"></feGaussianBlur></filter><linearGradient id="wavemachine-chr" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" style="stop-color: oklch(0.97 0.004 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.7 0.01 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="wavemachine-brs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.9 0.12 86); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.66 0.13 66); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="wavemachine-rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.014 260); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.28 0.012 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="wavemachine-rl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.3 0.012 260); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.22 0.01 260); stop-opacity: 1"></stop></linearGradient><linearGradient id="wavemachine-rr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.22 0.01 260); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.16 0.008 260); stop-opacity: 1"></stop></linearGradient></defs>
        <path d="M12.87 93.5L127.49 73.86L115.13 38.5L0.51 58.14Z" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#wavemachine-b)" transform="translate(2 3)"></path>
        <g class="back"><path d="M110.62 41.01L105.71 11.2" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M106.99 18.95L105.71 11.2" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M101.3 42.61L96.22 13.28" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M97.54 20.9L96.22 13.28" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M91.97 44.21L86.2 18.44" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M87.7 25.14L86.2 18.44" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M82.65 45.81L76.47 28.05" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M78.08 32.66L76.47 28.05" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M73.32 47.4L67.54 39.95" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M69.04 41.89L67.54 39.95" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M64 49L58.91 49.18" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M60.23 49.13L58.91 49.18" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M54.68 50.6L49.76 52.31" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M51.04 51.87L49.76 52.31" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M45.35 52.19L39.89 48.8" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M41.31 49.68L39.89 48.8" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M36.03 53.79L29.93 40.69" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M31.52 44.09L29.93 40.69" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M26.7 55.39L20.65 32.7" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M22.23 38.6L20.65 32.7" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M17.38 56.99L12 28.77" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M13.4 36.1L12 28.77" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path></g>
        <path d="M9.39 65.75L11.76 72.55L11.76 78.55L9.39 71.75Z" fill="url(#wavemachine-rr)"></path>
        <path d="M11.76 72.55L118.61 54.25L118.61 60.25L11.76 78.55Z" fill="url(#wavemachine-rl)"></path>
        <path d="M9.39 65.75L116.24 47.45L118.61 54.25L11.76 72.55Z" fill="url(#wavemachine-rail)"></path><path d="M9.39 65.75L116.24 47.45L118.61 54.25L11.76 72.55Z" fill="url(#wavemachine-lit)"></path><path d="M9.39 65.75L116.24 47.45L118.61 54.25L11.76 72.55Z" fill="none" stroke="url(#wavemachine-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M11.94 68.92L15.04 68.39L15.04 56.39L11.94 56.92Z" fill="oklch(0.3 0.012 260)"></path><path d="M62.45 60.27L65.55 59.73L65.55 47.73L62.45 48.27Z" fill="oklch(0.3 0.012 260)"></path><path d="M112.96 51.61L116.06 51.08L116.06 39.08L112.96 39.61Z" fill="oklch(0.3 0.012 260)"></path>
        <path d="M13.49 57.65L114.51 40.35" stroke="oklch(0.82 0.01 250)" stroke-width="2.4" stroke-linecap="round"></path>
        <path d="M110.64 42.13L116.47 41.13L116.47 32.13L110.64 33.13Z" fill="oklch(0.36 0.012 260)"></path>
        <g class="front"><path d="M110.62 41.01L115.54 70.83" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M114.26 63.08L115.54 70.83" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M114.26 63.08L115.54 70.83" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M101.3 42.61L106.38 71.94" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M105.06 64.32L106.38 71.94" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M105.06 64.32L106.38 71.94" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M91.97 44.21L97.75 69.97" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M96.25 63.27L97.75 69.97" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M96.25 63.27L97.75 69.97" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M82.65 45.81L88.83 63.57" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M87.22 58.95L88.83 63.57" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M87.22 58.95L88.83 63.57" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M73.32 47.4L79.11 54.85" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M77.61 52.91L79.11 54.85" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M77.61 52.91L79.11 54.85" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M64 49L69.09 48.82" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M67.77 48.87L69.09 48.82" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M67.77 48.87L69.09 48.82" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M54.68 50.6L59.59 48.88" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M58.31 49.33L59.59 48.88" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M58.31 49.33L59.59 48.88" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M45.35 52.19L50.81 55.59" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M49.39 54.71L50.81 55.59" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M49.39 54.71L50.81 55.59" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M36.03 53.79L42.12 66.9" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M40.54 63.49L42.12 66.9" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M40.54 63.49L42.12 66.9" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M26.7 55.39L32.75 78.07" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M31.17 72.18L32.75 78.07" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M31.17 72.18L32.75 78.07" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path><path d="M17.38 56.99L22.75 85.21" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"></path><path d="M21.35 77.87L22.75 85.21" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"></path><path d="M21.35 77.87L22.75 85.21" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"></path></g>`;

export function draw(svg) {
  const { gsap, TAU, d, $, toys } = context(svg, 'wavemachine');
  // Wave machine: chromed rods with brass weights across one wire (icon spike wavemachine-1, A).
  // Play runs the twist wave down the row; rest runs it on to its rest shape.
  {
    const svg = $('wavemachine').querySelector('svg');
    const back = svg.querySelector('.back'), front = svg.querySelector('.front');
    const r2 = n => +n.toFixed(2);
    // Machine space (x along the wire, z along a rod, h up) to the icon.
    const RA = -0.24, KA = 0.7, NR = 11, W = 48, R = 26, H0 = 17, CAP = 0.74;
    const P = (x, z, h = 0) => [64 + x * Math.cos(RA) - z * Math.sin(RA), 66 + (x * Math.sin(RA) + z * Math.cos(RA)) * KA - h];
    const XS = Array.from({ length: NR }, (_, i) => -W + (2 * W * i) / (NR - 1));
    const A0 = 0.66, PH0 = 0.9, K = Math.PI * 2 * 0.92, TAU = Math.PI * 2;
    const seg = (a, b) => `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;
    // Rods split at the wire; far rods first, so near rods cover them.
    const draw = ph => {
      let bk = '', fr = '';
      for (let i = NR - 1; i >= 0; i--) {
        const a = A0 * Math.sin(K * i / (NR - 1) - ph), c = Math.cos(a), s = Math.sin(a), x = XS[i];
        const n = P(x, R * c, H0 + R * s), fa = P(x, -R * c, H0 - R * s), m = P(x, 0, H0);
        const nc = P(x, R * CAP * c, H0 + R * CAP * s), fc = P(x, -R * CAP * c, H0 - R * CAP * s);
        bk += `<path d="${seg(m, fa)}" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"/><path d="${seg(fc, fa)}" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"/>`;
        fr += `<path d="${seg(m, n)}" stroke="url(#wavemachine-chr)" stroke-width="3" stroke-linecap="round"/><path d="${seg(nc, n)}" stroke="url(#wavemachine-brs)" stroke-width="6" stroke-linecap="round"/><path d="${seg(nc, n)}" stroke="#fff" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round" transform="translate(-0.6 -1.3)"/>`;
      }
      back.innerHTML = bk; front.innerHTML = fr;
    };
    const st = { ph: PH0, sp: 0, live: false, last: 0 };
    let ticking = false;
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      st.sp += ((st.live ? 4.2 : 0) - st.sp) * 0.12;
      if (!st.live) {
        // The wave runs on to its next rest phase, then stops.
        const left = ((PH0 - st.ph) % TAU + TAU) % TAU;
        st.sp = Math.max(0.5, Math.min(st.sp, left * 3));
        if (left < 0.02 || left > TAU - 0.02) { st.ph = PH0; st.sp = 0; }
      }
      st.ph += st.sp * dt;
      draw(st.ph);
      if (!st.live && st.sp === 0) {
        Object.assign(st, { ph: PH0, last: 0 });
        draw(PH0);
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.wavemachine = {
      play() { st.live = true; go(); return { kill() {} }; },
      rest() { st.live = false; go(); },
    };
  }
  return toys["wavemachine"];
}
