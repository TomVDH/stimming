// The pressure gauge: a dial strapped to the front of the right column.
// The needle follows the force on a damped spring, so it kicks when a thing gives.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, Group, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace, TorusGeometry,
} from 'three';
import { reduced } from '../../../shared/stim.js';
import { room } from '../env.ts';
import { scene } from './world.ts';

// The dial reads 0 to 400 bar; the press limit is 350 bar.
const FULL = 400, LIMIT = 350, RED = 320;
// The sweep: 270 degrees, 0 at lower left, clockwise.
const SWEEP = 270 * Math.PI / 180;
// Tuning, edited by the Dev sheet. spring: stiffness. damp: part of critical damping.
export const NEEDLE = { spring: 90, damp: 0.45 };

const S = 512, c = document.createElement('canvas');
function paintFace() {
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const cx = S / 2, R = S / 2;
  g.fillStyle = '#ece8df';
  g.beginPath(); g.arc(cx, cx, R, 0, Math.PI * 2); g.fill();
  const at = (v: number) => -SWEEP / 2 + SWEEP * v / FULL;
  const pt = (a: number, r: number) => [cx + Math.sin(a) * r, cx - Math.cos(a) * r];
  // The red band from the warning mark to the end of the scale.
  g.strokeStyle = '#c8321e';
  g.lineWidth = 30;
  g.beginPath();
  g.arc(cx, cx, R * 0.8, at(RED) - Math.PI / 2, at(FULL) - Math.PI / 2);
  g.stroke();
  // Ticks: minor every 10 bar, major every 50.
  g.strokeStyle = '#1c1c1c';
  for (let v = 0; v <= FULL; v += 10) {
    const major = v % 50 === 0, a = at(v);
    const [x0, y0] = pt(a, R * (major ? 0.72 : 0.78));
    const [x1, y1] = pt(a, R * 0.88);
    g.lineWidth = major ? 7 : 3;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  g.fillStyle = '#1c1c1c';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 46px B612, system-ui, sans-serif';
  for (let v = 0; v <= FULL; v += 100) { const [x, y] = pt(at(v), R * 0.56); g.fillText(String(v), x, y); }
  g.font = '700 34px B612, system-ui, sans-serif';
  g.fillText('bar', cx, cx + R * 0.42);
}
paintFace();
const face = new CanvasTexture(c);
face.colorSpace = SRGBColorSpace;
face.anisotropy = 8;
// The font can arrive after the first paint; boot draws again when this resolves.
export const faceReady = document.fonts.load('700 46px B612').then(() => { paintFace(); face.needsUpdate = true; }, () => {});

const R = 0.26;
const steel = new MeshPhysicalMaterial({ color: 0x3c4046, roughness: 0.3, metalness: 0.9, clearcoat: 0.3, envMap: room, envMapIntensity: 0.8 });
export const gauge = new Group();
// The case, its bezel and the dial face.
const shell = new Mesh(new CylinderGeometry(R + 0.03, R + 0.03, 0.1, 48), steel);
shell.rotation.x = Math.PI / 2;
const bezel = new Mesh(new TorusGeometry(R + 0.015, 0.02, 12, 64), steel);
bezel.position.z = 0.05;
const dial = new Mesh(new CircleGeometry(R, 64), new MeshStandardMaterial({ map: face, roughness: 0.6 }));
dial.position.z = 0.051;
// The needle turns round the hub, about the dial normal.
const needle = new Group();
needle.position.z = 0.06;
const red = new MeshStandardMaterial({ color: 0xd2401f, roughness: 0.4 });
const blade = new Mesh(new BoxGeometry(0.014, R * 0.9, 0.006), red);
blade.position.y = R * 0.32;
const hub = new Mesh(new CylinderGeometry(0.025, 0.025, 0.02, 20), new MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5 }));
hub.rotation.x = Math.PI / 2;
needle.add(blade, hub);
// The glass: clear, with a soft reflection of the room.
const glass = new Mesh(new CircleGeometry(R + 0.01, 64), new MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.04, metalness: 0, clearcoat: 1, envMap: room, envMapIntensity: 1.2, depthWrite: false }));
glass.position.z = 0.075;
glass.userData.noShadow = true;
// The strap ties the case to the column behind it.
const arm = new Mesh(new BoxGeometry(0.08, 0.08, 0.2), steel);
arm.position.z = -0.14;
gauge.add(shell, bezel, dial, needle, glass, arm);
gauge.position.set(1.48, 1.55, 0.32);
// The dial turns a little toward the viewer.
gauge.rotation.y = -0.2;
scene.add(gauge);

// The needle in bar, and its speed.
let val = 0, vel = 0;
const angle = (v: number) => -(-SWEEP / 2 + SWEEP * Math.min(v, FULL + 8) / FULL);
needle.rotation.z = angle(0);

// One frame toward force F (a fraction of the limit). Returns true while it moves.
export function stepGauge(F: number, dt: number) {
  const goal = F * LIMIT;
  const k = NEEDLE.spring, c = 2 * Math.sqrt(k) * (reduced() ? 1 : NEEDLE.damp);
  // Small sub-steps keep the stiff spring stable.
  const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
  for (let i = 0; i < n; i++) { vel += (k * (goal - val) - c * vel) * h; val += vel * h; }
  // The stop pins hold the needle inside the scale.
  if (val < 0) { val = 0; vel = Math.max(0, vel); }
  needle.rotation.z = angle(val);
  const moving = Math.abs(vel) > 0.5 || Math.abs(goal - val) > 0.5;
  if (!moving) { val = goal; vel = 0; needle.rotation.z = angle(val); }
  return moving;
}
// Reset drops the needle to zero.
export function zeroGauge() { val = vel = 0; needle.rotation.z = angle(0); }
