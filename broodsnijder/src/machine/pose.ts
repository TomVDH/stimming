/* ---------- pose ---------- */
import * as THREE from 'three';
import { VOID } from '../ways/void.ts';
import { TRAIL_A, TRAIL_B } from '../ways/trail.ts';
import { HOP_Z, HOPS } from '../ways/stair.ts';
import { AIM, DOWN } from '../ways/ring.ts';
import { bitOn, orbitOn, poseFlock, UFO_AT, ufoStays } from '../ways/pigeons.ts';
import { GRAVE } from '../ways/grave.ts';
import { works } from '../ways/clockwork.ts';
import { CLAW_AT } from '../ways/claw.ts';
import { arr } from '../ways/arrivals.ts';
import { animeOn } from '../ways/anime.ts';
import { S, smooth } from '../util.ts';
import { type PlaceFn } from '../types.ts';
import { vars } from '../state.ts';
import { cam } from '../shots.ts';
import { TOP } from '../values.ts';
import { setCam } from '../scene/camera.ts';
import { AXIS_X, bitCoins, DOCK_A, frozen, prongs, spots, TRAIL_DIR } from '../main.ts';
import { power } from './power.ts';
import { BAG_X, BAG_Z, LEVER, TRAVEL, Z0 } from '../layout.ts';
import { MIDF, PAIRS } from '../fx/screen.ts';
import { LOAF_H, SLICES, T } from '../loaf.ts';
import { poseEyes } from '../fx/eyes.ts';
import { clamp01, io, out } from '../arrivals.ts';
export const SIZE2 = new THREE.Vector2();
// The cut that parts the loaf in two lies before this slice.
export const MID = 7;

// The loaf centre for travel p. Its back stays on the pusher, whatever its depth.
export const loafZ = (p: number) => Z0 + TRAVEL * p - (0.135 - vars.loaf.half);
export function place() {
  vars.lever.rotation.x = LEVER.rest + (LEVER.full - LEVER.rest) * S.a;
  vars.pusher.position.z = Z0 - 0.14 + TRAVEL * S.a;
  vars.machine.link(vars.lever.rotation.x);
  const amp = (frozen ? 0.003 : 0.016) * S.buzz, y = Math.sin(S.phase) * amp;
  vars.bankA.position.y = y; vars.bankB.position.y = -y;
  const g = vars.loaf.group;
  if (S.mode === 'loaded') g.position.set(0, TOP + Math.abs(y) * 0.12, loafZ(S.p));
  let size = 1, squash = 1;
  // Each spotlight sweeps round the loaf.
  spots.forEach((cone, n) => {
    cone.visible = S.arena;
    if (!S.arena) return;
    AIM.copy(g.position);
    AIM.x += Math.sin(S.phase * 0.035 + n * 2.4) * 0.7; AIM.z += Math.cos(S.phase * 0.045 + n) * 0.5; AIM.y += 0.15;
    cone.quaternion.setFromUnitVectors(DOWN, AIM.sub(cone.position).normalize());
  });
  // The wand hovers over the hat; a tap swings its tip down onto the brim.
  vars.hat.visible = S.hatOn;
  vars.wandMesh.visible = S.wandOn;
  if (S.wandOn) {
    const tap = Math.max(0, Math.sin(S.wand * Math.PI));
    vars.wandMesh.position.set(GRAVE.x + 0.3, 0.52 - 0.12 * tap + Math.sin(S.phase * 0.07) * 0.012, GRAVE.z + 0.05);
    vars.wandMesh.rotation.set(0, 0, -0.5 - 0.75 * tap);
  }
  vars.graveSet.visible = S.graveOn;
  if (S.rise > 0) {
    // The loaf rises on end out of the mound, slowly, and sways a little.
    const k = smooth(clamp01(S.rise));
    g.rotation.set(0, 0, Math.PI / 2 + Math.sin(S.phase * 0.06) * 0.05 * k);
    g.position.set(GRAVE.x + 0.117, -0.4 + 0.86 * k, GRAVE.z);
  }
  // The claw hangs from its cable and swings; its prongs open with the grip.
  vars.claw.visible = S.clawOn;
  if (S.clawOn) {
    const sw = S.swing * Math.sin(S.phase * 0.12);
    vars.claw.position.copy(CLAW_AT);
    vars.claw.rotation.set(0, 0, sw);
    for (const hinge of prongs) hinge.rotation.z = 0.75 * S.grip;
    if (S.held) {
      // The loaf hangs in the prongs and swings with them.
      const drop = 0.34 + S.sag;
      g.position.set(CLAW_AT.x + Math.sin(sw) * drop, CLAW_AT.y - Math.cos(sw) * drop, CLAW_AT.z);
      g.rotation.set(0, 0, sw);
    }
  }
  vars.bitSet.visible = S.hop >= 0;
  if (S.hop >= 0) {
    // The loaf hops from stop to stop. Its place moves in six steps a hop, as a sprite does.
    const i = Math.min(3, Math.floor(S.hop)), u = Math.min(1, Math.round((S.hop - i) * 6) / 6);
    const [ax, ay] = HOPS[i], [bx, by] = HOPS[i + 1];
    g.position.set(ax + (bx - ax) * u, ay + (by - ay) * u + Math.sin(u * Math.PI) * (i === 3 ? 0.62 : 0.3), i === 3 ? HOP_Z + (loafZ(0) - HOP_Z) * u : HOP_Z);
    g.rotation.set(0, 0, 0);
    // It squashes as it lands and as it leaves.
    size = 1;
    squash = u < 0.17 || u > 0.83 ? 0.78 : 1.08;
    // Each coin turns, and is gone once the loaf has passed under it.
    bitCoins.forEach((coin, c) => { coin.visible = S.hop < c + 0.5; coin.rotation.z = S.phase * 0.12; });
  }
  if (S.ride >= 0) {
    // The loaf rides the beam down: it turns as it sinks, and rocks a little.
    const k = smooth(clamp01(S.ride));
    g.position.set(UFO_AT.x + Math.sin(S.phase * 0.08) * 0.02 * (1 - k), TOP + 0.72 * (1 - k), loafZ(0));
    g.rotation.set(0, (1 - k) * 5, Math.sin(S.phase * 0.1) * 0.12 * (1 - k));
  }
  if (S.take === 'sp1' || S.take === 'sp2') {
    // Among the stars the loaf drifts and turns, slowly.
    const t = cam.t;
    g.position.copy(VOID);
    if (S.take === 'sp1') { g.position.x += -0.5 + 0.4 * t; g.rotation.set(t * 0.5, t * 0.36, 0.3); }
    else { g.position.x += 0.7 - 0.5 * t; g.rotation.set(0.15 + t * 0.22, 0, 0); }
  } else if (S.take === 'dock') {
    // The docking: it comes in on a straight line and squares itself to the cradle.
    const k = io(clamp01(S.dock)), far = 1 - k;
    g.position.set(0, TOP, loafZ(0)).lerp(DOCK_A, far);
    g.rotation.set(0.5 * far, 0.8 * far, 0.25 * far);
  }
  if (S.take === 'trail') {
    // The loaf flies nose first down its line.
    g.position.lerpVectors(TRAIL_A, TRAIL_B, S.trail);
    g.quaternion.setFromUnitVectors(AXIS_X, TRAIL_DIR);
  }
  if (S.take.startsWith('fly')) {
    // In the void the loaf holds one spot; the backdrop gives the speed.
    const t = cam.t;
    g.position.copy(VOID);
    // In the first two takes the loaf is still: it lies along the streaks, and only they move (Tom, 2026-11-29).
    if (S.take === 'fly1') g.rotation.set(0, 0, 0);
    else if (S.take === 'fly2') g.rotation.set(0, 0, 0.5);
    else if (S.take === 'fly3') g.rotation.set(0, t * 11, 0.08);
    else {
      // The launch: it tumbles, climbs faster and faster, and shrinks to a point.
      const u = S.up * S.up * S.up;
      g.rotation.set(t * 9, t * 13, 0.3);
      g.position.y += 3.6 * u;
      size = 1 - 0.8 * S.up;
    }
  }
  g.visible = S.loafOn > 0;
  // A live loaf squirms while the blades are in it.
  const sq = vars.BREAD.alive ? S.buzz : 0;
  // A jelly quivers: it shakes hardest in the blades, and whenever something sets it off.
  // A sponge goes flat under the blades on the first pull; the squash eases in and out.
  const flatTo = vars.BREAD.spongy && S.mode === 'loaded' && S.gate === 0 && !S.kick ? clamp01((S.p - vars.BREAD.bite[0]) / (vars.BREAD.gates![0] - vars.BREAD.bite[0])) : 0;
  (place as PlaceFn).flat = ((place as PlaceFn).flat || 0) + (flatTo - ((place as PlaceFn).flat || 0)) * 0.35;
  // A jolt of the frame sets it off too.
  const wob = Math.max(S.wob, vars.BREAD.jelly ? Math.max(S.buzz * 0.8, S.jolt) : 0);
  const wq = Math.sin(S.phase * 0.42) * 0.09 * wob, wy = (1 + wq) * (1 - 0.62 * (place as PlaceFn).flat!), wz = 1 - wq * 0.6 + Math.sin(S.phase * 0.27 + 1) * 0.03 * wob;
  size *= S.grow;
  g.scale.set(arr.sx * size * (squash === 1 ? 1 : 2 - squash), arr.sy * size * squash * wy * (1 + 0.06 * sq * Math.sin(S.phase * 0.6)), arr.sz * size * wz * (1 + 0.04 * sq * Math.sin(S.phase * 0.83 + 1)));
  // The fan runs along the row: each slice tips after the one before.
  for (let i = 0; i < SLICES; i++) {
    const s = vars.loaf.slices[i];
    // A hard loaf falls one slab at a time, each faster as it drops.
    const hardF = clamp01(S.fan * (SLICES + 1) - (SLICES - 1 - i));
    // The pop: each slice in turn jumps up and comes down open.
    const popU = clamp01((S.pop * (SLICES + 3) - (SLICES - 1 - i)) / 3);
    // The climb: each slice in turn stands up out of the row, sways, and lies down open.
    const climbU = clamp01((S.climb * (SLICES + 4) - (SLICES - 1 - i)) / 4);
    const f = S.climb > 0 ? smooth(clamp01(climbU * 2 - 1)) : S.pop > 0 ? smooth(popU) : S.hard ? hardF * hardF * hardF : smooth(clamp01(S.fan * 1.7 - (1 - i / (SLICES - 1)) * 0.7));
    if (S.bloom) {
      // The bloom: the loaf opens from the middle, each half falling outward.
      const side = i < MID ? -1 : 1, far = side < 0 ? MID - 1 - i : i - MID;
      const fb = smooth(clamp01(S.fan * 1.7 - (far / MID) * 0.7)), lean = 0.7 * fb;
      const sp = out(clamp01(S.split));
      s.position.x = s.userData.x0 * (1 + 0.2 * fb) + side * (0.02 * sp + 0.03 * fb);
      s.position.y = T * 0.5 * Math.sin(lean);
      s.position.z = side * 0.034 * sp * (1 - 0.6 * fb);
      s.rotation.z = -side * lean;
      continue;
    }
    // The tops tip away from the lever, so the cut faces show.
    const lean = 0.66 * f;
    // Sawn apart: the slices stand clear of each other, a little off the deck.
    s.position.x = s.userData.x0 * (1 + 0.18 * f + 0.72 * S.apart) + 0.13 * f;
    s.position.y = T * 0.5 * Math.sin(lean) + 0.05 * S.apart + 0.03 * S.bounce * (0.5 + 0.5 * Math.sin(i * 2.3));
    s.rotation.z = lean;
    // The slip: each slice slides off its neighbour, one after the other.
    const sl = smooth(clamp01(S.slip * 1.8 - (i / (SLICES - 1)) * 0.8));
    s.position.z = 0.024 * sl * (i % 2 ? 1 : -1);
    s.position.y += 0.006 * sl * (i % 2 ? 0 : 1);
    if (S.toast > 0) {
      // The toaster: each pair of slices jumps in turn, and lands a little apart, as in a rack.
      const tu = clamp01((S.toast * (PAIRS + 1.5) - Math.floor(i / 2)) / 1.5);
      s.position.y += Math.sin(tu * Math.PI) * 0.2;
      s.rotation.z += (i % 2 ? 1 : -1) * 0.11 * smooth(tu) * (1 - f);
    }
    if (S.blocks > 0) {
      // The crack: the loaf parts into five blocks of three slices; on ice they glide on, each its own way.
      const b = Math.floor(i / 3) - 2, open = 1 - f;
      s.position.x += b * (0.05 * S.blocks + 0.03 * S.glide) * open;
      s.position.z += Math.sin(b * 2.3 + 1) * 0.07 * S.glide * open;
    }
    if (S.stack > 0) {
      // The stack: each slice in turn hops over, lies flat on the pile, and the pile leans.
      const u = clamp01((S.stack * (SLICES + 3) - i) / 3), e = smooth(u);
      // The slump: the pile slides apart from the top down, into the fan.
      const v = smooth(clamp01(S.slump * 1.6 - (1 - i / (SLICES - 1)) * 0.6));
      const px = 0.25 + i * (0.004 + 0.015 * S.teeter), py = T * (0.5 + i), x0 = s.userData.x0;
      const ax = x0 + (px - x0) * e, ay = py * e + Math.sin(u * Math.PI) * 0.12, ar = e * Math.PI / 2;
      s.position.x = ax + (x0 * 1.18 + 0.13 - ax) * v;
      s.position.y = ay + (T * 0.5 * Math.sin(0.66) - ay) * v;
      s.rotation.z = ar + (0.66 - ar) * v;
      s.position.z = 0;
    }
    // A ghost loaf hangs a little above its rest, and sways while anything moves.
    if (vars.BREAD.ghost) s.position.y += 0.035 + Math.sin(S.phase * 0.03 + i * 0.25) * 0.008;
    // The haunt: each slice in turn drifts up, turns, and dwindles to nothing.
    const du = S.drift > 0 ? clamp01((S.drift * (SLICES + 5) - i) / 5) : 0;
    if (du > 0) { s.position.y += smooth(du) * 0.6; s.position.z += Math.sin(du * 5 + i) * 0.04; s.rotation.z += Math.sin(du * 4 + i * 1.3) * 0.5 * du; }
    s.scale.setScalar(Math.max(0.001, 1 - smooth(du)));
    // An arrival can bring the slices in one by one.
    if (arr.slice) { const o = arr.slice(i); s.position.y += o[0]; s.position.z += o[1]; }
  }
  // The blast: each slice hops and tumbles once.
  if (S.blast > 0 && S.blast < 1) {
    const arc = Math.sin(S.blast * Math.PI);
    for (let i = 0; i < SLICES; i++) {
      const s = vars.loaf.slices[i], q = Math.sin(i * 12.9898) * 43758.5453, rnd = q - Math.floor(q);
      s.position.y += arc * (0.07 + 0.11 * rnd);
      s.position.z += arc * (rnd - 0.5) * 0.08;
      s.rotation.x = arc * (rnd - 0.5) * 1.1;
    }
  } else for (const s of vars.loaf.slices) s.rotation.x = 0;
  // The climb: a slice that is on its way up lifts and rocks from side to side.
  if (S.climb > 0 && S.climb < 1) {
    for (let i = 0; i < SLICES; i++) {
      const s = vars.loaf.slices[i], u = clamp01((S.climb * (SLICES + 4) - (SLICES - 1 - i)) / 4);
      if (u <= 0 || u >= 1) continue;
      const up = Math.sin(u * Math.PI);
      s.position.y += 0.1 * up;
      s.rotation.x = 0.16 * up * Math.sin(u * 22);
    }
  }
  // The pick: the claw lifts one slice out of the row; it stands up and trembles.
  if (S.pick > 0) {
    const s = vars.loaf.slices[MID];
    s.position.y += 0.24 * S.pick;
    s.rotation.z *= 1 - 0.85 * S.pick;
    s.rotation.x = 0.14 * S.pick * Math.sin(S.phase * 0.2);
  }
  // The pop: a jumping slice spins flat, as a coin does.
  if (S.pop > 0 && S.pop < 1) {
    for (let i = 0; i < SLICES; i++) {
      const s = vars.loaf.slices[i], u = clamp01((S.pop * (SLICES + 3) - (SLICES - 1 - i)) / 3);
      if (u <= 0 || u >= 1) continue;
      s.position.y += Math.sin(u * Math.PI) * 0.34;
      s.rotation.y = Math.round(u * 12) / 12 * Math.PI * 4;
    }
  }
  // The float: with no weight the slices lift, spread and turn, each its own way.
  if (S.float > 0) {
    const f = smooth(clamp01(S.float));
    for (let i = 0; i < SLICES; i++) {
      const s = vars.loaf.slices[i], q = Math.sin(i * 12.9898) * 43758.5453, rnd = q - Math.floor(q);
      s.position.y += f * (0.1 + 0.16 * rnd);
      s.position.x += f * s.userData.x0 * 0.45;
      s.position.z += f * (rnd - 0.5) * 0.1;
      s.rotation.x = f * ((rnd - 0.5) * 1.3 + 0.35 * Math.sin(S.phase * 0.03 + i));
      s.rotation.y = f * (0.5 - rnd) * 0.9;
    }
  } else for (const s of vars.loaf.slices) s.rotation.y = 0;
  // The flip: the middle slice lifts and turns end for end.
  if (S.flip > 0) { const s = vars.loaf.slices[MIDF]; s.rotation.y = smooth(clamp01(S.flip)) * Math.PI; s.position.y += Math.sin(clamp01(S.flip) * Math.PI) * 0.16; }
  // The wave: each slice hops in turn, twice along the loaf.
  if (S.wave > 0 && S.wave < 1) {
    for (let i = 0; i < SLICES; i++) {
      const s = vars.loaf.slices[i], t = S.wave * 3.4 - (i / (SLICES - 1)) * 1.4;
      const hop = (t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0) + (t > 1 && t < 2 ? Math.sin((t - 1) * Math.PI) : 0);
      s.position.y += 0.085 * hop;
      s.rotation.x = 0.3 * hop * (i % 2 ? 1 : -1);
    }
  }
  // A hot loaf glows; the glow surges before it erupts.
  const pulse = 1 + 1.6 * S.surge + 0.25 * S.surge * Math.sin(S.phase * 0.9);
  for (const m of vars.loaf.glow) m.emissiveIntensity = vars.loaf.glowBase * pulse;
  vars.heatLamp.intensity = vars.BREAD.hot && S.loafOn > 0 ? 0.9 * pulse : 0;
  vars.heatLamp.position.set(g.position.x, g.position.y + 0.3, g.position.z + 0.1);
  vars.machine.bladeMat.emissive.setRGB(S.heat * 1.4, S.heat * 0.28, S.heat * 0.03);
  // The seams light in a sweep along the loaf.
  for (let b = 0; b < vars.loaf.seams.length; b++) {
    // One seam alone lights for a single-stroke cut.
    const lit = S.one ? (b === MID - 1 ? clamp01(S.seam * 3) : 0) : clamp01(S.seam * (vars.loaf.seams.length + 1) - b);
    const o = 0.8 * lit * S.glow, seam = vars.loaf.seams[b];
    seam.visible = o > 0.003;
    seam.material.opacity = o;
  }
  vars.bag.position.set(BAG_X + S.bagX, TOP + S.bagY, BAG_Z);
  poseFlock();
  // The anime scene has no room: no board and no counter, only the machine on flat colour.
  // The saucer scene: night, the field, a dim cold lamp, and the saucer's green glow.
  const night = ufoStays() && !vars.voidOn, space = orbitOn() && !vars.voidOn;
  // The orbit scene is space: no room, a dim fill, and the planet rising behind the machine.
  vars.planetMesh.visible = space;
  // It stands behind the machine as the cut's slow shot sees it.
  if (space) vars.planetMesh.position.set(-9, -12.5 + 9 * smooth(clamp01(S.planet)), -20);
  const level = bitOn() && !vars.voidOn;
  if (vars.boardMesh) { const room = !vars.voidOn && !animeOn() && !night && !space && !level; vars.counter.visible = room; vars.boardMesh.visible = room; vars.fieldMesh.visible = night; vars.brickMesh.visible = level; }
  if (vars.keyLight) { vars.keyLight.intensity = night ? 1.0 : 3.1; vars.hemiLight.intensity = night ? 0.22 : space ? 0.12 : level ? 0.8 : 0.5; }
  // The 8-bit coin pops over the bag.
  vars.coinMesh.visible = S.coin > 0 && S.coin < 1;
  if (vars.coinMesh.visible) { vars.coinMesh.position.set(BAG_X, TOP + 0.3 + 0.18 * Math.sin(S.coin * Math.PI), BAG_Z); vars.coinMesh.rotation.y = S.coin * 14; }
  if (vars.ufoGlow) { vars.ufoGlow.intensity = night && S.ufoOn ? 1.4 + 1.4 * S.beam : 0; if (S.ufoOn) vars.ufoGlow.position.copy(UFO_AT).setY(UFO_AT.y - 0.25); }
  // The scan line sweeps the loaf in the saucer's cut.
  vars.scanMesh.visible = night && S.mode === 'loaded' && S.beam > 0.3;
  if (vars.scanMesh.visible) vars.scanMesh.position.set(Math.sin(S.phase * 0.05) * 0.34, TOP + 0.13, vars.loaf.group.position.z);
  // The hook hangs over the loaf on its chain while the loaf comes down.
  vars.hookSet.visible = S.hookOn > 0;
  if (vars.hookSet.visible) vars.hookSet.position.set(vars.loaf.group.position.x, vars.loaf.group.position.y + LOAF_H + 0.035 + S.hookOn * 0, vars.loaf.group.position.z);
  // The mushrooms on the slices grow with S.sprout, one slice after the other.
  vars.loaf.sprouts.forEach((m, i) => m.scale.setScalar(Math.max(0.001, m.userData.size * smooth(clamp01(S.sprout * 1.8 - (i / SLICES) * 0.8)))));
  // The key turns a quarter at each tick. The cuckoo rides its stick up out of the slices.
  if (vars.loaf.key) vars.loaf.key.rotation.x = Math.floor(S.phase * 0.045) * Math.PI / 4;
  works.bird.visible = S.cuckoo > 0.001;
  if (works.bird.visible) { works.bird.position.set(0.13, TOP + 0.02 + 0.34 * S.cuckoo, vars.loaf.group.position.z); works.bird.rotation.x = Math.sin(S.phase * 0.2) * 0.25 * S.cuckoo; }
  // The switch rocks to its side; its lamp and the green button glow when the power is on.
  vars.machine.power.rocker.rotation.z = power.on ? -0.2 : 0.2;
  vars.machine.power.mat.emissiveIntensity = power.on ? 1.6 : 0;
  vars.machine.green.mat.emissiveIntensity = power.on ? (S.auto ? 1.5 : 0.5) : 0;
  vars.machine.red.mat.emissiveIntensity = S.stop ? 1.8 : 0;
  vars.machine.green.cap.position.z = vars.machine.green.z - 0.01 * power.pressG;
  vars.machine.red.cap.position.z = vars.machine.red.z - 0.01 * power.pressR;
  // The saucer hovers with a wobble; its beam reaches from the hull down to the deck.
  vars.ufo.visible = S.ufoOn;
  vars.beamMesh.visible = S.ufoOn && S.beam > 0.01;
  if (S.ufoOn) {
    vars.ufo.position.copy(UFO_AT);
    vars.ufo.position.y += Math.sin(S.phase * 0.11) * 0.02;
    vars.ufo.rotation.set(Math.sin(S.phase * 0.07) * 0.08 + vars.UFO_TILT, S.phase * 0.09, Math.sin(S.phase * 0.05) * 0.06);
    const drop = Math.max(0.05, vars.ufo.position.y - 0.07 - TOP);
    vars.beamMesh.scale.set(1, drop * S.beam, 1);
    vars.beamMesh.position.set(vars.ufo.position.x, vars.ufo.position.y - 0.07 - drop * S.beam / 2, vars.ufo.position.z);
    vars.beamMesh.material.opacity = 0.22 + 0.06 * Math.sin(S.phase * 0.5);
  }
  // The tumbleweed rolls across the counter in front of the standoff, in small hops.
  vars.weed.visible = S.weed > 0 && S.weed < 1;
  if (vars.weed.visible) {
    vars.weed.position.set(-2.2 + 4.6 * S.weed, 0.075 + Math.abs(Math.sin(S.weed * Math.PI * 6)) * 0.09 * (1 - 0.5 * S.weed), 2.0);
    vars.weed.rotation.z = -S.weed * 22;
  }
  // The drawer slides out toward the front.
  vars.tray.group.position.z = 0.503 + 0.33 * S.tray;
  setCam();
  // A grain keeps its true size at any lens.
  vars.tray.uniforms.uScale.value = vars.renderer.getDrawingBufferSize(SIZE2).y / (2 * Math.tan(vars.camera.fov * Math.PI / 360));
  poseEyes();
  // The clip comes down onto the folded mouth from above.
  vars.clip.visible = S.clip > 0.001;
  vars.clip.position.y = 0.075 + 0.34 * (1 - clamp01(S.clip));
}
