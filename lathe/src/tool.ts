// The chisel: the pointer moves it along the rest and pushes it in.
import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Plane, Raycaster, Vector2, Vector3,
} from 'three';
import { cut, radiusAt } from './profile.ts';
import { profile } from './piece.ts';
import { camera, LEN, R0, REST_Y, REST_Z, scene } from './scene/world.ts';
import { canvas } from './setup.ts';
import { state } from './state.ts';

// Tuning, edited by the Dev sheet.
// feed: radius one station loses per second at full spin.
// half: half width of the round nose.
// reach: tip travel for one scene unit of pointer height.
export const TOOL = { feed: 0.35, half: 0.05, reach: 0.5 };
export type ToolKey = keyof typeof TOOL;

// The tip in scene units: axis position, distance from the axis.
const tip = { x: 0, r: R0 + 0.4 };
// The depth the edge cuts at now.
let edge = R0 + 0.4;
// Where the pointer asks the tip to be.
const aim = { x: 0, r: R0 + 0.4, on: false };

const blade = new MeshStandardMaterial({ color: 0xb4b8bc, roughness: 0.3, metalness: 0.85 });
const wood = new MeshStandardMaterial({ color: 0x6b6258, roughness: 0.7 });
export const chisel = new Group();
// The blade runs back from the tip; the handle follows it.
const steel = new Mesh(new BoxGeometry(0.07, 0.025, 0.75), blade);
steel.position.z = 0.375;
const ferrule = new Mesh(new CylinderGeometry(0.055, 0.055, 0.08, 16), blade);
ferrule.rotation.x = Math.PI / 2;
ferrule.position.z = 0.79;
const handle = new Mesh(new CylinderGeometry(0.06, 0.05, 1.0, 16), wood);
handle.rotation.x = Math.PI / 2;
handle.position.z = 1.33;
chisel.add(steel, ferrule, handle);
// The handle drops below the rest, so the edge meets the wood at centre height.
// The handle swings to the right, so the edge stays in view.
chisel.rotation.order = 'YXZ';
chisel.rotation.set(0.16, 0.5, 0);
scene.add(chisel);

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
    wake();
  });
  const end = () => { state.pressed = false; wake(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  // Off the stage, the chisel pulls back from the wood.
  canvas.addEventListener('pointerleave', () => { if (!state.pressed) { aim.on = false; wake(); } });
}

// Moves the tip, cuts while pressed, and returns the removed volume.
export function stepTool(dt: number): number {
  const goalR = aim.on ? aim.r : R0 + 0.4;
  // The tip follows the pointer quickly, but not in one frame.
  const k = 1 - Math.exp(-dt * 30);
  const x0 = tip.x;
  tip.x += (aim.x - tip.x) * k;
  tip.r += (goalR - tip.r) * k;
  const surface = radiusAt(profile, tip.x);
  let vol = 0;
  if (state.pressed && state.rps > 0) {
    // The edge sinks into the wood at the feed rate; it backs out at once.
    const sink = TOOL.feed * dt * (state.spin / state.rps);
    edge = tip.r >= edge ? tip.r : Math.max(tip.r, edge - sink);
    // A long move in one frame sweeps the nose, so it leaves no fins.
    const n = Math.min(64, Math.ceil(Math.abs(tip.x - x0) / (TOOL.half * 0.5)));
    for (let s = 1; s <= Math.max(1, n); s++) {
      const x = n ? x0 + (tip.x - x0) * (s / n) : tip.x;
      vol += cut(profile, { x, tip: edge, half: TOOL.half, bite: Infinity });
    }
  } else {
    edge = Math.max(tip.r, surface);
  }
  // The edge rides on the wood until the cut goes deeper.
  chisel.position.set(tip.x, REST_Y + 0.06, Math.max(edge, tip.r));
  return vol;
}

// The tool is in motion while the tip still eases toward the pointer.
export const toolMoving = () => Math.abs(tip.r - (aim.on ? aim.r : R0 + 0.4)) > 1e-3 || Math.abs(tip.x - aim.x) > 1e-3;
