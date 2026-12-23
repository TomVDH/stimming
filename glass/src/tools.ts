// Bullet holes: place, radius and birth time, drawn into the crack field.
import type * as THREE_NS from 'three';
import { mode } from './util.ts';
import { clamp, lerp, rnd, TAU } from './ui/bar.ts';
import { type BrickBody, type RadialPt, type ToolKind, type Vec3, type WebInfo } from './types.ts';
import { game } from './state.ts';
import { crackSound, crazeSound, gunSound, ricochetSound, sfx, swishSound, thudSound } from './sound.ts';
import { flashU } from './render/rendering.ts';
import { capNow, dentAt, flexAt, knock, LOOK, showChip } from './pane.ts';
import { reduce, toolOptions, ui } from './main.ts';
import { draw, stir, wake } from './loop.ts';
import { endUse } from './crack/score.ts';
import { impact } from './crack/impact.ts';
import { craze, FD, FH, grow, ringAt, segs, T, tips, web } from './crack/cracks.ts';
import { grav, H, qrot, REC, stepBody, tv } from './crack/bodies.ts';
import { ribbons } from './city.ts';
export const HOLES = 128;
// The brick: one rigid body that flies, strikes and lands.
export const BX = 0.21, BY = 0.066, BZ = 0.1;
export function makeBrick(p0: Vec3, v0: Vec3): BrickBody {
  const m = BX * BY * BZ, cp: number[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) cp.push((x * BX) / 2, (y * BY) / 2, (z * BZ) / 2);
  const ax = rnd(-1, 1), ay = rnd(-1, 1), az = rnd(-1, 1), al = Math.hypot(ax, ay, az) || 1, ang = rnd(0, TAU);
  return {
    p: p0, v: v0, q: [(Math.sin(ang / 2) * ax) / al, (Math.sin(ang / 2) * ay) / al, (Math.sin(ang / 2) * az) / al, Math.cos(ang / 2)],
    w: [rnd(-9, 9), rnd(-6, 6), rnd(-4, 4)], im: 1 / m,
    ii: [12 / (m * (BY * BY + BZ * BZ)), 12 / (m * (BX * BX + BZ * BZ)), 12 / (m * (BX * BX + BY * BY))],
    cp: new Float32Array(cp), size: BX, iw: new Float64Array(9), rel: 0, hit: -1, still: 0, lain: 0, sleep: false,
    brick: true, flying: true, t: 0, acc: 0, steps: 0, trk: [], ri: 0, rr: 1,
  };
}

/* ---------- tools: hammer, gun and brick ---------- */
export function setTool(v: string) {
  const option = toolOptions.find(o => o.value === v);
  if (!option || v === game.tool) return;
  endUse();
  game.tool = v as ToolKind;
  ui.action('tool').label = option.label;
  try { localStorage.setItem('stimming.glass.tool', game.tool); } catch { /* Storage is optional. */ }
}
// A stuck round has a negative radius.
export function addHole(x: number, y: number, t: number, stuck = false) {
  if (game.holeN >= HOLES) return;
  const a = game.holeMesh!.geometry.getAttribute('aHole');
  a.setXYZW(game.holeN++, x, y, game.S * rnd(0.007, 0.0095) * (stuck ? -1.3 : 1), t);
  a.needsUpdate = true;
  game.holeMesh!.geometry.instanceCount = game.holeN;
  game.crackDirty = true;
}
export function bruise(x: number, y: number, k: number) {
  game.damage += k;
  if (!LOOK[game.glass].craze || game.crazed || game.damage < 6) return;
  game.crazed = true;
  craze(x, y, game.cClock, capNow());
  for (let i = 0; i < segs.length; i++) segs[i].g *= 0.8;
  game.growEnd = Math.max(game.growEnd, game.cClock + (reduce ? 0.1 : 0.26));
  sfx(() => crazeSound(x / (game.PW / 2), 0.26));
}
// A shot's web: short radials and a ring or two close in.
export function shotWeb(x: number, y: number): WebInfo {
  const t0 = game.cClock, m = mode(), lam = m === 'laminated', arm = m === 'armored', a0 = Math.random() * TAU, rads: RadialPt[][] = [];
  const n = (lam ? 9 : arm ? 12 : 5) + Math.floor(Math.random() * 4);
  const rate = (d: number) => 0.18 * (d / game.S) ** 0.8;
  for (let k = 0; k < n; k++) {
    const len = game.S * (arm ? rnd(0.02, 0.05) : rnd(0.03, lam ? 0.1 : 0.17) * (Math.random() < 0.2 ? 2 : 1));
    const r = grow(x, y, a0 + (k + rnd(-0.3, 0.3)) * (TAU / n), len, t0, rate, 0.8, 0.35, null);
    rads.push(r.pts);
    if (r.open && !lam && !arm) tips.push([r.x, r.y, r.dir]);
  }
  // Armored glass rings up in a tight bullseye.
  const r1 = game.S * (arm ? 0.012 : 0.022), gr = arm ? 1.38 : 1.6;
  for (let j = 0; j < (lam ? 3 : arm ? 4 : 1); j++) ringAt(x, y, rads, r1 * gr ** j, 0.2, 0.6);
  let end = t0;
  for (const s of segs) if (s.tb > end) end = s.tb;
  game.growEnd = Math.max(game.growEnd, end);
  return { x, y, end, ticks: [0.004, 0.009, 0.016, 0.026], rNext: r1 * gr ** 3 };
}
// The flash sits on the line from the eye to the aim point.
// The gun is held just below the eye, to the right; it leans toward the aim.
export function muzzle(x: number, y: number) {
  const c = game.camera.position;
  // It sits at the lens, centred below the frame; only its top shows.
  game.tmpV.set(0.56 + 0.14 * (x / (game.PW / 2)), -1.12 + 0.06 * (y / (game.PH / 2)), 0.5).unproject(game.camera).sub(c).normalize().multiplyScalar(0.18).add(c);
  game.flash = { t0: performance.now(), x: game.tmpV.x, y: game.tmpV.y, z: game.tmpV.z, s: 0.1 * Math.min(1, game.camera.aspect) ** 0.3 * rnd(0.9, 1.1) };
  // A timer clears the flash even if frames stop.
  clearTimeout(game.flashT);
  game.flashT = setTimeout(endFlash, 150);
  game.flashCore.position.set(game.flash.x, game.flash.y, game.flash.z);
  game.flashCore.material.uniforms.uSeed.value = rnd(0, 1);
  game.flashLight.position.set(game.flash.x, game.flash.y, game.flash.z);
}
// The flash runs on the clock: 45 ms full, 40 ms at half size, then dark.
export function stepFlash() {
  const t = performance.now() - game.flash!.t0, w = t < 45 ? 1 : t < 85 ? 0.5 : 0;
  if (!w) return endFlash(false);
  flashU.value.set(game.flash!.x, game.flash!.y, game.flash!.z, w * (reduce ? 0.4 : 1));
  game.flashMesh.visible = !reduce;
  game.flashCore.scale.setScalar(game.flash!.s * (w < 1 ? 0.85 : 1));
  game.flashMesh.children.forEach(m => { ((m as THREE_NS.Mesh).material as THREE_NS.ShaderMaterial).uniforms.uK.value = w; });
  // The lens hazes over while the flash lasts.
  game.bloom.strength = 0.6 + 0.1 * w * (reduce ? 0.3 : 1);
  game.flashLight.intensity = 20 * w * (reduce ? 0.4 : 1);
}
export function endFlash(redraw = true) {
  clearTimeout(game.flashT);
  game.flash = null;
  flashU.value.w = 0;
  game.flashMesh.visible = false;
  game.flashLight.intensity = 0;
  game.bloom.strength = 0.6;
  if (redraw && game.ready) draw();
}
export function shoot(x: number, y: number, auto = false) {
  if (!game.ready || game.rw) return;
  muzzle(x, y);
  wake();
  sfx(() => gunSound(x / (game.PW / 2), auto));
  // A shattered pane only loses a hanging piece; one giving way only hears it.
  if (game.state === 'shattered') { knock(x, y); return; }
  if (game.pending) return;
  impact(x,y);
  const kind = mode();
  // Armored glass stops the round: a crater with the bullet in it.
  addHole(x, y, game.cClock, kind === 'armored');
  game.state = 'cracked';
  flexAt(x, y, -0.006);
  if (kind === 'armored') sfx(() => { if (Math.random() < 0.35) ricochetSound(x / (game.PW / 2)); });
  if (kind === 'tempered') {
    // One bullet is enough: the stress lets go all at once.
    game.pending = { at: game.cClock, x, y };
  } else {
    const w = shotWeb(x, y);
    game.lastWeb = w;
    sfx(() => crackSound(x / (game.PW / 2), false, w.ticks, kind));
    if (kind === 'annealed' || kind === 'rice') { game.damage += kind === 'rice' ? 1 : 0.75; if (game.damage >= game.limit) game.pending = { at: w.end, x, y }; }
    if (kind === 'armored') bruise(x, y, 1);
  }
  ribbons();
  showChip();
  wake();
}
export function brickPose() {
  game.brickMesh.position.set(...game.brick!.p);
  game.brickMesh.quaternion.set(...game.brick!.q);
}
export function removeBrick() {
  game.brick = null;
  if (game.brickMesh) game.brickMesh.visible = false;
}
// The throw starts below the viewer and lands on the aim point.
export function throwBrick(x: number, y: number, power: number) {
  if (!game.ready || game.rw) return;
  const g = grav(), th = lerp(0.62, 0.34, power) * (reduce ? 0.6 : 1);
  const P: Vec3 = [x, FH / 2 + y, T / 2 + 0.05], p0: Vec3 = [x * 0.3 + rnd(-0.25, 0.25), game.camera.position.y - 0.95, game.camera.position.z - 1.3];
  game.brick = makeBrick(p0, [(P[0] - p0[0]) / th, (P[1] - p0[1]) / th + 0.5 * g * th, (P[2] - p0[2]) / th]);
  game.brick.power = power;
  game.brickMesh.visible = true;
  brickPose();
  sfx(() => swishSound(th));
  showChip();
  stir();
}
// The brick meets the pane: each glass answers in its own way.
export function strike(x: number, y: number) {
  impact(x,y);
  const b = game.brick!, k = b.power!, kind = mode(), v = b.v;
  sfx(() => thudSound(x / (game.PW / 2), 0.7 + 0.5 * k));
  if (game.pending) { game.pending.push = k; b.v = v.map(c => c * 0.4) as Vec3; return; }
  game.state = 'cracked';
  if (kind === 'armored') {
    // The brick bounces off a small bruise.
    bruise(x, y, 3);
    const w = web(x, y, false);
    game.lastWeb = w;
    flexAt(x, y, -0.01);
    sfx(() => crackSound(x / (game.PW / 2), false, w.ticks, kind));
    b.v = [v[0] * 0.35, v[1] * 0.3, -v[2] * 0.2];
    b.w = b.w.map(c => -c * 0.7) as Vec3;
  } else if (kind === 'laminated') {
    // The interlayer catches the brick; it drops in front of the pane.
    const w = web(x, y, true);
    game.lastWeb = w;
    dentAt(x, y, 0.05 + 0.06 * k, game.S * (0.14 + 0.08 * k));
    game.sagGoal = Math.min(0.05, game.sagGoal + 0.012);
    flexAt(x, y, -0.03);
    sfx(() => crackSound(x / (game.PW / 2), true, w.ticks, kind));
    b.v = [v[0] * 0.3, v[1] * 0.2, -v[2] * 0.08];
    b.w = b.w.map(c => -c * 0.5) as Vec3;
  } else {
    // Annealed and tempered both give way; the brick carries on.
    const w = kind === 'tempered' ? null : web(x, y, true);
    if (w) { game.lastWeb = w; sfx(() => crackSound(x / (game.PW / 2), true, w.ticks, kind)); }
    game.pending = { at: game.cClock, x, y, push: k };
    b.v = v.map(c => c * 0.3) as Vec3;
  }
  ribbons();
}
export function stepBrick(dt: number) {
  const b = game.brick!, g = grav();
  b.acc += dt;
  const n = Math.min(8, Math.floor(b.acc / H));
  b.acc = n === 8 ? 0 : b.acc - n * H;
  for (let i = 0; i < n && !b.sleep; i++) {
    if (b.flying) {
      const p = b.p, v = b.v, w = b.w, q = b.q;
      v[1] -= g * H;
      p[0] += v[0] * H; p[1] += v[1] * H; p[2] += v[2] * H;
      const dx = 0.5 * H * (w[0] * q[3] + w[1] * q[2] - w[2] * q[1]), dy = 0.5 * H * (w[1] * q[3] + w[2] * q[0] - w[0] * q[2]);
      const dz = 0.5 * H * (w[2] * q[3] + w[0] * q[1] - w[1] * q[0]), dw = -0.5 * H * (w[0] * q[0] + w[1] * q[1] + w[2] * q[2]);
      q[0] += dx; q[1] += dy; q[2] += dz; q[3] += dw;
      const ql = Math.hypot(...q);
      for (let k = 0; k < 4; k++) q[k] /= ql;
      // The nearest corner decides when the brick reaches the glass.
      let zMin = 1e9;
      for (let k = 0; k < 8; k++) zMin = Math.min(zMin, qrot(q, b.cp[3 * k], b.cp[3 * k + 1], b.cp[3 * k + 2], tv)[2] + p[2]);
      if (game.state === 'shattered' ? p[2] < FD / 2 : zMin <= T / 2) {
        b.flying = false;
        if (game.state !== 'shattered') strike(clamp(p[0], -game.PW / 2, game.PW / 2), clamp(p[1] - FH / 2, -game.PH / 2, game.PH / 2));
      }
    } else stepBody(b, g, b.t);
    b.t += H;
    if (++b.steps % REC === 0 && b.trk.length < 900) b.trk.push(Float32Array.from([...b.p, ...b.q]));
  }
  brickPose();
  // Seen through the glass, the brick lives in the backdrop.
  if (b.p[2] < 0) game.backDirty = true;
}
// Rewind plays the brick's track backwards by n records.
export function rewindBrick(n: number) {
  const b = game.brick!;
  b.ri -= n;
  if (b.ri <= 0 && game.rw) return removeBrick();
  b.ri=Math.max(0,b.ri);
  const i0 = Math.floor(b.ri), f = b.ri - i0, A = b.trk[i0], B = b.trk[Math.min(b.trk.length - 1, i0 + 1)];
  for (let k = 0; k < 3; k++) b.p[k] = lerp(A[k], B[k], f);
  const sg = A[3] * B[3] + A[4] * B[4] + A[5] * B[5] + A[6] * B[6] < 0 ? -1 : 1;
  for (let k = 0; k < 4; k++) b.q[k] = lerp(A[3 + k], sg * B[3 + k], f);
  const ql = Math.hypot(...b.q);
  for (let k = 0; k < 4; k++) b.q[k] /= ql;
  brickPose();
  if (b.p[2] < 0) game.backDirty = true;
}
