// The boomerang: one in the air or the grass, one in the hand.
import { CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, SRGBColorSpace, Vector3 } from 'three';
import { camera, scene } from './world.ts';
import { state } from '../state.ts';
import { FLIGHT } from '../flight.ts';

// The V outline, tip to tip about 0.5 m, with the elbow forward.
function outline(): Shape {
  const s = new Shape();
  s.moveTo(-0.25, -0.12);
  s.quadraticCurveTo(-0.12, 0.02, -0.05, 0.1);
  s.quadraticCurveTo(0, 0.15, 0.05, 0.1);
  s.quadraticCurveTo(0.12, 0.02, 0.25, -0.12);
  s.quadraticCurveTo(0.24, -0.17, 0.19, -0.15);
  s.quadraticCurveTo(0.08, -0.04, 0, 0.025);
  s.quadraticCurveTo(-0.08, -0.04, -0.19, -0.15);
  s.quadraticCurveTo(-0.24, -0.17, -0.25, -0.12);
  return s;
}

// Wood with red painted tips, so it reads against sky and grass.
function paint(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c79355';
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#a8743d';
  for (let y = 4; y < 64; y += 7) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y - 4, 170, y + 5, 256, y); g.stroke(); }
  g.fillStyle = '#9e3322';
  g.fillRect(0, 0, 50, 64);
  g.fillRect(206, 0, 50, 64);
  g.fillStyle = '#efe0bd';
  g.fillRect(52, 0, 8, 64);
  g.fillRect(196, 0, 8, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  // Shape coordinates are the UVs; this maps them onto the paint.
  t.repeat.set(2, 3);
  t.offset.set(0.5, 0.5);
  return t;
}

const geometry = new ExtrudeGeometry(outline(), { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 });
geometry.center();
// The shape lies flat, so the elbow points to -z.
geometry.rotateX(-Math.PI / 2);
const material = new MeshStandardMaterial({ map: paint(), roughness: 0.5 });

// flyer holds position and heading; bank tilts the disc; blade spins.
const flyer = new Group();
const bank = new Group();
const blade = new Mesh(geometry, material);
bank.add(blade);
flyer.add(bank);
flyer.visible = false;
// Bigger than the hand copy; it grows with distance, so it reads far out.
const NEAR_SIZE = 1.7, FAR_SIZE = 3;
// The growth starts and ends at these distances, in metres.
const GROW_FROM = 6, GROW_TO = 24;
flyer.scale.setScalar(NEAR_SIZE);
scene.add(flyer);

// The hand copy glows a little, so it stays readable against the sun.
const near = material.clone();
near.emissive.set(0xffffff);
near.emissiveMap = material.map;
near.emissiveIntensity = 0.14;
const hand = new Mesh(geometry, near);
// The flying copy glows more, so it reads against dark leaves.
const lit = near.clone();
lit.emissiveIntensity = 0.45;
blade.material = lit;
hand.userData.noShadow = true;
hand.scale.setScalar(0.7);
camera.add(hand);

// The launch eases from the hand onto the flight path.
const from = new Vector3();
const off = new Vector3();
// Seconds for the ease.
const EASE = 0.22;
// Spin in radians a second.
const SPIN = 38;

// A catch kicks the hand back; the kick dies in this many seconds.
const KICK = 0.45;
let kick = 0, force = 0;
export function jolt(calm: boolean) { kick = KICK; force = calm ? 0.3 : 1; }
export const jolting = () => kick > 0;

export function seatHand() {
  const { x, y } = state.pull;
  // A narrow screen moves the hand toward the middle.
  // A short wide screen moves the hand clear of the bar.
  const short = camera.aspect > 1.8;
  const side = short ? 0.48 : Math.max(0, Math.min(0.24, camera.aspect * 0.3 - 0.1));
  hand.position.set(side + x * 0.18, (short ? -0.17 : -0.21) - y * 0.1, -0.72 + y * 0.14);
  hand.rotation.set(0.9 - y * 0.6, 0.35, -0.55 - x * 0.5);
  // The kick is one dip and a settle.
  const k = kick > 0 ? Math.sin((1 - kick / KICK) * Math.PI * 2) * (kick / KICK) * force : 0;
  hand.position.y -= k * 0.07;
  hand.position.z += k * 0.1;
  hand.rotation.z += k * 0.5;
}

export function release() {
  seatHand();
  camera.updateMatrixWorld();
  hand.getWorldPosition(from);
}

export function syncBoomerang(dt: number, calm: boolean) {
  kick = Math.max(0, kick - dt);
  const held = state.phase === 'hand' || state.phase === 'drag';
  hand.visible = held;
  flyer.visible = !held;
  const b = state.body;
  if (held || !b) { seatHand(); return; }
  off.set(from.x, from.y - FLIGHT.hand, from.z).multiplyScalar(Math.max(0, 1 - state.age / EASE));
  flyer.position.set(b.x + off.x, b.y + off.y, b.z + off.z);
  const far = Math.min(1, Math.max(0, (Math.hypot(b.x, b.z) - GROW_FROM) / (GROW_TO - GROW_FROM)));
  flyer.scale.setScalar(NEAR_SIZE + (FAR_SIZE - NEAR_SIZE) * far * far * (3 - 2 * far));
  if (b.mode === 'air') {
    flyer.rotation.y = Math.atan2(-b.vx, -b.vz);
    // The disc leans well over, so the V stays in view.
    bank.rotation.z = -0.75;
    blade.rotation.y += SPIN * (calm ? 0.4 : 1) * dt;
  } else {
    bank.rotation.z = 0;
    if (b.mode === 'skid') blade.rotation.y += Math.hypot(b.vx, b.vz) * 2 * dt;
  }
}
