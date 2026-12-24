// Load order: view/camera runs first.
import '../view/camera.ts';
import { state } from '../state.ts';
import { clamp, mix, smooth } from '../util.ts';
import { WS, ghAt, NOSE, bonnetY, ARCHES, A, glassY } from '../place.ts';
import { ARCH_K, ARCH_C, PAL, mix3, TUBE, BULB, mistU } from './colour.ts';
import { car } from './car.ts';
import { wip, passenger } from './wipers.ts';
import { odd } from './strange.ts';

// How far up the rake a plane u metres ahead cuts the glass: -1 short of it, 3 past it.
function ghLine(u: number) {
  if (u > WS.cu) return -1;
  if (u < WS.hu) return 3;
  return ghAt(u);
}
// The top brush rides the car: its axis keeps clear of the bonnet, the glass and the roof.
const BR = 0.5, BRC = 0.42;
function brushAxis(u: number) {
  let y = 0.95 - 1.2;
  if (u < NOSE + BRC) y = Math.max(y, bonnetY(clamp(u, WS.cu, NOSE)) + Math.sqrt(Math.max(0, BRC * BRC - Math.max(0, u - NOSE) ** 2)));
  // On the glass the axis stays BRC off its plane.
  const gh = (WS.cu + WS.ry * BRC - u) / WS.ru;
  if (gh > -0.1 && gh < WS.len + 0.15) y = Math.max(y, WS.cy + WS.ry * gh + WS.ru * BRC);
  if (u < WS.hu + 0.45) y = Math.max(y, 0.19 + BRC * Math.min(1, (WS.hu + 0.45 - u) / 0.3));
  return y;
}
// Where the brush cloth presses on the glass: a band of gh, and how hard it presses.
function brushBand(ub: number, yb: number) {
  // The glass line is (u, y) = (cu - ru gh, cy + ry gh); the band is where it comes within BR.
  const a = WS.cu - ub, b = WS.cy - yb;
  const p = WS.ry * b - WS.ru * a, q = a * a + b * b - BR * BR, disc = p * p - q;
  if (disc <= 0) return null;
  const r = Math.sqrt(disc), lo = -p - r, hi = -p + r;
  if (hi < 0 || lo > WS.len) return null;
  const dist = Math.sqrt(Math.max(0, q + BR * BR - p * p));
  return [Math.max(lo, -0.05), Math.min(hi, WS.len + 0.05), clamp((BR - dist) / (BR - BRC + 0.05))];
}
export const brush = { y: 0.95 - 1.2, spin: 0, rate: 0 };
export const wrap = { spin: 0, rate: 0 };
export const blowY = { y: 0.6 };
// Sim inputs, filled each step.
export const U = {
  c1: new Float32Array(4), c2: new Float32Array(4), knife: new Float32Array(4), brush: new Float32Array(4),
  mit: new Float32Array(4), wip: new Float32Array(4), mist: new Float32Array(4),
  top: new Float32Array(4), wrapU: new Float32Array(4), mitS: new Float32Array(4), blow: new Float32Array(4), spray: new Float32Array(4),
  on: new Float32Array(4), onSpot: 0, amb: new Float32Array(3), glint: new Float32Array(2),
};
// The light that falls on the glass from the arches and strips round the car.
// It follows the scene shader's lightAt, gained up: foam gathers light from every side.
function carLight(s: number) {
  const out = [0, 0, 0], a0 = s + 0.5;
  ARCHES.forEach((a, k) => {
    const da = a0 - a, d2 = da * da + 2.4;
    const w = ARCH_K[k] * 0.3 / (0.25 + d2 + 0.6 * d2 * d2);
    const c = ARCH_C[k], top = Math.max(...c), white = [0.9, 0.93, 1];
    for (let i = 0; i < 3; i++) out[i] += mix(top * white[i], c[i], 0.55) * w;
  });
  const z = zoneAt(a0), inside = smooth(A.end + 1, A.end - 1, a0) * smooth(-1, 1, a0);
  return out.map((v, i) => (v + z[i] * 0.04) * 4 * inside + PAL.sod[i] * 0.03 * (1 - inside));
}
// The lens per station: the disc radius in frame heights, then how bright its rim is.
// Foam and brushes sit close, so their discs stay small; the open night opens them wide.
export function bokehAt(s: number) {
  let r = 0.02, rim = 0.4;
  r = mix(r, 0.016, smooth(2.0, 3.5, s) * smooth(11.5, 10.5, s));
  r = mix(r, 0.022, smooth(11.5, 12.5, s));
  r = mix(r, 0.03, smooth(18.0, 20.5, s));
  rim = mix(rim, 0.55, smooth(18.0, 20.5, s));
  return [r, rim];
}
// The wall strips' colour along the tunnel, as the scene shader has it.
function zoneAt(a: number) {
  return mix3(TUBE, BULB, smooth(6.6, 8.2, a) * smooth(11.9, 10.9, a) + smooth(15.9, 16.8, a)).map(x => x * 0.55);
}
// The glass motion: runs fall at rest; the blower turns them up the glass.
export const motion = { flow: 0, m: [0, -1], wind: 0, sheetT: 0, shift: 0 };
// Where the eye focuses: 0 through dry glass on the tunnel, 1 on wet glass.
export const focus = { k: 0 };
export let air = 0;

export function stages(dt: number) {
  const s = car.s, ps = state.lastS;
  // Swept glass lines for the curtains: last step to this step.
  const sweep = (a: number, out: Float32Array, i: number) => { out[i] = ghLine(a - ps); out[i + 1] = ghLine(a - s); };
  sweep(A.soak + 0.22, U.c1, 0);
  sweep(A.foam + 0.22, U.c1, 2);
  sweep(A.rinse + 0.2, U.c2, 0);
  sweep(A.spot + 0.22, U.c2, 2);
  // Each station runs while a car is within reach of it.
  const live = car.mode === 'rolling' || car.mode === 'held' ? 1 : 0;
  const station = (a: number) => live * smooth(6.5, 4.0, a - s) * smooth(-2.6, -1.2, a - s);
  // The top brush spins up as the car nears it.
  const ub = A.top - s;
  const want = brushAxis(ub);
  brush.y += (want - brush.y) * (1 - Math.exp(-dt / 0.12));
  brush.rate += (9 * station(A.top) - brush.rate) * (1 - Math.exp(-dt / 0.8));
  wrap.rate += (8 * station(A.wrap) - wrap.rate) * (1 - Math.exp(-dt / 0.8));
  brush.spin += dt * brush.rate;
  wrap.spin += dt * wrap.rate;
  U.top.set([ub, brush.y, brush.spin, ub > -1.2 ? 1 : 0]);
  const band = ub < 1.6 && ub > -0.6 ? brushBand(ub, brush.y) : null;
  if (band) U.brush.set([band[0], band[1], band[2], 0.5]); else U.brush.set([0, 0, 0, 0]);
  // The wrap brushes open as the bumper reaches them.
  const open = smooth(A.wrap - NOSE - 0.5, A.wrap - NOSE + 0.35, s);
  const wx = mix(0.32, 0.9 + 0.45, open);
  U.wrapU.set([-wx, wx, wrap.spin, A.wrap - s > -1.5 ? 1 : 0]);
  // The mitter curtain swings fore and aft over the car, only while it runs.
  const mk = station(A.mitt);
  const um = A.mitt + 0.28 * Math.sin(state.time * 2.6) * mk - s;
  const sway = 0.03 * Math.sin(state.time * 1.7) * mk;
  U.mitS.set([um, sway, um > -0.5 ? 1 : 0, 0]);
  if (um > WS.hu && um < WS.cu + 0.45) {
    const v0 = ghLine(Math.min(um + 0.42, WS.cu)), v1 = ghLine(Math.max(um, WS.hu));
    U.mit.set([Math.min(v0, v1), Math.max(v0, v1), 1, sway]);
  } else U.mit.set([0, 0, 0, 0]);
  // The blower nozzle rides the car's top too, a hand above it.
  const un = A.blow - s;
  const ny = Math.max(1.75 - 1.2, Math.min(brushAxisLow(un), 2.4));
  blowY.y += (ny - blowY.y) * (1 - Math.exp(-dt / 0.15));
  U.blow.set([un, blowY.y, un > -0.6 ? 1 : 0, 0]);
  // The air line on the glass, and how hard it blows.
  const kv0 = ghLine(A.blow - ps + 0.05), kv1 = ghLine(A.blow - s + 0.05);
  air = live ? smooth(3.0, 1.0, A.blow - s) * smooth(-1.6, -0.2, A.blow - s) : 0;
  air *= odd.air;
  U.knife.set([kv0, kv1, kv1 > -0.1 && kv1 < WS.len + 0.1 ? air : 0, 0]);
  // The air pushes the beads up the rake as it goes.
  motion.shift += dt * air * 0.22;
  // Water on the glass pulls the eye's focus onto it, over about a second and a half.
  // The rinse leaves only beads, so the eye looks out again from there.
  const wetNow = car.s > A.soak - 0.9 && car.s < A.rinse + 0.4 ? 1 : 0;
  focus.k = dt > 0 ? focus.k + (wetNow - focus.k) * (1 - Math.exp(-dt / 1.5)) : wetNow;
  U.on.set([station(A.soak), station(A.foam), station(A.rinse), station(A.wax)]);
  U.onSpot = station(A.spot);
  // Spray hangs in the air round each working arch; it glows in the lamps.
  [station(A.soak), station(A.foam) * 0.4, mk * 0.3, station(A.wrap) * 0.5, station(A.top) * 0.6, station(A.rinse), station(A.wax), station(A.spot) * 0.8, air * 0.7].forEach((v, k) => { mistU[k] = 0.0025 + 0.022 * v; });
  // The low beams light the lot and the desert; in the tunnel the driver turns them off.
  state.head = clamp(smooth(0.6, -0.4, s) + smooth(A.end - 1.2, A.end + 0.6, s));
  // The floods' light on the car, for the foam.
  U.amb.set(carLight(s).map(x => x * odd.light));
  // Glints point at the nearest arch's light: ahead and up, overhead, then behind.
  let nearA = A.foam, best = 1e9;
  for (const a of ARCHES) if (Math.abs(a - s - 0.5) < best) { best = Math.abs(a - s - 0.5); nearA = a; }
  const ang = Math.atan2(1.75, nearA - s - 0.6);
  U.glint.set([0.25 * Math.sin(s * 1.7), -Math.cos(ang) * 0.9]);
  // Spray reaching the glass, and in the air before it.
  const near = (a: number, r0: number, r1: number) => smooth(r0, r1, a - s) * smooth(-0.8, 0.2, a - s);
  const run = live;
  U.mist.set([near(A.soak, 3.5, 1.2) * run * 0.7, near(A.rinse, 2.6, 0.9) * run, near(A.wax, 2.6, 0.9) * run, (band ? 1 : 0) * 0.6]);
  U.spray.set([run * Math.max(near(A.soak, 3.2, 1.0), near(A.spot, 3.0, 1.0)) * 0.6, run * near(A.rinse, 3.2, 1.0), run * near(A.wax, 3.0, 1.0), run * air * 0.8]);
  // The runs on the glass: down at rest, up the glass under the air.
  motion.wind = mix(0.5, 26, air);
  const upK = smooth(0.15, 0.55, air);
  motion.m = [0.04 + 0.04 * upK, -1 + 2 * upK];
  const ml = Math.hypot(...motion.m);
  motion.m = [motion.m[0] / ml, motion.m[1] / ml];
  motion.flow += dt * (0.3 + 1.6 * air);
  motion.sheetT += dt * 1.6;
  U.wip.set([wip.prev, wip.a, passenger(wip.prev), passenger(wip.a)]);
  // What the cabin hears: a station is over the car from its nose to its boot.
  const over = (a: number) => smooth(2.6, 0.9, a - s) * smooth(-2.1, -1.3, a - s);
  const soakAhead = A.soak + 0.22 - s;
  const otherWater = Math.max(over(A.rinse + 0.2), over(A.spot + 0.22) * 0.55, over(A.wax) * 0.3);
  const soak = over(A.soak + 0.22);
  AU.water = live * Math.max(soak * (0.16 + 0.84 * smooth(WS.cu, WS.cu - 0.05, soakAhead)), otherWater);
  AU.roof = live * Math.max(soak * smooth(WS.hu + 0.09, WS.hu - 0.04, soakAhead), otherWater);
  AU.foam = live * over(A.foam + 0.22);
  AU.top = (brush.rate / 9) * smooth(3.4, 1.8, ub) * smooth(-2.3, -1.5, ub);
  AU.wrap = (wrap.rate / 8) * smooth(4.0, 2.4, A.wrap - s) * smooth(-2.6, -1.6, A.wrap - s);
  AU.mitt = mk * over(A.mitt);
  AU.air = air;
  // A curtain that reaches the bottom of the glass splashes it.
  for (const [arr, i, kind] of [[U.c1, 0, 'soak'], [U.c1, 2, 'foam'], [U.c2, 0, 'rinse'], [U.c2, 2, 'spot']] satisfies [Float32Array, number, string][]) {
    if (arr[i] < 0 && arr[i + 1] >= 0) AU.events.push(kind);
  }
}
// Sound cues from the run, read by the sound step.
export const AU = { water: 0, roof: 0, foam: 0, top: 0, wrap: 0, mitt: 0, air: 0, events: [] as string[] };
// The blower's nozzle: a hand above the car's top.
function brushAxisLow(u: number) {
  let y = 0.3;
  if (u < NOSE + 0.2) y = Math.max(y, bonnetY(clamp(u, WS.cu, NOSE)) + 0.2);
  if (u < WS.cu + 0.15 && u > WS.hu - 0.25) y = Math.max(y, glassY(clamp(u, WS.hu, WS.cu)) + 0.24);
  if (u < WS.hu + 0.2) y = Math.max(y, 0.19 + 0.25);
  return y;
}
