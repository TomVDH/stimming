// Load order: fx/hail runs first.
import '../fx/hail.ts';
import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { KILL as SHIP_KILL } from '../../ship.js';
import { state } from '../state.ts';
import type { Cycle, ShipHit, TargetKind } from '../state.ts';
import { SIZES, camera, opts, rad, rnd } from '../setup.ts';
import { AX, AX_UP, BREECH, FALL, MUZZLE, axisAt, barrelPt, yUp } from '../world/axis.ts';
import { U } from '../world/uniforms.ts';
import { ejectCase } from '../gun/case.ts';
import { ast, astAt, astMesh } from '../rock/asteroid.ts';
import { SHIP_AIM_R, ship, shipAim, shipMeshes } from '../ship/battleship.ts';
import { PU } from '../rock/trail.ts';
import { armFrags } from '../rock/fragments.ts';
import { starMat, writeStar } from '../fx/burst.ts';
import { cam } from '../view/camera.ts';
import { fallT } from './approach.ts';
import { tracers } from '../fx/ion.ts';
import { chargeDust, shellMesh, shotDust } from '../gun/muzzle.ts';
import { flingMotes } from '../gun/motes.ts';
import { SHARD_MAX, SHARD_RATE, sPos, sSeed, sVel, shardGeo } from '../rock/shards.ts';
import { chunks, shardAt } from '../fx/volumes.ts';
import { aimHail, armHail } from '../fx/hail.ts';
import { manual, sandStreams, shipHit } from '../ship/hit.ts';
import { contactS, endStrike } from '../rock/strike.ts';
import { wake } from '../loop.ts';
import { kit } from '../sound/kit.ts';
import { shotSound } from '../sound/shot.ts';
import { hitSounds, rumble } from '../sound/hit.ts';

/* ---------- the shot ---------- */
// One shot at a time.
// The slug runs the rails in 0.3 s.
// Then the bolt crosses to the rock.
// shot is the gun's firing cycle; lit is the cycle whose hit lights the sky.
state.shot = null; state.lit = null; state.hitFlash = 0; state.flashNow = 0;
export const bp = new THREE.Vector3(), bq = new THREE.Vector3(), bv = new THREE.Vector3();
// Rounds in flight.
// A round's clock starts on the rails, 0.3 s before it leaves the muzzle.
// What a landed round did; null until it lands.
export type RoundRes = ShipHit | 'miss';
// A tracer slot: the bolt, the line and the puffs one round draws.
export type Tracer = typeof tracers[number];
export interface Round {
  c: number;
  T: number;
  cy: Cycle;
  s0: number;
  hit: boolean;
  res: RoundRes | null;
  slot: Tracer | null;
  kind: TargetKind;
  // launchRound sets these three; each is undefined until then.
  target?: THREE.Vector3;
  muzzle?: THREE.Vector3;
  canHit?: boolean;
}
export const rounds: Round[] = [];
// Where a round is t seconds after its rail start.
export function roundAt(r: Round, t: number, out: THREE.Vector3) {
  if (t <= 0 || !r.target) return axisAt(BREECH, out);
  if (t < 0.3) return axisAt(BREECH + (1 - BREECH) * Math.pow(t / 0.3, 2), out);
  // It leaves at 2.6 times its mean speed and slows in the air: same arrival, a much quicker look.
  const x = Math.min(1, (t - 0.3) / r.T), u = 1 - Math.pow(1 - x, 2.6);
  return out.lerpVectors(r.muzzle!, r.target, u);
}
// A round's landing time on its own clock.
export const landOf = (r: Round) => 0.3 + r.T;
// The target seam: the rock or the capital ship.
// The live target takes the stored choice.
// It updates at load and at Reset.
state.tgtKind = 'rock';
// Where the target is now.
export function tgtPos(out: THREE.Vector3) {
  if (state.tgtKind === 'rock') return out.copy(ast.pos);
  return shipAim(state.simT, out);
}
// Where the target is after 0.3 + T seconds.
// The rock's lead stops at contact with the ground.
export function tgtLead(T: number, out: THREE.Vector3) {
  if (state.tgtKind === 'rock') return astAt(Math.min(ast.s + (0.3 + T) / fallT(), contactS()), out);
  return shipAim(state.simT + 0.3 + T, out);
}
// The target's radius, as the sight and the laser see it.
export function tgtR() { return state.tgtKind === 'rock' ? ast.R : SHIP_AIM_R; }
// True while the target holds its place.
// That means the rock or an unbroken ship.
export function tgtLive() { return state.tgtKind === 'rock' || ship.state === 'arrive' || ship.state === 'station' || ship.state === 'wounded'; }
// True while the target shows in the sky.
export function tgtShown() { return state.tgtKind === 'rock' ? astMesh.visible : shipMeshes.some(m => m.visible); }
// True while a bolt can hit the target.
export function tgtCanHit() {
  if (state.tgtKind === 'rock') return ast.state === 'approach' || ast.state === 'hold' || ast.state === 'strike';
  return ship.state === 'station' || ship.state === 'wounded';
}
// The bolt lands on the target.
// A ship round passes itself, so the hit marks its cycle.
function tgtHit(c: number, r?: Round) {
  if (state.tgtKind === 'rock') shatter(c);
  else return shipHit(c, r);
}
// True when ship rounds already in flight break the ship first.
// Each earlier round either wounds or kills.
function shipDoomed(r: Round) {
  let s = ship.state;
  for (const q of rounds) {
    if (q === r) break;
    if (q.kind !== 'ship' || q.hit || !q.canHit) continue;
    if (s === 'station') s = q.c >= SHIP_KILL ? 'gone' : 'wounded';
    else if (s === 'wounded') s = 'gone';
  }
  return s !== 'station' && s !== 'wounded';
}
// A round takes its aim and a tracer slot as it starts down the rails.
// Each round leads the target on its own, so Track mode leads every round.
function launchRound(r: Round) {
  let canHit = tgtCanHit();
  // A bolt that would land after contact is too late.
  if (state.tgtKind === 'rock' && ast.s + (0.3 + r.T) / fallT() >= contactS()) canHit = false;
  // Earlier rounds may break the ship first.
  // Then this round flies on.
  if (r.kind === 'ship' && canHit && shipDoomed(r)) canHit = false;
  const target = tgtLead(r.T, new THREE.Vector3());
  // Laid by hand, the bolt hits only if the bore points within the target's disc.
  if (manual.on && canHit) {
    const D = target.distanceTo(MUZZLE), off = AX.angleTo(bq.copy(target).sub(MUZZLE));
    canHit = off < 1.2 * tgtR() / D + 0.004;
  }
  // With no rock in the sky the bolt flies where the barrel points.
  if (!canHit) target.copy(MUZZLE).addScaledVector(AX, Math.max(20000, target.distanceTo(MUZZLE)));
  r.target = target; r.muzzle = MUZZLE.clone(); r.canHit = canHit;
  // A free slot, else the oldest round's slot.
  const t = tracers.find(x => !x.round) || tracers.reduce((a, b) => (a.round!.s0 <= b.round!.s0 ? a : b));
  if (t.round) t.round.slot = null;
  t.round = r; r.slot = t;
  t.line.material.uniforms.uA.value.copy(MUZZLE); t.line.material.uniforms.uB.value.copy(target);
  t.bolt.material.uniforms.uCore.value = 3 * (0.6 + r.c);
  t.bolt.material.uniforms.uGain.value = 5 + 3 * r.c;
}
// The bolt enters the rock before it reaches the centre.
export function ignitionLead() {
  if (state.tgtKind !== 'rock' || !tgtCanHit()) return 0;
  for (const r of rounds) {
    if (r.hit || !r.canHit || r.kind !== 'rock') continue;
    const left = r.s0 + landOf(r) - state.simT;
    if (left > 0 && left < 1) return left;
  }
  return 0;
}
// A cycle's hit is decided: its light and its blast follow this round.
function decide(cy: Cycle, r: Round, power: number) {
  cy.hit = cy.canHit = true;
  cy.hitT = r.s0 - cy.t0 + 0.3 + r.T;
  cy.target.copy(r.target!);
  // The ship's hit takes no rock size.
  cy.bk = (0.75 + 0.5 * Math.min(power, 1.25)) * (r.kind === 'ship' ? 1 : SIZES[opts.size].rumble);
  state.lit = cy;
}
// A round lands.
// Rail: a round on target breaks the rock.
// Ship: each round wounds or kills by its own charge, or misses.
function roundHits(r: Round) {
  const cy = r.cy;
  if (r.kind === 'ship') {
    const res = r.canHit && tgtCanHit() ? tgtHit(r.c, r) : null;
    r.res = res || 'miss';
    if (res) { decide(cy, r, r.c); cy.res = res; } else cy.hit = true;
    return;
  }
  if (r.canHit && tgtCanHit()) {
    decide(cy, r, r.c);
    tgtHit(r.c);
  } else cy.hit = true;
}
// Rounds land, and leave once their contrail fades.
export function stepRounds() {
  for (const r of rounds) {
    const a = state.simT - r.s0;
    if (!r.hit && a >= landOf(r)) { r.hit = true; roundHits(r); }
  }
  if (ast.state === 'shatter' && state.simT < state.shardsEnd) stepFractures();
  // The latest shot drives the ground ring.
  const r = rounds[rounds.length - 1];
  if (r) {
    const sa = Math.max(0, state.simT - r.s0 - 0.3), k = r.c;
    U.uShock.value.set(r.muzzle!.x, r.muzzle!.z, 340 * sa, sa > 14 ? 0 : k * (Math.max(0, 1 - sa / 14) + 1.5 * Math.exp(-sa / 1.5)));
  } else U.uShock.value.w = 0;
  for (let i = rounds.length - 1; i >= 0; i--) {
    const r = rounds[i];
    if (state.simT - r.s0 > landOf(r) + 11) { if (r.slot) r.slot.round = null; rounds.splice(i, 1); }
  }
}
state.fire = c => {
  // A new cycle waits until the last cycle's rounds have all left.
  if (state.shot && state.simT < state.shot.t0 + 0.3) return;
  // A new cycle throws out a case the last one still holds.
  if (state.shot && !state.shot.ejected) ejectCase();
  // A weak shot takes 11.5 seconds to cross; a full one 8.5.
  const T = THREE.MathUtils.lerp(11.5, 8.5, c);
  // The barrel may still be back from the last cycle; slide0 eases it in.
  const slide0 = U.uRecoil.value;
  // kind marks a ship cycle and its rounds.
  state.shot = { slide0, t0: state.simT, c, T, target: new THREE.Vector3(), muzzle: MUZZLE.clone(), canHit: false, hit: false, jolt: false, hitT: 0.3 + T, kind: state.tgtKind, res: null } as Cycle;
  const round: Round = { c, T, cy: state.shot, s0: state.simT, hit: false, res: null, slot: null, kind: state.tgtKind };
  rounds.push(round);
  launchRound(round);
  state.shot.target.copy(round.target!);
  state.shot.canHit = round.canHit!;
  // The Mach ring starts at the muzzle's foot.
  // It reaches the eye at the speed of sound.
  state.shot.arrive = 0.3 + Math.hypot(camera.position.x - MUZZLE.x, camera.position.z - MUZZLE.z) / 343;
  // The blast rings stand square to the barrel.
  state.shot.ax = AX.clone(); state.shot.bk = (0.75 + 0.5 * c) * (state.tgtKind === 'rock' ? SIZES[opts.size].rumble : 1); state.shot.up = AX_UP.clone(); state.shot.side = new THREE.Vector3().crossVectors(AX, AX_UP);
  shellMesh.material.uniforms.uSeed.value = rnd() * 60;
  U.uFire.value = 1;
  // The release only clunks; the big kick lands with the blast, as the slug leaves.
  cam.shake = 0.25 * c;
  // The kick lifts the ring of dust round the mount.
  state.cdust = Math.max(state.cdust, 0.9);
  // The muzzle shock throws the ring outward.
  state.blow = { t0: state.simT, k: Math.min(c, 1.25) };
  chargeDust.material.uniforms.uFw.value.set(AX.x, AX.z).normalize();
  // The shot loads the low air with dust; it settles over a minute.
  U.uDustLoad.value = Math.min(1, U.uDustLoad.value + 0.35 * Math.min(c, 1.25));
  // The blast and the Mach wall raise one dust volume.
  state.dustShot = { t0: state.simT, c, foot: new THREE.Vector3(MUZZLE.x, 0, MUZZLE.z) };
  shotDust.material.uniforms.uFwd.value.set(AX.x, AX.z).normalize();
  // Three devils wait on the plain ahead; each wakes as the front reaches it.
  { const fw = shotDust.material.uniforms.uFwd.value, base = Math.atan2(fw.y, fw.x);
    shotDust.material.uniforms.uDv.value.forEach((v: THREE.Vector4) => {
      const a = base + (rnd() - 0.5) * 2.0, d = 1800 + 1700 * rnd();
      v.set(MUZZLE.x + Math.cos(a) * d, MUZZLE.z + Math.sin(a) * d, d / 340 + 0.3, reduced() ? 0 : 0.6 + 0.3 * rnd());
    }); }
  // The kick shakes sand off the gun's ledges: thin streams that pour for a few seconds.
  if (!reduced()) for (let i = 0; i < 9; i++) sandStreams.push({ p: barrelPt(-200 + rnd() * 1050, (rnd() - 0.5) * 40, 30 + rnd() * 20, new THREE.Vector3()), t0: state.simT + rnd() * 0.4, dur: 3 + 2 * rnd(), acc: 0 });
  // The shot flings the field's motes out along the bore.
  flingMotes();
  { const ac = kit.live(); if (ac) { shotSound(ac, state.shot); hitSounds(ac, state.shot); } }
  wake();
};
// Radius, transverse throw, lift, depth and time to fracture.
const cores = [
  [0.52,  0.85,  0.34,  0.64,  8.4],
  [0.44, -0.56,  1.18, -0.38, 10.5],
  [0.37, -1.12, -0.12,  0.86,  5.2],
  [0.32,  0.32,  1.54,  0.28,  6.7],
];
const splitAge = new Float32Array(chunks.length);
const splinterRadii = [0.52, 0.37, 0.24];
const retainedRadius = Math.cbrt(1 - 2 * splinterRadii.reduce((sum, r) => sum + r ** 3, 0));
const splitP = new THREE.Vector3(), splitV = new THREE.Vector3();
function stepFractures() {
  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i], age = splitAge[i];
    if (!age || ch.i < 0 || ch.landAt) continue;
    const born = sSeed.getZ(i) + age / SHARD_RATE;
    if (state.simT < born) continue;
    splitAge[i] = 0;
    const start = shardGeo.instanceCount, radius = sSeed.getY(i);
    if (reduced() || start + 2 * splinterRadii.length > SHARD_MAX) continue;
    // Sample at the break, even when a frame runs late.
    shardAt(i, age, splitP, splitV);
    if (splitP.y < radius * 2) continue;
    sSeed.setY(i, radius * retainedRadius);
    const angle = rnd() * Math.PI;
    // Opposite pairs share the core's momentum and divide its volume.
    for (const [pair, fraction] of splinterRadii.entries()) {
      const a = angle + pair * 1.12;
      bq.set(Math.cos(a), Math.sin(a), rnd() - 0.5).normalize();
      for (const sign of [-1, 1]) {
        const j = shardGeo.instanceCount++;
        bp.copy(splitP).addScaledVector(bq, sign * radius * 0.7);
        bv.copy(splitV).addScaledVector(bq, sign * radius * (0.55 + 0.3 * pair));
        sPos.setXYZ(j, bp.x, bp.y, bp.z);
        sVel.setXYZW(j, bv.x, bv.y, bv.z, sign * (0.8 + rnd()));
        sSeed.setXYZW(j, rnd() * 100, radius * fraction, born, 4 + rnd() * 4);
      }
    }
    sPos.needsUpdate = sVel.needsUpdate = sSeed.needsUpdate = true;
    state.shardsEnd = Math.max(state.shardsEnd, born + 60 / SHARD_RATE);
    armHail(shardGeo.instanceCount, { start, core: i });
  }
}
function shatter(c: number) {
  endStrike();
  starMat.uniforms.uShedCut.value = state.simT + 0.3;
  ast.state = 'shatter';
  ast.hitAt = state.simT;
  // A random side for the blast's shove on the trail.
  { const a = rnd() * Math.PI * 2; PU.uSwipe.value.set(Math.cos(a), Math.sin(a), 0); }
  ast.next = rad((rnd() - 0.5) * 6);
  astMesh.visible = false;
  const N = Math.min(SHARD_MAX, Math.round(1.5 * SIZES[opts.size].shards)), R = ast.R, P = ast.pos;
  state.shardsEnd = state.simT + 60 / SHARD_RATE;
  const mirror = rnd() < 0.5 ? -1 : 1;
  const speed = (0.42 + 0.24 * c) * Math.min(R, 1900);
  cores.forEach(([size, side, lift, depth, delay], j) => {
    bq.set(side * mirror, lift, depth);
    bp.copy(bq).setLength(R * 0.48).add(P);
    bv.copy(bq).multiplyScalar(speed * (0.88 + 0.24 * rnd())).addScaledVector(ast.away, -FALL / fallT());
    sPos.setXYZ(j, bp.x, bp.y, bp.z);
    sVel.setXYZW(j, bv.x, bv.y, bv.z, (j % 2 ? -1 : 1) * (0.13 + 0.06 * j + rnd() * 0.08));
    // Keep the cores intact through their secondary fractures.
    const seed = (Math.floor(rnd() * 500) + 0.75) / 5.13;
    sSeed.setXYZW(j, seed, R * size, state.simT, 7 + rnd() * 4);
    splitAge[j] = reduced() ? 0 : delay + rnd() * 0.8;
  });
  const fw = bq.copy(ast.away).negate(), sd = new THREE.Vector3().crossVectors(fw, yUp).normalize(), up = new THREE.Vector3().crossVectors(sd, fw).normalize();
  // A crowd of big burning pieces lobs out round the trained ones.
  // They smoke through the stars, not trains, so they cost little.
  // Many small pieces and a few big ones: a hail, not a spray.
  const crowd = reduced() ? 0 : Math.min(SHARD_MAX - cores.length * (1 + 2 * splinterRadii.length), 36);
  for (let j = cores.length; j < cores.length + crowd; j++) {
    const a = rnd() * Math.PI * 2, sp = (110 + 200 * c) * (R / 600) * (0.5 + 1.6 * rnd());
    bv.copy(sd).multiplyScalar(Math.cos(a) * sp * 1.6).addScaledVector(up, (0.6 * Math.sin(a) + 0.4 + 0.6 * rnd()) * sp).addScaledVector(fw, (150 + 120 * c) * (R / 600) * (0.5 + 0.8 * rnd()));
    bp.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.5 * R).add(P);
    sPos.setXYZ(j, bp.x, bp.y, bp.z); sVel.setXYZW(j, bv.x, bv.y, bv.z, 0.2 + rnd() * 1.3);
    sSeed.setXYZW(j, rnd() * 100, R * (0.045 + 0.16 * Math.pow(rnd(), 2.6)), state.simT, 10 + rnd() * 8);
  }
  shardGeo.instanceCount = cores.length + crowd;
  sPos.needsUpdate = sVel.needsUpdate = sSeed.needsUpdate = true;
  aimHail(shardGeo.instanceCount);
  armHail(shardGeo.instanceCount);
  chunks.forEach((ch, j) => { ch.i = j; ch.landAt = 0; ch.landP = null; });
  // Embers: burning pieces fly out all round and arc down.
  const sp = R / 600;
  // The burning pieces keep part of the rock's motion along its path.
  const mo = new THREE.Vector3().copy(ast.away).negate();
  // Slow ejecta: many small burning flecks drift down from the cloud.
  // Each goes out at its own time, most long before the ground.
  if (!reduced()) for (let i = 0; i < 460; i++) {
    bv.set(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).normalize().multiplyScalar((60 + 300 * rnd()) * sp).addScaledVector(mo, (60 + 90 * rnd()) * sp);
    bq.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(4 * R);
    writeStar(bq.add(P), state.simT + rnd() * 3, bv, 0.5 + 0.6 * rnd(), rnd() < 0.5 ? 2 : 0, 4 + 22 * rnd(), 0.6 + 0.9 * rnd(), 0.9 + 1.1 * rnd(), 3, 0.18 + 0.22 * rnd());
  }
  for (let i = 0; i < N * 1.2; i++) {
    bv.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    const f = rnd();
    bv.multiplyScalar((190 + 500 * f * f) * sp).addScaledVector(mo, (170 + 130 * c) * sp * (0.9 + 0.2 * rnd()));
    bq.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(R);
    // Fast pieces draw long trails.
    // Slow ones draw a short tail.
    // About a third burn out in mid-flight.
    writeStar(bq.add(P), state.simT + rnd() * 0.4, bv, 0.05 + 0.1 * rnd(), 2, rnd() < 0.35 ? 3 + 4 * rnd() : 8 + rnd() * 8, 0.4 + 1.2 * f * f + 0.3 * rnd(), 1.6 + 2 * rnd(), 3, 0.3 + 0.3 * rnd());
  }
  // Small burning pips fill the sprays; most fizzle out in mid-flight.
  for (let i = 0; i < N; i++) {
    bv.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    const f = rnd();
    bv.multiplyScalar((150 + 600 * f * f) * sp).addScaledVector(mo, (170 + 130 * c) * sp * (0.85 + 0.3 * rnd()));
    bq.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(R);
    writeStar(bq.add(P), state.simT + rnd() * 0.5, bv, 0.08 + 0.12 * rnd(), 2, 2 + rnd() * 6, 0.4 + 0.8 * rnd(), 0.9 + 0.7 * rnd(), 3, 0.3);
  }
  // A fine, quick spray of sparks under them.
  for (let i = 0; i < N * 6; i++) {
    bv.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar((40 + rnd() * 160) * sp);
    writeStar(P, state.simT + rnd() * 0.05, bv, 0.25, rnd() < 0.5 ? 0 : 2, 3 + rnd() * 3, 0.5, 1.2 + rnd(), rnd() < 0.3 ? 2 : 0, 0.6);
  }
  // Two or three big pieces break late, inside the cloud.
  const bursts = Array.from({ length: rnd() < 0.6 ? 3 : 2 }, (_, i) => ({
    t: 1.3 + 1.5 * i + 1.2 * rnd(), k: 0.6 + 0.4 * rnd(), done: false,
    off: new THREE.Vector3(rnd() - 0.5, rnd() - 0.35, rnd() - 0.5).multiplyScalar(4.5 * R),
  }));
  state.blastFx = { t0: state.simT, P: P.clone(), R, k: Math.min(c, 1.25), seed: rnd() * 10, bursts };
  state.hitFlash = 1; cam.shake += 0.5 * c;
  armFrags();
  U.uHit.value.set(U.uAst.value.x, U.uAst.value.y, U.uAst.value.z, 1);
  U.uHitP.value.set(P.x, P.y, P.z, state.simT); U.uHitR.value = R;
  // The synth rumble stands in when the hit's sounds were not scheduled.
  if (!state.shot?.sfx?.boom) rumble(c);
}
