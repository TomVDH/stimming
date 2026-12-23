/* ---------- the city: rooflines and lights, the same on every visit ---------- */
// OKLCH in, linear light out, scaled by k.
import { linFit } from '../../shared/stim.js';
import type * as THREE_NS from 'three';
import { pixelRatio, onQuality } from '../../shared/stim.js';
import { clamp, TAU } from './ui/bar.ts';
import { type Vec3, type Vec4 } from './types.ts';
import { game } from './state.ts';
import { fitView } from './render/views.ts';
import { BWF, BWN, NBF, NBM, NBN, ringGeo, XS } from './render/shaders.ts';
import { BEAD, CLEAR, FOV, MT, seamU, WALLZ } from './render/rendering.ts';
import { heal } from './pane.ts';
import { backdrop, ui } from './main.ts';
import { draw, wake } from './loop.ts';
import { FB, FD, FH, L2X, L2Y, makeCells, segs, T } from './crack/cracks.ts';
import { hfInit } from './crack/bodies.ts';
export const lin = (L: number, C: number, h: number, k = 1): Vec3 => linFit(L, C, h).map(v => v * k) as Vec3;
// The camera looks straight ahead; a lens shift keeps verticals upright.
// The frame fills the panel; a strip of floor shows below it.
// The bar's parts take at least these pixels at the top and the foot.
export const TOPPX = 60, BOTPX = 58;

export const crand = () => (game.cseed = (game.cseed * 16807) % 2147483647) / 2147483647;
export const cr = (a: number, b: number) => a + crand() * (b - a);
export function city() {
  game.cseed = 11;
  const far: number[] = [], mid: number[] = [], near: number[] = [];
  for (let i = 0; i < NBF; i++) far.push(0.7 + 0.95 * crand() ** 1.6 + (crand() < 0.08 ? 0.45 : 0));
  for (let i = 0; i < NBM; i++) mid.push(0.42 + 0.7 * crand() ** 1.5);
  for (let i = 0; i < NBN; i++) near.push(0.2 + 0.5 * crand() ** 1.4);
  const nearAt = (x: number) => near[clamp(Math.floor((x + XS) / BWN), 0, NBN - 1)];
  // Each light: x, y, radius, phase; colour, speed; twinkle.
  const A: number[] = [], B: number[] = [], TW: number[] = [];
  const add = (x: number, y: number, r: number, c: Vec3, sp = 0, tw = 0) => { A.push(x, y, r, crand() * TAU); B.push(...c, sp); TW.push(tw); };
  const head = lin(0.96, 0.025, 90, 0.36), tail = lin(0.6, 0.17, 27, 0.4), sodium = lin(0.8, 0.11, 68, 0.22);
  // A quiet palette: warm and cool whites, amber, one muted teal.
  const hues = [lin(0.82, 0.08, 72, 0.12), lin(0.92, 0.02, 250, 0.11), lin(0.8, 0.045, 200, 0.1), lin(0.94, 0.03, 85, 0.12), lin(0.74, 0.06, 40, 0.1)];
  // Traffic: head lights run one way, tail lights the other.
  for (let x = -XS; x < XS; x += cr(0.7, 1.5)) { const y = 0.075 + cr(-0.006, 0.006); add(x, y, 0.06, head, 0.42); add(x + 0.09, y, 0.06, head, 0.42); }
  for (let x = -XS; x < XS; x += cr(0.8, 1.6)) { const y = 0.14; add(x, y, 0.05, tail, -0.33); add(x + 0.09, y, 0.05, tail, -0.33); }
  for (let x = -XS; x < XS; x += cr(0.5, 1.1)) add(x, 0.21, 0.04, crand() < 0.5 ? head : tail, 0.19, 0.05);
  // Street lamps: a sodium row above the road.
  for (let x = -XS + cr(0, 0.4); x < XS; x += cr(0.62, 0.9)) add(x, 0.46 + cr(-0.03, 0.03), 0.11, sodium, 0, 0.03);
  // City lights sit inside the near towers or just above them.
  for (let i = 0; i < 36; i++) {
    const x = cr(-XS, XS), top = Math.max(0.4, nearAt(x) + 0.35);
    add(x, cr(0.3, top), cr(0.035, 0.09), hues[Math.floor(crand() * hues.length)], 0, crand() < 0.3 ? cr(0.1, 0.3) : cr(0, 0.06));
  }
  // Aviation lights blink on the five tallest towers.
  [...far.keys()].sort((a, b) => far[b] - far[a]).slice(0, 5)
    .forEach(i => add(-XS + (i + 0.5) * BWF, far[i] + 0.05, 0.035, lin(0.6, 0.2, 28, 0.45), 0, 0.95));
  // A few huge, faint discs: lights close to the lens.
  for (let i = 0; i < 4; i++) add(cr(-XS, XS), cr(0.5, 2), cr(0.26, 0.42), hues[i % hues.length].map(v => v * 0.2) as Vec3, cr(0.02, 0.05) * (crand() < 0.5 ? -1 : 1));
  return { far, mid, near, A, B, TW };
}
// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
export function fitRenderer(renderer: THREE_NS.WebGLRenderer, panel: HTMLElement, cap: number, onSize: (w: number, h: number) => void, budget = Infinity) {
  const apply = () => {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(pixelRatio(w, h, { maxDpr: cap, budget, low: game.lowDpr }));
    renderer.setSize(w, h, false);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(panel);
  addEventListener('perf-low', apply);
  // A new quality setting clears the slow-frame step and re-fits the renderer.
  onQuality(() => { game.lowDpr = false; game.slow = 0; apply(); });
  apply();
  // Bar v3 mounts after the first fit, and a bar can wrap.
  ui.onCover(() => { const [t, b] = strips(); if (t !== game.topPx || b !== game.botPx) apply(); });
}
export const ndcOf = (x: number, y: number, z: number) => game.tmpV.set(x, y, z).project(game.camera);
export const strips = () => { const c = ui.cover(); return [Math.max(TOPPX, Math.ceil(c.top)), Math.max(BOTPX, Math.ceil(c.bottom))]; };
export function fit(w: number, h: number) {
  [game.topPx, game.botPx] = strips();
  // The frame fits the band between the bar's parts.
  const A = w / h, band = h > 200 ? (h - game.topPx - game.botPx) / h : 1;
  const kh = Math.min(A < 1.1 ? 0.68 : 0.77, Math.max(0.45, band)), e5 = 1 / Math.tan((FOV * Math.PI) / 360);
  game.camera.aspect = A;
  const fw = Math.round(((FH * A * 0.93) / kh) * 50) / 50;
  if (fw !== game.FW || !game.built) {
    game.FW = fw;
    game.PW = game.FW - 2 * FB;
    game.PH = FH - 2 * FB;
    game.S = Math.min(game.PW, game.PH);
    build();
  }
  const d = (FH * e5) / (2 * kh), ey = FH * 0.66;
  game.camera.position.set(0, ey, FD / 2 + d);
  game.camera.rotation.set(0, 0, 0);
  game.camera.updateProjectionMatrix();
  // The frame sits in the middle of that band.
  const mt = h > 200 ? Math.max(0, game.topPx + (h - game.topPx - game.botPx - kh * h) / 2) / h : MT;
  game.camera.projectionMatrix.elements[9] = (e5 * (FH - ey)) / d - (1 - 2 * mt);
  game.camera.projectionMatrixInverse.copy(game.camera.projectionMatrix).invert();
  game.camera.updateMatrixWorld();
  game.ray.setFromCamera(game.ndc.set(0, -1), game.camera);
  if (game.ray.ray.intersectPlane(game.floorP, game.hitV)) game.ZMAX = Math.max(FD / 2 + 0.2, game.hitV.z - 0.06);
  game.ray.setFromCamera(game.ndc.set(1, -1), game.camera);
  if (game.ray.ray.intersectPlane(game.floorP, game.hitV)) game.XB = Math.max(game.FW / 2, game.hitV.x * 0.97);
  // The floor runs back almost to the city wall.
  game.Z0 = WALLZ + 0.1;
  game.floorMat.uniforms.uPoolC.value.set(0, (FD / 2 + game.ZMAX) / 2);
  game.floorMat.uniforms.uPoolR.value = game.FW * 0.42;
  // Softbox reflections, in reflected slope units on the pane.
  const cz = game.camera.position.z, box = (x: number, y: number, hw: number, hh: number): Vec4 => [x / cz, (y - ey) / cz, hw / cz, hh / cz];
  for (const m of [game.paneMat, game.shardMat]) {
    m.uniforms.uBoxA.value.set(...box(-0.27 * game.PW, FH * 0.8, 0.075 * game.PW, 0.36 * FH));
    m.uniforms.uBoxB.value.set(...box(0.33 * game.PW, FH * 0.86, 0.03 * game.PW, 0.3 * FH));
  }
  hfInit();
  game.homeZ = game.camera.position.z;
  fitView();
}
// New frame, pane and backdrop for a new panel shape.
export function build() {
  game.built = true;
  game.pane.geometry.dispose();
  game.pane.geometry = new game.THREE.PlaneGeometry(game.PW, game.PH, 240, 135).translate(0, 0, T / 2);
  game.pane.position.set(0, FH / 2, 0);
  for (const m of [game.paneMat, game.shardMat]) m.uniforms.uPane.value.set(game.PW, game.PH);
  makeCells();
  for (const m of [game.paneMat, game.shardMat]) game.cellSeeds.forEach((c, i) => m.uniforms.uCells.value[i].set(...c));
  while (game.frameG.children.length) { const c = game.frameG.children.pop() as THREE_NS.Mesh; c.geometry.dispose(); }
  // The frame's lip overlaps the pane by its bevel.
  const fb = 0.005, frame = new game.THREE.Mesh(ringGeo(game.FW / 2 - fb, FH / 2 - fb, game.PW / 2 + fb, game.PH / 2 + fb, FD, fb), game.frameMat!);
  // A glazing bead holds the pane, set back inside the frame.
  const bead = new game.THREE.Mesh(ringGeo(game.PW / 2 + 0.002, game.PH / 2 + 0.002, game.PW / 2 - BEAD, game.PH / 2 - BEAD, 0.013, 0.003), game.beadMat);
  frame.position.set(0, FH / 2, 0);
  bead.position.set(0, FH / 2, T / 2 + 0.0075);
  game.frameG.add(frame, bead);
  seamU.value = (game.FW - FH) / 2;
  Object.assign(game.crackCam, { left: -game.PW / 2, right: game.PW / 2, top: game.PH / 2, bottom: -game.PH / 2 });
  game.crackCam.updateProjectionMatrix();
  heal(true);
}
// Each crack becomes a ribbon: a soft ridge around a thin core.
export function ribbons() {
  const n = segs.length, m = Math.max(1, n), tex = game.PW / game.crackRT.width;
  const pos = new Float32Array(m * 12), info = new Float32Array(m * 16), idx = new Uint32Array(m * 6);
  if (!n) info.fill(1e9);
  for (let i = 0; i < n; i++) {
    const s = segs[i], dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const hw = tex * (3 + 6 * s.w), core = (tex * (0.85 + 0.9 * s.w)) / hw, ex = hw * 0.35;
    const c = [[s.ax - ux * ex, s.ay - uy * ex, s.ta], [s.bx + ux * ex, s.by + uy * ex, s.tb]];
    // The wall that faces away from the light catches it.
    const litSide = -uy * L2X + ux * L2Y < 0 ? 1 : -1;
    for (let k = 0; k < 4; k++) {
      const [x, y, t] = c[k >> 1], side = k & 1 ? -1 : 1;
      pos.set([x - uy * hw * side, y + ux * hw * side, 0], (i * 4 + k) * 3);
      info.set([side, t, core, litSide * s.g * (0.55 + 0.45 * s.w)], (i * 4 + k) * 4);
    }
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
  }
  const g = new game.THREE.BufferGeometry();
  g.setAttribute('position', new game.THREE.BufferAttribute(pos, 3));
  g.setAttribute('aInfo', new game.THREE.BufferAttribute(info, 4));
  g.setIndex(new game.THREE.BufferAttribute(idx, 1));
  game.crackMesh.geometry.dispose();
  game.crackMesh.geometry = g;
  game.crackDirty = true;
}
export function renderCracks() {
  game.crackMat.uniforms.uTime.value = game.cClock;
  game.renderer.setClearColor(0x000000, 0);
  game.renderer.setRenderTarget(game.crackRT);
  game.renderer.render(game.crackScene, game.crackCam);
  game.renderer.setRenderTarget(null);
  game.renderer.setClearColor(CLEAR, 1);
}
// The backdrop goes to a target that the glass bends.
// It redraws only while the city drifts or the size changes.
export function renderBack() {
  const vis = [game.pane.visible, game.shardMesh.visible, game.mark.visible, game.brickMesh.visible, game.flashMesh.visible];
  game.pane.visible = game.shardMesh.visible = game.mark.visible = game.bgQuad.visible = game.flashMesh.visible = false;
  // A brick in front of the glass must not show again through it.
  game.brickMesh.visible = !!game.brick && game.brick.p[2] < -0.02;
  game.wall.visible = game.floor.visible = true;
  game.bokeh.visible = backdrop === 'city';
  game.extras.visible = false;
  game.renderer.setRenderTarget(game.backRT);
  game.renderer.render(game.scene, game.camera);
  game.renderer.setRenderTarget(null);
  game.wall.visible = game.floor.visible = game.bokeh.visible = false;
  game.bgQuad.visible = true;
  game.extras.visible = true;
  [game.pane.visible, game.shardMesh.visible, game.mark.visible, game.brickMesh.visible, game.flashMesh.visible] = vis;
  game.backDirty = false;
}
export function onSize(w: number, h: number) {
  fit(w, h);
  game.composer.setPixelRatio(game.renderer.getPixelRatio());
  game.composer.setSize(w, h);
  game.renderer.getDrawingBufferSize(game.dbs);
  game.backRT.setSize(game.dbs.x, game.dbs.y);
  for (const m of [game.paneMat, game.shardMat, game.bgMat]) m.uniforms.uRes.value.copy(game.dbs);
  const px = ((ndcOf(game.PW / 2, FH / 2, T / 2).x - ndcOf(-game.PW / 2, FH / 2, T / 2).x) / 2) * game.dbs.x;
  // The crack field renders at 1.5 times the pane's pixels, for crisp lines.
  const cw = Math.round(clamp(px * 1.5, 256, 3072)), ch = Math.round((cw * game.PH) / game.PW);
  if (game.crackRT.width !== cw || game.crackRT.height !== ch) game.crackRT.setSize(cw, ch);
  for (const m of [game.paneMat, game.shardMat]) m.uniforms.uTexel.value.set(1 / cw, 1 / ch);
  ribbons();
  // The first backdrop waits for the async compile.
  if (game.ready) { renderBack(); draw(); wake(); }
}
