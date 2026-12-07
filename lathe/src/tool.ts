// The chisel: the pointer moves it along the rest and pushes it in.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { buildChisel, makeChisel } from './chisel.ts';
import { cut, radiusAt } from './profile.ts';
import { profile } from './piece.ts';
import { camera, LEN, R0, REST_BAR_Z, REST_Y, REST_Z, scene } from './scene/world.ts';
import { canvas } from './setup.ts';
import { state } from './state.ts';
import { BITS } from './scene/shavings.ts';
import { DUST_TOOL } from './scene/dust.ts';
import { TOOLS } from './tools.ts';
import type { ToolKind } from './tools.ts';

// Tuning, edited by the Dev sheet.
// feed: radius one station loses per second at full spin.
// half: half width of the round nose.
// reach: tip travel for one scene unit of pointer height.
export const TOOL = { feed: 0.12, half: 0.05, reach: 0.5 };
export type ToolKey = keyof typeof TOOL;

// Off the wood, the edge rests back on the tool rest.
const BACK = REST_Z - 0.04;
// The tip in scene units: axis position, distance from the axis.
const tip = { x: 0, r: BACK };
// The depth the edge cuts at now.
let edge = BACK;
// Where the pointer asks the tip to be.
const aim = { x: 0, r: BACK, on: false };

// The tool in hand now.
export let toolKind: ToolKind = TOOLS[0];
export const chisel = makeChisel(toolKind);
chisel.rotation.order = 'YXZ';
scene.add(chisel);
// The bar lies on the top of the rest.
const REST_EDGE = REST_BAR_Z;
// The cutting edge sits this far above the bar axis.
const EDGE_UP = 0.02;
// The handle swings right of the cut, so the edge stays in view.
const YAW = 0.45;
// Sideways speed, eased; it swings and rolls the gouge into the cut.
let vx = 0;
// Seconds the tool stays thrown back after a catch.
let recoil = 0;

// The pointer meets a plane that faces the viewer at the front of the rest.
const ray = new Raycaster();
const ndc = new Vector2();
const front = new Plane(new Vector3(0, 0, 1), -REST_Z);
const hit = new Vector3();
// The pointer at this height puts the edge just clear of a fresh blank.
const BASE_Y = -0.5;

function read(e: PointerEvent) {
  const b = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(front, hit)) return;
  aim.x = Math.max(-LEN / 2 - 0.2, Math.min(LEN / 2 + 0.2, hit.x));
  // A higher pointer pushes the edge deeper.
  aim.r = Math.max(0, R0 + 0.05 - (hit.y - BASE_Y) * TOOL.reach);
  aim.on = true;
}

export function bindPointer(wake: () => void) {
  canvas.addEventListener('pointermove', e => { read(e); wake(); });
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    read(e);
    state.pressed = true;
    canvas.classList.add('cutting');
    wake();
  });
  const end = () => { state.pressed = false; canvas.classList.remove('cutting'); wake(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  // Off the stage, the chisel pulls back from the wood.
  canvas.addEventListener('pointerleave', () => { if (!state.pressed) { aim.on = false; wake(); } });
}

// Where the last cut was, and the way the tool moved along the rest.
export const cutAt = { x: 0, r: 0, side: 0 };
// Moves the tip, cuts while pressed, and returns the removed volume.
export function stepTool(dt: number): number {
  const goalR = aim.on ? Math.min(aim.r, BACK) : BACK;
  // The tip follows the pointer quickly, but not in one frame.
  const k = 1 - Math.exp(-dt * 30);
  const x0 = tip.x;
  // A deep cut drags on the gouge, so it moves along the rest slower.
  const depth = state.pressed ? Math.max(0, radiusAt(profile, tip.x) - edge) : 0;
  tip.x += (aim.x - tip.x) * (1 - Math.exp(-dt * 30 / (1 + depth * 150)));
  tip.r += (goalR - tip.r) * k;
  const surface = radiusAt(profile, tip.x);
  let vol = 0;
  recoil = Math.max(0, recoil - dt);
  // Wood that does not turn does not cut; a thrown tool does not either.
  if (state.pressed && state.spin > 0.2 && recoil === 0) {
    // The edge sinks into the wood at the feed rate; it backs out at once.
    const sink = TOOL.feed * dt * (state.spin / state.rps);
    edge = tip.r >= edge ? tip.r : Math.max(tip.r, edge - sink);
    // A long move in one frame sweeps the nose, so it leaves no fins.
    const n = Math.min(64, Math.ceil(Math.abs(tip.x - x0) / (TOOL.half * 0.5)));
    for (let s = 1; s <= Math.max(1, n); s++) {
      const x = n ? x0 + (tip.x - x0) * (s / n) : tip.x;
      vol += cut(profile, { x, tip: edge, half: TOOL.half, cup: toolKind.cup, bite: Infinity });
    }
    cutAt.x = tip.x; cutAt.r = edge; cutAt.side = Math.sign(tip.x - x0);
  } else {
    edge = Math.max(tip.r, surface);
  }
  seat(Math.max(edge, tip.r), (tip.x - x0) / Math.max(dt, 1e-3), dt);
  return vol;
}

// Lays the bar on the rest with the edge at z, and tips the handle down to suit.
function seat(z: number, speed: number, dt: number) {
  vx += (Math.max(-3, Math.min(3, speed)) - vx) * (1 - Math.exp(-dt * 8));
  const yaw = YAW + Math.max(-0.2, Math.min(0.2, vx * 0.12));
  // The bar runs from the edge back over the rest; the rest holds it up.
  const run = Math.max(0.03, (REST_EDGE - z) / Math.cos(yaw));
  // The edge wants centre height; a short run caps the tilt instead.
  const BAR = toolKind.bar;
  const pitch = Math.min(0.35, Math.atan((-EDGE_UP - REST_Y - BAR) / run));
  const axisY = REST_Y + BAR + run * Math.tan(pitch);
  chisel.position.set(tip.x, axisY, z);
  // The flute rolls toward the way the cut travels.
  chisel.rotation.set(pitch, yaw, Math.max(-0.5, Math.min(0.5, -vx * 0.35)));
}

// A catch throws the edge back off the wood for a moment.
export function kick() {
  recoil = 0.35;
  tip.r = Math.min(BACK, tip.r + 0.08);
  edge = BACK;
}

// The tool is in motion while the tip still eases toward the pointer.
export const toolMoving = () => recoil > 0 || Math.abs(tip.r - (aim.on ? Math.min(aim.r, BACK) : BACK)) > 1e-3 || Math.abs(tip.x - aim.x) > 1e-3 || Math.abs(vx) > 0.01;

// Puts another tool in hand: its steel, its nose and its feed.
export function setTool(k: ToolKind) {
  toolKind = k;
  TOOL.feed = k.feed;
  TOOL.half = k.half;
  BITS.curl = k.curl;
  BITS.chip = k.chip;
  DUST_TOOL.share = k.dust;
  buildChisel(chisel, k);
}
