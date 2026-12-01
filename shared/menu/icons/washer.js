// Menu icon: washer. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 6 104 86"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'washer');
  // Pressure washer: the toy's floor as one round paver (icon spike washer-2, A).
  // Hover opens the jet; the pointer steers it through the grime.
  // Off the tile, the grime grows back over the new stripe.
  {
    const { f, clamp, poly, lg, rg, blur, light, body, clock, hash, hook } = kit;
    const svg = $('washer').querySelector('svg'), u = 'washer-';
    const { sin, cos, atan2, hypot } = Math;
    // The toy's tokens: warm patio brick, moss grime, mud, the low sun.
    const BRICK = ['oklch(0.66 0.15 42)', 'oklch(0.58 0.15 32)', 'oklch(0.74 0.13 55)', 'oklch(0.62 0.14 38)'];
    const MORTAR = 'oklch(0.42 0.05 50)';
    const GRIME = ['oklch(0.27 0.04 95)', 'oklch(0.22 0.03 75)', 'oklch(0.31 0.05 115)', 'oklch(0.24 0.04 65)'];
    const MOSS = 'oklch(0.44 0.1 132)';
    const MUD = 'oklch(0.5 0.1 58)', FOAM = 'oklch(0.98 0.02 220)';
    const WET = 'oklch(0.97 0.05 85)', SUN = 'oklch(0.86 0.12 78)';
    const STEEL = [[0, 'oklch(0.95 0.01 250)'], [0.45, 'oklch(0.72 0.015 250)'], [1, 'oklch(0.42 0.015 250)']];
    const TIP = [[0, 'oklch(0.84 0.16 140)'], [1, 'oklch(0.55 0.15 135)']];
    const GRIP = [[0, 'oklch(0.88 0.15 78)'], [1, 'oklch(0.62 0.18 42)']];
    const SIDE_COLS = [[0, 'oklch(0.58 0.12 45)'], [0.5, 'oklch(0.44 0.1 40)'], [1, 'oklch(0.3 0.07 35)']];
    // Herringbone in a tile of 4 by 4 brick units; one unit is U.
    // A flat brick sits at (k + s, k).
    // A standing brick sits at (k + s, k + 1).
    // The colour index (k + s) mod 4 keeps the tile seamless.
    const U = 6.5, JT = 0.5;
    const herring = (id, ground, cols) => {
      let r = `<rect width="${4 * U}" height="${4 * U}" fill="${ground}"/>`;
      for (let s = -8; s <= 8; s += 4) for (let k = -6; k <= 6; k++) {
        const ci = (((k + s) % 4) + 4) % 4;
        for (const [x, y, w, h, c] of [[k + s, k, 2, 1, ci], [k + s, k + 1, 1, 2, (ci + 2) % 4]]) {
          if (x >= 4 || y >= 4 || x + w <= 0 || y + h <= 0) continue;
          r += `<rect x="${f(x * U + JT)}" y="${f(y * U + JT)}" width="${f(w * U - 2 * JT)}" height="${f(h * U - 2 * JT)}" rx="0.8" fill="${cols[c]}"/>`;
        }
      }
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${4 * U}" height="${4 * U}" patternTransform="rotate(45)">${r}</pattern>`;
    };
    // The floor lies flat in its own plane.
    // A matrix [a b c d e f] maps the floor to the tile.
    const map = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
    const unmap = (m, p) => {
      const det = m[0] * m[3] - m[1] * m[2], x = p[0] - m[4], y = p[1] - m[5];
      return [(m[3] * x - m[2] * y) / det, (m[0] * y - m[1] * x) / det];
    };
    const curve = P => `M${P[0].join(' ')}C${P.slice(1).map(p => p.join(' ')).join(' ')}`;
    // The lance in its own frame: the nozzle tip at the origin.
    const LANCE = { tip: [-6.5, -14, 13, 14, 4.5], tube: [-4, -30, 8, 18, 4], grip: [-7.5, -45, 15, 17, 7] };
    const rr = ([x, y, w, h, r]) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
    // A round paver, free on the ground, seen from above at a slant.
    const AR = 50, ACY = 68, AT = 10, AK = 0.58, ARY = AR * AK;
    const SIDE = `M${64 - AR} ${ACY}L${64 - AR} ${ACY + AT}A${AR} ${ARY} 0 0 0 ${64 + AR} ${ACY + AT}L${64 + AR} ${ACY}A${AR} ${ARY} 0 0 1 ${64 - AR} ${ACY}Z`;
    const TOP = `M${64 - AR} ${ACY}A${AR} ${ARY} 0 1 1 ${64 + AR} ${ACY}A${AR} ${ARY} 0 1 1 ${64 - AR} ${ACY}Z`;
    // g holds the floor matrix, the stripe width and the jet sizes.
    const g = {
      m: [1, 0, 0, AK, 64, ACY], r: AR, w: 20, hl: 13, gr: 11, noz: [10, -24], lean: 38,
      rest: [[-64, 18], [-36, 24], [-16, -12], [12, -6]], restJ: [12, -6], restA: atan2(6, 28),
      clamp: p => { const d = hypot(...p), k = Math.min(1, (AR - 10) / (d || 1)); return [p[0] * k, p[1] * k]; },
    };
    // The bar of the fan on the floor, across the stroke.
    const barEnds = (j, a) => {
      const pp = [-sin(a), cos(a)];
      return [map(g.m, [j[0] - pp[0] * g.hl, j[1] - pp[1] * g.hl]), map(g.m, [j[0] + pp[0] * g.hl, j[1] + pp[1] * g.hl])];
    };
    const blots = [[-28, -20, 18, 'dark'], [22, 18, 22, 'dark'], [36, -8, 14, 'dark'], [-6, 34, 16, 'dark'], [-10, 26, 14, 'mossb'], [30, -26, 14, 'mossb'], [-38, 6, 13, 'mossb'], [8, -30, 12, 'mossb']]
      .map(([x, y, r, k]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}${k})"/>`).join('');
    const big = 'x="-80" y="-80" width="160" height="160"';
    // The rest stripe and the live trail, in one stroke colour.
    // A black stroke cuts the grime; a white stroke wets the brick.
    const stripe = col => `<g fill="none" stroke="${col}" stroke-width="${g.w}" stroke-linecap="round" stroke-linejoin="round"><path d="${curve(g.rest)}"/><path class="trail"/></g>`;
    // The layers, far to near: slab, floor, mud, jet, lance.
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}gb`, 2.2)}${blur(`${u}mb`, 4)}${blur(`${u}s`, 3)}
        ${herring(`${u}brick`, MORTAR, BRICK)}
        ${herring(`${u}grime`, MOSS, GRIME)}
        ${lg(`${u}wet`, [[0, WET, 0.42], [0.5, WET, 0.1], [1, WET, 0]], `gradientUnits="userSpaceOnUse" x1="${-g.r}" y1="${-g.r}" x2="${g.r}" y2="${g.r * 0.6}"`)}
        ${lg(`${u}sun`, [[0, SUN, 0.3], [0.45, SUN, 0], [0.7, '#000', 0], [1, '#000', 0.3]], `gradientUnits="userSpaceOnUse" x1="${-g.r}" y1="${-g.r}" x2="${g.r}" y2="${g.r}"`)}
        ${rg(`${u}dark`, [[0, 'oklch(0.16 0.03 70)', 0.7], [1, 'oklch(0.16 0.03 70)', 0]])}
        ${rg(`${u}mossb`, [[0, 'oklch(0.55 0.13 135)', 0.35], [1, MOSS, 0]])}
        ${rg(`${u}mud`, [[0, MUD, 0.95], [0.6, MUD, 0.7], [1, MUD, 0]])}
        ${lg(`${u}fan`, [[0, '#fff', 1], [1, FOAM, 0.8]], 'gradientUnits="userSpaceOnUse"')}
        ${rg(`${u}glow`, [[0, '#fff', 1], [0.5, FOAM, 0.8], [1, FOAM, 0]])}
        ${lg(`${u}steel`, STEEL, 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}tip`, TIP, 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}grip`, GRIP, 'x1="0" y1="0" x2="1" y2="1"')}
        ${lg(`${u}side`, SIDE_COLS, 'x1="0" y1="0" x2="1" y2="0"')}</defs>
      <ellipse cx="64" cy="${ACY + AT + 3}" rx="${AR}" ry="${f(ARY)}" fill="oklch(0.05 0.01 290)" opacity="0.55" filter="url(#${u}s)"/>${body(SIDE, u, 'side')}
      <g transform="matrix(${g.m.join(' ')})">
        <clipPath id="${u}clip"><circle r="${AR}"/></clipPath>
        <mask id="${u}mg" maskUnits="userSpaceOnUse" ${big}><rect ${big} fill="#fff"/>${stripe('#000')}</mask>
        <mask id="${u}mw" maskUnits="userSpaceOnUse" ${big}>${stripe('#fff')}</mask>
        <g clip-path="url(#${u}clip)">
          <rect ${big} fill="url(#${u}brick)"/>
          <rect ${big} fill="url(#${u}wet)" mask="url(#${u}mw)"/>
          <g mask="url(#${u}mg)"><rect ${big} fill="url(#${u}grime)"/>${blots}</g>
          <rect ${big} fill="url(#${u}sun)"/>
        </g>
      </g>
      <path d="${TOP}" fill="url(#${u}lit)"/>
      <path d="${TOP}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      <clipPath id="${u}tc"><path d="${TOP}"/></clipPath>
      <g clip-path="url(#${u}tc)"><ellipse class="mud" fill="url(#${u}mud)" filter="url(#${u}gb)"/></g>
      <ellipse class="mist" rx="${f(g.gr * 2.2)}" ry="${f(g.gr * 1.6)}" fill="${FOAM}" filter="url(#${u}mb)"/>
      <ellipse class="glow" fill="url(#${u}glow)" filter="url(#${u}gb)"/>
      <path class="fan" fill="url(#${u}fan)"/>
      <path class="bar" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <g fill="${FOAM}">${[0, 1, 2, 3, 4, 5].map(i => `<circle class="drop" r="${f(1.7 + hash(i + 20) * 0.9)}" opacity="0"/>`).join('')}</g>
      <g class="lance">
        <path d="${rr(LANCE.tube)}" fill="url(#${u}steel)"/>
        ${body(rr(LANCE.grip), u, 'grip')}
        ${body(rr(LANCE.tip), u, 'tip')}
      </g>`;
    const $q = s => svg.querySelector(s);
    const trails = svg.querySelectorAll('.trail'), fan = $q('.fan'), fanG = $q(`#${u}fan`), bar = $q('.bar');
    const glow = $q('.glow'), mist = $q('.mist'), lance = $q('.lance'), drops = [...svg.querySelectorAll('.drop')], mud = $q('.mud');
    const restDv = [cos(2 * g.restA), sin(2 * g.restA)];
    const st = { j: [...g.restJ], jT: [...g.restJ], dv: [...restDv], on: 0, onTo: 0, ta: 0, trail: [], t: 0, live: false, auto: false };
    const draw = () => {
      const a = atan2(st.dv[1], st.dv[0]) / 2, Jp = map(g.m, st.j), [B1, B2] = barEnds(st.j, a);
      const sway = st.on * sin(st.t * 3.1) * 2;
      const N = [Jp[0] + g.noz[0] + sway, Jp[1] + g.noz[1]];
      lance.setAttribute('transform', `translate(${f(N[0])} ${f(N[1])}) rotate(${f(g.lean + sway * 1.5)})`);
      fan.setAttribute('d', poly([[N[0] - 3, N[1]], [N[0] + 3, N[1]], B2, B1]));
      fanG.setAttribute('x1', f(N[0])); fanG.setAttribute('y1', f(N[1])); fanG.setAttribute('x2', f(Jp[0])); fanG.setAttribute('y2', f(Jp[1]));
      fan.setAttribute('opacity', f(0.8 + 0.2 * st.on * (0.8 + 0.2 * sin(st.t * 47))));
      bar.setAttribute('d', `M${f(B1[0])} ${f(B1[1])}L${f(B2[0])} ${f(B2[1])}`);
      glow.setAttribute('cx', f(Jp[0])); glow.setAttribute('cy', f(Jp[1]));
      glow.setAttribute('rx', f(g.gr * (1 + 0.3 * st.on))); glow.setAttribute('ry', f(g.gr * 0.7 * (1 + 0.3 * st.on)));
      mist.setAttribute('cx', f(Jp[0] + 3)); mist.setAttribute('cy', f(Jp[1] - 8));
      mist.setAttribute('opacity', f(0.4 + 0.4 * st.on));
      // Drops leap off the bar ends in short arcs while the jet is live.
      drops.forEach((e, i) => {
        const life = (st.t * 1.6 + hash(i)) % 1, side = i % 2 ? 1 : -1, B = side > 0 ? B2 : B1;
        const x = B[0] + side * (3 + 11 * life) * (0.6 + 0.6 * hash(i + 9)), y = B[1] - 16 * life * (1 - life) * (1 + hash(i + 3)) + 4 * life;
        e.setAttribute('cx', f(x)); e.setAttribute('cy', f(y));
        e.setAttribute('opacity', f(st.on * (1 - life)));
      });
      // Mud runs off downhill from the bar; it spreads while live.
      const mw = 1 + 0.35 * st.on * (1 + 0.3 * sin(st.t * 2.2));
      mud.setAttribute('cx', f(Jp[0] - 1)); mud.setAttribute('cy', f(Jp[1] + g.gr * 0.55 * mw));
      mud.setAttribute('rx', f(g.gr * 1.2 * mw)); mud.setAttribute('ry', f(g.gr * 0.6 * mw));
      const td = st.trail.length > 1 ? 'M' + st.trail.map(p => `${f(p[0])} ${f(p[1])}`).join('L') : '';
      trails.forEach(e => { e.setAttribute('d', td); e.setAttribute('stroke-opacity', f(st.ta)); });
    };
    const tick = clock(time => {
      const dt = Math.min(0.1, time - (st.t || time));
      st.t = time;
      // With no pointer, the jet sweeps the paver by itself.
      if (st.auto) st.jT = g.clamp([g.r * 0.55 * sin(time * 1.1), g.r * 0.35 * sin(time * 1.7)]);
      const prev = [...st.j], k = st.live ? 0.2 : 0.08;
      st.j = [st.j[0] + (st.jT[0] - st.j[0]) * k, st.j[1] + (st.jT[1] - st.j[1]) * k];
      // The fan lies across the stroke.
      // Doubled angles give the fan no head.
      const v = [st.j[0] - prev[0], st.j[1] - prev[1]], sp = hypot(...v), va = 2 * atan2(v[1], v[0]);
      const want = !st.live ? restDv : sp > 0.08 ? [cos(va), sin(va)] : st.dv;
      st.dv = [st.dv[0] + (want[0] - st.dv[0]) * 0.2, st.dv[1] + (want[1] - st.dv[1]) * 0.2];
      st.on += (st.onTo - st.on) * 0.15;
      if (st.live) {
        const last = st.trail[st.trail.length - 1];
        if (!last || hypot(st.j[0] - last[0], st.j[1] - last[1]) > 1.2) st.trail.push([...st.j]);
        if (st.trail.length > 240) st.trail.shift();
        st.ta = 1;
      } else if (st.ta > 0) {
        // The grime grows back over the new stripe.
        st.ta = Math.max(0, st.ta - dt / 2.4);
        if (!st.ta) st.trail = [];
      }
      draw();
      // A jet at rest stops its tick: an idle menu does no work.
      if (!st.live && !st.trail.length && st.on < 0.01 && hypot(st.j[0] - g.restJ[0], st.j[1] - g.restJ[1]) < 0.05) {
        Object.assign(st, { j: [...g.restJ], jT: [...g.restJ], dv: [...restDv], on: 0 }); draw(); tick.stop();
      }
    });
    draw();
    const c = {
      enter(p) {
        st.live = true; st.onTo = 1; st.trail = [[...st.j]]; st.ta = 1; st.auto = !p; tick.start();
        if (p) c.move(p);
      },
      // The pointer steers the jet over the floor.
      move(p) { if (p) { st.auto = false; st.jT = g.clamp(unmap(g.m, p)); } },
      leave() { st.live = false; st.auto = false; st.onTo = 0; st.jT = [...g.restJ]; tick.start(); },
    };
    // No demo path: with no pointer, the jet sweeps by itself.
    hook('washer', c);
  }
  return toys["washer"];
}
