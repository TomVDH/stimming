/* ---------- shavings: thick curls that roll up ahead of the blade ---------- */
// Each ring of a curl has eight points.
// They go round a thin, cupped section.
import { clamp, rnd } from './util.ts';
import { type Shaving, type Stroke } from './types.ts';
import { game } from './state.ts';
import { crumb } from './sound.ts';
import { BDc, BTc, BWc } from './pieces.ts';
import { GUST_DIR, reduce } from './main.ts';
import { dirToStage } from './frames.ts';
import { offMat, windAt } from './blow.ts';
import { colTop, TS } from './bar.ts';
import { NX, NZ, OX, OZ, TAU, type Vec3 } from './values.ts';
export const SH_M = 72, SH_R = 8, SH_C = [-1, -0.45, 0.45, 1];
// Rises up the blade, then rolls into a coil.
// The coil winds tighter toward its free end.
export function shapeCurl(sh: Shaving) {
  const g = sh.geo, pos = g.attributes.position.array, rest = g.attributes.aRest.array;
  const L = Math.max(sh.L, 0.05), R = sh.R * (1 + 0.04 * Math.min(L, 10)), cx = R + 0.05, cy = R * 0.9, tail = cy;
  const [Ox, Oy, Oz] = sh.O, T = sh.T, N = sh.N, W = sh.W, Tl = sh.Tl, Nl = sh.Nl, Wl = sh.Wl, Or = sh.Or, ht = sh.th * 0.5;
  for (let k = 0; k < SH_M; k++) {
    const s = (L * k) / (SH_M - 1);
    let u, v, nu, nv, turn = 0;
    if (s <= tail) { u = 0.05 * (s / tail); v = s; nu = -1; nv = 0; }
    else {
      const th = (s - tail) / (R * 0.9);
      turn = th / TAU;
      const r = R * Math.max(0.3, 1 - 0.2 * turn), ph = Math.PI - th;
      nu = Math.cos(ph); nv = Math.sin(ph);
      u = cx + r * nu; v = cy + r * nv;
    }
    // The free end tapers; the edges tear a little.
    const tip = clamp((L - s) / 1.8), foot = clamp(s / 0.6);
    const hw = sh.Wd * 0.5 * (0.55 + 0.45 * tip * (2 - tip)) * (0.85 + 0.15 * foot);
    const drift = sh.drift * turn, back = -(L - s) * 1.05;
    for (let j = 0; j < SH_R; j++) {
      const top = j < 4, c = top ? SH_C[j] : SH_C[7 - j], edge = Math.abs(c) === 1;
      const rag = edge ? 1 + 0.09 * Math.sin(s * 6.3 + sh.seed + (c > 0 ? 0 : 2.1)) + 0.05 * Math.sin(s * 17.1 + sh.seed * 3) : 1;
      const ww = c * hw * rag + drift + sh.side;
      // The section cups; its edges thin so it reads as one sliver.
      const off = (1 - c * c) * sh.cup + (top ? ht : -ht) * (edge ? 0.45 : 1);
      const uu = u + nu * off, vv = v + nv * off, o = (k * SH_R + j) * 3;
      pos[o] = Ox + T[0] * uu + N[0] * vv + W[0] * ww;
      pos[o + 1] = Oy + T[1] * uu + N[1] * vv + W[1] * ww;
      pos[o + 2] = Oz + T[2] * uu + N[2] * vv + W[2] * ww;
      // Rest is where this soap sat before the blade lifted it.
      for (let i = 0; i < 3; i++) rest[o + i] = Or[i] + Tl[i] * back + Wl[i] * (c * hw + sh.side) - Nl[i] * 0.25;
    }
  }
  g.attributes.position.needsUpdate = true;
  g.attributes.aRest.needsUpdate = true;
  g.computeVertexNormals();
  sh.cx = cx; sh.cy = cy; sh.Rout = R + ht;
}
// The board, or the top of the bar where it stands.
export function groundAt(x: number, z: number) {
  let g = Math.abs(x) < BWc / 2 && Math.abs(z) < BDc / 2 ? 0 : -BTc;
  const i = Math.floor(x + OX), k = Math.floor(z + OZ);
  if (i >= 0 && i < NX && k >= 0 && k < NZ) g = Math.max(g, colTop[i + NX * k]);
  return g;
}

export function shavingGeometry() {
  const g = new game.THREE.BufferGeometry(), n = SH_M * SH_R;
  const dyn = () => new game.THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(game.THREE.DynamicDrawUsage);
  g.setAttribute('position', dyn());
  g.setAttribute('normal', dyn());
  g.setAttribute('aRest', dyn());
  // Shavings read as fresh cut, thin and clean.
  const soap = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { soap[i * 3] = 0.7; soap[i * 3 + 1] = 1; soap[i * 3 + 2] = 1; }
  g.setAttribute('aSoap', new game.THREE.BufferAttribute(soap, 3));
  g.setAttribute('aChat', new game.THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const idx = [];
  for (let k = 0; k < SH_M - 1; k++) for (let j = 0; j < SH_R; j++) {
    const a = k * SH_R + j, b = k * SH_R + ((j + 1) % SH_R), c = a + SH_R, d = b + SH_R;
    idx.push(a, c, b, b, c, d);
  }
  g.setIndex(idx);
  return g;
}
export function curlStart(st: Stroke, dir: number): Shaving {
  const Tl: Vec3 = [0, 0, 0], Nl: Vec3 = [0, 0, 0];
  Tl[st.t] = dir;
  Nl[st.a] = st.sg;
  const Wl: Vec3 = [Tl[1] * Nl[2] - Tl[2] * Nl[1], Tl[2] * Nl[0] - Tl[0] * Nl[2], Tl[0] * Nl[1] - Tl[1] * Nl[0]];
  const T = dirToStage(st.pc, Tl, [0, 0, 0]), N = dirToStage(st.pc, Nl, [0, 0, 0]), W = dirToStage(st.pc, Wl, [0, 0, 0]);
  const geo = shavingGeometry(), mesh = new game.THREE.Mesh(geo, game.shaveMat);
  mesh.frustumCulled = false;
  game.stage.add(mesh);
  const sh: Shaving = {
    mesh, geo, dir, T, N, W, Tl, Nl, Wl, O: [0, 0, 0], Or: [0, 0, 0], L: 0,
    Lmax: rnd(7, 13), R: rnd(0.6, 0.85), Wd: rnd(1.9, 2.8), th: rnd(0.16, 0.24), cup: rnd(0.07, 0.15), drift: rnd(-0.4, 0.4),
    seed: rnd(0, TAU), side: rnd(-0.35, 0.35), growing: true, rest: false, fade: 0, calm: 0, cx: 0, cy: 0, Rout: 0.8,
  };
  game.shavings.push(sh);
  // Old shavings make room.
  if (game.shavings.length > 46) {
    const old = game.shavings.find(s => !s.growing && !s.fade && s.rest) || game.shavings.find(s => !s.growing && !s.fade);
    if (old) old.fade = 1;
  }
  return sh;
}
// A finished curl lets go and rolls away.
export function loose(sh: Shaving) {
  sh.growing = false;
  if (sh.L < 2.1) return dropShaving(sh);
  const T = sh.T, N = sh.N, W = sh.W;
  const C = [0, 1, 2].map(i => sh.O[i] + T[i] * sh.cx + N[i] * sh.cy);
  const pos = sh.geo.attributes.position.array;
  for (let i = 0; i < pos.length; i += 3) { pos[i] -= C[0]; pos[i + 1] -= C[1]; pos[i + 2] -= C[2]; }
  sh.geo.attributes.position.needsUpdate = true;
  sh.mesh.position.set(C[0], C[1], C[2]);
  const k = (reduce ? 0.5 : 1) * TS;
  sh.v = new game.THREE.Vector3(T[0], T[1], T[2]).multiplyScalar(rnd(3, 6) * k)
    .add(new game.THREE.Vector3(N[0], N[1], N[2]).multiplyScalar(rnd(1, 2.6) * k))
    .add(new game.THREE.Vector3(W[0], W[1], W[2]).multiplyScalar(rnd(-1.2, 1.2) * k));
  sh.axis = new game.THREE.Vector3(W[0], W[1], W[2]).normalize();
  sh.ang = 0;
  sh.w = (sh.v.x * -W[2] + sh.v.z * W[0]) / sh.Rout;
  sh.reach = Math.abs(W[1]) * sh.Wd * 0.5 + Math.sqrt(Math.max(0, 1 - W[1] * W[1])) * (sh.Rout + 0.05);
  sh.rest = false;
}
export function dropShaving(sh: Shaving) {
  const i = game.shavings.indexOf(sh);
  if (i >= 0) game.shavings.splice(i, 1);
  sh.mesh.removeFromParent();
  sh.geo.dispose();
}
export function updateShavings(dt: number) {
  let busy = false;
  for (let i = game.shavings.length - 1; i >= 0; i--) {
    const sh = game.shavings[i];
    if (sh.fade) {
      sh.fade = Math.max(0, sh.fade - dt * 4);
      sh.mesh.scale.setScalar(sh.fade);
      if (!sh.fade) dropShaving(sh);
      busy = true;
      continue;
    }
    if (sh.growing || sh.rest) continue;
    busy = true;
    const p = sh.mesh.position, v = sh.v!;
    // A gust lifts and tumbles the curl across the mat.
    const wnd = sh.blow ? windAt(p.x, p.z) * sh.gk! : 0;
    if (wnd) {
      v.x += GUST_DIR[0] * 900 * wnd * dt;
      v.z += GUST_DIR[1] * 900 * wnd * dt;
      v.y += 420 * wnd * dt * (0.7 + 0.6 * Math.sin(sh.seed + p.x * 0.7));
      sh.ang! += 14 * wnd * dt * sh.gk!;
    }
    if (sh.blow && (offMat(p.x, p.z, game.gust ? 10 : 1) || p.y > 80)) { dropShaving(sh); continue; }
    v.y -= 340 * dt;
    v.multiplyScalar(Math.exp(-0.8 * dt));
    p.addScaledVector(v, dt);
    const g = groundAt(p.x, p.z), low = p.y - sh.reach!;
    let grounded = false;
    if (low < g) {
      p.y = g + sh.reach!;
      grounded = true;
      if (v.y < -3 * TS) {
        if (v.y < -16 * TS) crumb(clamp(-v.y / (140 * TS)) * 0.22, 0, 1.7);
        v.y *= -0.2;
      } else v.y = 0;
      const f = Math.exp(-(reduce ? 10 : 3.5) * dt);
      v.x *= f;
      v.z *= f;
    }
    // On the ground the curl rolls with its speed.
    const W = sh.W, rdx = -W[2], rdz = W[0];
    if (grounded && Math.hypot(rdx, rdz) > 0.3) sh.w = (v.x * rdx + v.z * rdz) / sh.Rout;
    sh.ang! += sh.w! * dt;
    sh.mesh.quaternion.setFromAxisAngle(sh.axis!, sh.ang!);
    if (grounded && !wnd && v.lengthSq() < 0.1 * TS * TS) { if (++sh.calm > 8) { sh.rest = true; v.set(0, 0, 0); } }
    else sh.calm = 0;
  }
  return busy;
}
