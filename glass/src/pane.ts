import { KINDS, mode } from './util.ts';
import { clamp, lerp, rnd, TAU } from './ui/bar.ts';
import { type GlassKind, type LookSpec, type Vec2, type Vec3 } from './types.ts';
import { bruise, removeBrick, rewindBrick } from './tools.ts';
import { game } from './state.ts';
import { crackSound, crazeSound, popSound, pourSound, sfx, shatterSound, tinkle, unzipSound, whoosh } from './sound.ts';
import { clearGold, gild } from './render/views.ts';
import { CAPS } from './render/rendering.ts';
import { dents, panel, reduce, ui } from './main.ts';
import { draw, wake } from './loop.ts';
import { buildShards, upload } from './crack/shards.ts';
import { endUse, resetExtras } from './crack/score.ts';
import { freeze, seek } from './crack/replay.ts';
import { stopBall } from './crack/pendulum.ts';
import { impact } from './crack/impact.ts';
import { arrange, splitBig } from './crack/faces.ts';
import { addCame, addSeg, cells, craze, extend, segs, tips, web } from './crack/cracks.ts';
import { applyFrame, record } from './crack/bodies.ts';
import { lin, ribbons } from './city.ts';
export const aim = { x: 0, y: 0 }, flex = { x: 0, y: 0, a: 0, t: 9 };
export const DMAX = 0.16;
// A new glass: a fresh pane, its own frame colour and voice.
export const LOOK: Record<GlassKind, LookSpec> = {
  ice:{face:[.7,.05,235],side:[.43,.04,220],abs:[.17,.05,.01],quench:.3,hold:'burst',rice:.75},
  obsidian:{face:[.19,.025,285],side:[.34,.04,268],abs:[2.4,2.8,2],quench:0,hold:'shatter',dich:.45},
  mirror:{face:[.72,.015,235],side:[.46,.02,265],abs:[0,0,0],quench:0,hold:'shatter'},
  molten:{face:[.43,.14,38],side:[.65,.19,53],abs:[.01,.44,.93],quench:0,hold:'shatter'},
  crystal:{face:[.71,.035,266],side:[.42,.04,255],abs:[.032,.026,.01],quench:0,hold:'shatter',dich:.32},
  gold:{face:[.31,.03,255],side:[.71,.14,80],abs:[.03,.065,.15],quench:0,hold:'shatter'},
  annealed: { face: [0.42, 0.035, 170], side: [0.3, 0.025, 170], abs: [0.07, 0.016, 0.05], quench: 0, hold: 'shatter' },
  tempered: { face: [0.42, 0.04, 255], side: [0.3, 0.03, 255], abs: [0.07, 0.02, 0.04], quench: 1, hold: 'burst' },
  laminated: { face: [0.52, 0.055, 75], side: [0.38, 0.04, 70], abs: [0.03, 0.035, 0.1], quench: 0, hold: 'bulge' },
  armored: { face: [0.3, 0.012, 250], side: [0.23, 0.01, 250], abs: [0.16, 0.035, 0.1], quench: 0, armor: 1, hold: 'pound' },
  reeded: { face: [0.46, 0.04, 58], side: [0.34, 0.03, 58], abs: [0.06, 0.02, 0.045], quench: 0, reed: 1, hold: 'shatter' },
  dichroic: { face: [0.22, 0.008, 280], side: [0.18, 0.008, 280], abs: [0.02, 0.02, 0.02], quench: 0, dich: 1, hold: 'shatter' },
  shuttle: { face: [0.19, 0.004, 260], side: [0.66, 0.008, 90], abs: [0.05, 0.035, 0.02], quench: 0, armor: 0.8, dich: 0.2, craze: true, hold: 'pound' },
  stained: { face: [0.27, 0.012, 55], side: [0.2, 0.01, 55], abs: [0.015, 0.015, 0.015], quench: 0, stain: 1, hold: 'shatter' },
  rice: { face: [0.62, 0.03, 85], side: [0.48, 0.03, 80], abs: [0.012, 0.035, 0.1], quench: 0, rice: 1, hold: 'shatter' },
};
// Ring: frequency in Hz, decay in seconds.
export const RINGF: Record<GlassKind, Vec2> = { annealed: [11, 0.12], tempered: [14, 0.2], laminated: [7, 0.05], armored: [18, 0.06], reeded: [11, 0.12], dichroic: [12, 0.14], shuttle: [20, 0.05], stained: [9, 0.1], rice: [6, 0.04],
  ice:[16,.16], obsidian:[8,.09], mirror:[13,.22], molten:[4,.06], crystal:[22,.42], gold:[10,.24] };

export const showChip = () => { ui.action('rewind').disabled = game.state === 'whole' && !game.rw && !game.brick && !game.ballState; };
export function flexAt(x: number, y: number, a: number) { flex.x = x; flex.y = y; flex.a = a * (reduce ? 0.4 : 1); flex.t = 0; }
// Small screens drop to fewer shards.
export const capNow = () => (panel.clientWidth < 640 ? 320 : CAPS);
// A blow deepens the nearest dent, or starts a new one.
export function dentAt(x: number, y: number, sink: number, r: number) {
  let k = dents.findIndex(D => D.goal > 0 && Math.hypot(D.x - x, D.y - y) < D.r * 0.6);
  if (k < 0) {
    k = 0;
    dents.forEach((D, i) => { if (D.goal < dents[k].goal) k = i; });
    Object.assign(dents[k], { x, y, sink: 0, goal: 0, r });
  }
  const D = dents[k];
  D.goal = Math.min(DMAX, D.goal + sink);
  D.r = Math.max(D.r, r);
  return k;
}
export function tap(x: number, y: number, hard = false) {
  if (game.ready && !game.rw && game.state === 'shattered') { knock(x, y); return; }
  if (!game.ready || game.rw || game.pending || game.state === 'shattered') return;
  impact(x,y);
  if (game.glass==='molten') { dentAt(x,y,.14,.24); game.sagGoal=.1; }
  const w = web(x, y, hard), kind = mode();
  game.lastWeb = w;
  game.state = 'cracked';
  if (kind === 'armored') {
    // Armored glass takes the blow and holds; a shuttle's outer pane may craze.
    bruise(x, y, hard ? 2 : 1);
  } else if (kind === 'laminated') {
    // The interlayer holds: each blow dents it, and the pane bows more.
    dentAt(x, y, hard ? 0.045 : 0.022, game.S * 0.14);
    game.sagGoal = Math.min(0.05, game.sagGoal + 0.006);
  } else game.damage += hard ? game.limit : 1;
  flexAt(x, y, kind === 'tempered' || kind === 'armored' ? -0.006 : hard ? -0.02 : -0.012);
  sfx(() => crackSound(x / (game.PW / 2), hard, w.ticks, kind));
  // Enough damage and the pane goes once this crack has run.
  if (game.damage >= game.limit) game.pending = { at: w.end, x, y };
  ribbons();
  showChip();
  wake();
}
// Holding on: the pane gives way where it was struck.
// The laminate does not give way; it bulges under the finger.
export function press(x: number, y: number) {
  if (!game.ready || game.rw || game.pending || game.state !== 'cracked' || mode() === 'armored') return;
  if (mode() === 'laminated') {
    if (game.lastWeb) game.bulge = { x, y, k: dentAt(x, y, 0, game.S * 0.14), web: game.lastWeb, acc: 0.24, pops: 0 };
  } else game.pending = { at: game.cClock, x, y };
  wake();
}
export function release() { game.bulge = null; }
// A ring torn in the stretched laminate, with short spokes inside it.
// It crosses older cracks, since both glass layers break.
export function freeRing(cx: number, cy: number, r: number, r0: number, t: number) {
  const n = Math.max(10, Math.round((TAU * r) / (game.S * 0.04))), a0 = Math.random() * TAU, P: Vec2[] = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + ((k + rnd(-0.25, 0.25)) * TAU) / n, rr = r * rnd(0.94, 1.05);
    P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  const hx = game.PW / 2 - 1e-3, hy = game.PH / 2 - 1e-3, inside = ([x, y]: Vec2) => Math.abs(x) < hx && Math.abs(y) < hy;
  for (let k = 0; k < n; k++) {
    const A = P[k], B = P[(k + 1) % n], ta = t + rnd(0, 0.04);
    if (Math.random() < 0.1 || !inside(A) || !inside(B)) continue;
    addSeg(A[0], A[1], B[0], B[1], ta, ta + Math.hypot(B[0] - A[0], B[1] - A[1]) / (game.S * 2.2), 0.6);
    if (Math.random() < 0.35) {
      const a = Math.atan2(A[1] - cy, A[0] - cx), ia: Vec2 = [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0];
      if (inside(ia)) addSeg(ia[0], ia[1], A[0], A[1], t, t + (r - r0) / (game.S * 2.2), 0.45);
    }
  }
}
// While held, the dent sinks and widens; rings pop out around it.
export function stepBulge(dt: number) {
  const D = dents[game.bulge!.k], W = game.bulge!.web, rMax = game.S * 0.45;
  D.goal = Math.min(DMAX, D.goal + 0.075 * dt);
  D.r = Math.min(game.S * 0.3, D.r + game.S * 0.1 * dt);
  game.bulge!.acc += dt;
  if (game.bulge!.acc > 0.3 && W.rNext < rMax) {
    game.bulge!.acc = 0;
    freeRing(game.bulge!.x, game.bulge!.y, W.rNext, W.rNext / 1.18, game.cClock);
    W.rNext *= 1.18;
    game.growEnd = Math.max(game.growEnd, game.cClock + 0.12);
    ribbons();
    popSound(game.bulge!.x / (game.PW / 2), Math.min(1, game.bulge!.pops++ / 5));
  }
  if (D.goal >= DMAX && W.rNext >= rMax) game.bulge = null;
}
// The burst runs over a few frames so no single frame stalls.
export function shatter() {
  if (mode() === 'tempered') return burstTempered();
  const p = game.pending!, t = game.cClock;
  try {
    if (!p.stage) {
      // Unfinished cracks finish at once.
      for (const s of segs) { s.ta = Math.min(s.ta, t); s.tb = Math.min(s.tb, t); }
      extend(t);
      game.growEnd = Math.max(game.growEnd, t + 0.02);
      ribbons();
      shatterSound(p.x / (game.PW / 2));
      flex.t = 9;
      p.polys = arrange();
      p.stage = 1;
      return;
    }
    if (p.stage < 3) {
      // Big faces split along hidden cracks of their own.
      if (splitBig(p.polys!, t, (game.PW * game.PH) / (mode() === 'rice' ? 22 : game.glass==='obsidian' ? 150 : game.glass==='molten' ? 26 : 80))) { p.polys = arrange(); ribbons(); p.stage++; }
      else p.stage = 3;
      return;
    }
    game.pending = null;
    if (!buildShards(p.polys!, capNow())) throw new Error('No shards');
  } catch (err) {
    console.error(err);
    game.pending = null;
    return;
  }
  // Near pieces go first: outward, forward, tipping toward the viewer.
  // A thrown brick drives the near pieces back, away from the viewer.
  const k = p.push || 0;
  for (const b of game.bodies) {
    const dx = b.cx - p.x, dy = b.cy - p.y, d = Math.hypot(dx, dy) || 1;
    const near = Math.exp(-d / (0.4 * game.S)), small = clamp(0.25 / b.size, 0.6, 2);
    b.rel = (0.02 + (0.24 - 0.16 * k) * clamp(d / (1.2 * game.S)) + Math.random() * 0.06 + (b.edge ? 0.08 : 0)) * (reduce ? 0.5 : 1);
    b.v = [(dx / d) * (0.1 + (0.4 + 0.5 * k) * near), (dy / d) * 0.3 * near + 0.1, lerp(rnd(0.35, 0.9) + 0.7 * near, rnd(-0.1, 0.3) - 2.6 * near, k)];
    b.w = [rnd(1.5, 4.5) * small * (1 + k), rnd(-2, 2) * small, rnd(-2.5, 2.5) * small * (1 + k)];
  }
  hang(p, (mode() === 'rice' ? 0 : game.glass === 'stained' ? 1 : 0.85) * (1 - 0.6 * k));
  drop();
}
// Pieces held by the frame, far from the blow, stay put.
// Some of them let go a few seconds later.
export function hang(p: { x: number; y: number }, k: number) {
  for (const b of game.bodies) {
    if (!b.edge) continue;
    const d = Math.hypot(b.cx - p.x, b.cy - p.y) / game.S;
    if (Math.random() >= k * clamp(d - 0.25)) continue;
    if (Math.random() < 0.3) b.rel = rnd(1.4, 4.5) * (reduce ? 0.5 : 1);
    else b.hang = true;
  }
}
// A hanging piece under the blow comes loose and falls.
export function knock(x: number, y: number) {
  if (!game.sim) return false;
  for (const b of game.bodies) {
    if (!b.hang) continue;
    const P = b.poly, n = P.length / 2, px = x - b.cx, py = y - b.cy;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      if ((P[2 * i + 1] > py) !== (P[2 * j + 1] > py) && px < ((P[2 * j] - P[2 * i]) * (py - P[2 * i + 1])) / (P[2 * j + 1] - P[2 * i + 1]) + P[2 * i]) inside = !inside;
    }
    if (!inside) continue;
    b.hang = false;
    b.rel = game.sim.t;
    game.flicked = b;
    b.v = [rnd(-0.15, 0.15), rnd(-0.1, 0.1), rnd(-0.5, 0.5)];
    b.w = [rnd(-4, 4), rnd(-3, 3), rnd(-4, 4)];
    game.sim.active = true;
    sfx(() => tinkle(b.size, 2.4, x / (game.PW / 2)));
    wake();
    return true;
  }
  return false;
}
// Tempered: the craze runs, the pane hangs a beat, then pours out.
export function burstTempered() {
  const p = game.pending!, t = game.cClock;
  try {
    if (!p.stage) {
      for (const s of segs) { s.ta = Math.min(s.ta, t); s.tb = Math.min(s.tb, t); }
      const cz = craze(p.x, p.y, t, capNow());
      p.polys = cz.polys;
      p.drop = cz.end + (reduce ? 0.15 : 0.4);
      game.growEnd = Math.max(game.growEnd, p.drop);
      ribbons();
      crazeSound(p.x / (game.PW / 2), cz.end - t);
      flexAt(p.x, p.y, -0.006);
      p.stage = 1;
      return;
    }
    if (p.stage === 1) {
      // Bodies build while the crazed pane still hangs.
      if (!buildShards(p.polys!, capNow())) throw new Error('No shards');
      p.stage = 2;
      return;
    }
    if (t < p.drop!) return;
    game.pending = null;
  } catch (err) {
    console.error(err);
    game.pending = null;
    return;
  }
  // The pane pours from the bottom up, like a curtain dropping.
  for (const b of game.bodies) {
    const up = (b.cy + game.PH / 2) / game.PH, d = Math.hypot(b.cx - p.x, b.cy - p.y) / game.S;
    const near = Math.exp(-d / 0.35) * (p.push || 0);
    b.rel = (0.02 + 0.55 * up * (1 - near) + 0.06 * d + Math.random() * 0.06) * (reduce ? 0.5 : 1);
    b.v = [rnd(-0.08, 0.08), rnd(-0.25, 0), rnd(0.08, 0.45) - 2.4 * near];
    b.w = [rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)];
  }
  hang(p, 0.3 * (1 - 0.6 * (p.push || 0)));
  pourSound(1.4);
  drop();
}
// The pane gives way to its shards.
export function drop() {
  for (const b of game.bodies) {
    b.rel += b.layer*.38;
    if (b.layer) b.v[2] -= .55*b.layer;
    if (game.glass==='molten') { b.rel+=.48*(b.cy+1); b.w=b.w.map(v=>v*.28) as Vec3; }
  }
  game.nextLayer=1;
  game.crackDuration=game.cClock;
  game.brickOffset=game.brick?.trk.length ?? 0;
  game.frames = [];
  game.sim = { t: 0, acc: 0, steps: 0, active: true };
  record();
  game.state = 'shattered';
  game.pane.visible = false;
  game.shardMesh.visible = true;
  upload();
  showChip();
}
export function rewind() {
  if (!game.ready || game.rw) return;
  if (game.frozen) freeze(false);
  if (game.playhead>=0) {seek(1);game.playhead=-1;}
  stopBall();
  game.dust.visible=false;
  if (game.glass==='gold') gild();
  endUse();
  if (game.state === 'whole') { if (game.brick) removeBrick(); showChip(); return; }
  game.pending = game.bulge = null;
  if (game.brick) { game.brick.ri = game.brick.trk.length - 1; game.brick.rr = 2; }
  if (reduce) {
    removeBrick();
    // Reduced motion crossfades the broken pane to the whole one.
    game.rw = { phase: 'fade', t: 0 };
    if (game.state === 'shattered') { game.pane.visible = true; game.paneMat.uniforms.uCrackK.value = 0; game.paneMat.uniforms.uOpacity.value = 0; }
    unzipSound(0.35);
  } else if (game.state === 'shattered') {
    if (game.sim!.active) { record(); game.sim!.active = false; }
    const secs = game.frames.length / 60, rate = Math.max(1.5, secs / 2);
    game.rw = { phase: 'A', s: game.frames.length - 1, t: 0, rate };
    whoosh(secs / rate + 0.12);
  } else unzip();
  showChip();
  wake();
}
export function unzip() {
  const dur = clamp(game.cClock * 0.45, 0.35, 1);
  game.rw = { phase: 'B', rate: game.cClock / dur, c0: game.cClock };
  // The brick flies back out the way it came, in step with the cracks.
  if (game.brick) game.brick.rr = Math.max(1, game.brick.ri / (dur * 60));
  unzipSound(dur);
}
// Time runs backwards: shards replay their fall, then cracks close.
export function stepRewind(dt: number) {
  if (game.rw!.phase === 'A') {
    game.rw!.t += dt;
    const n = dt * 60 * game.rw!.rate * (0.4 + 0.6 * Math.min(1, game.rw!.t / 0.3));
    game.rw!.s -= n;
    if (game.brick) rewindBrick(n);
    applyFrame(Math.max(0, game.rw!.s));
    upload();
    if (game.rw!.s > 0) return;
    // Every shard is home; the cracked pane takes over seamlessly.
    game.shardMesh.visible = false;
    game.pane.visible = true;
    game.state = 'cracked';
    game.sim = null;
    unzip();
  } else if (game.rw!.phase === 'B') {
    if (game.brick) rewindBrick(dt * 60 * game.brick.rr);
    game.cClock = Math.max(0, game.cClock - dt * game.rw!.rate);
    // Dents and bow flatten as the cracks close.
    game.bendK = game.rw!.c0 > 0 ? game.cClock / game.rw!.c0 : 0;
    if (game.cClock <= 0) heal();
  } else {
    game.rw!.t += dt;
    const k = Math.min(1, game.rw!.t / 0.35);
    if (game.state === 'shattered') { game.shardMat.uniforms.uOpacity.value = 1 - k; game.paneMat.uniforms.uOpacity.value = k; }
    else { game.paneMat.uniforms.uCrackK.value = 1 - k; game.bendK = 1 - k; }
    if (k >= 1) heal();
  }
}
export function heal(quiet?: boolean) {
  resetExtras();
  segs.length = 0;
  cells.clear();
  addCame();
  tips.length = 0;
  game.cClock = 0;
  game.growEnd = -1;
  game.damage = 0;
  // Tempered glass takes a few blows; which one breaks it is luck.
  game.crazed = false;
  game.limit = mode() === 'rice' ? 1 : mode() === 'laminated' || mode() === 'armored' ? Infinity : mode() === 'tempered' ? 3 + Math.floor(Math.random() * 3) : 5 + (Math.random() < 0.5 ? 1 : 0);
  game.pending = game.rw = game.sim = game.bulge = game.lastWeb = null;
  removeBrick();
  if (game.holeMesh) { game.holeN = 0; game.holeMesh.geometry.instanceCount = 0; }
  for (const D of dents) { D.sink = D.goal = 0; D.r = 1; }
  game.sag = game.sagGoal = 0;
  game.bendK = 1;
  game.bodies = [];
  game.frames = [];
  game.state = 'whole';
  game.pane.visible = true;
  game.shardMesh.visible = false;
  game.paneMat.uniforms.uCrackK.value = game.paneMat.uniforms.uOpacity.value = game.shardMat.uniforms.uOpacity.value = 1;
  ribbons();
  if (!quiet) flexAt(0, 0, 0.004);
  showChip();
}
export function applyLook() {
  const L = LOOK[game.glass];
  if (!game.frameMat) return;
  game.frameMat.color.setRGB(...lin(...L.face));
  game.beadMat.color.setRGB(...lin(...L.side));
  for (const m of [game.paneMat, game.shardMat]) {
    const u = m.uniforms;
    u.uAbs.value.set(...L.abs);
    u.uQuench.value = L.quench;
    u.uReed.value = L.reed || 0;
    u.uDich.value = L.dich || 0;
    u.uArmor.value = L.armor || 0;
    u.uStain.value = L.stain || 0;
    u.uRice.value = L.rice || 0;
    u.uFinish.value = Math.max(0,KINDS.indexOf(game.glass)-8);
    u.uDisp.value = game.glass==='crystal' ? .86 : m===game.paneMat ? .18 : .12;
  }
  game.backDirty = true;
}
export function setGlass(v: string) {
  if (!KINDS.includes(v as GlassKind)) return;
  if (v !== game.glass) clearGold();
  game.glass = v as GlassKind;
  try { localStorage.setItem('stimming.glass.kind', v); } catch (err) { /* storage is optional */ }
  applyLook();
  if (!game.ready) return;
  endUse();
  heal();
  draw();
  wake();
}
