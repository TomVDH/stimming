// The long knife: a drag down the meat shaves a sheet.
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { cutRow, radiusAt, rowAt, rowY } from './cone.ts';
import { cone } from './meat.ts';
import { camera, MEAT_H, MEAT_Y0, scene, spinning } from './scene/world.ts';
import { canvas } from './setup.ts';
import { state } from './state.ts';
import { drop, peel } from './slices.ts';
import { room } from './env.ts';

// Tuning, edited by the Dev sheet.
// thin: slice thickness of a straight stroke.
// drift: extra thickness per unit the stroke drifts toward the spit.
export const KNIFE = { thin: 0.008, drift: 0.15 };
// Hand shake under this drift does not change the slice.
const STILL = 0.015;
export type KnifeKey = keyof typeof KNIFE;
// The thickest slice a stroke cuts.
const THICK = 0.08;

// The knife: blade along x, edge at y 0, handle at +x.
const knife = new Group();
const blade = new Mesh(new BoxGeometry(0.46, 0.055, 0.003), new MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.25, metalness: 0.9, envMap: room, envMapIntensity: 0.8 }));
blade.position.set(-0.02, 0.0275, 0);
const handle = new Mesh(new BoxGeometry(0.15, 0.034, 0.024), new MeshStandardMaterial({ color: 0x1d1b1a, roughness: 0.6 }));
handle.position.set(0.29, 0.03, 0);
knife.add(blade, handle);
knife.rotation.order = 'YXZ';
scene.add(knife);

// The pointer meets an upright plane through the spit, facing the camera.
const ray = new Raycaster();
const ndc = new Vector2();
const plane = new Plane(new Vector3(0, 0, 1), 0);
const hit = new Vector3();
// The pointer: offset across, height, and whether it is over meat.
const aim = { u: 0, y: 0, over: false, on: false };
let az = 0;

// The surface seen at offset u: its world angle and radius.
function contact(u: number, i: number) {
  const psi = spinning.rotation.y;
  let r = radiusAt(cone, i, az - psi), phi = az;
  for (let n = 0; n < 2; n++) {
    phi = az + Math.asin(Math.max(-1, Math.min(1, u / r)));
    r = radiusAt(cone, i, phi - psi);
  }
  return { phi, r };
}

function read(e: PointerEvent) {
  const b = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  az = Math.atan2(camera.position.x, camera.position.z);
  plane.normal.set(Math.sin(az), 0, Math.cos(az));
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(plane, hit)) { aim.on = false; return; }
  aim.u = hit.x * Math.cos(az) - hit.z * Math.sin(az);
  aim.y = hit.y;
  aim.on = true;
  const i = rowAt(cone, aim.y);
  aim.over = i >= 0 && i < cone.nh && Math.abs(aim.u) < contact(aim.u, i).r * 0.97;
}

// The stroke: its angle, where it began across, the rows it cut.
const stroke = { on: false, phi: 0, u0: 0, row: 0, lo: 0, hi: 0, area: 0, width: 0, n: 0 };
// The knife edge per row for this stroke; NaN until reached.
const edges = new Float32Array(cone.nh);
// The knife pose now: angle, height, distance out.
const pose = { phi: 0, y: MEAT_Y0 + 0.5, out: 0.6 };
const goal = { phi: 0, y: 0, out: 0 };

export function bindPointer(wake: () => void) {
  canvas.addEventListener('pointermove', e => { read(e); wake(); });
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    read(e);
    state.pressed = true;
    if (aim.over) {
      const i = rowAt(cone, aim.y);
      Object.assign(stroke, { on: true, phi: contact(aim.u, i).phi, u0: aim.u, row: i, lo: i, hi: i, area: 0, width: 0, n: 0 });
      edges.fill(NaN);
      pose.y = aim.y;
      canvas.classList.add('cutting');
    }
    wake();
  });
  const end = (e: PointerEvent) => {
    // The last move before the release still cuts.
    if (stroke.on && e.type === 'pointerup') { read(e); follow(); }
    if (stroke.on && stroke.area > 0) drop();
    stroke.on = false;
    state.pressed = false;
    canvas.classList.remove('cutting');
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  // Off the stage, the knife goes back to rest.
  canvas.addEventListener('pointerleave', () => { if (!state.pressed) { aim.on = false; aim.over = false; wake(); } });
}

// Cuts the rows the edge passed this frame.
function shave() {
  const psi = spinning.rotation.y;
  const side = stroke.u0 >= 0 ? 1 : -1;
  const depth = Math.min(THICK, KNIFE.thin + Math.max(0, (stroke.u0 - aim.u) * side - STILL) * KNIFE.drift);
  const to = Math.max(-1, Math.min(cone.nh - 1, rowAt(cone, pose.y)));
  const dir = Math.sign(to - stroke.row);
  for (let i = stroke.row + dir; dir && i !== to + dir; i += dir) {
    if (i < 0) break;
    const th = stroke.phi - psi;
    const r = radiusAt(cone, i, th);
    if (Number.isNaN(edges[i])) edges[i] = r - depth;
    const a = cutRow(cone, i, th, edges[i]);
    if (a > 0) {
      stroke.area += a * cone.dy;
      stroke.width += 2 * Math.sqrt(Math.max(0, r * r - edges[i] * edges[i]));
      stroke.n++;
      stroke.lo = Math.min(stroke.lo, i);
      stroke.hi = Math.max(stroke.hi, i);
    }
  }
  stroke.row = to;
  const i = Math.max(0, Math.min(cone.nh - 1, to));
  const edge = Number.isNaN(edges[i]) ? radiusAt(cone, i, stroke.phi - psi) - depth : edges[i];
  if (stroke.n) peel(stroke.phi, rowY(cone, stroke.hi), Math.max(MEAT_Y0, pose.y), edge, stroke.width / stroke.n, depth);
  return edge;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// The edge goes to the pointer; a fast stroke cuts full length.
function follow() {
  pose.y = Math.max(MEAT_Y0 - 0.05, Math.min(MEAT_Y0 + MEAT_H, aim.y));
  pose.phi = stroke.phi;
  pose.out = shave();
}

// Moves the knife toward the pointer; cuts during a stroke.
export function stepKnife(dt: number) {
  if (stroke.on) {
    follow();
  } else {
    if (aim.over) {
      const i = rowAt(cone, aim.y), c = contact(aim.u, i);
      Object.assign(goal, { phi: c.phi, y: aim.y, out: c.r + 0.015 });
    } else {
      // At rest the knife waits off the right side of the meat.
      Object.assign(goal, { phi: az + 0.9, y: MEAT_Y0 + 0.45, out: 0.55 });
    }
    const q = 1 - Math.exp(-dt * 14);
    pose.phi += wrap(goal.phi - pose.phi) * q;
    pose.y += (goal.y - pose.y) * q;
    pose.out += (goal.out - pose.out) * q;
  }
  knife.position.set(pose.out * Math.sin(pose.phi), pose.y, pose.out * Math.cos(pose.phi));
  knife.rotation.set(0, pose.phi, 0);
}

// The knife is in motion while it still eases toward its goal.
export const knifeMoving = () => stroke.on || Math.abs(wrap(goal.phi - pose.phi)) > 1e-3 || Math.abs(goal.y - pose.y) > 1e-3 || Math.abs(goal.out - pose.out) > 1e-3;
