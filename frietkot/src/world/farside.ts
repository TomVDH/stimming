/* ---------- the far side of the square ---------- */
// The church square: a street front of gables, a church, and the town behind in the haze.
import * as THREE from 'three';
import { SIT_N } from './surfaces.ts';
import { type Vec2 } from '../values.ts';
import { type LateWindow, type Sitter } from '../types.ts';
import { game } from '../state.ts';
import { rnd } from '../palette.ts';
import { clockMat, haloMesh, OFF, SCREEN, sitU, U, WARM, winMesh } from '../main.ts';
export const lateWins: LateWindow[] = [];
// The church stands on the square, left of the hall.
export const CHURCH = { x: -50, z: -84 };
// The village: a street front that closes the square, the town behind.
// Everything stands on the ground: a hedge or a wall runs along the foot of each house.
export const VILLAGE: { x: number; w: number; h: number; z: number }[] = [];
// Fallen-back points for far streetlights along the street front.
export const FAR_LAMPS: Vec2[] = [];
// Sodium streetlights in the distance: a pole, an arm, an orange head and its pool on the road.
export const STREET = [[-13, 0, -38], [7, 0, -46], [21, 0, -36], [-40, 0, -55]];
export const tmpC = new THREE.Color();
export const HALL = { x0: -31, x1: -17, z: -62, d: 11, h: 5.2, wins: 5, beat: 126 / 60 };
// The colour the hall throws onto the square, on the beat.
export const partyCol = new THREE.Color();
// The seating room: up to five come in by the far door, sit, eat, talk, get up and go.
export const SEATS = [3.2, 3.75, 4.7, 5.25];
export const sitters: Sitter[] = [];

export function paintWins() {
  lateWins.forEach((w, i) => {
    tmpC.copy(OFF).lerp(w.tv ? SCREEN : WARM, w.k);
    // A screen flickers as the picture changes.
    if (w.tv && w.k > 0) tmpC.multiplyScalar(0.75 + 0.25 * Math.sin(game.simT * 3.1 + i) * Math.sin(game.simT * 1.3 + i * 2));
    winMesh.setColorAt(i, tmpC);
    haloMesh.setColorAt(i, tmpC);
  });
  if (winMesh.instanceColor) winMesh.instanceColor.needsUpdate = true;
  if (haloMesh.instanceColor) haloMesh.instanceColor.needsUpdate = true;
}
// Now and then a light goes on or off across the square.
export function stepWins(dt: number) {
  game.winFlip -= dt;
  if (game.winFlip <= 0) {
    game.winFlip = 2 + rnd() * 6;
    const w = lateWins[Math.floor(rnd() * lateWins.length)];
    if (w) w.on = !w.on;
  }
  for (const w of lateWins) w.k += ((w.on ? 1 : 0) - w.k) * Math.min(1, dt * (w.on ? 6 : 3));
  paintWins();
}
export function stepParty(t: number) {
  const i = Math.floor(t * HALL.beat / 16);
  partyCol.setHSL((t * 0.05 + i * 0.37) % 1, 0.4, 0.55);
  const pulse = 0.7 + 0.3 * Math.exp(-((t * HALL.beat) % 1) * 4);
  U.uPartyCol.value.set(partyCol.r, partyCol.g, partyCol.b).multiplyScalar(0.7 * pulse);
}
export function stepSitters(dt: number) {
  game.sitIn -= dt;
  const free = SEATS.filter(x => !sitters.some(o => o.seat === x));
  if (game.sitIn <= 0 && free.length && sitters.length < SIT_N) {
    sitters.push({ x: 5.85, seat: free[Math.floor(rnd() * free.length)], up: 1, a: 0, state: 'in', t: 25 + rnd() * 50, lean: 0, ph: rnd() * 6 });
    game.sitIn = 6 + rnd() * 10;
  }
  for (const o of sitters) {
    o.ph += dt;
    o.lean = 0.05 * Math.sin(o.ph * 0.6) + 0.03 * Math.sin(o.ph * 1.7);
    if (o.state === 'in') {
      o.a = Math.min(1, o.a + dt * 2);
      o.x += Math.sign(o.seat - o.x) * Math.min(Math.abs(o.seat - o.x), dt * 0.9);
      if (Math.abs(o.x - o.seat) < 0.01) o.state = 'sit';
    } else if (o.state === 'sit') {
      o.up = Math.max(0, o.up - dt * 1.5);
      if ((o.t -= dt) <= 0) o.state = 'rise';
    } else if (o.state === 'rise') {
      o.up = Math.min(1, o.up + dt * 1.5);
      if (o.up >= 1) o.state = 'out';
    } else {
      o.x += Math.min(5.95 - o.x, dt * 0.9);
      if (o.x > 5.8) o.a -= dt * 2;
    }
  }
  for (let i = sitters.length - 1; i >= 0; i--) if (sitters[i].a < 0) sitters.splice(i, 1);
  sitU.forEach((u, i) => { const o = sitters[i]; u.set(o?.x ?? 0, o?.up ?? 0, o?.a ?? 0, o?.lean ?? 0); });
}
export function setClock() {
  const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60;
  clockMat.uniforms.uH.value = h / 12 * Math.PI * 2;
  clockMat.uniforms.uM.value = m / 60 * Math.PI * 2;
}
