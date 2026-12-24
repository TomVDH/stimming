// One box's whole trip, from its trailer to its van, and the camera that rides with it.
// This file has the clock, the scenes and the camera's places, with no drawing code.
import {
  CARRIERS, CHUTES, CROSS, DROP, INDUCT_LEN, LAND, LOOP, LOOPS, PERIOD, SLIDE, SLIDE_SPEED, SLOT, FEED, TAKE, TAKE_HIDE, TURNS,
  feedLengths, life, parcel, place, spot, type Parcel, type Spot,
} from './flow.ts';
import { KINDS, boxOf, fall, pile, skew, type Slot } from './goods.ts';
import { SIDE, SHUFFLE, STATIONS, YARD, bodyAge, bodyAt, stockAt, type Station } from './yard.ts';
import { BAY, HIDE_AT, LOAD_AT, LOAD_SPEED, VAN, loadLengths, vanAge, vanAt, vanPose } from './bays.ts';
import { smooth } from './fall.ts';

type V = [number, number, number];
export type SceneId = 'belt' | 'swap' | 'lane' | 'load' | 'van';
// One unbroken shot: its first and last metre on the trip's clock.
export interface Scene { id: SceneId, from: number, to: number }
export interface Hold {
  s: Station, b: number, j: number, slot: Slot,
  // The trip's metre at which the cage body is new at its chute.
  born: number,
  // The van of the bay, the metre at which it leaves, and the box's place in it.
  v: number, leave: number, seat: V,
}
export interface Trip {
  p: Parcel, kind: number, seed: number,
  // The run at which the carrier takes the box. The trip's clock counts from here.
  zero: number,
  // The metres from the trailer to the carrier, and the metre at the chute's foot.
  all: number, foot: number,
  // The metre at which a line-haul box goes under its cover.
  gone: number,
  // The cage of the box, or null for line haul.
  hold: Hold | null, scenes: Scene[],
}

const van = vanPose(), at = spot();
/** The eye's distance behind the box, its height over a loop, and the lens. */
export const RIG = { back: 3.4, up: 1.9, lens: 55 };

function holdOf(p: Parcel, zero: number): Hold {
  const s = STATIONS.find(k => k.l === p.l && k.k === p.chute)!, lands = p.ride + DROP;
  const b = [0, 1].find(k => { const age = bodyAge(s, k, zero + lands); return age >= 0 && age < s.cycle; })!;
  const age = bodyAge(s, b, zero + lands);
  const j = Math.floor(age / PERIOD) * s.n + s.boxes.indexOf(p.c * TURNS + p.turn);
  const born = lands - age, leave = born + s.depart + LOAD_AT[s.lane], slot = pile(s)[j];
  const v = [0, 1].reduce((a, k) => Math.abs(vanAge(s.bay, k, zero + leave)) < Math.abs(vanAge(s.bay, a, zero + leave)) ? k : a, 0);
  // The cage's place in the van holds while the van drives.
  bodyAt(s, b, zero + leave - HIDE_AT - 0.01, at);
  vanAt(s.bay, v, zero + leave - 0.01, van);
  const dx = at.x - van.x, dz = at.z - van.z, sin = Math.sin(van.yaw), cos = Math.cos(van.yaw);
  return { s, b, j, slot, born, v, leave, seat: [dx * cos - dz * sin, at.y, dx * sin + dz * cos] };
}

// Metres of a cage's trip through its aisle, and into its lane, that a scene shows.
const AISLE = 24, HOME = 20;
function scenesOf(t: Trip): Scene[] {
  const { p, hold, foot } = t, start = -t.all + 0.4;
  if (!hold) return [{ id: 'belt', from: start, to: t.gone + 4 }];
  const { s, born, leave } = hold, lift = born + s.lift, wait = SHUFFLE + 2 * SIDE + s.dI + s.dO;
  const list: Scene[] = [{ id: 'belt', from: start, to: foot + 5.5 }];
  const add = (id: SceneId, from: number, to: number) => list.push({ id, from: Math.max(from, list[list.length - 1].to), to });
  // The tugger takes the cage out, brings an empty one, and goes down the aisle.
  add('swap', lift - 2.5, lift + s.dO + SIDE + wait + Math.min(AISLE, Math.abs(s.zout - s.z + SIDE) - 4));
  const home = born + s.cycle + s.outLen, depart = born + s.depart;
  add('lane', home - Math.min(HOME, Math.abs(s.zs - s.zout) + BAY.stage - YARD.out - 1), Math.min(home + 4, depart - 2));
  add('load', depart - 2, depart + loadLengths(s.lane).all / LOAD_SPEED + 3);
  add('van', leave - 17, leave + 31);
  return list;
}
/** The trip of one box that is on its way at this run. */
export function tripOf(p: Parcel, run: number): Trip {
  const { kind, seed } = boxOf(p.l, p.c, p.turn), c = CHUTES[p.l][p.chute], foot = p.ride + CROSS + SLIDE / SLIDE_SPEED;
  const t: Trip = { p, kind, seed, zero: run - life(p, run), all: feedLengths(p).all, foot, gone: foot + TAKE.fall + Math.abs(c.z - TAKE_HIDE), hold: null, scenes: [] };
  if (!c.drop) t.hold = holdOf(p, t.zero);
  t.scenes = scenesOf(t);
  return t;
}
/** The metres that the scenes show. */
export const shownOf = (t: Trip) => t.scenes.reduce((sum, s) => sum + s.to - s.from, 0);

/** The middle of the box and its turn, at metre t of its trip. */
export function boxAt(trip: Trip, t: number, out: Spot): Spot {
  const { p, hold, zero } = trip, high = KINDS[trip.kind].h / 2, turn = skew(trip.seed);
  if (!hold || t <= trip.foot) {
    const last = hold ? trip.foot : trip.gone;
    place(p, zero + Math.min(last, Math.max(0.001 - trip.all, t)), out);
    out.shown = t > -trip.all && (!!hold || t < last);
    out.y += high; out.yaw += turn;
    return out;
  }
  const { s, b, j, slot, born, v, leave, seat } = hold, age = t - born, way = CHUTES[s.l][s.k].out;
  const g = Math.min(1, Math.max(0, (age - stockAt(s, j) + LAND) / LAND)), drop = fall(slot, g);
  if (t < leave - HIDE_AT) bodyAt(s, b, zero + t, out);
  else {
    vanAt(s.bay, v, zero + t, van);
    const sin = Math.sin(van.yaw), cos = Math.cos(van.yaw);
    out.x = van.x + seat[0] * cos + seat[2] * sin; out.y = seat[1]; out.z = van.z - seat[0] * sin + seat[2] * cos;
    out.yaw = van.yaw; out.shown = false;
  }
  const sin = Math.sin(out.yaw), cos = Math.cos(out.yaw), x = drop.x * way, z = drop.z * way;
  out.x += x * cos + z * sin; out.z += z * cos - x * sin; out.y += drop.y;
  out.yaw += turn * (1 - g);
  return out;
}

// --- The camera ---
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
// A soft form of max(a, b); soft is the metres of the bend.
const most = (a: number, b: number, soft: number) => a + soft * Math.log(1 + Math.exp(Math.min(60, (b - a) / soft)));
const COUNT = 11;
// The mean place of the box over some metres: a hard corner of a belt turns softly.
function mean(trip: Trip, from: number, to: number, out: V, last = Infinity): V {
  out[0] = out[1] = out[2] = 0;
  for (let i = 0; i < COUNT; i++) {
    boxAt(trip, Math.min(last, from + (to - from) * i / (COUNT - 1)), at);
    out[0] += at.x / COUNT; out[1] += at.y / COUNT; out[2] += at.z / COUNT;
  }
  return out;
}
// The eye's height over the belt on a boom and in the scan tunnel.
const LOW = 1.35;
// The eye waits inside the door until the box is near.
const DOOR = -77.3;
// The eye stops this far before the chute, then moves out over the slides.
const STOP = 2.3, LEAN = 1.8;
const box: V = [0, 0, 0], back: V = [0, 0, 0];

function beltEye(trip: Trip, t: number, eye: V, look: V) {
  const { p, hold } = trip, f = FEED[p.l], c = CHUTES[p.l][p.chute], n = feedLengths(p);
  const boom = n.boom - trip.all, over = LOOP.y + RIG.up;
  mean(trip, t - 1.5, t + 1.5, box);
  // Behind the box, on its own way.
  mean(trip, t - RIG.back - 3.2, t - RIG.back + 3.2, back, p.ride - STOP);
  // The eye goes up to clear the booms, and comes down for the scan tunnel only.
  const u = t - RIG.back, turn = -INDUCT_LEN - n.supply, dip = smooth((u - turn + 3.5) / 7) * (1 - smooth((u - turn - 8.5) / 8));
  const high = mix(mix(f.y + LOW, over, smooth((u - boom + 4) / 8)), LOOP.y + LOW, dip);
  eye[0] = back[0]; eye[1] = high; eye[2] = back[2];
  // On the boom the eye is in front of the box, then goes round to its side.
  const on = clamp((t - boom - 1) / 5), round = smooth((t + trip.all) / (n.boom + 2)), a = mix(0.95, Math.PI / 2, round), far = mix(3.7, RIG.back, round);
  if (on < 1) {
    const w = smooth(on);
    eye[0] = mix(most(DOOR, box[0] + far * Math.cos(a), 1.2), eye[0], w);
    eye[2] = mix(box[2] - far * Math.sin(a), eye[2], w);
  }
  // It looks a little ahead of the box, and at the box itself near the chute.
  const ahead = 2.6 * smooth(on) * (1 - smooth((t - p.ride + 4) / 3.5));
  mean(trip, t - 0.7, t + 0.7 + ahead, look);
  const k = smooth((t - p.ride + 1.5) / 5);
  if (hold) { eye[0] += c.out * LEAN * k; eye[1] += 0.4 * k; return; }
  // Line haul: the eye goes over the open slot and follows the belt below.
  const m = smooth((t - p.ride) / 6);
  eye[0] = mix(eye[0], SLOT.x(p.l) + 0.25, m); eye[1] = mix(eye[1], 4.3, m); eye[2] = mix(eye[2], box[2] - c.along * 4.4, m);
}
// Behind a cage in its aisle or its lane, along z.
function laneEye(trip: Trip, t: number, x: number, way: number, eye: V, look: V) {
  mean(trip, t - 1.4, t + 1.4, box);
  mean(trip, t - 0.8, t + 0.8, look);
  eye[0] = x; eye[1] = 2.55; eye[2] = box[2] - way * (RIG.back + 0.9);
}
// The eye stays outside the van, on the line of its bay.
const RAMP = 57.6;
function loadEye(trip: Trip, t: number, eye: V, look: V) {
  mean(trip, t - 1.6, t + 1.6, box);
  const a = mix(1.2, BAY.lean, smooth((box[0] - BAY.apron) / 5)), far = most(RIG.back + 0.9, (box[0] - RAMP) / Math.sin(a), 0.4);
  eye[0] = box[0] - far * Math.sin(a); eye[1] = 2.35; eye[2] = box[2] - far * Math.cos(a);
  mean(trip, t - 0.8, t + 0.8, look);
}
function vanEye(trip: Trip, t: number, eye: V, look: V) {
  const { leave } = trip.hold!, up = smooth((t - leave + 1) / 16);
  loadEye(trip, Math.min(t, leave - 17), eye, look);
  // The eye goes up, so it sees the van drive off behind the others.
  eye[1] += 5.6 * up; eye[0] -= 0.8 * up;
  mean(trip, t - 1.3, t + 1.3, look);
  look[1] = VAN.floor + 0.75;
}
/** Sets the eye and its aim, at metre t of the trip in one scene. */
export function tripEye(trip: Trip, scene: SceneId, t: number, eye: V, look: V) {
  if (scene === 'belt') return beltEye(trip, t, eye, look);
  const { s } = trip.hold!;
  if (scene === 'swap') return laneEye(trip, t, (s.l1 + s.l2) / 2, Math.sign(s.zout - s.z + SIDE), eye, look);
  if (scene === 'lane') return laneEye(trip, t, YARD.out - 0.4, Math.sign(s.zs - s.zout), eye, look);
  return scene === 'load' ? loadEye(trip, t, eye, look) : vanEye(trip, t, eye, look);
}
// A calm eye stands still, and moves on once in this many metres.
const STEP = { belt: 8, swap: 14, lane: 14, load: 14, van: 60 };
/** The metre at which a calm eye stands, and the metre of its aim. */
export function calmAt(scene: Scene, t: number): [number, number] {
  const step = STEP[scene.id], from = scene.from + Math.floor((t - scene.from) / step) * step;
  // One place shows the whole start of the van.
  return scene.id === 'van' ? [scene.to, scene.from + 25] : [from, from + step * 0.4];
}

// --- The pick ---
export const PARCELS: Parcel[] = [];
for (let l = 0; l < LOOPS.length; l++) for (let c = 0; c < CARRIERS; c++) for (let turn = 0; turn < TURNS; turn++) {
  const p = parcel(l, c, turn);
  if (p.chute >= 0) PARCELS.push(p);
}
const mod = (v: number, by: number) => ((v % by) + by) % by;
/** A box that comes out of its trailer in the next metres, with a short trip to a van.
 * not is the loop of the last ride. rnd gives a number from 0 to 1. */
export function goodTrip(run: number, not: number, rnd: () => number): Trip {
  const list: { trip: Trip, cost: number }[] = [];
  for (const p of PARCELS) {
    // A tall carton is easy to see.
    const { kind } = boxOf(p.l, p.c, p.turn);
    if (p.l === not || CHUTES[p.l][p.chute].drop || (kind !== 1 && kind !== 2)) continue;
    const wait = mod(-feedLengths(p).all - life(p, run), PERIOD);
    if (wait > 120) continue;
    const trip = tripOf(p, run + wait);
    // So is a box on top of its pile.
    list.push({ trip, cost: shownOf(trip) + 30 * (1.5 - trip.hold!.slot.y) });
  }
  list.sort((a, b) => a.cost - b.cost);
  return list[Math.floor(rnd() * Math.min(5, list.length))].trip;
}
