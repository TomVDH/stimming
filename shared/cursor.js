// The Signal Stim cursor, on trial across the project (Tom, 2026-12-14).
// A CSS cursor image never animates, so the page draws the cursor.
// The pick is from the cursor lab: Split, Shard, Flip, no click effect.
// Shapes, Tom's pane of 2026-12-14: a straight split on pick and hover, the square nested
// in a notch for loading and off, grey on pick and loading ("our current pane controls are the new default").
// The cursor moves only on pointer events; idle, no frame work runs.
// This file has no import, so it runs from stim.js and from the menu alike.
(() => {
  const w = /** @type {any} */ (window);
  if (w.__stimCursor) return;
  // A touch screen has no cursor to draw.
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  w.__stimCursor = true;

  // ---------- the pick ----------
  // Frames a second: every beat and morph holds on this clock.
  const FPS = 12;
  // The drawn size, as a share of the 32 px set.
  const SIZE = 1.1;
  // The number of in-between frames in a morph.
  const TWEENS = 3;
  // Split parts its colours only above this speed, in px a second.
  const SPLIT_ABOVE = 50;
  // A still cursor leaves after this time, in ms.
  const IDLE = 3000;

  const INK = 'rgb(7,6,12)';
  const W = '#fff';
  const MUTED = 'rgb(150,146,166)';
  const CHANNELS = ['rgb(255,0,0)', 'rgb(0,255,0)', 'rgb(0,0,255)'];
  // Shard: the root points up and left; marks sit at AT.
  // WIDE is the half width at its back: the back corners sit at 18 + WIDE and 18 - WIDE.
  const WIDE = 4;
  const SB = [18 + WIDE, 18 - WIDE];
  const SC = [18 - WIDE, 18 + WIDE];
  const ROOT = `2,2 ${SB} ${SC}`;
  // One gap for the split and the nested square, in units.
  const GAP = 3.75;
  // The split: one cut square to the axis, where x + y is CUT.
  const CUT = 26;
  // The nest: a square notch in the back edge, its corner at (NOTCH, NOTCH); the square, NEST wide, stands GAP clear of it.
  const NOTCH = 18 - WIDE + 0.4;
  const NEST = 7;
  // Grey: Off is grey whole; pick and loading take a soft grey root.
  const SOFT = 'rgb(196,193,208)';
  const TIP = [2, 2];
  const AT = [19, 19];
  const MID = [16, 16];

  // ---------- SVG parts, 32 px box ----------
  const solid = (fill = W) => `fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="miter" paint-order="stroke"`;
  const line = (d, c = '', col = W) => `<g class="fx ${c}"><path d="${d}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="square"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="square"/></g>`;
  const box = (x, y, s, fill = W, c = '') => `<rect class="fx ${c}" x="${x}" y="${y}" width="${s}" height="${s}" ${solid(fill)}/>`;
  const ring = (x, y, s, fill = W) => `<g class="fx">${box(x, y, s, fill)}<rect x="${x + 1.5}" y="${y + 1.5}" width="${s - 3}" height="${s - 3}" fill="${INK}"/></g>`;
  const corners = (a, b) => `M${a} ${a + 4} V${a} H${a + 4} M${b - 4} ${a} H${b} V${a + 4} M${b} ${b - 4} V${b} H${b - 4} M${a + 4} ${b} H${a} V${b - 4}`;
  const tips = r => `<g transform="rotate(${r} 16 16)"><polygon points="3,16 9,10.5 9,21.5" ${solid()}/><polygon points="29,16 23,10.5 23,21.5" ${solid()}/></g>`;
  const svg = body => `<svg width="32" height="32" viewBox="0 0 32 32">${body}</svg>`;
  const root = (fill = W) => `<polygon class="fx" points="${ROOT}" ${solid(fill)}/>`;
  // Flip: one square turns about its upright axis, white then grey.
  const flip = (x, y, s) => `<g class="fx flip">${box(x, y, s, W, 'ffa')}${box(x, y, s, MUTED, 'ffb')}</g>`;
  const pt = p => p.map(v => +v.toFixed(2)).join(',');
  // The Shard with a square notch in its back edge; its sides keep their full length.
  const notched = (fill = W) => {
    const r = 36 - NOTCH;
    return `<polygon class="fx" points="2,2 ${SB} ${r},${NOTCH} ${NOTCH},${NOTCH} ${NOTCH},${r} ${SC}" ${solid(fill)}/>`;
  };
  // The nested square's corner.
  const NX = NOTCH + GAP;
  // A point on each Shard side where x + y is c.
  const sides = c => { const t = (c - 4) / 32; return [[2 + (16 + WIDE) * t, 2 + (16 - WIDE) * t], [2 + (16 - WIDE) * t, 2 + (16 + WIDE) * t]]; };
  // Pick and hover: the Shard split by one cut square to the axis; a press nearly shuts the gap.
  const split = (fill, pressed) => {
    const g = (pressed ? 0.6 : GAP) * Math.SQRT2;
    const [a, b] = sides(CUT);
    const [c, d] = sides(CUT + g);
    return `<polygon class="fx ${pressed ? 'in' : 'pop'}" points="2,2 ${pt(a)} ${pt(b)}" ${solid(fill)}/><polygon class="fx" points="${pt(c)} ${SB} ${SC} ${pt(d)}" ${solid(fill)}/>`;
  };

  // The state: a role, its variant, and the press.
  let role = 'default';
  let vary = '';
  let down = false;
  // A morph frame: the body and hotspot that shapes() returns once.
  let tween = null;

  // Each role gives a drawing and its hotspot.
  function shapes() {
    if (tween) return tween;
    const [ax, ay] = AT;
    switch (role) {
      case 'pointer': return [split(SOFT, down), TIP];
      case 'text': return [line('M11 6 H21 M16 6 V26 M11 26 H21', 'blink'), MID];
      case 'disabled': return [`<g class="fx jolt">${notched(MUTED)}${ring(NX, NX, NEST, MUTED)}${line(`M${NX + 2} ${NX + NEST - 2} L${NX + NEST - 2} ${NX + 2}`, '', SOFT)}</g>`, TIP];
      case 'progress': return [notched(SOFT) + flip(NX, NX, NEST), TIP];
      case 'wait': return [flip(8, 8, 16), MID];
      case 'help': return [root() + `<g class="fx pop">${line(`M${ax + 1.5} ${ay} H${ax + 8.5} V${ay + 4.5} H${ax + 5} V${ay + 7}`)}${box(ax + 4, ay + 10, 2)}</g>`, TIP];
      case 'crosshair': return [line('M16 4 V11 M16 21 V28 M4 16 H11 M21 16 H28', down ? 'in' : '') + box(15, 15, 2), MID];
      case 'grab': return down || vary === 'held'
        ? [box(8, 8, 16, W, 'in') + `<rect x="13.5" y="13.5" width="5" height="5" fill="${INK}"/>`, MID]
        : [line(corners(7, 25), 'out') + box(14.5, 14.5, 3), MID];
      case 'zoom': return [line(corners(6, 26), down ? 'in' : 'out') + line(down || vary === 'out' ? 'M12 16 H20' : 'M16 12 V20 M12 16 H20'), MID];
      // The variant is the arrow's angle.
      case 'resize': return [`<g transform="rotate(${vary || 0} 16 16)">${line('M7 16 H25')}${tips(0)}</g>`, MID];
      case 'move': return [line('M7 16 H25 M16 7 V25') + tips(0) + tips(90), MID];
      default: return [root(), TIP];
    }
  }

  // ---------- styles ----------
  // A length rounds to whole frames, two at least.
  const frames = ms => Math.max(2, Math.round(ms / 1000 * FPS));
  const secs = ms => `${(frames(ms) / FPS).toFixed(4)}s`;
  const held = ms => `${secs(ms)} steps(${frames(ms)}, end)`;
  const PROBE = 'data-sc-probe';
  const CSS = `
html.sc-on:not([${PROBE}]), html.sc-on :not([${PROBE}]) { cursor: none !important; }
#stim-cur { position: fixed; inset: auto; left: 0; top: 0; z-index: 2147483647; pointer-events: none; will-change: transform; }
/* As a popover it takes the browser's box; these rules remove it. */
#stim-cur[popover] { width: auto; height: auto; margin: 0; padding: 0; border: 0; background: none; color: inherit; overflow: visible; }
#stim-cur::backdrop { display: none; }
#stim-cur[hidden] { display: none; }
#stim-cur svg { position: absolute; overflow: visible; }
#stim-cur .fx { transform-box: fill-box; transform-origin: center; }
#stim-cur .bd { position: absolute; left: 0; top: 0; transform-origin: var(--fbx) var(--fby); zoom: ${SIZE}; }
#stim-cur .art { position: absolute; left: 0; top: 0; }
#stim-cur.boxed .art { filter: brightness(0) invert(1); }
#stim-cur .fb { position: absolute; z-index: 1; left: calc(var(--fbx) - var(--fbs) / 2); top: calc(var(--fby) - var(--fbs) / 2); width: var(--fbs); height: var(--fbs); mix-blend-mode: difference; }
#stim-cur .fb i { position: absolute; inset: 0; background: linear-gradient(90deg, #fff calc(50% - var(--s, 50%)), transparent 0 calc(50% + var(--s, 50%)), #fff 0); }
#stim-cur .ch { position: absolute; left: 0; top: 0; mix-blend-mode: screen; transition: transform ${held(67)}; }
#stim-cur .art.drift .ch { transition: none; }
#stim-cur .fx.pop { animation: sc-pop ${held(100)} both; }
#stim-cur .fx.in { animation: sc-in ${held(100)} both; }
#stim-cur .fx.out { animation: sc-out ${held(100)} both; }
#stim-cur .fx.jolt { animation: sc-jolt ${held(133)} both; }
#stim-cur .fx.blink { animation: sc-blink ${secs(1060)} steps(1, end) infinite; }
#stim-cur .art.mo .fx.pop, #stim-cur .art.mo .fx.in, #stim-cur .art.mo .fx.out { animation: none; }
#stim-cur .fx.flip { animation: sc-flip ${secs(1200)} steps(1, end) infinite; }
#stim-cur .fx.ffa { animation: sc-ffa ${secs(1200)} steps(1, end) infinite; }
#stim-cur .fx.ffb { animation: sc-ffb ${secs(1200)} steps(1, end) infinite; }
@keyframes sc-pop { from { transform: scale(0); } to { transform: scale(1); } }
@keyframes sc-in { from { transform: scale(1.6); } to { transform: scale(1); } }
@keyframes sc-out { from { transform: scale(0.7); } to { transform: scale(1); } }
@keyframes sc-jolt { 0% { transform: translateX(3px); } 33% { transform: translateX(-3px); } 66% { transform: translateX(2px); } 100% { transform: none; } }
@keyframes sc-blink { 50% { opacity: 0; } }
@keyframes sc-flip { 0%, 50%, 100% { transform: scaleX(1); } 12.5%, 37.5%, 62.5%, 87.5% { transform: scaleX(0.55); } 25%, 75% { transform: scaleX(0.12); } }
@keyframes sc-ffa { 0% { visibility: visible; } 25% { visibility: hidden; } 75% { visibility: visible; } }
@keyframes sc-ffb { 0% { visibility: hidden; } 25% { visibility: visible; } 75% { visibility: hidden; } }
@media (prefers-reduced-motion: reduce) {
  #stim-cur, #stim-cur * { animation: none !important; transition: none !important; }
}`;

  function start() {
    const doc = document.documentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    const cur = document.createElement('div');
    cur.id = 'stim-cur';
    cur.hidden = true;
    cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<div class="bd"><div class="fb"><i></i></div><div class="art"></div></div>';
    const art = /** @type {HTMLElement} */ (cur.querySelector('.art'));
    const bd = /** @type {HTMLElement} */ (cur.querySelector('.bd'));
    const fbox = /** @type {any} */ (cur.querySelector('.fb i'));
    // A hidden SVG measures each drawing, so the flash box fits it.
    const meter = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    meter.setAttribute('style', 'position:fixed;left:-99px;top:0;width:32px;height:32px;visibility:hidden;pointer-events:none');
    meter.setAttribute('aria-hidden', 'true');
    document.body.append(meter, cur);
    // A popover or a modal draws in the top layer, over every z-index.
    // The cursor joins that layer, and goes back on top after each new one.
    if (typeof cur.showPopover === 'function') {
      cur.setAttribute('popover', 'manual');
      const lift = () => {
        try { cur.hidePopover(); } catch { /* It was not open. */ }
        try { cur.showPopover(); } catch { /* It stays in the page. */ }
      };
      lift();
      document.addEventListener('toggle', e => {
        if (e.target !== cur && /** @type {any} */ (e).newState === 'open') lift();
      }, true);
    }

    let key = '';
    let gone = true;
    let idle = 0;
    let lastX = 0;
    let lastY = 0;

    // ---------- the flash ----------
    // Signal beats, as the bar plays them in shared/signal.ts: one entry a frame.
    // split 0 is the full box, 50 no box; sx and sy scale the whole cursor.
    const B = (split, sx = 1, sy = 1, n = 1) => ({ split, sx, sy, n });
    const BEATS = {
      // The entry is the exit in reverse: a short line, a line, a bar.
      arrive: [B(0, 0.4, 0.08), B(0, 1, 0.08), B(0, 1, 0.3), B(50)],
      // The bar's exit: the box drops to a line, then the line closes.
      leave: [B(0, 1, 0.3), B(0, 1, 0.08), B(0, 0.4, 0.08), B(50)],
    };
    // A newer beat stops the older one.
    function beat(kind, done = () => {}) {
      clearTimeout(fbox.t);
      const seq = BEATS[kind];
      let f = 0;
      const step = () => {
        const e = seq[f];
        fbox.style.setProperty('--s', `${e.split}%`);
        bd.style.transform = e.sx === 1 && e.sy === 1 ? '' : `scale(${e.sx}, ${e.sy})`;
        // Under the box the art turns white, so the blend gives clean dark.
        cur.classList.toggle('boxed', e.split < 50);
        f += 1;
        if (f < seq.length) fbox.t = setTimeout(step, e.n * 1000 / FPS);
        else done();
      };
      step();
    }
    function leave() {
      if (gone) return;
      gone = true;
      if (reduced.matches || cur.hidden) { cur.hidden = true; return; }
      beat('leave', () => { cur.hidden = true; });
    }
    function arrive() {
      gone = false;
      if (!watching) { lastF = 0; watching = requestAnimationFrame(watch); }
      if (slow) return;
      doc.classList.add('sc-on');
      cur.hidden = role === 'none';
      if (!reduced.matches) beat('arrive');
    }

    // ---------- slow frames: the system cursor takes over ----------
    // A drawn cursor moves only when the page paints.
    // On long frames it lags, and the system cursor does not.
    // The watch runs only while the pointer is in use.
    const SLOW_MS = 24;
    const SLOW_RUN = 4;
    const FAST_MS = 20;
    // The way back needs a longer run, so the two do not flicker.
    const FAST_RUN = 90;
    // The first take-over needs a short run, after the page has loaded.
    const FIRST_RUN = 20;
    // A page starts on the system cursor: a loading page cannot draw one.
    let slow = true;
    let first = true;
    let watching = 0;
    let lastF = 0;
    let bad = 0;
    let good = 0;
    function setSlow(v) {
      slow = v;
      bad = good = 0;
      if (v) {
        doc.classList.remove('sc-on');
        clearTimeout(fbox.t);
        fbox.style.setProperty('--s', '50%');
        bd.style.transform = '';
        cur.classList.remove('boxed');
        cur.hidden = true;
        return;
      }
      first = false;
      key = '';
      shown = null;
      paint();
      // The system cursor goes only after the drawn one is in place.
      doc.classList.toggle('sc-on', !gone);
      if (!gone && !cur.hidden && !reduced.matches) beat('arrive');
    }
    function watch(now) {
      // The watch stops with the idle leave.
      if (gone) { watching = 0; return; }
      const dt = lastF ? now - lastF : 0;
      lastF = now;
      if (dt > SLOW_MS) { bad += 1; good = 0; } else if (dt < FAST_MS) { good += 1; bad = 0; }
      if (!slow && bad >= SLOW_RUN) setSlow(true);
      else if (slow && good >= (first ? FIRST_RUN : FAST_RUN) && document.readyState === 'complete') setSlow(false);
      watching = requestAnimationFrame(watch);
    }

    // ---------- morph ----------
    // Morph tweens the whole drawing between two states in held frames.
    // Each drawing becomes one distance field round the hotspot.
    // The two fields blend and trace into one in-between shape.
    // The grid has MR cells a unit and reaches 32 units from the hotspot.
    const MR = 3;
    const MS = 64 * MR;
    const mCanvas = document.createElement('canvas');
    mCanvas.width = mCanvas.height = MS;
    const mCtx = /** @type {CanvasRenderingContext2D} */ (mCanvas.getContext('2d', { willReadFrequently: true }));
    const fields = new Map();
    let shown = null;
    let mTimer = 0;

    function fit(body) {
      meter.innerHTML = body.replace(/class="[^"]*"/g, '');
      const b = meter.getBBox();
      return b.width ? b : { x: 4, y: 4, width: 24, height: 24 };
    }

    // The mask holds the light parts of a drawing; ink is a gap.
    function rasterize(body, hx, hy) {
      meter.innerHTML = body.replace(/class="[^"]*"/g, '');
      const g = mCtx;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, MS, MS);
      g.fillStyle = g.strokeStyle = '#000';
      for (const el of /** @type {any} */ (meter.querySelectorAll('path, polygon, rect'))) {
        const at = n => el.getAttribute(n);
        const fill = at('fill') === 'none' ? null : at('fill') || '#000';
        const stroke = at('stroke') && at('stroke') !== 'none' ? at('stroke') : null;
        if (!fill && !stroke) continue;
        const m = el.getCTM();
        g.setTransform(MR, 0, 0, MR, MR * (32 - hx), MR * (32 - hy));
        g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        g.lineCap = at('stroke-linecap') || 'butt';
        g.lineJoin = at('stroke-linejoin') || 'miter';
        g.lineWidth = stroke ? Number(at('stroke-width') || 1) : 0;
        // Ink paint cuts the mask; every other paint adds to it.
        const mode = c => { g.globalCompositeOperation = c === INK ? 'destination-out' : 'source-over'; };
        let p;
        if (el.tagName === 'path') p = new Path2D(at('d'));
        else if (el.tagName === 'polygon') p = new Path2D(`M${at('points').trim().split(/\s+/).join('L')}Z`);
        else { p = new Path2D(); p.rect(Number(at('x')), Number(at('y')), Number(at('width')), Number(at('height'))); }
        const paints = [fill && (() => { mode(fill); g.fill(p, at('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero'); }), stroke && (() => { mode(stroke); g.stroke(p); })];
        // The page paints the edge first where the drawing asks for it.
        if (at('paint-order') === 'stroke') paints.reverse();
        for (const run of paints) if (run) run();
      }
      g.globalCompositeOperation = 'source-over';
    }

    // One pass of the squared distance transform, along one line.
    const eF = new Float64Array(MS);
    const eD = new Float64Array(MS);
    const eV = new Int32Array(MS);
    const eZ = new Float64Array(MS + 1);
    function edt1() {
      let k = 0;
      eV[0] = 0;
      eZ[0] = -Infinity;
      eZ[1] = Infinity;
      for (let q = 1; q < MS; q += 1) {
        let s;
        for (;;) {
          const p = eV[k];
          s = ((eF[q] + q * q) - (eF[p] + p * p)) / (2 * q - 2 * p);
          if (s > eZ[k]) break;
          k -= 1;
        }
        k += 1;
        eV[k] = q;
        eZ[k] = s;
        eZ[k + 1] = Infinity;
      }
      k = 0;
      for (let q = 0; q < MS; q += 1) {
        while (eZ[k + 1] < q) k += 1;
        const p = eV[k];
        eD[q] = (q - p) * (q - p) + eF[p];
      }
    }
    // The transform runs over the rows, then over the columns.
    function edt(a) {
      for (let j = 0; j < MS; j += 1) {
        for (let i = 0; i < MS; i += 1) eF[i] = a[j * MS + i];
        edt1();
        for (let i = 0; i < MS; i += 1) a[j * MS + i] = eD[i];
      }
      for (let i = 0; i < MS; i += 1) {
        for (let j = 0; j < MS; j += 1) eF[j] = a[j * MS + i];
        edt1();
        for (let j = 0; j < MS; j += 1) a[j * MS + i] = eD[j];
      }
    }
    // The field is a signed distance in units: negative is inside.
    const BIG = 1e12;
    function sdfOf(on) {
      const n = MS * MS;
      const toOff = new Float64Array(n);
      const toOn = new Float64Array(n);
      for (let i = 0; i < n; i += 1) {
        toOff[i] = on[i] ? BIG : 0;
        toOn[i] = on[i] ? 0 : BIG;
      }
      edt(toOff);
      edt(toOn);
      const sdf = new Float32Array(n);
      for (let i = 0; i < n; i += 1) {
        const d = Math.sqrt(toOn[i]) - Math.sqrt(toOff[i]);
        sdf[i] = (d > 0 ? d - 0.5 : d + 0.5) / MR;
      }
      return sdf;
    }
    // A state is a mask, its cell count and its hotspot.
    // The distance field is measured when a frame first needs it.
    function fieldOf(body, hot) {
      rasterize(body, hot[0], hot[1]);
      const px = mCtx.getImageData(0, 0, MS, MS).data;
      const on = new Uint8Array(MS * MS);
      let count = 0;
      for (let i = 0; i < on.length; i += 1) if (px[i * 4 + 3] > 127) { on[i] = 1; count += 1; }
      return count ? { on, count, hot, sdf: null } : null;
    }
    const sdfFor = f => (f.sdf ??= sdfOf(f.on));
    // An in-between cut short becomes a state.
    function whole(f) {
      const on = new Uint8Array(MS * MS);
      let count = 0;
      for (let i = 0; i < on.length; i += 1) if (f.sdf[i] < 0) { on[i] = 1; count += 1; }
      return count ? { on, count, hot: f.hot, sdf: f.sdf } : null;
    }
    // The level that keeps a given count of cells inside a field.
    // A plain blend of thin shapes would fade to nothing halfway.
    const HB = 64;
    const HR = 8;
    const hist = new Int32Array(2 * HR * HB);
    function levelOf(f, want) {
      hist.fill(0);
      for (let i = 0; i < f.length; i += 1) if (f[i] < HR) hist[Math.max(0, Math.floor((f[i] + HR) * HB))] += 1;
      let acc = 0;
      let bin = 0;
      while (bin < hist.length - 1 && acc + hist[bin] < want) { acc += hist[bin]; bin += 1; }
      return bin / HB - HR + (hist[bin] ? (want - acc) / hist[bin] / HB : 0);
    }
    function blend(a, b, t) {
      const da = sdfFor(a);
      const db = sdfFor(b);
      const sdf = new Float32Array(da.length);
      for (let i = 0; i < sdf.length; i += 1) sdf[i] = da[i] + (db[i] - da[i]) * t;
      // The level keeps the area between the two shapes' areas.
      const level = levelOf(sdf, a.count + (b.count - a.count) * t);
      for (let i = 0; i < sdf.length; i += 1) sdf[i] -= level;
      return { sdf, hot: [a.hot[0] + (b.hot[0] - a.hot[0]) * t, a.hot[1] + (b.hot[1] - a.hot[1]) * t] };
    }

    // The loop keeps only the points that shape it.
    function thin(pts, eps) {
      const keep = new Uint8Array(pts.length);
      const last = pts.length - 1;
      keep[0] = keep[last] = 1;
      // The loop's ends meet, so it splits at its far point first.
      let mid = 1;
      for (let i = 2; i < last; i += 1) {
        if (Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]) > Math.hypot(pts[mid][0] - pts[0][0], pts[mid][1] - pts[0][1])) mid = i;
      }
      keep[mid] = 1;
      const stack = [[0, mid], [mid, last]];
      while (stack.length) {
        const [a, b] = /** @type {number[]} */ (stack.pop());
        const [ax, ay] = pts[a];
        const [bx, by] = pts[b];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        let far = -1;
        let most = eps;
        for (let i = a + 1; i < b; i += 1) {
          const d = Math.abs((pts[i][0] - ax) * (by - ay) - (pts[i][1] - ay) * (bx - ax)) / len;
          if (d > most) { most = d; far = i; }
        }
        if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
      }
      return pts.filter((_, i) => keep[i]);
    }
    // The fill edge of a field, traced as closed loops in drawing units.
    // Each cell joins its edge crossings with the inside on the right.
    // Bits: 1 top left, 2 top right, 4 bottom right, 8 bottom left.
    // Sides: 0 top, 1 right, 2 bottom, 3 left.
    const CASES = [[], [[0, 3]], [[1, 0]], [[1, 3]], [[2, 1]], [[0, 3], [2, 1]], [[2, 0]], [[2, 3]],
      [[3, 2]], [[0, 2]], [[1, 0], [3, 2]], [[1, 2]], [[3, 1]], [[0, 1]], [[3, 0]], []];
    function trace(f) {
      const s = f.sdf;
      const next = new Map();
      const at = new Map();
      // A crossing's id is its grid edge: across from a node, or down from it.
      const cross = (i, j, dn) => {
        const id = (j * MS + i) * 2 + (dn ? 1 : 0);
        if (!at.has(id)) {
          const v0 = s[j * MS + i];
          const v1 = dn ? s[(j + 1) * MS + i] : s[j * MS + i + 1];
          const k = v0 / (v0 - v1);
          at.set(id, [((dn ? i : i + k) + 0.5) / MR - 32 + f.hot[0], ((dn ? j + k : j) + 0.5) / MR - 32 + f.hot[1]]);
        }
        return id;
      };
      for (let j = 0; j < MS - 1; j += 1) {
        for (let i = 0; i < MS - 1; i += 1) {
          const c = (s[j * MS + i] < 0 ? 1 : 0) | (s[j * MS + i + 1] < 0 ? 2 : 0)
            | (s[(j + 1) * MS + i + 1] < 0 ? 4 : 0) | (s[(j + 1) * MS + i] < 0 ? 8 : 0);
          if (c === 0 || c === 15) continue;
          const side = k => (k === 0 ? cross(i, j, false) : k === 1 ? cross(i + 1, j, true) : k === 2 ? cross(i, j + 1, false) : cross(i, j, true));
          for (const [a, b] of CASES[c]) next.set(side(a), side(b));
        }
      }
      let d = '';
      for (const first of [...next.keys()]) {
        if (!next.has(first)) continue;
        const loop = [];
        let id = first;
        while (next.has(id)) {
          loop.push(at.get(id));
          const to = next.get(id);
          next.delete(id);
          id = to;
        }
        // A loop that does not close is cut by the grid edge; it is dropped.
        if (id !== first || loop.length < 4) continue;
        const pts = thin([...loop, loop[0]], 0.07).slice(0, -1);
        if (pts.length < 3) continue;
        d += `M${pts.map(p => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L')}Z`;
      }
      return d;
    }

    // The current state's field; a state is measured once.
    function fieldNow() {
      const k = `${role}|${vary}|${down}`;
      if (!fields.has(k)) {
        if (fields.size > 24) fields.clear();
        const [body, hot] = shapes();
        fields.set(k, fieldOf(body, hot));
      }
      return fields.get(k);
    }
    // Split: three colour copies of one drawing, with a thin outline.
    function drawArt() {
      const [body, [hx, hy]] = shapes();
      const slim = body.replaceAll('stroke-width="2.5"', 'stroke-width="1.4"').replaceAll('stroke-width="4.5"', 'stroke-width="3.4"');
      art.innerHTML = `<div style="position:absolute;left:${-hx}px;top:${-hy}px">${CHANNELS.map((c, i) => `<div class="ch c${i}">${svg(slim.replaceAll('"#fff"', `"${c}"`))}</div>`).join('')}</div>`;
    }
    // Two states with one silhouette have nothing to tween.
    function same(a, b) {
      let off = 0;
      for (let i = 0; i < a.on.length; i += 1) if (a.on[i] !== b.on[i]) off += 1;
      return off < 0.06 * Math.max(a.count, b.count);
    }
    // The in-betweens come first; then the true state.
    // The art has tw through the in-betweens, then mo: it does not enter again.
    function morphTo() {
      clearTimeout(mTimer);
      art.classList.remove('tw', 'mo');
      if (reduced.matches) { shown = null; drawArt(); return; }
      const to = fieldNow();
      const from = shown && !shown.on ? whole(shown) : shown;
      if (!from || !to || from === to || same(from, to)) { shown = to; drawArt(); return; }
      let k = 1;
      art.classList.add('tw');
      const step = () => {
        if (k > TWEENS) {
          shown = to;
          art.classList.replace('tw', 'mo');
          drawArt();
          return;
        }
        // The timer starts first, so the work does not stretch the frame.
        mTimer = setTimeout(step, 1000 / FPS);
        const f = blend(from, to, k / (TWEENS + 1));
        const d = trace(f);
        if (d) {
          shown = f;
          tween = [`<path d="${d}" fill-rule="evenodd" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/>`, f.hot];
          try { drawArt(); } finally { tween = null; }
        }
        k += 1;
      };
      step();
    }

    function paint() {
      cur.className = `r-${role}${down ? ' down' : ''}${cur.classList.contains('boxed') ? ' boxed' : ''}`;
      const k = `${role}|${vary}|${down}`;
      if (k === key) return;
      key = k;
      // A page that hides the cursor has none of ours.
      if (role === 'none') {
        clearTimeout(mTimer);
        art.classList.remove('tw', 'mo');
        shown = null;
        cur.hidden = true;
        return;
      }
      cur.hidden = gone || slow;
      // The flash box fits the true drawing, not an in-between.
      const [body, [hx, hy]] = shapes();
      const bb = fit(body);
      cur.style.setProperty('--fbx', `${bb.x + bb.width / 2 - hx}px`);
      cur.style.setProperty('--fby', `${bb.y + bb.height / 2 - hy}px`);
      cur.style.setProperty('--fbs', `${Math.round(Math.max(bb.width, bb.height) + 10)}px`);
      morphTo();
    }

    // ---------- Split: the colours part with the move ----------
    let splitT = 0;
    let splitClear = 0;
    function splitMove(dx, dy, t) {
      const set = (ox, oy) => {
        const c = /** @type {any} */ (art.querySelectorAll('.ch'));
        if (c.length < 3) return;
        c[0].style.transform = `translate(${ox}px,${oy}px)`;
        c[2].style.transform = `translate(${-ox}px,${-oy}px)`;
      };
      if (reduced.matches) return;
      const dt = Math.max(4, Math.min(40, t - splitT));
      splitT = t;
      const d = Math.hypot(dx, dy);
      if (!d) return;
      // Speed below the limit counts as none, so a slow move stays white.
      const over = Math.max(0, d / dt - SPLIT_ABOVE / 1000);
      // The gap rises fast at low speed and stops at 10 px.
      const gap = Math.min(10, 5 * over ** 0.7);
      // A moving gap takes no transition, so it does not lag.
      art.classList.add('drift');
      set(Math.round(dx / d * gap * 2) / 2, Math.round(dy / d * gap * 2) / 2);
      clearTimeout(splitClear);
      splitClear = setTimeout(() => { art.classList.remove('drift'); set(0, 0); }, 2000 / FPS);
    }

    // ---------- roles: the page's own CSS cursor names the state ----------
    const NAMED = {
      pointer: ['pointer'], copy: ['pointer'], alias: ['pointer'],
      text: ['text'], 'vertical-text': ['text'],
      wait: ['wait'], progress: ['progress'], help: ['help'],
      crosshair: ['crosshair'], cell: ['crosshair'],
      grab: ['grab'], grabbing: ['grab', 'held'],
      move: ['move'], 'all-scroll': ['move'],
      'zoom-in': ['zoom'], 'zoom-out': ['zoom', 'out'],
      'not-allowed': ['disabled'], 'no-drop': ['disabled'],
      none: ['none'],
    };
    // The arrow's angle for each resize cursor.
    const TURN = { ew: 0, col: 0, e: 0, w: 0, ns: 90, row: 90, n: 90, s: 90, nwse: 45, nw: 45, se: 45, nesw: 135, ne: 135, sw: 135 };
    const TEXTY = 'input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"], input[type="number"], textarea, [contenteditable=""], [contenteditable="true"]';
    // The rule above hides every cursor, so a probe lifts it for one chain.
    // The element and its parents step out of the rule for one read.
    function own(el) {
      const chain = [];
      for (let n = el; n; n = n.parentElement) { n.setAttribute(PROBE, ''); chain.push(n); }
      const c = getComputedStyle(el).cursor;
      for (const n of chain) n.removeAttribute(PROBE);
      return c;
    }
    function roleOf(el) {
      if (!(el instanceof Element)) return ['default', ''];
      // A frame draws its own cursor.
      if (el.tagName === 'IFRAME') return ['none', ''];
      // An image cursor falls back to the keyword after it.
      const c = (own(el).split(',').pop() || '').trim();
      if (c === 'none') return ['none', ''];
      if (el.closest(':disabled, [aria-disabled="true"]')) return ['disabled', ''];
      if (NAMED[c]) return [NAMED[c][0], NAMED[c][1] || ''];
      if (c.endsWith('-resize')) return ['resize', String(TURN[c.slice(0, -7)] ?? 0)];
      if (c === 'auto') {
        if (el.closest('a[href], area[href]')) return ['pointer', ''];
        if (el.closest(TEXTY)) return ['text', ''];
      }
      return ['default', ''];
    }
    // A page changes a cursor by style or class; this notes both.
    let target = null;
    let mark = '';
    const markOf = el => `${el.style?.cursor}|${el.getAttribute?.('class')}|${document.body.style.cursor}|${doc.style.cursor}`;
    function read(el, force = false) {
      if (!(el instanceof Element)) return;
      const m = markOf(el);
      if (!force && el === target && m === mark) return;
      target = el;
      mark = m;
      const [r, v] = roleOf(el);
      if (r === role && v === vary) return;
      role = r;
      vary = v;
      paint();
    }

    // ---------- input ----------
    const live = { capture: true, passive: true };
    const place = e => {
      lastX = e.clientX;
      lastY = e.clientY;
      cur.style.transform = `translate(${lastX}px,${lastY}px)`;
      if (gone) arrive();
      clearTimeout(idle);
      idle = setTimeout(leave, IDLE);
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') { cur.hidden = true; gone = true; doc.classList.remove('sc-on'); return; }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      place(e);
      read(e.target);
      if (role !== 'none') splitMove(dx, dy, e.timeStamp);
    }, live);
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      // A click with no move before it still shows the cursor.
      place(e);
      down = true;
      read(e.target);
      paint();
      // The page's own handler can change the cursor on a press.
      setTimeout(() => read(e.target, true), 0);
    }, live);
    function lift() {
      if (!down) return;
      down = false;
      paint();
      setTimeout(() => { if (target) read(target, true); }, 0);
    }
    // A lost pointer or a lost window also ends the press.
    for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, lift, live);
    // The pointer left the page.
    doc.addEventListener('mouseleave', leave);
  }

  // A fault in the setup leaves the system cursor on for the visit.
  const safe = () => {
    try { start(); } catch (e) {
      document.documentElement.classList.remove('sc-on');
      document.getElementById('stim-cur')?.remove();
      console.warn('cursor: off', e);
    }
  };
  if (document.body) safe();
  else addEventListener('DOMContentLoaded', safe, { once: true });
})();
