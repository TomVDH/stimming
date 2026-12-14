// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 3, the desk toy: the universe is one toy on this menu.
// Our ball sits on the Signal Dial at six o'clock.
// Real menu icons fill the other eleven slots.
// A cursor glides in, hovers, and taps it; the readout names it.
// Pull back: the menu is on a monitor on a desk at night.
// The mouse on the desk moves on its own.
import { Fn, float, vec2, vec3, vec4, uniform, uniformArray, uv, attribute, texture, texture3D, positionLocal, max, min, clamp, sqrt, cos, sin, dot, exp, abs, fract, floor, length, normalize, mix, step, pow, fwidth, reflect, int } from 'three/tsl';
import {
  CanvasTexture, CatmullRomCurve3, DoubleSide, FrontSide, Group, LatheGeometry, Matrix3, Matrix4, Mesh, MeshBasicNodeMaterial,
  PlaneGeometry, SRGBColorSpace, SphereGeometry, TubeGeometry, Vector2, Vector3, Vector4,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';
import { Q, copyLook } from './copy.ts';
import { Builder, sstep, ss } from './kit.ts';

// Our ball's radius once it has swelled, in hall radii.
const RB = 0.35;
// The view looks down on the desk at this angle.
const ELEV = 9 * Math.PI / 180;
// Units below are ball radii; our ball's centre is the origin.
// The page is a 1440 by 900 window.
// One unit is an icon's radius: PXU CSS px.
const PXU = 45.4, SW = 1440 / PXU, SH = 900 / PXU;
// The dial's centre stands over our ball; RING is the slots' circle.
// CELL: a slot's half side.
const RING = 6.91, DCY = RING, CELL = 1.22;
// The page canvas, and its px per unit.
const CW = 2560, CH = 1600, CPU = CW / SW;
// The copy canvas: the readout under the dial's middle.
const CX0 = -4.6, CX1 = 4.6, CY0 = 4.7, CY1 = 9.9, CCW = 1600, CCH = Math.round(CCW * (CY1 - CY0) / (CX1 - CX0)), CPC = CCW / (CX1 - CX0);
// The eleven other slots, by hour; hour 6 is ours.
const TOYS = ['morpher', 'pop', 'fidget', 'domino', 'pins', 'galaxy', null, 'prism', 'kaleido', 'ferro', 'neon', 'magnet'];
// The room: the desk top, the monitor's chin and frame, in units.
const DESK = -11.1, CHIN = 1.0, RIM = 0.3, DEPTH = 0.9;
const SB = DCY - SH / 2, ST = DCY + SH / 2;
// The pull back slides the monitor toward the frame's middle.
const SLIDE = 2.2;
// The cursor's cycle in s; the screen's light gain.
const CYC = 15, GAIN = 1.15, LGAIN = 45;
// Colours from the menu's sheet, as canvas colours.
const BG = 'oklch(0.16 0.012 275)', FG = 'oklch(0.95 0.008 275)', MUTED = 'oklch(0.64 0.02 275)', TAG = 'oklch(0.72 0.018 275)';
// The wordmark: each letter's weight and its rest tilt and lift (wordmark.ts).
const WORD = 'Stimmings', WEIGHT = [800, 500, 900, 600, 700, 400, 800, 600, 500];
const REST = [[-8, 2], [6, -4], [-3, 3], [4, -2], [-5, 4], [7, -5], [-4, 1], [3, -3], [-6, 2]];

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const sq = (x) => x.mul(x);
const hash2 = (v) => fract(sin(dot(v, vec2(12.9898, 78.233))).mul(43758.5453));
const AMB = vec3(0.0016, 0.0017, 0.0024);

// Prop kinds: albedo and F0, then gloss mip level and gloss strength.
const K = { BEZEL: 0, ALU: 1, CASE: 2, KEY: 3, MOUSE: 4, MUG: 5, COFFEE: 6, RUBBER: 7, LED: 8 };
const ALB = [[0.012, 0.012, 0.014, 0.045], [0.32, 0.33, 0.35, 0.55], [0.03, 0.03, 0.033, 0.04], [0.022, 0.022, 0.024, 0.035],
  [0.016, 0.016, 0.017, 0.04], [0.42, 0.4, 0.37, 0.05], [0.028, 0.013, 0.006, 0.03], [0.01, 0.01, 0.01, 0.02], [0, 0, 0, 0.04]];
const GLS = [[3, 1], [6, 1], [6, 0.6], [7, 0.35], [5, 0.8], [2, 1], [1, 1], [8, 0.2], [2, 1]];

// Rig position on the screen plane to page canvas px.
const toPx = (x: number, y: number) => [(x + SW / 2) * CPU, (ST - y) * CPU];
const css = (px: number) => px * CW / 1440;

// The minimum-jerk ease, as a hand moves.
const mj = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * k * (k * (6 * k - 15) + 10); };

// The fonts the menu uses, from the shared sheet.
let fontsP: Promise<void> | null = null;
function loadFonts() {
  if (fontsP) return fontsP;
  const base = new URL('../../shared/fonts/', import.meta.url).href;
  const faces = [['Iosevka Term Slab', 'IosevkaTermSlab-ExtraBold.woff2', '800'], ['Iosevka Term Slab', 'IosevkaTermSlab-Bold.woff2', '700'],
    ['Iosevka Term Slab', 'IosevkaTermSlab-Medium.woff2', '500'], ['Iosevka Term Slab', 'IosevkaTermSlab-Regular.woff2', '400'],
    ['B612', 'B612-Regular.woff2', '400'], ['B612', 'B612-Bold.woff2', '700']];
  fontsP = Promise.all(faces.map(([fam, file, w]) => new FontFace(fam, `url(${base}${file})`, { weight: w }).load().then(f => { document.fonts.add(f); }).catch(() => {})))
    .then(() => {});
  return fontsP;
}

// The real menu icons: each module draws its tile at rest.
// The tile then turns into a picture.
let iconsP: Promise<Record<string, HTMLImageElement>> | null = null;
function loadIcons() {
  if (iconsP) return iconsP;
  iconsP = (async () => {
    const out: Record<string, HTMLImageElement> = {};
    try {
      const gm = await import('gsap');
      window.gsap ??= gm.gsap ?? gm.default;
      // The icons share the menu page's gradients.
      const html = await (await fetch(new URL('../../index.html', import.meta.url))).text();
      const a = html.indexOf('<defs>', html.indexOf('<svg class="defs"')), b = html.indexOf('</defs>', a);
      const defs = a > 0 && b > a ? html.slice(a + 6, b) : '';
      await Promise.all(TOYS.filter(Boolean).map(async (id) => {
        const host = document.createElement('a');
        try {
          const m = await import(new URL(`../../shared/menu/icons/${id}.js`, import.meta.url).href);
          host.className = 'toy'; host.id = id;
          host.style.cssText = 'position:fixed;left:-4000px;top:0;width:256px;height:256px;pointer-events:none';
          host.innerHTML = '<span class="obj"><svg viewBox="0 0 128 128" width="256" height="256"></svg></span>';
          document.body.append(host);
          const svg = host.querySelector('svg');
          if (m.markup) svg.innerHTML = m.markup;
          m.draw?.(svg);
          const s = svg.cloneNode(true);
          s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          s.insertAdjacentHTML('afterbegin', `<defs>${defs}</defs>`);
          const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' }));
          const img = new Image();
          img.src = url;
          await img.decode();
          URL.revokeObjectURL(url);
          out[id] = img;
        } catch { /* A tile that fails stays empty. */ }
        window.gsap?.killTweensOf(host.querySelectorAll('*'));
        host.remove();
      }));
    } catch { /* No icons: the dial shows our ball alone. */ }
    return out;
  })();
  return iconsP;
}

// The page: the dial view, with every part that does not move.
function drawPage(c: HTMLCanvasElement, icons: Record<string, HTMLImageElement>) {
  const g = c.getContext('2d')!;
  g.fillStyle = BG; g.fillRect(0, 0, CW, CH);
  // The mesh glow behind the wordmark, and the rainbow cloud under the footer.
  const blob = (x: number, y: number, r: number, col: string, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace(')', ` / ${a})`)); gr.addColorStop(1, col.replace(')', ' / 0)'));
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  blob(css(150), css(70), css(260), 'oklch(0.55 0.16 320)', 0.1);
  blob(css(300), css(40), css(240), 'oklch(0.6 0.12 250)', 0.08);
  blob(css(60), css(150), css(200), 'oklch(0.62 0.12 200)', 0.06);
  const hues = [330, 20, 80, 140, 200, 260];
  hues.forEach((h, i) => blob(css(60 + i * 70), css(900 + 40), css(200), `oklch(0.6 0.13 ${h})`, 0.075));
  blob(css(1380), css(900 + 60), css(220), 'oklch(0.6 0.1 250)', 0.04);

  const pad = css(44);
  // The wordmark: each letter askew at its rest.
  g.textBaseline = 'alphabetic';
  let x = pad;
  const fs = css(54), base = pad + fs * 0.8;
  for (let i = 0; i < WORD.length; i++) {
    g.font = `${Math.min(800, WEIGHT[i])} ${fs}px "Iosevka Term Slab", ui-monospace, monospace`;
    const w = g.measureText(WORD[i]).width - fs * 0.02;
    g.save();
    g.translate(x + w / 2, base - fs * 0.3 + css(REST[i][1]));
    g.rotate(REST[i][0] * Math.PI / 180);
    g.fillStyle = FG; g.textAlign = 'center';
    g.fillText(WORD[i], 0, fs * 0.3);
    g.restore();
    x += w;
  }
  // The tagline: Tom's line breaks.
  g.font = `400 ${css(18)}px "B612", system-ui, sans-serif`; g.fillStyle = TAG; g.textAlign = 'left';
  ['delightful and effective', 'ways to deny', 'shareholder', 'value'].forEach((l, i) => g.fillText(l, pad, base + css(14) + css(18) + i * css(22.5)));
  // Top right: Re-roll and its key.
  g.font = `800 ${css(13.5)}px "Iosevka Term Slab", ui-monospace, monospace`;
  if ('letterSpacing' in g) g.letterSpacing = `${css(13.5) * 0.12}px`;
  const rr = 'RE-ROLL', kx = CW - pad - css(20), ky = pad + css(1);
  g.fillStyle = FG; g.textAlign = 'right'; g.fillText(rr, kx - css(8), ky + css(13));
  g.strokeStyle = 'oklch(0.95 0.008 275 / 0.4)'; g.lineWidth = css(1);
  g.strokeRect(kx, ky - css(1), css(20), css(20));
  g.textAlign = 'center'; g.fillStyle = 'oklch(0.95 0.008 275 / 0.7)'; g.fillText('R', kx + css(10), ky + css(14));
  // The footer: the chip, then the meta line; Access on the right.
  const fy = CH - pad;
  g.textAlign = 'left';
  g.font = `800 ${css(12)}px "Iosevka Term Slab", ui-monospace, monospace`;
  if ('letterSpacing' in g) g.letterSpacing = `${css(12) * 0.06}px`;
  const chip = 'onnøzelaer', cw = g.measureText(chip).width + css(16);
  g.fillStyle = 'oklch(0.95 0.008 275 / 0.92)';
  g.beginPath(); g.roundRect(pad, fy - css(52), cw, css(22), css(3)); g.fill();
  g.fillStyle = BG; g.fillText(chip, pad + css(8), fy - css(36.5));
  g.font = `800 ${css(13)}px "Iosevka Term Slab", ui-monospace, monospace`;
  if ('letterSpacing' in g) g.letterSpacing = `${css(13) * 0.12}px`;
  g.fillStyle = MUTED;
  // The copyleft mark: a C turned round.
  g.strokeStyle = MUTED; g.lineWidth = css(1.3);
  g.beginPath(); g.arc(pad + css(7), fy - css(5), css(6.3), 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(pad + css(5.4), fy - css(5), css(3.1), -Math.PI * 0.62, Math.PI * 0.62); g.stroke();
  g.fillText('2026 · GPL-3.0', pad + css(19), fy);
  const m1 = g.measureText('2026 · GPL-3.0').width;
  g.fillText('/', pad + css(19) + m1 + css(12), fy);
  g.fillStyle = FG; g.fillText('ATTRIBUTIONS', pad + css(19) + m1 + css(34), fy);
  g.textAlign = 'right'; g.fillText('ACCESS', CW - pad, fy);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  // The eleven icons on their slots; 82 percent of a slot.
  const box = 0.82 * 2 * CELL * CPU;
  TOYS.forEach((id, i) => {
    if (!id || !icons[id]) return;
    const a = i * Math.PI / 6, [px, py] = toPx(RING * Math.sin(a), DCY + RING * Math.cos(a));
    g.drawImage(icons[id], px - box / 2, py - box / 2, box, box);
  });
}

// The readout: the stage tag, the name, the motto, Play.
// Rows, from the top, in units: the tag, the title, the motto, Play.
const ROW = { tag: [9.41, 8.94], title: [8.64, 7.86], motto: [7.62, 6.76], play: [6.6, 6.05] };
function drawCopy(c: HTMLCanvasElement) {
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, CCW, CCH);
  const at = (y: number) => (CY1 - y) * CPC, u = (px: number) => px / PXU * CPC, mid = CCW / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // The stage tag, boxed.
  g.font = `800 ${u(11.5)}px "Iosevka Term Slab", ui-monospace, monospace`;
  if ('letterSpacing' in g) g.letterSpacing = `${u(11.5) * 0.26}px`;
  const tw = g.measureText('ALPHA').width + u(11.5) * 1.8, ty = at((ROW.tag[0] + ROW.tag[1]) / 2);
  g.globalAlpha = 0.78;
  g.strokeStyle = 'oklch(0.95 0.008 275 / 0.5)'; g.lineWidth = u(1);
  g.strokeRect(mid - tw / 2, at(ROW.tag[0]), tw, at(ROW.tag[1]) - at(ROW.tag[0]));
  g.fillStyle = FG; g.fillText('ALPHA', mid + u(11.5) * 0.13, ty + u(0.5));
  g.globalAlpha = 1;
  // The name.
  g.font = `800 ${u(35)}px "Iosevka Term Slab", ui-monospace, monospace`;
  if ('letterSpacing' in g) g.letterSpacing = `${-u(35) * 0.03}px`;
  if ('wordSpacing' in g) g.wordSpacing = `${-u(35) * 0.22}px`;
  g.fillStyle = '#fff'; g.fillText('DEEP FIELD', mid, at((ROW.title[0] + ROW.title[1]) / 2));
  if ('wordSpacing' in g) g.wordSpacing = '0px';
  // The motto: two lines, balanced.
  g.font = `400 ${u(14.5)}px "B612", system-ui, sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${u(14.5) * 0.01}px`;
  g.fillStyle = 'oklch(0.95 0.008 275 / 0.86)';
  const lh = u(14.5) * 1.34, my = at(ROW.motto[0]) + lh / 2;
  g.fillText('Every smudge is', mid, my);
  g.fillText('a city of suns.', mid, my + lh);
  // Play: a plain word.
  g.font = `800 ${u(13.5)}px "Iosevka Term Slab", ui-monospace, monospace`;
  if ('letterSpacing' in g) g.letterSpacing = `${u(13.5) * 0.12}px`;
  g.fillStyle = '#fff'; g.fillText('PLAY', mid + u(13.5) * 0.06, at((ROW.play[0] + ROW.play[1]) / 2));
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}

export function createDesk({ R, S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis;
  // t0: the clock at the pick. camL: the eye in the rig.
  // pxL: a pixel, in units. cur: the cursor's hot spot.
  // sel: the dial's pick. read: the readout. unf: the name's unfurl.
  // hand: the dial's hand. pic: the tube's picture.
  // bs: our ball's scale. turn: its turn. on: the screen's power.
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), deep: uniform(0), t0: uniform(0), pxL: uniform(0.01), camL: uniform(new Vector3()),
    cur: uniform(new Vector2(6, -2)), sel: uniform(0), read: uniform(0), unf: uniform(0), hand: uniform(0), pic: uniform(0), bs: uniform(1), turn: uniform(0),
    on: uniform(0), mouse: uniform(new Vector3()),
  };
  const KA = uniformArray(ALB.map(a => new Vector4(...a)), 'vec4'), KG = uniformArray(GLS.map(a => new Vector4(a[0], a[1], 0, 0)), 'vec4');

  const pageC = document.createElement('canvas');
  pageC.width = CW; pageC.height = CH;
  const pageT = new CanvasTexture(pageC);
  pageT.colorSpace = SRGBColorSpace; pageT.anisotropy = 8;
  drawPage(pageC, {});
  const copyC = document.createElement('canvas');
  copyC.width = CCW; copyC.height = CCH;
  // WebGPU rejects an upload from a canvas with no context.
  copyC.getContext('2d');
  const copyT = new CanvasTexture(copyC);
  copyT.colorSpace = SRGBColorSpace;
  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    loadFonts().then(() => {
      drawPage(pageC, {}); pageT.needsUpdate = true;
      drawCopy(copyC); copyT.needsUpdate = true;
      return loadIcons();
    }).then((icons) => { drawPage(pageC, icons); pageT.needsUpdate = true; });
  };

  // The page's uv at a point on the screen plane.
  const pageUV = (xy) => vec2(xy.x.div(SW).add(0.5), xy.y.sub(SB).div(SH));
  const inScreen = (xy) => step(abs(xy.x), SW / 2).mul(step(SB, xy.y)).mul(step(xy.y, ST));
  // The screen's light: one sample from each of nine patches.
  // Each sample reads a low mip, so it is the patch's mean.
  const PATCH = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) PATCH.push([-SW / 2 + SW * (i + 0.5) / 3, SB + SH * (j + 0.5) / 3]);
  const screenLight = (P, N) => {
    let e = vec3(0);
    for (const [sx, sy] of PATCH) {
      const v = vec3(sx, sy, 0).sub(P), d2 = dot(v, v).add(1), L = v.div(sqrt(d2));
      const c = texture(pageT, vec2((sx + SW / 2) / SW, (sy - SB) / SH)).level(7).rgb;
      e = e.add(c.mul(max(dot(N, L), 0).mul(max(L.z.negate(), 0)).div(d2)));
    }
    // The readout and the tube add light in the middle as they show.
    const vm = vec3(0, DCY + 1, 0).sub(P), dm = dot(vm, vm).add(1), Lm = vm.div(sqrt(dm));
    e = e.add(vec3(0.5, 0.48, 0.62).mul(U.sel.mul(0.05).add(U.pic.mul(0.06))).mul(max(dot(N, Lm), 0).mul(max(Lm.z.negate(), 0)).div(dm)).mul(9));
    return e.mul(SW * SH / 9 / Math.PI).mul(GAIN * LGAIN).mul(U.on);
  };
  // The screen seen in a gloss: the reflected ray meets the screen's plane.
  const screenGloss = (P, Rf, lvl) => {
    const tq = P.z.negate().div(min(Rf.z, -1e-4)), hit = P.add(Rf.mul(tq)).xy;
    const ok = step(Rf.z, -1e-3).mul(inScreen(hit));
    return texture(pageT, pageUV(hit)).level(lvl).rgb.mul(ok).mul(GAIN).mul(U.on);
  };
  const fresnel = (f0, c) => f0.add(float(1).sub(f0).mul(pow(float(1).sub(max(c, 0)), 5)));
  const shade = (P, N, k) => {
    const A = KA.element(k), G = KG.element(k), Vv = normalize(U.camL.sub(P));
    const Nn = N.mul(step(0, dot(N, Vv)).mul(2).sub(1));
    const gl = screenGloss(P, reflect(Vv.negate(), Nn), G.x).mul(fresnel(A.w, dot(Nn, Vv))).mul(G.y);
    return A.xyz.mul(screenLight(P, Nn).add(AMB)).add(gl);
  };

  // The room behind: a dark wall.
  // Faint night light comes from a window off to the left.
  const wm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  wm.colorNode = Fn(() => {
    const P = positionLocal;
    const win = exp(sq(P.x.add(70).div(40)).negate()).mul(sstep(-20, 30, P.y)).mul(0.006);
    const col = vec3(0.0035, 0.0036, 0.0048).add(vec3(0.3, 0.34, 0.5).mul(win));
    return vec4(col, U.fade);
  })();
  const wall = new Mesh(new PlaneGeometry(260, 140), wm);
  wall.position.set(0, 10, -40);

  // The desk: dark oak under varnish; the screen glows in it.
  const dm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  const MZ = 7.0, KX = -1.5, KZ = 6.7, KW = 10.3, KD = 3.9, MUG = V(-17.8, DESK, 0.6);
  dm.colorNode = Fn(() => {
    const P = positionLocal.toVar();
    const gr = texture3D(noise, vec3(P.x.mul(0.035), P.z.mul(0.6), 0.31)).level(0).g;
    const fine = texture3D(noise, vec3(P.x.mul(0.12), P.z.mul(2.2), 0.77)).level(0).a;
    const rays = sstep(0.55, 0.75, texture3D(noise, vec3(P.x.mul(0.02), P.z.mul(0.25), 0.13)).level(0).r);
    const wood = mix(vec3(0.11, 0.06, 0.032), vec3(0.2, 0.115, 0.06), gr.mul(0.7).add(fine.mul(0.3))).mul(rays.mul(0.15).add(0.92));
    // The varnish ripples a little; the gloss shows it.
    const N = normalize(vec3(fine.sub(0.5).mul(0.03), 1, gr.sub(0.5).mul(0.02)));
    const Vv = normalize(U.camL.sub(P));
    // Contact shade: the props on the desk block the screen's light.
    const kb = sstep(0.0, 1.6, max(abs(P.x.sub(KX)).sub(KW), P.z.sub(KZ).abs().sub(KD)));
    const kbF = float(1).sub(sstep(KZ - KD, KZ + KD + 5, P.z).mul(sstep(KZ + KD + 9, KZ + KD, P.z)).mul(sstep(KW + 2, KW - 1, abs(P.x.sub(KX)))).mul(0.45));
    const ms = sstep(0.0, 1.4, length(P.xz.sub(U.mouse.xz).div(vec2(1.75, 3.1))).sub(1).mul(2));
    const mg = sstep(0.0, 1.6, length(P.xz.sub(vec2(MUG.x, MUG.z))).sub(2.25));
    const ft = sstep(0.0, 1.2, max(abs(P.x).sub(5.2), abs(P.z.add(2.3)).sub(3.6)));
    const occ = kb.mul(0.65).add(0.35).mul(kbF).mul(ms.mul(0.6).add(0.4)).mul(mg.mul(0.6).add(0.4)).mul(ft.mul(0.5).add(0.5));
    const diff = wood.mul(screenLight(P, vec3(0, 1, 0)).mul(occ).add(AMB));
    const gl = screenGloss(P, reflect(Vv.negate(), N), float(4.2)).mul(fresnel(float(0.035), dot(N, Vv))).mul(occ.mul(0.5).add(0.5));
    return vec4(diff.add(gl), U.fade);
  })();
  const dg = new PlaneGeometry(120, 60);
  dg.rotateX(-Math.PI / 2);
  dg.translate(0, DESK, 8);
  const desk = new Mesh(dg, dm);

  // Props: the stand, the monitor's shell and frame, the keyboard; one mesh each.
  const propMat = () => {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: FrontSide });
    m.colorNode = Fn(() => {
      const k = int(attribute('aK', 'float').add(0.5));
      const P = positionLocal, N = normalize(attribute('normal', 'vec3'));
      let col = shade(P, N, k);
      // The power light glows white.
      col = col.add(vec3(1.0, 0.95, 0.85).mul(step(7.5, attribute('aK', 'float'))).mul(0.25).mul(U.on));
      return vec4(col, U.fade);
    })();
    return m;
  };
  const mk = (b: Builder, ord: number) => { const m = new Mesh(b.geometry(), propMat()); m.renderOrder = ord; m.frustumCulled = false; return m; };
  const T = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);
  // The stand: a neck behind the shell, a foot on the desk.
  const stand = new Builder();
  stand.box(T(0, (DESK + SB - CHIN) / 2 + 1, -DEPTH - 1.0).multiply(new Matrix4().makeRotationX(-0.12)), 3.6, SB - CHIN - DESK + 2, 0.5, K.ALU);
  stand.box(T(0, DESK + 0.15, -2.3), 10.4, 0.3, 7.2, K.ALU);
  // The shell and its frame.
  const mon = new Builder();
  mon.box(T(0, (SB - CHIN + ST + RIM) / 2, -DEPTH / 2 - 0.02), SW + 2 * RIM, ST + RIM - SB + CHIN, DEPTH, K.BEZEL);
  mon.box(T(0, ST + RIM / 2, 0.02), SW + 2 * RIM, RIM, 0.08, K.BEZEL);
  mon.box(T(0, SB - CHIN / 2, 0.02), SW + 2 * RIM, CHIN, 0.08, K.BEZEL);
  mon.box(T(-SW / 2 - RIM / 2, DCY, 0.02), RIM, SH, 0.08, K.BEZEL);
  mon.box(T(SW / 2 + RIM / 2, DCY, 0.02), RIM, SH, 0.08, K.BEZEL);
  // The power light: a pin of white on the chin.
  mon.box(T(SW / 2 - 1.2, SB - CHIN / 2, 0.07), 0.09, 0.05, 0.02, K.LED);
  // The keyboard: a tenkeyless board, back rows first.
  // Its back stands a little higher.
  const kbd = new Builder(), KU = 1.064, tilt = new Matrix4().makeRotationX(0.07);
  const KB0 = T(KX, DESK, KZ).multiply(tilt);
  kbd.box(KB0.clone().multiply(T(0, 0.38, 0)), 2 * KW, 0.76, 2 * KD, K.CASE);
  const rows: [number, number[]][] = [
    [0, [1, -1, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.25, 1, 1, 1]],
    [1.25, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, -0.25, 1, 1, 1]],
    [2.25, [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, -0.25, 1, 1, 1]],
    [3.25, [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25]],
    [4.25, [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75, -1.25, 1]],
    [5.25, [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25, -0.25, 1, 1, 1]],
  ];
  const kx0 = -18.25 * KU / 2, kz0 = -6.25 * KU / 2;
  for (const [rz, ws] of rows) {
    let cx = kx0;
    for (const w of ws) {
      if (w < 0) { cx += -w * KU; continue; }
      const m = KB0.clone().multiply(T(cx + w * KU / 2, 0.76 + 0.22, kz0 + (rz + 0.5) * KU));
      kbd.box(m, w * KU - 0.14, 0.44, KU - 0.14, K.KEY);
      cx += w * KU;
    }
  }

  // The screen: the page, the tube, the hand and the readout; it glows.
  const sm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  sm.colorNode = Fn(() => {
    const X = positionLocal.x, Y = positionLocal.y.add(DCY), xy = vec2(X, Y);
    let col = texture(pageT, uv()).rgb.toVar();
    const q = vec2(X, Y.sub(DCY)), r = length(q);
    // The tube: a plate past the readout that fades out before the ring.
    const plate = sstep(6.0, 3.0, r);
    const cssP = floor(xy.mul(PXU)), fr = floor(U.t.mul(30));
    const gn = hash2(cssP.add(vec2(fr.mul(17.3), fr.mul(5.1))));
    // Standby: gentle grain alive in the middle of the dial.
    const grain = gn.sub(0.5).mul(0.05).mul(sstep(4.6, 0.6, r));
    // The picture: the hall itself, layer behind layer, each smaller, dimmer and turned.
    let hall = vec3(0);
    for (let L = 3; L >= 0; L--) {
      const sc = 0.5 ** L, an = U.t.mul(0.01).add(L * Math.PI / 5), ca = cos(an), sa = sin(an);
      const ql = vec2(q.x.mul(ca).sub(q.y.mul(sa)), q.x.mul(sa).add(q.y.mul(ca))).div(1.6 * sc);
      const cell = floor(ql.add(0.5)), f = fract(ql.add(0.5)).sub(0.5), rr = length(f).div(0.3);
      const half = sqrt(max(float(1).sub(rr.mul(rr)), 0)), inB = sstep(1.0, 0.92, rr);
      const foam = sstep(0.4, 0.62, texture3D(noise, vec3(f.mul(1.8), 0.2 + L * 0.13).add(vec3(cell.mul(0.37), U.t.mul(0.003)))).level(0).b);
      const cp = vec3(0.3, 0.27, 0.62).mul(half.mul(0.2).add(foam.mul(half))).add(vec3(1.0, 0.5, 0.2).mul(exp(sq(rr.sub(0.97).div(0.06)).negate()).mul(0.4)));
      hall = hall.mul(float(1).sub(inB.mul(0.85))).add(cp.mul(inB.mul(0.42 ** L)));
    }
    // Scan lines show only when a CSS pixel spans several screen pixels.
    const scan = mix(float(1), sin(Y.mul(PXU * Math.PI * 2 / 3)).mul(0.22).add(0.78), sstep(0.012, 0.004, U.pxL));
    const pic = hall.mul(scan).mul(plate).mul(U.pic).mul(0.24);
    // The frost darkens the tube behind the readout.
    const frost = float(1).sub(sstep(5.2, 1.5, r).mul(0.18).mul(U.sel));
    col.assign(col.add(grain.mul(plate)).add(pic).mul(frost));
    // The hand: a short line from the middle toward the pick.
    const hw = float(1 / PXU).max(U.pxL.mul(0.7));
    const handM = sstep(hw, hw.mul(0.4), abs(X)).mul(step(DCY - RING * 0.6825, Y)).mul(step(Y, DCY - RING * 0.506));
    col.assign(mix(col, vec3(0.88, 0.88, 0.92), handM.mul(U.hand)));
    // The readout, row by row: the name unfurls from its middle.
    const cu = vec2(X.sub(CX0).div(CX1 - CX0), Y.sub(CY0).div(CY1 - CY0));
    const ct = texture(copyT, cu);
    const inC = step(0, cu.x).mul(step(cu.x, 1)).mul(step(0, cu.y)).mul(step(cu.y, 1));
    const isT = step(ROW.title[1], Y).mul(step(Y, ROW.title[0]));
    const unf = floor(U.unf.mul(7)).div(7), clip = step(abs(X), unf.mul(4.6));
    const ra = mix(U.read, clip.mul(step(0.001, U.unf)), isT);
    col.assign(mix(col, ct.rgb, ct.a.mul(ra).mul(inC)));
    return vec4(col.mul(GAIN).mul(U.on), U.fade);
  })();
  const screen = new Mesh(new PlaneGeometry(SW, SH), sm);
  screen.position.set(0, DCY, 0.005);

  // Our ball: the toy at six o'clock. Its turn follows the pointer.
  const bm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  bm.colorNode = Fn(() => {
    const qq = uv().sub(0.5).mul(2 * Q), r = length(qq);
    const { light } = copyLook(noise, U.turn, vec3(0));
    const disc = sstep(1.0, float(1).sub(U.pxL.mul(1.5).max(0.01)), r);
    return vec4(light.mul(7).mul(U.on).add(vec3(0.004, 0.0042, 0.006)), disc.mul(U.fade));
  })();
  const ballM = new Mesh(new PlaneGeometry(2 * Q, 2 * Q), bm);
  ballM.position.z = 0.01;

  // The cursor: a white arrow with a black edge and a soft shadow.
  const ARROW = [[0, 0], [0, 17], [4, 13.2], [6.9, 19.6], [9.5, 18.5], [6.7, 12.3], [12, 12.3]];
  const cm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  const sdPoly = (p) => {
    let dd = dot(p.sub(vec2(...ARROW[0])), p.sub(vec2(...ARROW[0]))), s = float(1);
    for (let i = 0, j = ARROW.length - 1; i < ARROW.length; j = i, i++) {
      const vi = vec2(...ARROW[i]), vj = vec2(...ARROW[j]), e = vj.sub(vi), w = p.sub(vi);
      const b = w.sub(e.mul(clamp(dot(w, e).div(dot(e, e)), 0, 1)));
      dd = min(dd, dot(b, b));
      const c1 = step(vi.y, p.y), c2 = step(vj.y, p.y).oneMinus(), c3 = step(0, e.x.mul(w.y).sub(e.y.mul(w.x)));
      // An edge across p's row, on its inner side, flips the sign.
      const all = c1.mul(c2).mul(c3), none = c1.oneMinus().mul(c2.oneMinus()).mul(c3.oneMinus());
      s = s.mul(float(1).sub(all.add(none).mul(2)));
    }
    return s.mul(sqrt(dd));
  };
  cm.colorNode = Fn(() => {
    // The plane spans -3 to 23 CSS px across from the hot spot.
    // It spans -3 to 27 CSS px down.
    const p = vec2(uv().x.mul(26).sub(3), float(1).sub(uv().y).mul(30).sub(3));
    const dpx = sdPoly(p), aa = max(fwidth(dpx), 0.05).mul(0.8);
    const shape = sstep(aa, aa.negate(), dpx), fill = sstep(aa.sub(1.1), aa.negate().sub(1.1), dpx);
    const sh = exp(sq(max(sdPoly(p.sub(vec2(0.8, 1.8))), 0).div(1.6)).negate()).mul(0.35);
    const a = max(shape, sh);
    const c = mix(vec3(0), vec3(1), fill.mul(shape)).mul(GAIN).mul(U.on);
    return vec4(c, a.mul(U.fade).mul(U.on));
  })();
  const cursor = new Mesh(new PlaneGeometry(26 / PXU, 30 / PXU), cm);

  // The mouse: a black shell, two buttons and a wheel.
  // It slides on its own.
  const msG = new SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  {
    const p = msG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // The back rises; the front dips toward the buttons' tips.
      p.setXYZ(i, x * 1.72 * (1 - 0.08 * z), y * (1.95 + 0.35 * z) * (1 - 0.1 * x * x), z * 3.05);
    }
    msG.computeVertexNormals();
  }
  const mm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  mm.colorNode = Fn(() => {
    const L = positionLocal, P = L.add(U.mouse), Nl = normalize(attribute('normal', 'vec3'));
    let col = shade(P, Nl, int(K.MOUSE));
    // The seams: between the buttons, and where the buttons end.
    const front = sstep(-0.2, -0.6, L.z);
    const seam = sstep(0.03, 0.0, abs(L.x)).mul(front).add(sstep(0.04, 0.0, abs(L.z.add(0.35))).mul(step(L.y, 2.4)).mul(0.6));
    const wheel = sstep(0.17, 0.12, abs(L.x)).mul(sstep(-0.55, -0.75, L.z)).mul(sstep(-1.7, -1.5, L.z));
    const ridge = sin(L.z.mul(40)).mul(0.5).add(0.5);
    col = col.mul(float(1).sub(seam.mul(0.85))).mul(float(1).sub(wheel.mul(0.6))).add(vec3(0.02).mul(wheel).mul(ridge).mul(screenLight(P, Nl)).mul(40));
    return vec4(col, U.fade);
  })();
  const mouse = new Mesh(msG, mm);

  // The mug draws in this order: inner wall, coffee, outer wall, handle.
  const prof = (pts: number[][]) => pts.map(([r, y]) => new Vector2(r, y));
  const inner = new LatheGeometry(prof([[2.02, 5.0], [1.96, 4.6], [1.92, 0.6], [1.7, 0.36], [0, 0.32]]), 72);
  const outer = new LatheGeometry(prof([[0, 0], [1.85, 0], [2.12, 0.08], [2.2, 0.3], [2.24, 4.7], [2.2, 4.97], [2.1, 5.03], [2.02, 5.0]]), 72);
  const mugMat = (kind: number, flip = false) => {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: flip ? DoubleSide : FrontSide });
    m.colorNode = Fn(() => {
      const L = positionLocal, P = L.add(vec3(MUG.x, MUG.y, MUG.z));
      const N = normalize(attribute('normal', 'vec3'));
      return vec4(shade(P, N, int(kind)), U.fade);
    })();
    return m;
  };
  const mugIn = new Mesh(inner, mugMat(K.MUG, true));
  const cg = new PlaneGeometry(3.9, 3.9);
  cg.rotateX(-Math.PI / 2);
  cg.translate(0, 4.05, 0);
  const cofM = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  cofM.colorNode = Fn(() => {
    const L = positionLocal, P = L.add(vec3(MUG.x, MUG.y, MUG.z));
    const r = length(L.xz), disc = sstep(1.93, 1.88, r);
    // A ring of crema at the wall; the surface mirrors the screen.
    const crema = sstep(1.5, 1.9, r).mul(0.6);
    const col = mix(shade(P, vec3(0, 1, 0), int(K.COFFEE)), vec3(0.05, 0.03, 0.015).mul(screenLight(P, vec3(0, 1, 0))).mul(3), crema);
    return vec4(col, disc.mul(U.fade));
  })();
  const coffee = new Mesh(cg, cofM);
  const mugOut = new Mesh(outer, mugMat(K.MUG));
  const hc = new CatmullRomCurve3([V(2.15, 4.1, 0), V(3.2, 4.0, 0), V(3.65, 2.9, 0), V(3.35, 1.6, 0), V(2.2, 1.2, 0)]);
  const handle = new Mesh(new TubeGeometry(hc, 40, 0.28, 14, false), mugMat(K.MUG));
  const mug = new Group();
  mug.add(mugIn, coffee, mugOut, handle);
  mug.position.copy(MUG);
  mug.rotation.y = -0.5;
  mugIn.renderOrder = 5.30; coffee.renderOrder = 5.31; mugOut.renderOrder = 5.32; handle.renderOrder = 5.33;

  // Painter's order, far to near: no depth buffer here.
  const rig = new Group();
  const parts: [any, number][] = [[wall, 5.0], [desk, 5.05], [mk(stand, 5.1), 5.1], [mk(mon, 5.15), 5.15], [screen, 5.2], [ballM, 5.22], [cursor, 5.24],
    [mk(kbd, 5.4), 5.4], [mouse, 5.45]];
  for (const [o, ord] of parts) { o.renderOrder = ord; o.frustumCulled = false; rig.add(o); }
  for (const o of mug.children) o.frustumCulled = false;
  rig.add(mug);
  // The rig's frame: x right, y the room's up, z toward the eye.
  const Y = u.clone().multiplyScalar(Math.cos(ELEV)).addScaledVector(d, Math.sin(ELEV)), Z = new Vector3().crossVectors(rt, Y);
  const rot = new Matrix4().makeBasis(rt, Y, Z);
  rig.quaternion.setFromRotationMatrix(rot);
  const group = new Group();
  group.add(rig);

  // The cursor's rest places, and where it taps.
  const RESTS = [[6.3, -1.7], [-5.9, -1.9], [7.4, 1.6], [-6.6, -1.2]];
  const HOT = [0.22, -0.12], TAP = [0.08, -0.04];
  const pathAt = (a: number, k: number): [number, number] => {
    const r0 = RESTS[k % RESTS.length], r1 = RESTS[(k + 1) % RESTS.length];
    const arc = (p0, p1, e, bow) => {
      const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, dx = p1[0] - p0[0], dy = p1[1] - p0[1];
      const cx = mx - dy * bow, cy = my + dx * bow, s = 1 - e;
      return [s * s * p0[0] + 2 * s * e * cx + e * e * p1[0], s * s * p0[1] + 2 * s * e * cy + e * e * p1[1]];
    };
    // In: a glide ends a hair past the icon; a small correction follows.
    const over = [HOT[0] - 0.14, HOT[1] - 0.06];
    if (a < 1.0) return [r0[0], r0[1]];
    if (a < 2.9) return arc(r0, over, mj((a - 1.0) / 1.9), 0.12);
    if (a < 3.3) { const e = mj((a - 2.9) / 0.4); return [over[0] + (HOT[0] - over[0]) * e, over[1] + (HOT[1] - over[1]) * e]; }
    // On the icon: small idle moves, then a move to the tap.
    if (a < 5.5) {
      const w = (a - 3.3), k2 = ss(0, 0.4, w) * (1 - ss(1.7, 2.2, w));
      const wx = HOT[0] + 0.16 * Math.sin(w * 1.7) * k2, wy = HOT[1] + 0.1 * Math.sin(w * 2.3 + 1) * k2;
      const e = ss(1.7, 2.2, w);
      return [wx + (TAP[0] - wx) * e, wy + (TAP[1] - wy) * e];
    }
    if (a < 8.4) return [TAP[0], TAP[1]];
    if (a < 10.2) return arc(TAP, r1, mj((a - 8.4) / 1.8), -0.1);
    return [r1[0], r1[1]];
  };
  // The dial's pick holds while the pointer is in the dial.
  const inDial = (p: number[]) => Math.hypot(p[0], p[1] - DCY) < RING + CELL;
  const onIcon = (p: number[]) => Math.abs(p[0]) < CELL && Math.abs(p[1]) < CELL;

  const inv = new Matrix4(), cw = new Vector3(), o3 = new Vector3(), M0 = V(14.6, DESK, MZ);
  // Spring state for the icon's scale: underdamped, as the menu's 0.36 s bounce.
  let sv = 0, sx = 1, hov = false, selAt = -99, selOn = false, offAt = -99, tWas = 0;
  const frame = (cam) => {
    const f = U.fade.value, t = U.t.value - U.t0.value, deep = U.deep.value;
    const rb = R * (RB * S / R) ** ss(0.12, 0.65, f);
    rig.scale.setScalar(rb);
    // The pull back brings the monitor to the frame's middle.
    rig.position.copy(Y).multiplyScalar(-SLIDE * ss(0, 1, deep) * rb);
    U.on.value = ss(0.05, 0.5, f);
    // The cursor's cycle; a fresh rest place each turn.
    const k = Math.floor(t / CYC), a = t - k * CYC;
    const p = pathAt(a, k);
    U.cur.value.set(p[0], p[1]);
    cursor.position.set(p[0] + 10 / PXU, p[1] - 12 / PXU, 0.02);
    const dt = Math.min(0.1, Math.max(0, t - tWas)); tWas = t;
    const nowHov = onIcon(p);
    hov = nowHov;
    const nowSel = hov || (selOn && inDial(p));
    if (nowSel !== selOn) { selOn = nowSel; if (selOn) selAt = t; else offAt = t; }
    // The menu's bounce: the picked icon grows to 1.18.
    const target = selOn ? 1.18 : 1, w0 = 2 * Math.PI / 0.42, z0 = 0.42;
    for (let i = 0; i < 4; i++) { const h = dt / 4; sv += (-w0 * w0 * (sx - target) - 2 * z0 * w0 * sv) * h; sx += sv * h; }
    // The tap: the icon presses to 0.94 for a moment.
    const press = a > 5.6 && a < 5.9 ? ss(5.6, 5.64, a) * (1 - ss(5.74, 5.88, a)) : 0;
    U.bs.value = sx * (1 - 0.06 * press);
    ballM.scale.setScalar(U.bs.value);
    U.turn.value = 0.05 * t + (selOn ? 0.35 * Math.tanh((p[0] - 0) * 1.5) : 0);
    // The readout fades in with the pick and out in standby.
    const on = selOn ? ss(0, 0.55, t - selAt) : 1 - ss(0, 0.6, t - offAt);
    U.sel.value = on; U.read.value = on; U.hand.value = selOn ? ss(0, 0.6, t - selAt) : 1 - ss(0, 0.6, t - offAt);
    U.unf.value = selOn ? Math.min(1, (t - selAt) / 0.24) : U.unf.value * (1 - ss(0, 0.6, t - offAt));
    U.pic.value = selOn ? ss(0.1, 0.8, t - selAt) : 1 - ss(0, 0.65, t - offAt);
    // The mouse follows the cursor at a sixth of its travel.
    // The click dips it.
    U.mouse.value.set(M0.x + (p[0] - RESTS[0][0]) * 0.16, DESK - 0.03 * press, M0.z - (p[1] - RESTS[0][1]) * 0.16);
    mouse.position.copy(U.mouse.value);
    mouse.rotation.y = 0.12 + 0.02 * Math.sin(t * 0.3);
    rig.updateMatrixWorld(true);
    inv.copy(rig.matrixWorld).invert();
    cw.copy(cam.position);
    U.camL.value.copy(cw).applyMatrix4(inv);
    U.pxL.value = U.px.value * cw.distanceTo(rig.getWorldPosition(o3)) / rb;
  };
  const enter = (t: number) => {
    U.t0.value = t;
    sv = 0; sx = 1; hov = false; selOn = false; selAt = offAt = -99; tWas = 0;
    load();
  };
  return { id: 'desk', group, U, frame, enter, hideMirror: true };
}
