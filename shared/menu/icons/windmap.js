// Menu icon: windmap. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"18 18 92 92"};

export const markup = `
                <style>#windmap .wm-comet { opacity: 0; animation: wm-flow 1.1s linear infinite paused; transition: opacity 0.3s; } #windmap svg.live .wm-comet { opacity: 1; animation-play-state: running; } @keyframes wm-flow { to { stroke-dashoffset: -24; } }</style>
                <defs>
                  <radialGradient id="windmap-gb" cx="0.34" cy="0.28" r="0.95"><stop offset="0" stop-color="oklch(0.58 0.065 234)"/><stop offset="0.45" stop-color="oklch(0.34 0.05 246)"/><stop offset="1" stop-color="oklch(0.15 0.035 262)"/></radialGradient>
                  <radialGradient id="windmap-s" cx="0.36" cy="0.3" r="0.95"><stop offset="0.42" stop-color="oklch(0.08 0.02 265)" stop-opacity="0"/><stop offset="1" stop-color="oklch(0.08 0.02 265)" stop-opacity="0.62"/></radialGradient>
                  <radialGradient id="windmap-l" cx="0.42" cy="0.38" r="0.62"><stop offset="0.8" stop-color="oklch(0.74 0.08 232)" stop-opacity="0"/><stop offset="1" stop-color="oklch(0.82 0.09 228)" stop-opacity="0.6"/></radialGradient>
                  <radialGradient id="windmap-p"><stop offset="0" stop-color="#fff" stop-opacity="0.8"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
                  <radialGradient id="windmap-m" gradientUnits="userSpaceOnUse" cx="50.2" cy="48.36" r="71.3"><stop offset="0" stop-color="#fff"/><stop offset="0.6" stop-color="#e6e6e6"/><stop offset="1" stop-color="#4a4a4a"/></radialGradient>
                  <mask id="windmap-k"><circle cx="64" cy="64" r="46" fill="url(#windmap-m)"/></mask>
                  <filter id="windmap-g" x="-0.5" y="-0.5" width="2" height="2"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                </defs>
                <circle cx="64" cy="64" r="46" fill="url(#windmap-gb)"/>
                <path id="windmap-grat" fill="none" stroke="oklch(0.78 0.025 238)" stroke-width="0.45" opacity="0.14"/>
                <g id="windmap-silk" mask="url(#windmap-k)" fill="none" stroke-linecap="round"></g>
                <g id="windmap-arms" mask="url(#windmap-k)" fill="none" stroke-linecap="round" stroke="oklch(0.93 0.05 80)"></g>
                <ellipse id="windmap-ring" fill="none" stroke="oklch(0.93 0.05 80)" filter="url(#windmap-g)"/>
                <ellipse id="windmap-eye" fill="oklch(0.12 0.02 255)"/>
                <circle cx="64" cy="64" r="46" fill="url(#windmap-s)"/>
                <circle cx="64" cy="64" r="46" fill="url(#windmap-l)"/>
                <ellipse cx="47.44" cy="43.76" rx="17.48" ry="10.12" transform="rotate(-32 47.44 43.76)" fill="url(#windmap-p)"/>
              `;

export function draw(svg) {
  const { gsap, NS, d, ring, $, toys } = context(svg, 'windmap');
  // Wind map (a3@windmap-2): gloss ball with silk strands; the pointer drags the storm.
  {
    const { sin, cos, sqrt, hypot, atan2, asin, acos, exp, abs, PI } = Math;
    const f = n => +n.toFixed(2), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const svg = $('windmap-silk').ownerSVGElement, NS = 'http://www.w3.org/2000/svg';
    // The view: centre, radius, yaw about the pole, pitch toward the viewer.
    const V = { c: [64, 64], R: 46, yaw: 0.6, pitch: 0.32 };
    const cy0 = cos(V.yaw), sy0 = sin(V.yaw), cp0 = cos(V.pitch), sp0 = sin(V.pitch);
    const sph = (lon, lat) => [cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon)];
    const unit = v => { const n = hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
    // World to view; z points at the viewer.
    const view = w => { const qx = cy0 * w[0] - sy0 * w[2], qy = w[1], qz = sy0 * w[0] + cy0 * w[2]; return [qx, cp0 * qy - sp0 * qz, sp0 * qy + cp0 * qz]; };
    const scr = (v, k = 1) => [V.c[0] + v[0] * V.R * k, V.c[1] - v[1] * V.R * k];
    // Tile point to world; a point off the disc snaps inside its edge.
    const unview = p => {
      let x = (p[0] - V.c[0]) / V.R, y = (V.c[1] - p[1]) / V.R;
      const r = hypot(x, y);
      if (r > 0.9) { x *= 0.9 / r; y *= 0.9 / r; }
      const z = sqrt(Math.max(0, 1 - x * x - y * y)), qy = cp0 * y + sp0 * z, qz = -sp0 * y + cp0 * z;
      return [cy0 * x + sy0 * qz, qy, -sy0 * x + cy0 * qz];
    };
    // A banded westerly, a slow meander, and one storm.
    // Arms read the field with inflow and less westerly.
    const F = { ph: 0 }, s = { lon: 0.85, lat: 0.42, g: 0.45, rc: 0.2, spin: 0 };
    const vel = (x, inflow) => {
      const X = x[0], Y = x[1], Z = x[2], lat = asin(clamp(Y, -1, 1)), lon = atan2(X, Z);
      const u = (0.55 + 0.45 * cos(3 * lat)) * (inflow ? 0.35 : 1), m = inflow ? 0 : 0.32 * sin(3 * lon + 2 * lat + F.ph);
      let vx = Z * u - Y * X * m, vy = (1 - Y * Y) * m, vz = -X * u - Y * Z * m;
      const p = s.p, c = clamp(p[0] * X + p[1] * Y + p[2] * Z, -1, 1), th = Math.max(acos(c), 1e-3), sn = Math.max(sin(th), 1e-3);
      const vt = (s.g / th) * (1 - exp(-(th * th) / (s.rc * s.rc)));
      vx += ((p[1] * Z - p[2] * Y) / sn) * vt; vy += ((p[2] * X - p[0] * Z) / sn) * vt; vz += ((p[0] * Y - p[1] * X) / sn) * vt;
      if (inflow) {
        const vin = 0.4 * abs(vt) * (1 - clamp((th - s.rc) / (2 * s.rc), 0, 1));
        vx += ((p[0] - c * X) / sn) * vin; vy += ((p[1] - c * Y) / sn) * vin; vz += ((p[2] - c * Z) / sn) * vin;
      }
      return [vx, vy, vz];
    };
    // One streamline by midpoint steps of fixed arc length; dir -1 runs backward.
    const trace = (x0, dir, inflow, len, h) => {
      let x = x0, sp = 0;
      const pts = [x];
      for (let run = 0; run < len; run += h) {
        let v = vel(x, inflow), n = hypot(v[0], v[1], v[2]) || 1;
        const mx = unit([x[0] + (v[0] / n) * h * dir * 0.5, x[1] + (v[1] / n) * h * dir * 0.5, x[2] + (v[2] / n) * h * dir * 0.5]);
        v = vel(mx, inflow); n = hypot(v[0], v[1], v[2]) || 1; sp += n;
        x = unit([x[0] + (v[0] / n) * h * dir, x[1] + (v[1] / n) * h * dir, x[2] + (v[2] / n) * h * dir]);
        pts.push(x);
      }
      pts.speed = sp / Math.max(1, pts.length - 1);
      return pts;
    };
    // World points to a path; the far side breaks the pen.
    const dOf = pts => {
      let d = '', pen = false;
      for (const w of pts) {
        const v = view(w);
        if (v[2] <= 0.02) { pen = false; continue; }
        const q = scr(v);
        d += (pen ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); pen = true;
      }
      return d;
    };
    const mk = (g, a) => { const e = document.createElementNS(NS, 'path'); for (const k in a) e.setAttribute(k, a[k]); g.append(e); return e; };
    // Seeds spread evenly over the sphere; only the near side draws.
    const seeds = Array.from({ length: 150 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 150, r = sqrt(1 - y * y), a = i * 2.39996; return [r * sin(a), y, r * cos(a)]; }).filter(w => view(w)[2] > -0.5);
    const silk = $('windmap-silk'), armG = $('windmap-arms');
    const base = seeds.map(() => mk(silk, { stroke: 'oklch(0.96 0.01 245)', 'stroke-width': 0.85 }));
    const comet = seeds.map(() => mk(silk, { class: 'wm-comet', stroke: '#fff', 'stroke-width': 1.28, 'stroke-dasharray': '4 20' }));
    const arms = [0, 1, 2].map(() => mk(armG, { 'stroke-width': 1.5 }));
    const eye = $('windmap-eye'), ring = $('windmap-ring');
    // The graticule every 30 degrees never moves.
    {
      let d = '';
      for (let lo = 0; lo < 6; lo++) d += dOf(Array.from({ length: 37 }, (_, i) => sph((lo * PI) / 6, -PI / 2 + (i * PI) / 36)));
      for (const la of [-PI / 3, -PI / 6, 0, PI / 6, PI / 3]) d += dOf(Array.from({ length: 73 }, (_, i) => sph((i * 2 * PI) / 72, la)));
      $('windmap-grat').setAttribute('d', d);
    }
    const draw = () => {
      s.p = sph(s.lon, s.lat);
      seeds.forEach((w, i) => {
        const a = trace(w, -1, false, 0.75, 0.04), b = trace(w, 1, false, 0.75, 0.04), d = dOf([...a.reverse(), ...b.slice(1)]);
        // Faster air reads brighter.
        const k = clamp(((a.speed + b.speed) / 2 - 0.6) / 1.6, 0, 1);
        base[i].setAttribute('d', d); comet[i].setAttribute('d', d);
        base[i].setAttribute('opacity', f(0.3 + 0.6 * k)); comet[i].setAttribute('stroke-opacity', f(0.35 + 0.6 * k));
      });
      // Arms grow out of the eye, backward in time.
      const p = s.p, a1 = unit([-p[2], 0, p[0]]), a2 = [p[1] * a1[2] - p[2] * a1[1], p[2] * a1[0] - p[0] * a1[2], p[0] * a1[1] - p[1] * a1[0]];
      arms.forEach((e, k) => {
        const a = (k / 3) * 2 * PI + s.spin, o = 0.07;
        e.setAttribute('d', dOf(trace(unit([p[0] + (a1[0] * cos(a) + a2[0] * sin(a)) * o, p[1] + (a1[1] * cos(a) + a2[1] * sin(a)) * o, p[2] + (a1[2] * cos(a) + a2[2] * sin(a)) * o]), -1, true, 0.8 * Math.min(1, 0.4 + s.g * 1.2), 0.03)));
      });
      // The eye foreshortens toward the limb.
      const v = view(p), q = scr(v), ang = f((atan2(-v[1], v[0]) * 180) / PI), r = 3.8, tf = `translate(${f(q[0])} ${f(q[1])}) rotate(${ang})`;
      eye.setAttribute('transform', tf); eye.setAttribute('rx', f(r * v[2])); eye.setAttribute('ry', r);
      ring.setAttribute('transform', tf); ring.setAttribute('rx', f(r * 1.9 * v[2])); ring.setAttribute('ry', f(r * 1.9));
      ring.setAttribute('stroke-width', f(0.9 + 0.5 * clamp(s.g, 0, 1))); ring.setAttribute('opacity', 0.5);
    };
    draw();
    const REST = { lon: 0.85, lat: 0.42, g: 0.45 };
    const tick = (t, dt) => { const k = Math.min(dt, 50) / 1000; F.ph += k * 0.6; s.spin += k * 2.4; draw(); };
    let on = false, demo = null;
    const start = () => { if (on) return; on = true; svg.classList.add('live'); gsap.ticker.add(tick); };
    const stop = () => { on = false; svg.classList.remove('live'); gsap.ticker.remove(tick); draw(); };
    const aim = p => { const w = unview(p); gsap.to(s, { lon: atan2(w[0], w[2]), lat: asin(clamp(w[1], -1, 1)), g: 0.85, duration: 0.5, ease: 'power2.out', overwrite: 'auto' }); };
    toys.windmap = {
      // With no pointer, the storm circles the globe.
      enter(p) {
        start();
        if (p) { aim(p); return; }
        const d = { a: 0 };
        demo = gsap.to(d, { a: 2 * PI, duration: 3.4, repeat: -1, ease: 'none', onUpdate: () => aim([64 + 18 * cos(d.a), 60 + 14 * sin(d.a)]) });
      },
      move(p) { if (p && !demo) aim(p); },
      leave() { demo?.kill(); demo = null; gsap.to(s, { ...REST, duration: 0.8, ease: 'power2.inOut', overwrite: 'auto', onComplete: stop }); },
      // The Lab plays the demo on hover and lets go on leave.
      play() { toys.windmap.enter(null); return { kill() {} }; },
      rest() { toys.windmap.leave(); },
    };
  }
  return toys["windmap"];
}
