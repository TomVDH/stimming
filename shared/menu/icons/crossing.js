// Menu icon: crossing. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"22 4 80 116"};

export const markup = '';

export function draw(svg) {
  const { gsap, d, $, toys, kit } = context(svg, 'crossing');
  // Crossing button (a@crossing-1): turned yellow button box on its pole with LED legend and impatient talkback.
  {
    const { f, lg, rg, blur, light, body, hook } = kit;
    const svg = $('crossing').querySelector('svg'), u = 'cr-';
    const RED = 'oklch(0.72 0.23 33)', GREEN = 'oklch(0.88 0.18 160)';
    const YELLOW = [[0, 'oklch(0.92 0.14 94)'], [0.45, 'oklch(0.82 0.165 82)'], [1, 'oklch(0.62 0.15 64)']];
    const AMBER = [[0, 'oklch(0.62 0.16 56)'], [1, 'oklch(0.44 0.13 48)']];
    const STEEL = [[0, 'oklch(0.94 0.01 250)'], [0.5, 'oklch(0.58 0.01 250)'], [1, 'oklch(0.26 0.01 250)']];
    const POLE = [[0, 'oklch(0.16 0.01 260)'], [0.32, 'oklch(0.42 0.012 260)'], [0.6, 'oklch(0.24 0.01 260)'], [1, 'oklch(0.12 0.01 260)']];
    const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
    const circ = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;
    const WALKER = 'M0.8 -14.6A3.6 3.6 0 1 1 4 -14.6A3.6 3.6 0 1 1 0.8 -14.6ZM-1 -9H4Q6 -9 6.4 -7L8 0L10.6 3L9 4.4L5.6 1.4L4.6 -3L3.6 4L7.6 10L8.6 17H5.6L4.6 11.6L1 7.6L-1.6 12L-6 17L-8 15L-4.4 10.6L-2 4L-1.6 -3L-3.6 0.4L-5 6H-7.4L-5.4 -1.6Q-4 -6.8 -1 -9Z';
    const FONT = {
      A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
      C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
      D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
      E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
      G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
      H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
      J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
      L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
      T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
      U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
      W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
      '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
      ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
    };
    const F = { x: 28, y: 22, w: 58, h: 80, cx: 57, ry: 67 };
    const LP = 1.16, LS = 0.98, LX = F.cx - (34 * LP + LS) / 2, LY = 37.5 - (6 * LP + LS) / 2;
    const cellPath = (i, j, s = LS) => `M${f(LX + i * LP + (LS - s) / 2)} ${f(LY + j * LP + (LS - s) / 2)}h${s}v${s}h-${s}Z`;
    const legendPath = text => {
      if (!text) return '';
      const start = Math.floor((35 - (text.length * 6 - 1)) / 2);
      let d = '';
      [...text].forEach((ch, k) => (FONT[ch] || FONT[' ']).forEach((row, j) => {
        for (let i = 0; i < 5; i++) if (row[i] === '1') d += cellPath(start + k * 6 + i, j);
      }));
      return d;
    };
    const GRID = Array.from({ length: 35 * 7 }, (_, n) => cellPath(n % 35, Math.floor(n / 35), 0.62)).join('');
    const DOTS = Array.from({ length: 16 }, (_, i) => { const a = -Math.PI / 2 + (i / 16) * Math.PI * 2; return [F.cx + Math.cos(a) * 18, F.ry + Math.sin(a) * 18]; });
    const A_FRONT = rr(F.x, F.y, F.w, F.h, 9), A_SIDE = rr(38, 25, 58, 74, 8);
    const A_LID = rr(24, 14, 68, 9.5, 3.5), A_LIDSIDE = rr(30, 15, 70, 8, 3);
    const A_POLE = 'M51 2H69V122H51Z';
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}g`, 1.3)}${blur(`${u}gw`, 0.9)}${blur(`${u}b`, 3)}
        ${lg(`${u}yellow`, YELLOW, 'x1="0.1" y1="0" x2="0.9" y2="1"')}
        ${lg(`${u}amber`, AMBER)}
        ${lg(`${u}lid`, [[0, 'oklch(0.94 0.12 96)'], [1, 'oklch(0.8 0.16 82)']])}
        ${lg(`${u}steel`, STEEL, 'x1="0.15" y1="0.1" x2="0.85" y2="0.9"')}
        ${lg(`${u}pole`, POLE, 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}clamp`, [[0, 'oklch(0.4 0.01 250)'], [0.35, 'oklch(0.82 0.01 250)'], [1, 'oklch(0.3 0.01 250)']], 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}well`, [[0, 'oklch(0.58 0.14 62)'], [1, 'oklch(0.88 0.15 90)']], 'x1="0.2" y1="0.1" x2="0.8" y2="0.9"')}
        ${lg(`${u}glass`, [[0, 'oklch(0.16 0.03 30)'], [1, 'oklch(0.07 0.02 30)']])}
        ${rg(`${u}cap`, [[0, 'oklch(0.46 0.02 255)'], [0.55, 'oklch(0.2 0.02 260)'], [1, 'oklch(0.07 0.01 260)']], 'cx="0.38" cy="0.3" r="0.75"')}
        ${rg(`${u}haloR`, [[0, RED, 0.5], [1, RED, 0]])}${rg(`${u}haloG`, [[0, GREEN, 0.55], [1, GREEN, 0]])}
        <linearGradient id="${u}fade" x1="0" y1="2" x2="0" y2="122" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.1" stop-color="#fff"/><stop offset="0.9" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <mask id="${u}pm" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect x="0" y="0" width="128" height="128" fill="url(#${u}fade)"/></mask></defs>
      <circle class="haloR" cx="60" cy="62" r="58" fill="url(#${u}haloR)"/>
      <circle class="haloG" cx="60" cy="62" r="58" fill="url(#${u}haloG)" opacity="0"/>
      <g mask="url(#${u}pm)">
        <path d="${A_POLE}" fill="url(#${u}pole)"/>
        <path d="${A_POLE}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
      </g>
      <g class="box">
        <path d="${rr(47, 6.5, 26, 6.5, 2)}" fill="url(#${u}clamp)"/>
        <path d="${rr(47, 104, 26, 6.5, 2)}" fill="url(#${u}clamp)"/>
        <path d="${A_SIDE}" fill="url(#${u}amber)"/>
        ${body(A_FRONT, u, 'yellow')}
        <path d="${A_LIDSIDE}" fill="oklch(0.6 0.15 58)"/>
        ${body(A_LID, u, 'lid')}
        <path d="${rr(33, 28.5, 48, 18, 3.6)}" fill="oklch(0.36 0.08 56)"/>
        <path d="${rr(35, 30.5, 44, 14, 2.6)}" fill="url(#${u}glass)"/>
        <path d="${GRID}" fill="${RED}" opacity="0.13"/>
        <path class="wordGlow" d="" fill="${RED}" filter="url(#${u}gw)" opacity="0.9"/>
        <path class="word" d="" fill="oklch(0.8 0.19 38)"/>
        <path d="M37 31.6H60L51 43.4H37Z" fill="#fff" opacity="0.06"/>
        <path d="${circ(F.cx, F.ry, 22.4)}" fill="url(#${u}well)"/>
        ${DOTS.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="2.3" fill="oklch(0.22 0.04 40)"/>`).join('')}
        <g filter="url(#${u}g)">${DOTS.map(([x, y]) => `<circle class="dotGlow" cx="${f(x)}" cy="${f(y)}" r="2.9" fill="${RED}"/>`).join('')}</g>
        ${DOTS.map(([x, y]) => `<circle class="dot" cx="${f(x)}" cy="${f(y)}" r="2.05" fill="${RED}"/>`).join('')}
        <path d="${circ(F.cx, F.ry, 14.2)}" fill="url(#${u}steel)"/>
        <path d="${circ(F.cx, F.ry, 12.3)}" fill="oklch(0.06 0.01 260)"/>
        <g class="cap">
          <path d="${circ(F.cx, F.ry, 11.5)}" fill="url(#${u}cap)"/>
          <path d="${WALKER}" transform="translate(${F.cx - 0.6} ${F.ry + 0.6}) scale(0.52)" fill="oklch(0.86 0.01 250)"/>
          <ellipse cx="${F.cx - 5}" cy="${F.ry - 6}" rx="4.4" ry="1.9" transform="rotate(-32 ${F.cx - 5} ${F.ry - 6})" fill="#fff" opacity="0.4"/>
        </g>
        <path d="${rr(44.5, 91.5, 25, 7.5, 2)}" fill="oklch(0.2 0.01 260)"/>
        <path class="arrow" d="M48 94.4H60V92.9L66 95.25L60 97.6V96.1H48Z" fill="oklch(0.9 0.01 250)"/>
      </g>`;
    const Q = c => svg.querySelector(c), QA = c => [...svg.querySelectorAll(c)];
    const box = Q('.box'), cap = Q('.cap'), word = Q('.word'), wglow = Q('.wordGlow'), arrow = Q('.arrow');
    const haloR = Q('.haloR'), haloG = Q('.haloG'), dots = QA('.dot'), glows = QA('.dotGlow');
    const WORDS = ['WACHT', 'WACHT!', 'JA JA!', 'GEDULD'];
    const REST = 11;
    let lit = REST, green = false, presses = 0, level = 0, tl = null, chase = null, buzz = null, shoutT = null, flickT = null, last = null, travel = 0;
    const rattle = s => gsap.fromTo(box, { rotation: s * 2.6, svgOrigin: '60 58' }, { rotation: 0, svgOrigin: '60 58', duration: s ? 0.8 : 0.3, ease: s ? 'elastic.out(1, 0.3)' : 'power2.out', overwrite: true });
    const paint = () => dots.forEach((d, i) => {
      const on = green || i >= 16 - lit;
      d.setAttribute('fill', green ? GREEN : RED);
      d.setAttribute('opacity', on ? 1 : 0);
      glows[i].setAttribute('fill', green ? GREEN : RED);
      glows[i].setAttribute('opacity', on ? 0.85 : 0);
    });
    const say = (text, col = RED, b = 1) => {
      const d = legendPath(text);
      word.setAttribute('d', d);
      wglow.setAttribute('d', d);
      word.setAttribute('fill', col === GREEN ? 'oklch(0.94 0.12 160)' : 'oklch(0.8 0.19 38)');
      wglow.setAttribute('fill', col);
      gsap.set([word, wglow], { opacity: b });
    };
    const flick = (text, col) => {
      flickT?.kill();
      say(text, col, 0.2);
      flickT = gsap.timeline().set([word, wglow], { opacity: 0.9 }, 0.05).set([word, wglow], { opacity: 0.15 }, 0.1).set([word, wglow], { opacity: 1 }, 0.16);
    };
    const shout = (text, col, dur, then) => {
      shoutT?.kill();
      flick(text, col);
      shoutT = gsap.delayedCall(dur, () => { shoutT = null; then(); });
    };
    const press = () => gsap.fromTo(cap, { scale: 0.86, transformOrigin: '50% 50%' }, { scale: 1, transformOrigin: '50% 50%', duration: 0.2, ease: 'power2.out', overwrite: true });
    const go = () => {
      green = true;
      paint();
      gsap.to(haloR, { opacity: 0, duration: 0.25, overwrite: true });
      gsap.to(haloG, { opacity: 1, duration: 0.25, overwrite: true });
      if (!shoutT) say('');
      let k = 0;
      chase = gsap.to({}, { duration: 0.08, repeat: -1, onRepeat: () => {
        k++;
        dots.forEach((d, i) => {
          const o = 0.35 + 0.65 * Math.max(0, 1 - ((k - i + 160) % 16) / 5);
          d.setAttribute('opacity', f(o));
          glows[i].setAttribute('opacity', f(o * 0.85));
        });
      } });
      buzz = gsap.to(arrow, { x: 0.7, duration: 0.035, repeat: -1, yoyo: true, ease: 'none' });
    };
    const settle = () => {
      chase?.kill(); buzz?.kill(); shoutT?.kill(); flickT?.kill();
      chase = buzz = shoutT = flickT = null;
      green = false;
      gsap.set(arrow, { x: 0 });
      gsap.to(haloR, { opacity: 1, duration: 0.3, overwrite: true });
      gsap.to(haloG, { opacity: 0, duration: 0.3, overwrite: true });
    };
    const knock = forced => {
      if (green || lit <= 0) return;
      lit--;
      paint();
      gsap.fromTo(dots[15 - lit], { attr: { r: 3.2, opacity: 1 } }, { attr: { r: 2.05, opacity: 0 }, duration: 0.24, ease: 'power2.out' });
      if (lit) return;
      if (forced) {
        tl?.kill();
        tl = gsap.timeline({ onComplete: () => { tl = cycle(); } }).to({}, { duration: 2 });
        shout('ALLEE!', RED, 0.5, () => say(''));
      }
      go();
    };
    const cycle = () => {
      const t = gsap.timeline({ onComplete: () => { tl = cycle(); } });
      t.call(() => { settle(); presses = level = 0; lit = 0; paint(); press(); flick(WORDS[0], RED); }, null, 0);
      for (let n = 1; n <= 16; n++) t.call(() => { lit = n; paint(); }, null, 0.12 + n * 0.022);
      let at = 0.85;
      for (let n = 16; n > 0; n--) {
        t.call(() => knock(false), null, at);
        at += 0.06 + 0.24 * (n / 16) ** 1.5;
      }
      return t.to({}, { duration: 1.8 }, at);
    };
    const rest = () => { settle(); lit = REST; presses = level = 0; paint(); say(WORDS[0]); };
    rest();
    hook('crossing', {
      enter(p) { last = p; travel = 0; if (!tl) tl = cycle(); },
      move(p) {
        if (!p || !tl) return;
        if (last) travel += Math.hypot(p[0] - last[0], p[1] - last[1]);
        last = p;
        if (travel < 26) return;
        travel = 0;
        press();
        rattle(Math.random() < 0.5 ? -1 : 1);
        if (green) { shout('GA!', GREEN, 0.7, () => say('')); return; }
        presses++;
        const lv = Math.min(3, presses >> 1);
        if (lv !== level) { level = lv; if (!shoutT) flick(WORDS[level], RED); }
        knock(true);
      },
      leave() {
        tl?.kill();
        tl = last = null;
        rest();
        gsap.to(cap, { scale: 1, transformOrigin: '50% 50%', duration: 0.2, overwrite: true });
        rattle(0);
      },
    });
  }
  return toys["crossing"];
}
