// Load order: view/frame runs first.
import '../view/frame.ts';
import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { canvas, qs } from '../setup.ts';
import { ROUTE } from '../route/load.ts';
import { LAMP_GAP, NG, NL, TILE, jOf, out, outCam, outRT, seg } from '../world/base.ts';
import { OUTU } from '../world/land.ts';
import { tiles } from '../world/tiles.ts';
import { sky } from '../sky/haze.ts';
import { glints } from '../world/glints.ts';
import type { Glint } from '../world/glints.ts';
import { bakeTiles } from '../world/bake.ts';
import { placers } from '../props/kit.ts';
import { LAMPS, lampAttrs, lampK, lampX, parapet } from '../line/train.ts';
import { CAN, HALF_HALT, HALT_W, PL, apron, benches, clocks, fence, haltParts, house, openParts, platform, slabHalf } from '../station/platform.ts';
import { bed } from '../line/bed.ts';
import { TUNS, mounds, portals, tube, tunNear } from '../line/tunnels.ts';
import { LINE, brSpans, bridges, curveAt, ovGeo, ovSpans, overs, pierXs } from '../line/bridges.ts';
import { LIVERIES, oppMesh } from '../trains/sides.ts';
import { hall, yard } from '../station/hall.ts';
import { shed } from '../station/shed.ts';
import { rollStand, under } from '../station/under.ts';
import { CROWD, people } from '../station/people.ts';
import { drawSign } from '../station/signs.ts';
import { W, WIN, camera, scene } from '../cabin/window.ts';
import { STN, drawPid } from '../cabin/pid.ts';
import { bokRT, bokScene, d4Scene, d8Scene, ds4RT, ds8RT } from '../cabin/bokeh.ts';
import { ROOMU, bakedSun, room, roomCam, roomLamps } from '../cabin/room.ts';
import { SIM, wetPass } from '../cabin/wetsim.ts';
import { REACH, eye, eyeT, frame, nearK, pitch0, reachX } from '../view/frame.ts';

// Three numbers: a direction or a colour.
export type Vec3 = [number, number, number];
// A start and an end in route metres.
export type Span = [number, number];
// One weather: the shares of rain, wet, fog, mist and cloud.
export interface Mode {
  air: number;
  wet: number;
  fog: number;
  mist: number;
  cloud: number;
}
// One hour of the day.
export interface Hour {
  // The daylight share, 0 to 1.
  day: number;
  // The direction to the sun.
  sun: Vec3;
  // The colour of the sun.
  tint: Vec3;
  // The colour of the horizon.
  low: Vec3;
  // The strength of the horizon band.
  dusk: number;
  // How still the lakes are.
  calm: number;
  // The lake mist that the hour brings.
  mist?: number;
}
// The next stop for the route strip.
export interface NextStop {
  // The station name.
  name: string;
  // Metres to the stop.
  d: number;
  // Seconds to the stop.
  t: number;
}
// The look of the line for the route strip.
export interface LineInfo {
  lake: Span[];
  tun: Span[];
  bridge: Span[];
}

/* ---------- motion ---------- */
// The ride starts at speed in the first tunnel out of Zurich HB (Tom, 2026-11-29).
// The tunnel ends 200 m before Zurich Enge.
// QA can start elsewhere with ?x=; there the train starts standing.
// ?from= starts the ride at a route kilometre, at speed (the Dev row Start at sets it).
const START = ROUTE.ride.start;
const FROM = qs.has('from') && Number.isFinite(+qs.get('from')!) ? +qs.get('from')! * 1000 : null;
export let time = 0, camX = qs.has('x') ? +qs.get('x')! : FROM ?? START, speed = qs.has('x') ? 0 : 27, target = 27;
// The span start each bridge's piers stand under, and a matrix to place them.
const pierAt = [NaN, NaN], pierM = new THREE.Matrix4();
// Each weather sets the rain in the air, the water on the pane and the pane fog.
// air above 1 only thickens the streaks; the sky and haze cap at 1.
// mist lies on the lakes outside; cloud hangs low on the slopes.
const MODES: Record<string, Mode> = {
  clear: { air: 0, wet: 0, fog: 0, mist: 0, cloud: 0 },
  drizzle: { air: 0.35, wet: 0.45, fog: 0.1, mist: 0.15, cloud: 0.45 },
  rain: { air: 1, wet: 1, fog: 0, mist: 0.1, cloud: 0.65 },
  downpour: { air: 1.8, wet: 1.2, fog: 0.15, mist: 0.2, cloud: 0.85 },
  // The pane fogs less than it did, so the mist outside reads.
  mist: { air: 0.1, wet: 0.25, fog: 0.15, mist: 1, cloud: 0.4 },
  fog: { air: 0.45, wet: 0.45, fog: 0.35, mist: 1.6, cloud: 1 },
};
let wetMul = 1;
let mode = MODES.rain, mk = 0, air = 1, rainT = 0, dayT = 0, dayV = 0, mistV = 0, cloudV = 0;
// Five hours (Tom, 2026-11-10). day is the daylight share; sun is the direction to the sun.
// tint colours the sun; low colours the horizon, and dusk sets how strong that band is.
// calm stills the lakes: the wind drops at dawn and dusk, so they mirror the shore.
// mist is the lake mist the hour brings in any weather: a thin veil at dawn.
const HOURS: Record<string, Hour> = {
  morning: { day: 0.9, sun: [0.62, 0.17, -0.77], tint: [1.0, 0.82, 0.64], low: [0.98, 0.8, 0.7], dusk: 0.4, calm: 0.75, mist: 0.3 },
  noon: { day: 1, sun: [-0.22, 0.86, -0.46], tint: [1.0, 0.98, 0.95], low: [0.9, 0.88, 0.85], dusk: 0, calm: 0.1 },
  afternoon: { day: 1, sun: [-0.6, 0.36, -0.72], tint: [1.0, 0.95, 0.86], low: [1.0, 0.85, 0.7], dusk: 0.1, calm: 0 },
  evening: { day: 0.82, sun: [-0.76, 0.08, -0.65], tint: [1.0, 0.62, 0.3], low: [1.0, 0.6, 0.28], dusk: 0.85, calm: 0.8 },
  night: { day: 0, sun: [-0.76, 0.07, -0.65], tint: [1.0, 0.58, 0.3], low: [0.4, 0.3, 0.3], dusk: 0, calm: 0.55 },
};
const hourOf = (v: string) => HOURS[v === 'day' ? 'afternoon' : v] || HOURS.night;
let hourT = hourOf('night');
const sunT = new THREE.Vector3(), tintT = new THREE.Vector3(), lowT = new THREE.Vector3();
function aimHour(h: Hour) { hourT = h; dayT = h.day; sunT.set(...h.sun).normalize(); tintT.set(...h.tint); lowT.set(...h.low); }
const hashN = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
let drag = false;
// Each wheelset kicks the carriage as it crosses a rail joint.
// The pairs sit 2.6 m apart; the far bogie kicks softer.
const JOINT = 25, KICK = [[0, 1], [2.6, 1], [16, 0.45], [18.6, 0.45]];
// The oncoming train: front x, length, speed; it comes every one to two and a half minutes.
// QA can call the first one sooner with ?opp=seconds.
// QA can slow the oncoming train with ?oppv= to see its detail.
// QA: ?still holds our train; ?oppat=<m> parks the oncoming train that far ahead.
const STILL = qs.has('still'), OPPAT = qs.has('oppat') ? +qs.get('oppat')! : null;
const opp = { on: false, x: 0, len: 210, v: qs.has('oppv') ? +qs.get('oppv')! : 31, next: qs.has('opp') ? +qs.get('opp')! : 25 + Math.random() * 40 };
function oncoming(dt: number) {
  if (OPPAT !== null) { opp.on = true; opp.x = camX + OPPAT; opp.v = 0; OUTU.uOpp.value.set(opp.x, opp.len, 1, speed / 40); return; }
  if (!opp.on && time > opp.next && speed > 4) { opp.on = true; opp.x = camX + 1600; opp.len = Math.random() < 0.5 ? 150 : 210; }
  if (opp.on) {
    opp.x -= opp.v * dt;
    if (opp.x + opp.len < camX - 300) { opp.on = false; opp.next = time + 60 + Math.random() * 90; }
  }
  OUTU.uOpp.value.set(opp.x, opp.len, opp.on ? 1 : 0, (speed + opp.v) / 40);
}
function jolt() {
  if (speed < 0.5) return 0;
  let y = 0;
  for (const [b, w] of KICK) {
    const t = ((((camX - b) % JOINT) + JOINT) % JOINT) / speed;
    y += w * Math.exp(-t / 0.09) * Math.sin(t * 55);
  }
  y *= Math.min(1, speed / 25);
  // The oncoming train's bow wave knocks the carriage as it passes.
  if (opp.on) { const d = opp.x - camX; y += Math.exp(-d * d / 60) * Math.sin(time * 40) * 0.8 + (d > -opp.len && d < 0 ? Math.sin(time * 23) * 0.25 : 0); }
  return y;
}
const proj = new THREE.Vector3();
const MAJOR = new Set(ROUTE.ride.major);
// Rural halts: the small stations on the upper lake, the Linth plain and the Walensee.
const HALT = new Set(ROUTE.ride.halts);
const CITIES = ROUTE.ride.cities ?? [];
// The terminus at route metre 0 and the far end.
const HB = ROUTE.ride.terminus, END = ROUTE.ride.end;
// Stations under a train shed (ride.json): the town platform without its canopy.
const SHEDS = new Set(ROUTE.ride.sheds ?? []);
// Underground stations (ride.json): the platform stands in a lit concrete hall.
const UNDER = new Set(ROUTE.ride.underground ?? []);
// The station last nearest: a new underground visit rolls its standing train.
let lastSn = '';
// Under a shed the eye lifts to the vault, easing in and out over some 1.5 s.
const SHED_LIFT = 0.15;
let lift = 0, liftT = 0;
// Stop chances by station kind (ride.json); absent, a town often, a village less, a halt least.
const STOP = ROUTE.ride.stops ?? { major: 0.4, halt: 0.12, other: 0.2 };
// dt eases the roll and the swing; 0 snaps them, for a jump or the first frame.
function place(dt = 0) {
  // The carriage bumps on each joint and rolls a little on the curve.
  // Leaned back, the seat damps the ride; by the glass the bumps come through.
  const near = nearK(eye.z), bk = 0.4 + 0.75 * near;
  const k = Math.min(1, speed / 25) * bk, j = jolt() * bk;
  // The head aims partly back at the window as it leans; by the glass it turns further.
  const yaw = Math.atan2(eye.x, eye.z) * (0.55 + 0.35 * near);
  W.uYaw.value = yaw;
  // The cabin rides the same jolts and a slow sway, so the window bobs with the outside.
  // On a curve the carriage rolls on the cant; the far land tilts in the window, the track does not.
  // The roll is about the line, so for a camera looking out sideways it is a pitch.
  const cv = curveAt(camX);
  // Real cant tops out near 150 mm, some 0.1 rad; a little less reads better in a window.
  // A soft limit and a 2 s ease taper the roll in and out of each curve.
  const cantT = 0.06 * Math.tanh(cv * 1000), swingT = 0.06 * Math.tanh(cv * 25 / 0.06);
  // The view swings back on a curve toward the window side, forward on one away from it.
  const ease = dt > 0 ? 1 - Math.exp(-dt / 2) : 1;
  state.cant += (cantT - state.cant) * ease;
  state.swingV += (swingT - state.swingV) * ease;
  const swing = state.swingV;
  // The pull the cant leaves over sways the head: off the glass toward the window side's curve, onto it on the other.
  state.sway += (THREE.MathUtils.clamp((speed * speed * cv - 9.81 * state.cant) * 0.006, -0.03, 0.03) - state.sway) * 0.04;
  bed.rotation.x = -state.cant;
  if (oppMesh) oppMesh.rotation.x = -state.cant;
  W.uEye.value.copy(eye);
  W.uEye.value.z += state.sway;
  W.uEye.value.y += j * 0.004 + Math.sin(time * 1.3) * 0.0012 * k;
  W.uEye.value.x += Math.sin(time * 0.71 + 1.0) * 0.0015 * k + nod;
  // A hand tips the hopper in about 0.8 s; reduced motion sets it at once.
  hop = reduced() ? hopT : hop + Math.sign(hopT - hop) * Math.min(Math.abs(hopT - hop), dt / 0.8);
  W.uHop.value = hop * hop * (3 - 2 * hop);
  // The wall sits 1 m out; the jolt and the roll move only the world outside.
  outCam.position.set(camX + eye.x + nod, eye.y + j * 0.006, eye.z - 1 + state.sway);
  // Under the Churfirsten the eye lifts to the summits.
  const sg = seg(camX);
  lift += (liftT - lift) * (dt > 0 ? 1 - Math.exp(-dt / 1.5) : 1);
  outCam.rotation.set(pitch0 + 0.03 * sg.l + 0.12 * sg.w + j * 0.0016 - state.cant + lift, yaw + swing + Math.sin(time * 0.31) * 0.002 * k, Math.sin(time * 0.9) * 0.0022 * k, 'YXZ');
  parapet.position.x = camX;
  bed.position.x = camX;
  // The nearest station within a kilometre gets the platform.
  let sx = 0, sd = Infinity, sn = '';
  for (const [n, sv] of STN) {
    const x = camX + ((((sv - camX + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2;
    if (Math.abs(x - camX) < sd) { sd = Math.abs(x - camX); sx = x; sn = n; }
  }
  platform.visible = sd < 1000;
  platform.position.x = sx;
  // The track field follows Zurich HB nearest the eye (route metre 0, wrapped).
  const xHB = camX + ((((0 - camX + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2;
  yard.position.x = xHB;
  yard.visible = camX - xHB > -1200 && camX - xHB < 3500;
  OUTU.uYard.value = xHB;
  // Four kinds: the HB hall, a town station, a village platform, a rural halt.
  const hb = sn === HB, town = !hb && MAJOR.has(sn), halt = HALT.has(sn), half = halt ? HALF_HALT : PL / 2;
  // Outside the hall the platform stands beyond the second track: its edge is 1.65 m past that track's middle.
  const pz = hb ? 0 : -5.95;
  platform.position.z = pz;
  OUTU.uPz.value = pz;
  const sh = SHEDS.has(sn), ug = UNDER.has(sn);
  liftT = sh && Math.abs(camX - sx) < 110 ? SHED_LIFT : 0;
  // The trains in view take the livery of the country the line runs through here.
  if (LIVERIES.length) { const m = ((camX % TILE) + TILE) % TILE; let v = LIVERIES[0][1]; for (const [at, k] of LIVERIES) if (m >= at) v = k; (OUTU as Record<string, THREE.IUniform>).uLivery.value = v; }
  hall.visible = hb;
  shed.visible = sh;
  under.visible = ug;
  if (ug && sn !== lastSn) rollStand();
  lastSn = sn;
  house.visible = town && !sh && !ug;
  // Under ground the hall replaces the canopy, its columns and the masts.
  for (const m of openParts) m.visible = !hb && !halt && !sh && (!ug || m === benches);
  for (const m of haltParts) m.visible = halt;
  // People wait on open platforms: a town is busy, a village less, a halt least.
  people.visible = !hb && !sh && !ug;
  CROWD.value.set(town ? 0.85 : halt ? 0.35 : 0.5, halt ? 1 : 0);
  apron.visible = !hb && !ug;
  clocks[0].visible = !hb && !halt && !sh && !ug;
  clocks[1].visible = halt;
  slabHalf(half, halt);
  // A fence closes the back of a village platform and of a halt; a town has its station house there.
  fence.visible = !hb && !town;
  fence.position.z = halt ? 10.9 - 1.3 - 9.8 * HALT_W + 0.15 : 0;
  OUTU.uHall.value = hb || sh ? 1 : 0;
  OUTU.uUnder.value = ug && platform.visible ? 1 : 0;
  OUTU.uIsl.value = 0;
  // A halt has no canopy: a negative length keeps canopyAt at zero.
  OUTU.uPlat.value.set(halt ? -10 : CAN, half, halt ? 36 : 24, halt ? -4 / 36 : 0.5);
  OUTU.uStn.value.set(sx, platform.visible ? half + 2 : 0);
  // The clock shows the real time; its seconds hand goes round in 58.5 s, then waits for the minute.
  { const d = new Date(), sec = d.getSeconds() + d.getMilliseconds() / 1000;
    OUTU.uClock.value.set((d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, d.getMinutes() * Math.PI / 30, Math.min(sec / 58.5, 1) * 2 * Math.PI); }
  // Inside the platform's reach, its light comes in through the window.
  // A passing train's saloon lights reach in while it is alongside; they waver as its windows go by.
  { const d = opp.x - camX, k = opp.on ? THREE.MathUtils.smoothstep(-d, 0, 8) * THREE.MathUtils.smoothstep(d + opp.len, 0, 8) : 0;
    W.uOppL.value = k * (1 - 0.8 * dayV) * (0.8 + 0.2 * Math.sin(time * 23)); }
  // An underground hall is lit at any hour.
  W.uStnK.value = (ug ? 1 : 1 - dayV) * (hb ? 1 : halt ? 0.25 : 0.55) * THREE.MathUtils.smoothstep(half + 30 - Math.abs(camX - sx), 0, 60) * (platform.visible ? 1 : 0);
  if (platform.visible) drawSign(sn);
  sky.position.copy(outCam.position);
  outCam.updateMatrixWorld();
  OUTU.uCamX.value = camX;
  // The nearest city along the line lights the night sky.
  {
    const cx = ((camX % TILE) + TILE) % TILE;
    let best = 1e9;
    OUTU.uCity.value.set(0, 0, 0, 0);
    for (const c of CITIES) {
      const d = Math.max(c.from - cx, cx - c.to, 0);
      if (d < best) { best = d; OUTU.uCity.value.set(c.from - cx, c.to - cx, 0, c.glow); }
    }
  }
  // Lamps sit every 28 m; the window sees the few round the camera.
  // One lamp in twenty is dead and one in twenty-five flickers.
  const base = Math.floor(camX / LAMP_GAP) * LAMP_GAP;
  for (let i = 0; i < LAMPS; i++) {
    lampX[i] = base + (i - 4) * LAMP_GAP;
    const n = Math.round(lampX[i] / LAMP_GAP), h = hashN(n);
    // Every other mast carries a lamp; near a station every mast does. -1 means no lamp.
    const sx0 = ((lampX[i] % TILE) + TILE) % TILE;
    const nearStn = STN.some(([, sv]) => Math.abs(sv - sx0) < 450);
    const fitted = n % 2 === 0 || nearStn;
    lampK[i] = !fitted ? -1 : h < 0.05 ? 0 : h < 0.09 ? (Math.sin(time * 37 + n) > -0.3 ? 1 : 0.15) * (Math.sin(time * 5.3 + n * 3) > -0.8 ? 1 : 0.2) : 1;
  }
  // No mast stands inside a tunnel.
  for (let i = 0; i < LAMPS; i++) {
    const t = tunNear(lampX[i]);
    if (t && lampX[i] > t[0] - 2 && lampX[i] < t[1] + 2) lampK[i] = -2;
  }
  for (const a of lampAttrs) a.needsUpdate = true;
  // The near tunnel: its mouths, the tube round the window and the two portal faces.
  {
    const t = tunNear(camX);
    if (t) OUTU.uTun.value.set(t[0], t[1]); else OUTU.uTun.value.set(-1e9, -1e9);
    tube.visible = !!t;
    tube.position.x = Math.round(camX);
    portals.forEach((m, i) => { m.visible = !!t; if (t) m.position.x = i ? t[1] + 0.05 : t[0] - 0.05; });
    if (t) mounds.fit(t[1] - t[0]);
    mounds.forEach((m, i) => { m.visible = !!t; if (t) { m.position.x = i ? t[1] : t[0]; m.scale.x = i ? 1 : -1; } });
    state.tunT = t ? THREE.MathUtils.smoothstep(Math.min(camX - t[0], t[1] - camX), 0, 20) : 0;
  }
  // The two nearest rail bridges: their spans for the shaders, a dig, abutments, a deck edge and a railing.
  {
    const sp = brSpans(camX);
    const [p = [-1e9, -1e9, 0, 1e9], q = [-1e9, -1e9, 0, 1e9]] = sp;
    OUTU.uBr.value.set(p[0], p[1], q[0], q[1]);
    OUTU.uBrK.value.set(p[2], q[2]);
    [p, q].forEach((b, i) => {
      const B = bridges[i];
      B.g.visible = b[3] < 500;
      // Piers move only when the span they stand under changes.
      if (B.piers) {
        B.piers.visible = B.g.visible;
        if (B.g.visible && pierAt[i] !== b[0]) {
          pierAt[i] = b[0];
          const xs = pierXs(b[1] - b[0]);
          xs.forEach((px, k) => B.piers!.setMatrixAt(k, pierM.makeTranslation(b[0] + px, 0, 0)));
          B.piers.count = xs.length;
          B.piers.instanceMatrix.needsUpdate = true;
        }
      }
      if (!B.g.visible) return;
      B.g.position.x = b[0];
      B.g.scale.x = b[1] - b[0];
      B.U.uSpan.value.set(b[0], b[1] - b[0], b[2]);
      B.deck.rotation.x = -state.cant;
    });
    state.brK = THREE.MathUtils.smoothstep(Math.min(camX - p[0], p[1] - camX), -2, 2);
  }
  // The two nearest roads over the line: a deck built for each one's width.
  {
    const sp = ovSpans(camX);
    sp.slice(0, 2).forEach((o, i) => {
      const m = overs[i];
      m.visible = !!o && o[4] < 600;
      if (!m.visible) return;
      // Past 1.1 rad a skew deck would run on for tens of metres along the line.
      const sk = THREE.MathUtils.clamp(o[2], -1.1, 1.1), key = o[1] + ':' + sk;
      if (m.userData.w !== key) { m.geometry.dispose(); m.geometry = ovGeo(o[1], sk); m.userData.w = key; }
      m.position.x = o[0];
    });
    const [a = [-1e9, 0], b = [-1e9, 0]] = sp;
    OUTU.uOv.value.set(a[0], a[1] / 2, b[0], b[1] / 2);
    state.ovK = a[0] > -1e8 ? THREE.MathUtils.smoothstep(a[1] / 2 + 1.5 - Math.abs(camX - a[0]), 0, 3) : 0;
  }
  const night = 1 - dayV;
  for (let i = 0; i < NL; i++) OUTU.uLP.value[i].set(lampX[i + 1], 0.1, -2.7, Math.max(0, lampK[i + 1]) * night);
  // The sixteen nearest towns light the haze, the ground and the water.
  glints.map((g): [number, number, Glint] => {
    const x = camX + ((((g.x - camX + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2;
    return [Math.abs(x - camX), x, g];
  }).sort((a, b) => a[0] - b[0]).slice(0, NG).forEach(([, x, g], i) => {
    OUTU.uGP.value[i].set(x, -20, g.z, g.k);
    OUTU.uGC.value[i].set(...g.col, 0);
  });
  // The three lamps nearest the window light the frame and the fog.
  const hits: Vec3[] = [];
  // Each lamp's image goes into wall coordinates, as the shader's p.
  // By day the same posts throw shadow bands across the sunlit frame.
  const posts: number[] = [];
  const [tx, ty] = W.uTan.value.toArray(), cy = Math.cos(yaw), sy0 = Math.sin(yaw);
  for (let i = 0; i < LAMPS; i++) {
    proj.set(lampX[i], 0.1, -2.67).project(outCam);
    if (proj.z > 1) continue;
    const dx = proj.x * tx, dy = proj.y * ty;
    const rx = cy * dx - sy0, rz = -sy0 * dx - cy;
    const t = eye.z / Math.max(-rz, 0.05);
    const sx = (eye.x + rx * t) / (2 * ty), sy = (eye.y + dy * t) / (2 * ty);
    const k = Math.exp(-Math.max(0, Math.abs(sx) - W.uHalf.value.x) * 3) * (Math.abs(sx) < 2.5 ? 1 : 0);
    hits.push([sx, sy, k * Math.max(0, lampK[i]) * night]);
    posts.push(sx);
  }
  hits.sort((a, b) => b[2] - a[2]);
  for (let i = 0; i < 3; i++) W.uLamp.value[i].set(...(hits[i] || [0, 0, 0]));
  posts.sort((a, b) => Math.abs(a) - Math.abs(b));
  // Sun shadows need sun: rain and night take them away.
  // Fog on the pane scatters the sun too, so no sharp patches under fog.
  let sunK = dayV * (1 - Math.min(1, OUTU.uRain.value) * 0.85) * (1 - Math.min(1, W.uFog.value * 1.1));
  // A station canopy or the HB hall roof shades the window.
  if (platform.visible) { const dx = Math.abs(camX - platform.position.x); if (OUTU.uHall.value > 0.5 && dx < 200) sunK = 0; }
  // A tunnel takes the sun away.
  sunK *= 1 - state.tunT;
  // A road deck overhead takes the sun away for a moment.
  sunK *= 1 - state.ovK;
  for (let i = 0; i < 3; i++) W.uPost.value[i].set(posts[i] ?? 9, 0, sunK);
  drawPid(((camX % TILE) + TILE) % TILE);
  OUTU.uDay.value = dayV;
  // In a tunnel the cabin turns to its night look: lamps on, the glass a mirror.
  W.uDay.value = dayV * (1 - state.tunT);
  OUTU.uSmear.value = speed / 40;
  OUTU.uSpeed.value = speed;
  W.uSpeed.value = speed;
}
// The train brakes in to a stop, waits, then pulls away.
// The stop point puts the middle name sign in the window.
const A_DN = 0.9, DWELL = 18;
// The pull: full to 13 m/s, then it falls as the motors run out of power, as on a real unit.
// It also builds over about a second, so the start has no jerk.
const A0 = 1.25, V1 = 13;
let nod = 0, nodV = 0, pull = 0;
// The hopper's opening and where it is going: 0 shut, 1 open.
let hop = 0, hopT = 0;
export let stopX = qs.has('x') ? null : -1, dwell = qs.has('x') ? 0 : 8, arrive = () => {};
// Each lap draws its own stops: Zurich HB and Murg always, a town often, a village less, a halt least.
const runSeed = Math.random() * 1000;
const stopsHere = (lap: number, i: number) => {
  const n = STN[i][0];
  if (n === HB || n === END) return true;
  return hashN(runSeed + lap * 37.7 + i * 9.13) < (MAJOR.has(n) ? STOP.major : HALT.has(n) ? STOP.halt : STOP.other);
};
// Express runs through every station.
export let express = false;
function nextStop(x: number): number {
  if (express) return x + 1e9;
  for (let lap = Math.floor(x / TILE); ; lap++) for (let i = 0; i < STN.length; i++) {
    const X = lap * TILE + STN[i][1] - 1;
    if (X > x + 2 && stopsHere(lap, i)) return X;
  }
}
// The fastest the train may run at x, with its next stop at sx.
function limitAt(x: number, sx: number) {
  let cap = target;
  // Out of Zurich HB: a crawl through the hall and the points, then a moderate run down the throat.
  const out = ((x % TILE) + TILE) % TILE;
  // Shorter than the real throat, so the ride gets going: 300 m at 40 km/h, then 800 m at 70.
  if (out < 300) cap = Math.min(cap, 11); else if (out < 1100) cap = Math.min(cap, 19);
  const d = sx - x;
  // Into Zurich HB, a terminus: the last 250 m at a crawl.
  const m = (((sx + 1) % TILE) + TILE) % TILE;
  if (m < 2 || m > TILE - 2) cap = Math.min(cap, d > 250 ? Math.sqrt(144 + 2 * A_DN * (d - 250)) : 12);
  // The braking curve: the fastest speed that still stops on the mark.
  return Math.min(cap, Math.sqrt(2 * A_DN * Math.max(d, 0)));
}
// One step of the speed model: v is the speed, p the pull so far.
function stepSpeed(v: number, p: number, cap: number, dt: number): [number, number] {
  if (cap > v) {
    p += (A0 * Math.min(1, V1 / Math.max(v, 1)) - p) * (1 - Math.exp(-dt / 0.8));
    return [Math.min(cap, v + p * dt), p];
  }
  return [Math.max(cap, v - 2 * A_DN * dt), 0];
}
// Seconds until the train stands at its next stop, by running the model ahead.
function eta() {
  if (dwell > 0 || stopX === null || stopX - camX > 2500) return Infinity;
  let x = camX, v = speed, p = pull;
  for (let t = 0; t < 120; t += 0.1) {
    [v, p] = stepSpeed(v, p, limitAt(x, stopX), 0.1);
    x += v * 0.1;
    if (stopX - x <= 0.3) return t;
  }
  return Infinity;
}
// Cues for the life outside: crows that lift off ahead of the train, and a plane now and then.
let crowAt = 25, crowN = 0, planeAt = 30;
function life() {
  // Crows: by day, at speed, on dry ground clear of any station; they rise as the train draws near.
  if (time > crowAt && dayV > 0.6 && speed > 9) {
    crowAt = time + 40 + Math.random() * 80;
    const x0 = camX + 150 + Math.random() * 60, t0 = 26 + Math.random() * 44, xm = ((x0 % TILE) + TILE) % TILE;
    const j = Math.round(jOf(t0)), i = Math.floor(xm / TILE * ROUTE.w) % ROUTE.w;
    const wet = [0, 1, 2, 3].some(k => ROUTE.f[((j + k) * ROUTE.w + i) * 2] === 255);
    if (!wet && STN.every(([, sv]) => Math.abs(sv - xm) > 350)) OUTU.uCrow.value[crowN++ % 4].set(x0, -t0, time + Math.max(0.5, (x0 - camX - 55) / speed), Math.random());
  }
  // A plane: it crosses the far sky in two to three minutes, then the sky rests a while.
  if (time > planeAt) {
    // By day one plane in three is a high one, 15 km out, with a contrail; the rest pass 6 km out, on their way down.
    const high = dayV > 0.5 && Math.random() < 0.33, dir = Math.random() < 0.5 ? 1 : -1, dur = high ? 170 : 100;
    const el = (high ? 7 + Math.random() * 4 : 3.5 + Math.random() * 4.5) * Math.PI / 180, R = high ? 15000 : 6000;
    const v = high ? 62 : 72, x0 = camX + speed * dur * 0.5 - dir * v * dur * 0.5, z0 = -R * Math.cos(el) * (0.85 + 0.15 * Math.random());
    OUTU.uPlane.value.set(x0, R * Math.sin(el), z0, time);
    OUTU.uPlaneV.value.set(dir * v, high ? 0.8 : -2.2, (Math.random() - 0.5) * 14, dur);
    OUTU.uPlaneK.value = high ? 1 : 0;
    planeAt = time + dur + 60 + Math.random() * 150;
  }
}
// Runs on the pane follow the head wind closely: a short lag, no more.
// At rest they fall straight down; at speed they stream aft.
let runS = 0, flow = 0;
function runFlow(dt: number) {
  runS += (speed - runS) * (1 - Math.exp(-dt / 0.3));
  W.uRunM.value.set(-runS / 6, -1).normalize();
  flow += dt * (0.25 + runS / 14);
  W.uFlow.value = flow;
}
function update(dt: number, pace: number) {
  // The train rolls at speed while awake and slows to a stop when idle.
  let cap = STILL ? 0 : target * pace;
  if (stopX === null || stopX < camX - 2) stopX = nextStop(camX);
  if (dwell > 0) {
    cap = 0;
    dwell -= dt * (pace > 0 ? 1 : 0);
    if (dwell <= 0) stopX = nextStop(camX + 3);
  } else {
    cap = Math.min(cap, limitAt(camX, stopX));
    if (stopX - camX <= 0.3 && pace > 0) { camX = stopX; speed = 0; dwell = DWELL; arrive(); }
  }
  const v0 = speed;
  [speed, pull] = stepSpeed(speed, pull, cap, dt);
  if (pace === 0 && speed < 0.05) speed = 0;
  // Inertia: the head lags the carriage on a soft spring.
  // It tips forward under braking and rocks back as the train comes to rest.
  if (dt > 0) {
    const acc = THREE.MathUtils.clamp((speed - v0) / dt, -2, 2);
    nodV += ((-acc * 0.011 - nod) * 22 - nodV * 3.2) * dt;
    nod += nodV * dt;
  }
  camX += speed * dt;
  time += dt;
  life();
  runFlow(dt);
  oncoming(dt);
  OUTU.uTime.value = time;
  W.uTime.value = time;
  mk = Math.min(1, mk + dt * 0.04);
  // Patches show after about 30 s of rain; other weather dries them.
  rainT = mode.wet >= 1 ? rainT + dt : Math.max(0, rainT - dt * 4);
  W.uPatch.value = THREE.MathUtils.smoothstep(rainT, 18, 75);
  // Weather eases over: rain arrives in the air first, then wets the pane.
  // The pane dries far more slowly than it wets.
  air += (mode.air - air) * Math.min(1, dt * 0.4);
  const wetT = Math.min(mode.wet * wetMul, 0.25 + air * 1.2) * (1 - 0.9 * state.tunT), wetK = wetT > W.uRain.value ? 0.18 : wetT < 0.01 ? 0.4 : 0.08;
  W.uRain.value += (wetT - W.uRain.value) * Math.min(1, dt * wetK);
  W.uFog.value += (mode.fog - W.uFog.value) * Math.min(1, dt * 0.12);
  // The hours cross over in about three seconds: daylight, sun, tints.
  const kh = Math.min(1, dt * 1.1);
  dayV += (dayT - dayV) * kh;
  if (Math.abs(dayT - dayV) < 0.002) dayV = dayT;
  OUTU.uSun.value.lerp(sunT, kh).normalize();
  W.uSunW.value.copy(OUTU.uSun.value);
  OUTU.uSunTint.value.lerp(tintT, kh);
  OUTU.uSkyLow.value.lerp(lowT, kh);
  OUTU.uDusk.value += (hourT.dusk - OUTU.uDusk.value) * kh;
  // Rain brings wind: it roughens a calm lake.
  OUTU.uCalm.value += (hourT.calm * (1 - Math.min(1, air)) - OUTU.uCalm.value) * kh;
  // No rain falls in a tunnel.
  OUTU.uRain.value = Math.min(1, air) * (1 - state.tunT);
  OUTU.uPour.value = air * (1 - state.tunT);
  // The ground wets in about a minute of rain and dries over several.
  const wetG = Math.min(1, air) > 0.2 ? Math.min(1, air) : 0;
  OUTU.uWet.value += (wetG - OUTU.uWet.value) * Math.min(1, dt * (wetG > OUTU.uWet.value ? 0.05 : 0.008));
  // Mist rolls in and lifts slowly; a tunnel holds none.
  const km = Math.min(1, dt * 0.15);
  mistV += (Math.max(mode.mist, hourT.mist || 0) - mistV) * km;
  cloudV += (mode.cloud - cloudV) * km;
  OUTU.uMist.value = mistV * (1 - state.tunT);
  OUTU.uCloud.value = cloudV * (1 - state.tunT);
  OUTU.uMistT.value = time;
  // The lake's height in the route column at the eye.
  OUTU.uLakeY.value = THREE.DataUtils.fromHalfFloat(ROUTE.lk[Math.floor((((camX % TILE) + TILE) % TILE) / TILE * ROUTE.w) % ROUTE.w]);
  eye.lerp(eyeT, Math.min(1, dt * 7));
  place(dt);
}
place();
export const S = {
  scene, camera, frame, update,
  get speed() { return speed; },
  // Metres to the next stop, while the train rolls toward it.
  get toStop() { return dwell > 0 || stopX === null ? Infinity : stopX - camX; },
  get dwelling() { return dwell > 0; },
  // Seconds left at the platform, and the speed the train aims for.
  get dwellLeft() { return dwell > 0 && dwell < 1e6 ? dwell : 0; },
  get cruise() { return target; },
  get brake() { return A_DN; },
  // Seconds until the train stands at its next stop.
  get eta() { return eta(); },
  // The oncoming train's front, relative to the eye; NaN when none runs.
  get oppAt() { return opp.on ? opp.x - camX : NaN; },
  get oppLen() { return opp.len; },
  get oppV() { return opp.v; },
  get camX() { return camX; },
  get rain() { return W.uRain.value; },
  // How far the window is inside a tunnel, 0 to 1.
  get tunnel() { return state.tunT; },
  // 1 on a rail bridge, and 1 under a road deck.
  get bridge() { return state.brK; },
  get under() { return state.ovK; },
  get day() { return dayV; },
  setTime(v: string, now?: boolean) {
    aimHour(hourOf(v));
    if (now) { dayV = dayT; OUTU.uSun.value.copy(sunT); W.uSunW.value.copy(sunT); OUTU.uSunTint.value.copy(tintT); OUTU.uSkyLow.value.copy(lowT); OUTU.uDusk.value = hourT.dusk; OUTU.uCalm.value = hourT.calm * (1 - Math.min(1, air)); place(); }
  },
  setSpeed(v: number) { target = v; },
  // Dev: a plan view of the outside from h metres up; off returns to the window.
  top(on: boolean, h: number = state.topH) {
    state.topH = h;
    if (on && !state.topCam) { state.topCam = new THREE.PerspectiveCamera(50, 1, 5, 60000); state.topCam.rotation.x = -Math.PI / 2; }
    if (!on) state.topCam = null;
    W.uTop.value = on ? 1 : 0;
  },
  // Dev: the aerial photo's strength, 0 to 1; every tile rebakes.
  aerial(k: number) { OUTU.uAer.value.z = k; for (const t of tiles) t.lo = t.hi = 0; },
  // Dev: bring on the next plane or the next crows at once.
  cue(k: string) { if (k === 'plane') planeAt = 0; else crowAt = 0; },
  // Dev: where the plane and the crows are now, to find them on screen.
  get life() { return { time, plane: OUTU.uPlane.value, planeV: OUTU.uPlaneV.value, crows: OUTU.uCrow.value }; },
  // Dev: stand still at a point, as at a stop, for stills.
  hold(x: number) { camX = x; speed = 0; stopX = x; dwell = 1e9; place(); },
  // Dev scrub: jump to a point on the line; the next stop is found again.
  seek(x: number) { camX = x; stopX = null; dwell = 0; place(); },
  get length() { return TILE; },
  // For the line strip: each station's name and place; its kind is 1 for an end or a town, 2 for a halt, 0 otherwise.
  get stations() { return STN; },
  // For the route strip: the next stop's name, metres to it and seconds to it; null in express.
  nextStopInfo(): NextStop | null {
    if (express || stopX === null || dwell > 0) return null;
    const m = ((stopX + 1) % TILE + TILE) % TILE, s = STN.find(([, sv]) => Math.abs(sv - m) < 3);
    if (!s) return null;
    const d = stopX - camX, t = eta();
    // Past the simulated 2.5 km, the run at the line's pace and a stop's slowing guess the rest.
    return { name: s[0], d, t: Number.isFinite(t) ? t : (d - 2500) / Math.max(target, 15) + 110 };
  },
  // True when this lap's run stops at station i.
  stopsAt: (i: number) => !express && stopsHere(Math.floor(camX / TILE), i),
  get express() { return express; },
  // For the route strip: lake stretches, tunnels and the rail bridges of 40 m or more, as [from, to] in route metres.
  lineInfo(): LineInfo {
    const W = ROUTE.w, lake: Span[] = [], j0 = Math.ceil(jOf(20)), j1 = Math.ceil(jOf(250));
    let a = -1;
    // A stretch counts as by a lake where water lies within 250 m of the line, for 400 m or more.
    for (let x = 0; x <= TILE; x += 100) {
      const i = Math.floor(x / TILE * W) % W;
      let wet = false;
      for (let j = j0; j < j1 && !wet; j++) wet = ROUTE.f[(j * W + i) * 2] === 255;
      if (wet && a < 0) a = x;
      else if (!wet && a >= 0) { if (x - a >= 400) lake.push([a, x]); a = -1; }
    }
    if (a >= 0) lake.push([a, TILE]);
    return { lake, tun: TUNS.map(([p, q]) => [p, q]), bridge: LINE.rail.filter(([p, q]) => q - p >= 40).map(([p, q]) => [p, q]) };
  },
  stationKind: (n: string) => (n === HB || MAJOR.has(n) ? 1 : HALT.has(n) ? 2 : 0),
  stationNear(x: number): [string | null, number] { let b: string | null = null, bd = Infinity; for (const [n, sv] of STN) { const d0 = Math.abs(sv - x), d = Math.min(d0, TILE - d0); if (d < bd) { bd = d; b = n; } } return [b, bd]; },
  set onArrive(f: () => void) { arrive = f; },
  outside: [out, outCam] as [typeof out, typeof outCam],
  before(r: THREE.WebGLRenderer) {
    // Rebake the cabin when day and night have moved on.
    if (!state.baked || Math.abs(dayV - state.bakedDay) > 0.05 || OUTU.uSun.value.distanceTo(bakedSun) > 0.05) { ROOMU.uD.value = dayV; roomLamps(dayV); roomCam.update(r, room); state.baked = true; state.bakedDay = dayV; bakedSun.copy(OUTU.uSun.value); }
    outCam.updateMatrixWorld();
    // Dev: the top camera hangs over the line and looks straight down.
    const cam = state.topCam || outCam;
    if (state.topCam) {
      state.topCam.aspect = outCam.aspect;
      state.topCam.position.set(outCam.position.x, state.topH, -0.42 * state.topH);
      state.topCam.updateProjectionMatrix();
      state.topCam.updateMatrixWorld();
    }
    OUTU.uCullVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
    bakeTiles(r, camX);
    for (const p of placers) p.run(r);
    r.setRenderTarget(outRT);
    r.render(out, cam);
    // The bokeh pass runs only while the pane holds fog.
    if (SIM || W.uFog.value > 0.01 || W.uPatch.value > 0.01) {
      r.setRenderTarget(ds4RT); r.render(d4Scene, camera);
      r.setRenderTarget(ds8RT); r.render(d8Scene, camera);
      r.setRenderTarget(bokRT); r.render(bokScene, camera);
    }
    if (SIM) wetPass(r, outRT.texture, bokRT.texture, speed);
    r.setRenderTarget(null);
  },
  // A drag leans the head; the window follows the finger.
  drag(dx: number, dy: number, on: boolean) {
    drag = on;
    if (!on) return;
    eyeT.x = THREE.MathUtils.clamp(eyeT.x - dx * 0.5 * eyeT.z, -reachX(eyeT.z), reachX(eyeT.z));
    eyeT.y = THREE.MathUtils.clamp(eyeT.y + dy * 0.3 * eyeT.z, -REACH.y, REACH.y);
  },
  // Lean toward the glass or back; k above 1 comes closer.
  lean(k: number) {
    eyeT.z = THREE.MathUtils.clamp(eyeT.z / k, REACH.near, REACH.far);
    eyeT.x = THREE.MathUtils.clamp(eyeT.x, -reachX(eyeT.z), reachX(eyeT.z));
  },
  // True when client point (cx, cy) lands on the hopper or the cross bar; the test follows the shader's ray.
  hopAt(cx: number, cy: number): boolean {
    const r = canvas.getBoundingClientRect(), t = W.uTan.value, e = W.uEye.value, c = W.uC0.value, hh = W.uHalf.value;
    const x0 = ((cx - r.left) / r.width * 2 - 1) * t.x, y0 = ((1 - (cy - r.top) / r.height) * 2 - 1 - W.uTable.value) * t.y;
    const cy0 = Math.cos(W.uYaw.value), sy0 = Math.sin(W.uYaw.value);
    const dx = cy0 * x0 - sy0, dz = -sy0 * x0 - cy0, k0 = 1 / Math.max(-dz, 0.05), zf = e.z + WIN.REVEAL * WIN.ZF;
    const qx = (e.x + dx * zf * k0) / (2 * t.y) - c.x, qy = (e.y + y0 * zf * k0) / (2 * t.y) - c.y;
    const yb = (hh.y - WIN.FB) * 0.6 - WIN.BAR;
    return qy > yb - WIN.BAR && qy < hh.y && Math.abs(qx) < hh.x - WIN.FB;
  },
  // The hopper tips open, or closes.
  toggleHop() { hopT = hopT > 0.5 ? 0 : 1; },
  get hopOpen() { return hopT > 0.5; },
  // A click: lean to the glass, or sit back in the seat.
  zoom() {
    eyeT.z = eyeT.z > 0.7 ? 0.42 : REACH.far;
    eyeT.x = THREE.MathUtils.clamp(eyeT.x, -reachX(eyeT.z), reachX(eyeT.z));
  },
  // A moving train draws at full rate; the sleep still stops it.
  lively: (): boolean => drag || speed > 0.5 || hop !== hopT || eye.distanceTo(eyeT) > 0.0005 || mk < 1 || dayV !== dayT || OUTU.uSun.value.distanceTo(sunT) > 0.001 || Math.abs(nod) + Math.abs(nodV) > 0.0004,
  setMode(v: string, now?: boolean) {
    mode = MODES[v] || MODES.rain;
    mk = now ? 1 : 0;
    if (now) { air = mode.air; OUTU.uWet.value = mode.air > 0.2 ? Math.min(1, mode.air) : 0; mistV = Math.max(mode.mist, hourT.mist || 0); cloudV = mode.cloud; W.uRain.value = mode.wet * wetMul; W.uFog.value = mode.fog; OUTU.uRain.value = Math.min(1, air); OUTU.uPour.value = air; }
  },
  setWet(k: number) { wetMul = k; mk = 0; },
  setExpress(on: boolean) { express = on; stopX = null; if (on) dwell = 0; },
  post: { bloom: [0.45, 0.5, 1.0] as Vec3, tint: [0.0008, 0.0007, 0.0009] as Vec3, vig: 0.45, vigIn: 0.45, grain: 0.03 },
};
