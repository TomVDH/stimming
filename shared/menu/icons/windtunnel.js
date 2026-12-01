// Menu icon: windtunnel. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"id":"windtunnel-art","viewBox":"0 0 128 128","data-box":"10 24 108 80"};

export const markup = `
                <!-- One frame of the toy: smoke lines part round a cylinder and roll into a street; script redraws them. -->
                <defs><clipPath id="windtunnel-clip"><rect x="10" y="24" width="108" height="80" rx="3"/></clipPath></defs>
                <rect x="10" y="24" width="108" height="80" rx="3" fill="oklch(0.07 0.012 255)"/>
                <g clip-path="url(#windtunnel-clip)" fill="none" stroke="oklch(0.95 0.015 85)" stroke-linecap="round">
                  <g id="windtunnel-lines" stroke-width="1.5">
                    <path d="M14 30.1L17 29.9L20 29.7L23 29.5L26 29.4L29 29.2L32 29.1L35 29L38 28.9L41 28.9L44 28.9L47 28.9L50 29.1L53 29.3L56 29.5L59 29.7L62 29.8L65 29.8L68 29.8L71 29.7L74 29.8L77 29.9L80 30.2L83 30.6L86 31L89 31.3L92 31.5L95 31.6L98 31.6L101 31.4L104 31.1L107 30.9L110 30.8L113 30.9" opacity="0.7"/>
                    <path d="M14 39L17 38.8L20 38.5L23 38.2L26 37.9L29 37.6L32 37.4L35 37.2L38 37L41 36.9L44 36.9L47 37L50 37.3L53 37.7L56 38.2L59 38.5L62 38.7L65 38.7L68 38.6L71 38.4L74 38.4L77 38.5L80 39L83 39.6L86 40.2L89 40.8L92 41.1L95 41.2L98 41L101 40.7L104 40.2L107 39.8L110 39.5L113 39.5" opacity="0.8"/>
                    <path d="M14 48.3L17 48L20 47.6L23 47.1L26 46.6L29 46L32 45.4L35 44.9L38 44.6L41 44.4L44 44.4L47 44.6L50 45.3L53 46.1L56 46.9L59 47.6L62 48L65 47.9L68 47.6L71 47.2L74 46.9L77 47.1L80 47.8L83 48.7L86 49.8L89 50.7L92 51.2L95 51.3L98 50.9L101 50.1L104 49.2L107 48.4L110 47.9L113 47.8" opacity="0.9"/>
                    <path d="M14 57.7L17 57.4L20 57.1L23 56.5L26 55.7L29 54.5L32 53L35 51.7L38 50.8L41 50.4L44 50.4L47 51.1L50 52.5L53 54.4L56 56.3L59 57.5L62 57.9L65 57.5L68 56.6L71 55.5L74 54.8L77 54.8L80 55.9L83 57.4L86 59.1L89 60.6L92 61.5L95 61.5L98 60.7L101 59.3L104 57.6L107 56.1L110 55.2L113 55.1" opacity="1"/>
                    <path d="M14 70.3L17 70.6L20 70.9L23 71.5L26 72.3L29 73.5L32 75L35 76.3L38 77.2L41 77.6L44 77.4L47 76.9L50 76.2L53 75.4L56 74.5L59 73.5L62 72.4L65 71.1L68 69.6L71 68.1L74 67.1L77 66.9L80 67.7L83 69.2L86 70.8L89 72.2L92 73L95 72.9L98 72.1L101 70.6L104 69L107 67.4L110 66.5L113 66.3" opacity="1"/>
                    <path d="M14 79.7L17 80L20 80.4L23 80.9L26 81.4L29 82L32 82.6L35 83.1L38 83.4L41 83.6L44 83.5L47 83.3L50 83.1L53 82.9L56 82.6L59 82.1L62 81.4L65 80.4L68 79.4L71 78.3L74 77.6L77 77.4L80 77.7L83 78.5L86 79.3L89 80L92 80.4L95 80.4L98 79.8L101 79L104 78L107 77.1L110 76.5L113 76.4" opacity="0.9"/>
                    <path d="M14 89L17 89.2L20 89.5L23 89.8L26 90.1L29 90.4L32 90.6L35 90.8L38 91L41 91.1L44 91L47 90.9L50 90.9L53 90.8L56 90.7L59 90.4L62 90L65 89.5L68 88.8L71 88.2L74 87.7L77 87.5L80 87.6L83 88L86 88.4L89 88.7L92 88.9L95 88.8L98 88.5L101 87.9L104 87.4L107 86.9L110 86.5L113 86.4" opacity="0.8"/>
                    <path d="M14 97.9L17 98.1L20 98.3L23 98.5L26 98.6L29 98.8L32 98.9L35 99L38 99.1L41 99.1L44 99.1L47 99.1L50 99.1L53 99L56 99L59 98.8L62 98.6L65 98.3L68 97.9L71 97.5L74 97.2L77 97L80 97.1L83 97.2L86 97.4L89 97.5L92 97.6L95 97.5L98 97.3L101 97L104 96.6L107 96.3L110 96.1L113 96" opacity="0.7"/>
                  </g>
                  <g id="windtunnel-curls" stroke-width="1.2">
                    <path d="M60.4 61.3A3.3 3.3 0 0 0 53.7 61.3A2.3 2.3 0 0 0 58.3 61.3A1.3 1.3 0 0 0 55.7 61.3" opacity="0.3"/>
                    <path d="M80.5 68.3A4.7 4.7 0 0 1 71 68.3A3.3 3.3 0 0 1 77.6 68.3A1.9 1.9 0 0 1 73.8 68.3" opacity="0.6"/>
                    <path d="M99.1 59.6A4.8 4.8 0 0 0 89.5 59.6A3.3 3.3 0 0 0 96.1 59.6A1.9 1.9 0 0 0 92.3 59.6" opacity="0.6"/>
                    <path d="M0 0" opacity="0"/>
                    <path d="M0 0" opacity="0"/>
                    <path d="M0 0" opacity="0"/>
                  </g>
                </g>
                <g id="windtunnel-body">
                  <circle cx="42" cy="64" r="10.5" fill="oklch(0.2 0.012 255)" stroke="oklch(0.92 0.02 85)" stroke-opacity="0.35"/>
                  <path d="M32.1 60.4A10.5 10.5 0 0 1 45.6 54.1" fill="none" stroke="oklch(0.92 0.02 85)" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/>
                  <path d="M42 64H49.9" stroke="oklch(0.92 0.02 85)" stroke-width="0.8" opacity="0.4"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, TAU, el, d, $, toys } = context(svg, 'windtunnel');
  // Wind tunnel: smoke lines part round a cylinder and roll into a street of whirls.
  // Hover turns the wind up: the street flows downstream and grows.
  // The pointer lifts and lowers the cylinder; the lines bend round it.
  // Lab icons get only play and rest, so this icon tracks the pointer itself.
  {
    const el = id => $(id);
    const svg = el('windtunnel-art'), lines = [...el('windtunnel-lines').children], curls = [...el('windtunnel-curls').children], body = el('windtunnel-body');
    const CX = 42, R = 10.5, X0 = 14, X1 = 114, TAU = Math.PI * 2;
    const Y0 = [32, 41, 50, 58.5, 69.5, 78, 87, 96], REST = { cy: 64, ph: 0.9, amp: 0.6 };
    const st = { ...REST };
    const f = n => (Math.round(n * 10) / 10).toString();
    // The potential-flow streamline that starts at height yi, at offset dx from the cylinder.
    const stream = (dx, yi) => {
      let y = yi + (Math.sign(yi) || 1) * R * 0.6;
      for (let i = 0; i < 8; i++) {
        const r2 = dx * dx + y * y;
        y -= (y - (y * R * R) / r2 - yi) / (1 - (R * R * (dx * dx - y * y)) / (r2 * r2));
      }
      return y;
    };
    const draw = () => {
      lines.forEach((p, i) => {
        const yi = Y0[i] - st.cy;
        let d = '';
        for (let x = X0; x <= X1; x += 3) {
          const dx = x - CX;
          let y = st.cy + stream(dx, yi);
          // Behind the cylinder the wake wave grows downstream, strongest near the axis.
          if (dx > 0) y += st.amp * 8 * Math.min(1, dx / 34) * Math.exp(-Math.abs(yi) / 15) * Math.sin(dx * 0.17 - st.ph);
          d += `${x === X0 ? 'M' : 'L'}${f(x)} ${f(y)}`;
        }
        p.setAttribute('d', d);
      });
      // Whirls ride the crests and troughs of the wave; the two rows turn opposite ways.
      let k = 0;
      for (let n = -1; n < 3; n++) for (const side of [0, 1]) {
        const dx = (Math.PI / 2 + side * Math.PI + st.ph + TAU * n) / 0.17;
        if (dx < 10 || dx > X1 - CX - 6 || k >= curls.length) continue;
        const grow = Math.min(1, dx / 34), r = 2.6 + 3 * grow;
        const x = CX + dx, y = st.cy + (side ? 1 : -1) * (st.amp * 8 * grow * 0.6 + 1.5);
        let d = `M${f(x + r)} ${f(y)}`;
        [1, -0.72, 0.46, -0.22].reduce((a, b) => {
          const rr = (r * (Math.abs(a) + Math.abs(b))) / 2;
          d += `A${f(rr)} ${f(rr)} 0 0 ${side} ${f(x + r * b)} ${f(y)}`;
          return b;
        });
        curls[k].setAttribute('d', d);
        curls[k++].setAttribute('opacity', f(Math.max(0, Math.min(1, (dx - 10) / 8, (X1 - CX - 6 - dx) / 10)) * st.amp));
      }
      for (; k < curls.length; k++) curls[k].setAttribute('opacity', '0');
      body.setAttribute('transform', `translate(0 ${f(st.cy - 64)})`);
    };
    draw();
    let flow = null, on = false;
    const aim = p => gsap.to(st, { cy: Math.max(46, Math.min(82, p[1])), duration: 0.5, ease: 'power2.out', overwrite: 'auto', onUpdate: draw });
    const pt = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
    };
    svg.closest('.toy').addEventListener('pointermove', e => { if (on && e.pointerType !== 'touch') aim(pt(e)); });
    toys.windtunnel = {
      play() {
        on = true;
        flow ||= gsap.to(st, { ph: `+=${TAU}`, duration: 1.8, ease: 'none', repeat: -1, onUpdate: draw });
        gsap.to(st, { amp: 1, duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
        return { kill() {} };
      },
      // The wind drops: the street slows to its resting frame and the cylinder recentres.
      rest() {
        on = false;
        flow?.kill();
        flow = null;
        const ph = st.ph + ((((REST.ph - st.ph) % TAU) + TAU) % TAU);
        gsap.to(st, { cy: REST.cy, amp: REST.amp, ph, duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate: draw });
      },
    };
  }
  return toys["windtunnel"];
}
