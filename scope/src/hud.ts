/* ---------- the HUD: graticule, readouts and hints, all lit in phosphor ---------- */
// The art's marks, darkest first.
// The scopes start to fade ART_LEAD seconds before the art; all edges ease.
import { reduced, sound } from '../../shared/stim.js';
import { clamp, TAU } from './util.ts';
import { SND_BLINK, sndBlink } from './ui/power.ts';
import { EGG_LIST_T, EGG_T, GLYPHS } from './ui/controls.ts';
import { codewords, PAD, wrap } from './ui/hints.ts';
import { type Vec2 } from './types.ts';
import { bezel, bezelAlpha, MINI_R, miniAlpha } from './tape/tape.ts';
import { game } from './state.ts';
import { settle } from './signal/traces.ts';
import { canvas, egg, FINE, fullTag, gl, hctx, hud, hudTex, now, phosTag, sndTag, spinTag, stopTag, visible, waveTag, WORDS } from './main.ts';
import { WARP } from './crt/phosphors.ts';
export const RAMP = ' .:-=+*#%@', ART_LEAD = 1, ART_IN = 1.8, ART_OUT = 2.2;
export const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const noteOf = (f: number) => { const n = Math.round(69 + 12 * Math.log2(f / 440)); return `${NOTES[(n % 12 + 12) % 12]}${Math.floor(n / 12) - 1}`; };
export const LABEL = '"Iosevka Charon", "Iosevka Arrows", ui-monospace, monospace';
// A song's art is drawn in characters, so it needs a fixed width.
const MONO = '"Iosevka Term Slab", ui-monospace, monospace';
// Each hint shows until its gesture has been used once.
export const taught = { pen: false, knot: false };
export const grey = (v: number) => `rgb(${Math.round(v * 255)} ${Math.round(v * 255)} ${Math.round(v * 255)})`;
// A keycap is a hairline box round a key name, lit dimmer than the text.
export function measureCap(g: CanvasRenderingContext2D, key: string, size: number) {
  g.font = `700 ${size}px ${LABEL}`;
  return g.measureText(key).width + 8;
}
export function keycap(g: CanvasRenderingContext2D, key: string, x: number, y: number, size: number) {
  const fill = g.fillStyle, font = g.font, w = measureCap(g, key, size), hgt = size + 6;
  g.strokeStyle = grey(0.42); g.lineWidth = 1;
  g.strokeRect(Math.round(x) + 0.5, Math.round(y - 2) + 0.5, Math.round(w), hgt);
  g.fillStyle = grey(0.55); g.textBaseline = 'top';
  g.fillText(key, x + 4, y + 1);
  g.fillStyle = fill; g.font = font;
  return w;
}

// The art's look at song time s: opacity, scope dimming and block size; null when off.
// The blocks step from 12 cells down to 1 as it comes in.
export function artLook(s: number) {
  const A = game.tape!.song!.art!, u = s - A.at, end = ART_IN + A.hold;
  if (u < -ART_LEAD || u > end + ART_OUT) return null;
  const out = 1 - ease((u - end) / ART_OUT), p = clamp(u / ART_IN);
  const dim = u < end ? ease((u + ART_LEAD) / (ART_LEAD + ART_IN * 0.5)) : out;
  if (reduced()) return { a: u < 0 ? 0 : out, dim, block: 1 };
  const steps = [12, 10, 8, 6, 5, 4, 3, 2, 1];
  return { a: u < 0 ? 0 : u < ART_IN ? ease(p) : out, dim, block: steps[Math.min(steps.length - 1, Math.floor(p * steps.length))] };
}
// How far the scopes fade under a song's art, 0 to 1.
export function artDim(t: number) {
  if (!game.tape?.song?.art || !game.tape.t0) return 0;
  return artLook(t - game.tape.t0)?.dim ?? 0;
}
export function artMoving(t: number) {
  const A = game.tape?.song?.art;
  if (!A || !game.tape!.t0) return false;
  const u = t - game.tape!.t0 - A.at, end = ART_IN + A.hold;
  const ramp = (u >= -ART_LEAD && u < ART_IN) || (u > end && u < end + ART_OUT);
  const key = u < -ART_LEAD ? 'pre' : u > end + ART_OUT ? 'post' : ramp ? 'ramp' : 'hold';
  if (key !== game.artKey) { game.artKey = key; return true; }
  return ramp;
}
// Content space to screen space: the inverse of the shader's warp.
export function unwarp(x: number, y: number): Vec2 {
  const w = canvas.clientWidth, h = canvas.clientHeight, as = w / h;
  const tx = (x / w - 0.5) * as, ty = 0.5 - y / h;
  let sx = tx, sy = ty;
  for (let i = 0; i < 6; i++) { const f = 1 + WARP * (sx * sx + sy * sy); sx = tx / f; sy = ty / f; }
  return [(sx / as + 0.5) * w, (0.5 - sy) * h];
}
// A clear button covers a tag where the bulge shows it on screen.
export function placeTag(el: HTMLElement, x: number, y: number, tw: number, th: number) {
  const [x0, y0] = unwarp(x - 8, y - 6), [x1, y1] = unwarp(x + tw + 8, y + th + 6);
  Object.assign(el.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
}
export function paintHud() {
  if (!game.acc.length) return;
  const w = canvas.clientWidth, h = canvas.clientHeight, g = hctx, d = game.cssDiv, [cx, cy] = game.cssC;
  if (hud.width !== canvas.width || hud.height !== canvas.height) { hud.width = canvas.width; hud.height = canvas.height; }
  g.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  // Graticule: faint lines, cut centre bars with fine ticks, bright corner brackets.
  g.fillStyle = grey(0.075);
  for (let i = -Math.ceil(cx / d) - 1; i <= Math.ceil(cx / d) + 1; i++) g.fillRect(Math.round(cx + i * d) - 0.5, 0, 1, h);
  for (let j = -Math.ceil(h / d) - 1; j <= Math.ceil(h / d) + 1; j++) g.fillRect(0, Math.round(cy + j * d) - 0.5, w, 1);
  const t = clamp(d * 0.07, 2.5, 5), gap = Math.max(3, t);
  g.fillStyle = grey(0.3);
  for (let i = -5; i < 5; i++) {
    const a = i * d + gap / 2, b = (i + 1) * d - gap / 2;
    g.fillRect(cx + a, cy - t / 2, b - a, t);
    g.fillRect(cx - t / 2, cy + a, t, b - a);
    for (let k = 1; k < 5; k++) {
      const s = (i + k / 5) * d, tl = d * 0.12;
      g.fillRect(cx + s - 0.5, cy - tl, 1, 2 * tl);
      g.fillRect(cx - tl, cy + s - 0.5, 2 * tl, 1);
    }
  }
  // While a song with minis plays, each mini gets a thin round bezel.
  const ba = bezelAlpha(now());
  if (ba > 0) {
    const tn = now();
    g.lineWidth = 1;
    bezel.pos.slice(0, bezel.n).forEach(([mx, my], m) => {
      const a = miniAlpha(m, tn);
      if (!a) return;
      // The mini blacks out the graticule inside it, then draws its bezel.
      g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1, 0, TAU);
      g.fillStyle = `rgba(0, 0, 0, ${a})`; g.fill();
      g.strokeStyle = grey(0.35 * a); g.stroke();
      // The hovered mini wears a very faint glow ring just outside its bezel.
      if (game.tape?.hover === m) {
        g.save(); g.shadowColor = grey(0.5 * a); g.shadowBlur = d * 0.25;
        g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1 + 3, 0, TAU);
        g.strokeStyle = grey(0.22 * a); g.lineWidth = 2; g.stroke(); g.restore(); g.lineWidth = 1;
      }
      // A silent mini shows a steady dot at its centre, on the HUD, so no flare elsewhere moves it.
      if (game.tape?.quiet?.[m] === '1') { g.beginPath(); g.arc(cx + mx * d, cy - my * d, Math.max(1.5, d * 0.035), 0, TAU); g.fillStyle = grey(0.6 * a); g.fill(); }
      // The volume: a thick arc inside the bezel, clockwise from the top; full ring at full volume.
      const vol = game.tape?.vol?.[m] ?? 1, hot = game.tape && tn - (game.tape.volT?.[m] ?? -9) < 1.5, lw = Math.max(2.5, d * 0.07);
      if (vol > 0.001) {
        g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1 - lw / 2 - 1, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, vol));
        g.lineWidth = lw; g.strokeStyle = grey((hot ? 0.75 : 0.28) * a); g.stroke();
        // A boost past 100 % draws a second, brighter ring just inside the first.
        if (vol > 1.001) {
          g.beginPath(); g.arc(cx + mx * d, cy - my * d, MINI_R * d * 1.1 - lw * 1.5 - 2, -Math.PI / 2, -Math.PI / 2 + TAU * (vol - 1) / 0.5);
          g.strokeStyle = grey((hot ? 0.95 : 0.45) * a); g.stroke();
        }
        g.lineWidth = 1;
      }
    });
    // The song's title and artist run up the right edge of the face, turned a quarter.
    const song = game.tape?.song;
    if (song?.title) {
      const fs = Math.round(clamp(d * 0.34, 12, 18));
      g.save(); g.translate(cx + 6.6 * d, cy); g.rotate(-Math.PI / 2);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `800 ${fs}px B612, system-ui, sans-serif`; g.fillStyle = grey(0.8 * ba);
      g.fillText(song.title.toUpperCase(), 0, -fs * 0.6);
      g.font = `700 ${Math.max(10, fs - 3)}px ${LABEL}`; g.fillStyle = grey(0.55 * ba);
      g.fillText(song.artist.toUpperCase(), 0, fs * 0.7);
      if (song.year) { g.fillStyle = grey(0.42 * ba); g.fillText(`${song.year} · ${song.label}`.toUpperCase(), 0, fs * 1.8); }
      g.restore();
      // A song's aside runs up the left edge, small, turned the same way.
      if (song.aside) {
        g.save(); g.translate(cx - 6.6 * d, cy); g.rotate(-Math.PI / 2);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `700 ${Math.max(10, fs - 3)}px ${LABEL}`; g.fillStyle = grey(0.55 * ba);
        g.fillText(song.aside, 0, 0);
        g.restore();
      }
    }
    // The main voice's volume: a horizontal bar under the main figure, filled from the left.
    if (game.tape?.t0) {
      const bw = 3.2 * d, bh = Math.max(2.5, d * 0.07), bx = cx - bw / 2, by = cy + 2.85 * d, mv = game.tape.mainVol ?? 1, hot = tn - (game.tape.mainVolT ?? -9) < 1.5;
      g.fillStyle = grey(0.12 * ba); g.fillRect(bx, by, bw, bh);
      g.fillStyle = grey((hot ? 0.75 : 0.32) * ba); g.fillRect(bx, by, bw * mv, bh);
    }
    // Each mini's readout sits outside the ring: above, below, or to the side.
    // The main voice reads out under its figure, above its volume bar.
    if (game.tape?.reads) {
      const fs = Math.round(clamp(d * 0.34, 12, 18)), gap = 0.2 * d + fs * 0.6;
      g.font = `700 ${fs}px ${LABEL}`; g.textBaseline = 'middle';
      game.tape.reads.forEach((txt, m) => {
        if (!txt && !(m < bezel.n && tn - (game.tape!.volT?.[m] ?? -9) < 1.5) && !(m === bezel.n && tn - (game.tape!.mainVolT ?? -9) < 1.5)) return;
        if (m === bezel.n) {
          // While its volume moves, the main voice reads out in dB.
          if (tn - (game.tape!.mainVolT ?? -9) < 1.5) { const v = game.tape!.mainVol ?? 1; txt = v < 0.001 ? 'MUTE' : `${(20 * Math.log10(v)).toFixed(0)} dB`; }
          if (txt) { g.fillStyle = grey(0.85 * ba); g.textAlign = 'center'; g.fillText(`▸ ${txt}`, cx, cy + 2.5 * d); }
          return;
        }
        g.fillStyle = grey(0.8 * miniAlpha(m, tn));
        // While its volume moves, a mini reads out in dB.
        if (tn - (game.tape!.volT?.[m] ?? -9) < 1.5) { const v = game.tape!.vol[m] ?? 1; txt = v < 0.001 ? 'MUTE' : `${(20 * Math.log10(v)).toFixed(0)} dB`; }
        const [mx, my] = bezel.pos[m], ex = MINI_R * 1.1 * d, x = cx + mx * d, y = cy - my * d;
        if (my === 4) { g.textAlign = 'center'; g.fillText(txt, x, y - ex - gap); }
        // The bottom corners read out to the side; the rest of the bottom row reads below.
        else if (my === -4 && Math.abs(mx) < 4) { g.textAlign = 'center'; g.fillText(txt, x, y + ex + gap); }
        else { g.textAlign = mx < 0 ? 'right' : 'left'; g.fillText(txt, x + (mx < 0 ? -1 : 1) * (ex + 0.15 * d), y); }
      });
    }
  }
  // A song's art pixelates in at art.at seconds, holds art.hold seconds and fades.
  const song = game.tape?.song, art = song?.art && game.tape!.t0 ? artLook(now() - game.tape!.t0) : null;
  if (art) {
    const R = song!.art!.rows, cols = Math.max(...R.map(r => r.length)), cw = 9.6 * d / cols, b = art.block;
    g.font = `700 100px ${MONO}`;
    const fs = 100 * cw / g.measureText('M').width;
    g.font = `700 ${fs}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const x0 = cx - cols * cw / 2, y0 = cy - R.length * cw;
    // The blue channel covers the face: the screen pass dims the beam by it.
    // Both passes add light, so the HUD under them stays.
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgb(0 0 ${Math.round(255 * art.dim)})`; g.fillRect(0, 0, w, h);
    // Each level draws in its own pass: denser marks are brighter.
    // The marks are red only; the screen reads light from red.
    const lv = R.map((_, y) => Array.from({ length: cols }, (_, x) => {
      // A coarse block shows one mark: the mean level of its cells.
      const by = y - y % b, bx = x - x % b;
      let sum = 0, n = 0;
      for (let yy = by; yy < Math.min(R.length, by + b); yy++) for (let xx = bx; xx < Math.min(cols, bx + b); xx++) { sum += Math.max(0, RAMP.indexOf(R[yy][xx] ?? ' ')); n++; }
      return Math.round(sum / n);
    }));
    for (let L = 1; L < RAMP.length; L++) {
      g.fillStyle = `rgb(${Math.round(255 * art.a * (0.3 + 0.7 * L / 9))} 0 0)`;
      for (let y = 0; y < R.length; y++) {
        const row = lv[y].map(k => (k === L ? RAMP[k] : ' ')).join('');
        if (row.trim()) g.fillText(row, x0, y0 + (y + 0.5) * 2 * cw);
      }
    }
    g.globalCompositeOperation = 'source-over';
  }
  const arm = d * 0.55, bt = clamp(d * 0.09, 2.5, 5), e = 5 * d;
  g.fillStyle = grey(0.55);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = cx + sx * e, y = cy + sy * e;
    g.fillRect(sx < 0 ? x : x - arm, sy < 0 ? y : y - bt, arm, bt);
    g.fillRect(sx < 0 ? x : x - bt, sy < 0 ? y : y - arm, bt, arm);
  }
  // In Knot mode the face is a KG by KG picker with numbered edges.
  const big = Math.round(clamp(d * 0.5, 17, 28)), small = Math.round(clamp(d * 0.28, 11, 15));
  if (game.mode === 'knot' && !game.tape) {
    if (game.knot && game.picking) {
      g.fillStyle = grey(0.07);
      g.fillRect(cx + (-5 + game.KC * (game.pickCell[0] - 1)) * d, cy + (5 - game.KC * game.pickCell[1]) * d, game.KC * d, game.KC * d);
    }
    // The edge numbers light the picked cell, or the knot's own ratio.
    const lit = game.picking ? game.pickCell : game.knot ? [game.knot.a, game.knot.b] : [0, 0];
    g.font = `700 ${small}px ${LABEL}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    // A dense grid labels every second or third cell, and always the lit ones.
    const every = game.KG > 16 ? 3 : game.KG > 10 ? 2 : 1;
    for (let n = 1; n <= game.KG; n++) {
      if (n % every && n !== 1 && n !== lit[0] && n !== lit[1]) continue;
      const at = -5 + (n - 0.5) * game.KC;
      g.fillStyle = grey(lit[0] === n ? 0.85 : 0.32);
      g.fillText(String(n), cx + at * d, cy + 4.7 * d);
      g.fillStyle = grey(lit[1] === n ? 0.85 : 0.32);
      g.fillText(String(n), cx - 4.7 * d, cy - at * d);
    }
  }
  // Readouts: the mode on the left, the pitch and its note on the right.
  // They sit under the bar's top strip.
  const pad = PAD, top = game.hudTop;
  g.textBaseline = 'top'; g.textAlign = 'left';
  g.fillStyle = grey(0.92); g.font = `800 ${big}px B612, system-ui, sans-serif`;
  const label = game.tape ? (game.tape.fullOn ? 'FULL' : 'TAPE') : game.mode === 'pen' ? 'PEN' : 'KNOT';
  g.fillText(label, pad, top);
  // Each part starts where the last one ends, in that part's own font.
  let end = g.measureText(`${label} `).width;
  if (game.mode === 'knot' && game.knot && !game.tape) {
    g.font = `700 ${big}px ${LABEL}`;
    g.fillText(`${game.knot.a}:${game.knot.b}`, pad + end, top);
    end += g.measureText(`${game.knot.a}:${game.knot.b} `).width;
  }
  // In Knot mode the grid size reads out small after the ratio.
  if (game.mode === 'knot' && !game.tape) {
    g.font = `700 ${small}px ${LABEL}`; g.fillStyle = grey(0.5);
    g.fillText(`${game.KG}×${game.KG}`, pad + end + 6, top + (big - small) * 0.6);
    g.fillStyle = grey(0.92);
  }
  // Two tappable tags sit under the mode: spin, then the phosphor.
  // A mouse screen adds each tag's key as a keycap.
  g.font = `700 ${small}px ${LABEL}`;
  const tagY = [top + big + 8, top + big + small + 18], kc = small - 3;
  // The phosphor sits in Settings; the spin tag hides while a song plays.
  phosTag.hidden = true;
  spinTag.hidden = !!game.tape?.t0;
  if (!game.tape?.t0) {
    const spinTxt = reduced() ? '⟳ SPIN —' : game.spinOn ? '⟳ SPIN ON' : '⟳ SPIN OFF';
    g.fillStyle = grey(game.spinOn && !reduced() ? 0.85 : 0.45); g.fillText(spinTxt, pad, tagY[0]);
    let sw = g.measureText(spinTxt).width;
    if (FINE.matches && !reduced()) sw += 10 + keycap(g, 'SPACE', pad + sw + 10, tagY[0], kc);
    placeTag(spinTag, pad, tagY[0], sw, small);
    spinTag.setAttribute('aria-pressed', String(game.spinOn && !reduced()));
  }
  // While a song plays, a third tag switches the scope voice and the full mix.
  fullTag.hidden = !game.tape?.t0;
  if (game.tape?.t0) {
    const fy = tagY[0], ft = game.tape.fullOn ? '◑ FULL MIX' : '◑ SCOPE VOICE';
    g.fillStyle = grey(0.75); g.fillText(ft, pad, fy);
    let fw = g.measureText(ft).width;
    if (FINE.matches) fw += 10 + keycap(g, 'O', pad + fw + 10, fy, kc);
    placeTag(fullTag, pad, fy, fw, small);
    fullTag.setAttribute('aria-pressed', String(game.tape.fullOn));
  }
  // A fourth tag switches the minis between curves and waves.
  waveTag.hidden = !game.tape?.t0;
  if (game.tape?.t0) {
    const wy = tagY[1], wt = game.miniWave ? '∿ MINI WAVES' : '◇ MINI CURVES';
    g.fillStyle = grey(0.75); g.fillText(wt, pad, wy);
    let ww = g.measureText(wt).width;
    if (FINE.matches) ww += 10 + keycap(g, 'W', pad + ww + 10, wy, kc);
    placeTag(waveTag, pad, wy, ww, small);
    waveTag.setAttribute('aria-pressed', String(game.miniWave));
  }
  // A fifth tag stops the song: it fades out to an empty, silent face.
  stopTag.hidden = !game.tape?.t0;
  if (game.tape?.t0) {
    const sy = tagY[1] + small + 10, st = '✕ STOP';
    g.fillStyle = grey(0.75); g.fillText(st, pad, sy);
    let sw2 = g.measureText(st).width;
    if (FINE.matches) sw2 += 10 + keycap(g, 'X', pad + sw2 + 10, sy, kc);
    placeTag(stopTag, pad, sy, sw2, small);
  }
  g.textAlign = 'right';
  g.fillStyle = grey(0.92); g.font = `700 ${big}px ${LABEL}`;
  g.fillText(`${Math.round(game.pitch)} Hz`, w - pad, top);
  g.fillStyle = grey(0.5); g.font = `700 ${small}px ${LABEL}`;
  const note = noteOf(game.pitch);
  g.fillText(note, w - pad, top + big + 6);
  // The arrow keys step the pitch by a semitone.
  if (FINE.matches) {
    const nw = g.measureText(note).width, x = w - pad - nw - 10;
    g.textAlign = 'left';
    const dn = measureCap(g, '↓', kc);
    keycap(g, '↓', x - dn, top + big + 6, kc);
    keycap(g, '↑', x - dn - 4 - measureCap(g, '↑', kc), top + big + 6, kc);
    g.textAlign = 'right';
  }
  // The sound tag invites a press while the toy is muted.
  sndTag.hidden = sound.on;
  if (!sound.on) {
    const txt = FINE.matches ? '♪ SOUND OFF · CLICK' : '♪ SOUND OFF · TAP', y = top + big + small + 16;
    // After power-on the reminder blinks a few times, then holds.
    const bt = now() - sndBlink.t0, on = bt > SND_BLINK || Math.floor(bt / 0.35) % 2 === 0;
    g.fillStyle = grey(on ? 0.62 : 0.2); g.font = `700 ${small}px ${LABEL}`;
    g.fillText(txt, w - pad, y);
    const tw = g.measureText(txt).width;
    placeTag(sndTag, w - pad - tw, y, tw, small);
  }
  // A hint sits under the tags on the left until the gesture is used.
  const hint = game.tape ? '' : game.mode === 'pen' ? (!taught.pen || !game.pen ? 'DRAG ANYWHERE TO DRAW' : '') : (!taught.knot || !game.knot ? 'DRAG ACROSS THE GRID TO TIE A KNOT' : '');
  const lh = small * 1.35, side = cx - 5 * d - pad - 14, beside = side > 130;
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 ${small}px ${LABEL}`;
  let hy = tagY[1] + small * 1.5;
  if (hint) {
    const lines = wrap(`▸ ${hint}`, beside ? side : w - 2 * pad, s => g.measureText(s).width);
    // A wide hint on a narrow screen drops below the sound tag.
    const reach = pad + Math.max(...lines.map(s => g.measureText(s).width)), tag = w - pad - g.measureText('♪ SOUND OFF · CLICK').width;
    if (reach > tag - 12) hy = Math.max(hy, top + big + small * 3.2 + 16);
    g.fillStyle = grey(0.7);
    // The later lines align with the first word, past the marker.
    if (!game.stroke) lines.forEach((s, i) => g.fillText(s, pad + (i ? g.measureText('▸ ').width : 0), hy + i * lh));
    hy += lines.length * lh;
  }
  // The easter egg hint glitches in at the bottom left, holds, and glitches away.
  // The first showing lists every codeword.
  if (egg.t0 >= 0 && !game.tape) {
    const T = egg.all ? EGG_LIST_T : EGG_T;
    // With no room beside the face, the words go under it.
    const box = beside ? { x: pad, top: hy + lh, bottom: cy + 4.55 * d, width: side }
      : { x: pad, top: cy + 5 * d + lh, bottom: h - game.barBot - lh, width: w - 2 * pad };
    const spots = codewords(egg.all ? WORDS : [egg.word], box, lh, g.measureText('M').width);
    spots.forEach((s, i) => {
      // Each line starts a little later than the line below it.
      const p = (now() - egg.t0 - (spots.length - 1 - i) * 0.06) / (T - (spots.length - 1) * 0.06);
      if (p < 0) return;
      const rough = reduced() ? 0 : p < 0.15 ? 1 - p / 0.15 : p > 0.7 ? Math.min(1, (p - 0.7) / 0.3) : Math.random() < 0.05 ? 0.5 : 0;
      const txt = [...s.txt].map(ch => (ch !== ' ' && Math.random() < rough * 0.6 ? GLYPHS[Math.random() * GLYPHS.length | 0] : ch)).join('');
      const jx = rough ? (Math.random() - 0.5) * 0.4 * d * rough : 0;
      g.fillStyle = grey(0.7 * (rough && Math.random() < rough * 0.5 ? 0.3 : 1));
      g.fillText(txt, s.x + jx, s.y);
    });
  }
  gl.bindTexture(gl.TEXTURE_2D, hudTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hud);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  gl.generateMipmap(gl.TEXTURE_2D);
  if (!game.raf && visible) settle();
}
