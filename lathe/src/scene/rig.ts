// The lathe: a cast iron bed, headstock, tailstock, banjo and tool rest.
// The spin axis is the x axis at y = 0; the bed top sits at BED_Y.
import {
  BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, TorusGeometry,
} from 'three';
import type { BufferGeometry, Material, Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { room } from '../env.ts';
import { groundMaps, paintMaps } from './finish.ts';
import { LEN, REST_BAR_Z, REST_Y, scene, spinning } from './world.ts';

const BED_Y = -0.95;
// The headstock face and the tailstock front.
const HEAD_X = -LEN / 2 - 0.2, TAIL_X = LEN / 2 + 0.2;

// Machine paint on cast iron: a dull green grey with a thin satin coat,
// chipped to bare iron on the edges. The maps carry colour, roughness and metal.
const paint = new MeshPhysicalMaterial({
  ...paintMaps([52, 64, 59]), roughness: 1, metalness: 1, bumpScale: 1.2,
  clearcoat: 0.2, clearcoatRoughness: 0.55, envMap: room, envMapIntensity: 0.45,
});
// Ground steel: bed ways, spindle, quill, rest top; fine grinding streaks.
const ground = new MeshPhysicalMaterial({
  ...groundMaps(), color: 0x9a9ea2, metalness: 1, roughness: 1, bumpScale: 0.4, envMap: room, envMapIntensity: 0.7,
});
// Black oxide steel: handwheels, levers, bolts.
const oxide = new MeshPhysicalMaterial({
  color: 0x2a2b2d, metalness: 0.85, roughness: 0.42, envMap: room, envMapIntensity: 0.8,
});
const knob = new MeshPhysicalMaterial({ color: 0x111111, roughness: 0.5, clearcoat: 0.6, envMap: room, envMapIntensity: 0.5 });
const red = new MeshPhysicalMaterial({ color: 0xa3201b, roughness: 0.35, clearcoat: 0.8, envMap: room, envMapIntensity: 0.5 });
const green = new MeshPhysicalMaterial({ color: 0x1f6b35, roughness: 0.35, clearcoat: 0.8, envMap: room, envMapIntensity: 0.5 });

const add = (geo: BufferGeometry, m: Material, x: number, y: number, z: number, to: Object3D = rig) => {
  const o = new Mesh(geo, m);
  o.position.set(x, y, z);
  to.add(o);
  return o;
};
const rounded = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r);
// A cylinder along the x axis.
const axial = (r: number, len: number, seg = 32) => new CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);

const rig = new Group();
scene.add(rig);

// The bed: two ways with a gap, ground tops, and two cast feet.
for (const z of [-0.22, 0.22]) {
  add(rounded(5.6, 0.3, 0.26, 0.03), paint, 0.05, BED_Y - 0.15, z);
  add(new BoxGeometry(5.56, 0.012, 0.22), ground, 0.05, BED_Y + 0.001, z);
}
for (const x of [-2.35, 2.45]) add(rounded(0.5, 0.5, 0.95, 0.05), paint, x, BED_Y - 0.5, 0);

// The headstock: a cast housing, a belt cover, the controls, the outboard handwheel.
add(rounded(0.95, 1.28, 0.95, 0.09), paint, HEAD_X - 0.475, BED_Y + 0.64, 0);
add(rounded(0.7, 0.32, 0.8, 0.12), paint, HEAD_X - 0.5, BED_Y + 1.38, 0);
add(axial(0.21, 0.08), paint, HEAD_X - 0.02, 0, 0);
const panel = add(rounded(0.42, 0.5, 0.06, 0.02), oxide, HEAD_X - 0.48, BED_Y + 0.45, 0.48);
const dial = add(new CylinderGeometry(0.09, 0.1, 0.06, 32).rotateX(Math.PI / 2), knob, 0, 0.08, 0.06, panel);
add(new BoxGeometry(0.02, 0.07, 0.02), ground, 0, 0.05, 0.035, dial);
add(new CylinderGeometry(0.045, 0.045, 0.05, 24).rotateX(Math.PI / 2), green, -0.1, -0.14, 0.05, panel);
add(new CylinderGeometry(0.055, 0.055, 0.06, 24).rotateX(Math.PI / 2), red, 0.1, -0.14, 0.05, panel);

// Turning parts: the spindle nose, the drive spur, the outboard handwheel.
add(axial(0.13, 0.14), ground, HEAD_X + 0.07, 0, 0, spinning);
for (let i = 0; i < 4; i++) add(axial(0.135, 0.008), oxide, HEAD_X + 0.02 + i * 0.03, 0, 0, spinning);
add(axial(0.12, 0.05), ground, -LEN / 2 - 0.035, 0, 0, spinning);
// Four spur prongs bite into the end grain; a centre pin holds the middle.
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2;
  const prong = add(new BoxGeometry(0.03, 0.08, 0.02), ground, -LEN / 2 + 0.005, Math.cos(a) * 0.06, Math.sin(a) * 0.06, spinning);
  prong.rotation.x = a;
}
add(new ConeGeometry(0.02, 0.06, 12).rotateZ(-Math.PI / 2), ground, -LEN / 2 + 0.01, 0, 0, spinning);
const wheel = add(new TorusGeometry(0.24, 0.035, 12, 48).rotateY(Math.PI / 2), oxide, HEAD_X - 1.02, 0, 0, spinning);
add(axial(0.06, 0.1), oxide, 0, 0, 0, wheel);
for (let i = 0; i < 3; i++) {
  const spoke = add(new CylinderGeometry(0.015, 0.015, 0.24), oxide, 0, 0, 0, wheel);
  spoke.rotation.x = i * Math.PI / 3;
}

// The tailstock: body, barrel, quill, handwheel, lock lever, live centre.
add(rounded(0.62, 0.86, 0.62, 0.07), paint, TAIL_X + 0.45, BED_Y + 0.43, 0);
add(axial(0.17, 0.62), paint, TAIL_X + 0.45, 0, 0);
add(axial(0.09, 0.3), ground, TAIL_X + 0.06, 0, 0);
const hand = add(new TorusGeometry(0.16, 0.022, 10, 40).rotateY(Math.PI / 2), oxide, TAIL_X + 0.82, 0, 0);
for (let i = 0; i < 3; i++) {
  const spoke = add(new CylinderGeometry(0.012, 0.012, 0.32), oxide, 0, 0, 0, hand);
  spoke.rotation.x = i * Math.PI / 3;
}
add(axial(0.04, 0.1), oxide, -0.04, 0, 0, hand);
add(new CylinderGeometry(0.022, 0.022, 0.12).rotateZ(Math.PI / 2), knob, 0.05, 0.14, 0, hand);
const lever = add(new CylinderGeometry(0.018, 0.018, 0.34), oxide, TAIL_X + 0.4, 0.22, 0.1);
lever.rotation.x = -0.9;
add(new CylinderGeometry(0.03, 0.03, 0.09), knob, 0, 0.19, 0, lever);
// The live centre: a bearing housing that stays, a cone that turns with the work.
add(axial(0.08, 0.08), ground, LEN / 2 + 0.07, 0, 0);
add(new ConeGeometry(0.06, 0.1, 24).rotateZ(Math.PI / 2), ground, LEN / 2 + 0.03, 0, 0, spinning);

// The banjo on the bed, its post, and the T rest along the work.
add(rounded(0.5, 0.14, 0.95, 0.04), paint, 0, BED_Y + 0.07, 0.15);
const lock = add(new CylinderGeometry(0.018, 0.018, 0.3), oxide, 0.3, BED_Y + 0.07, 0.45);
lock.rotation.z = Math.PI / 2 - 0.4;
add(new CylinderGeometry(0.03, 0.03, 0.08), knob, 0, 0.17, 0, lock);
const postTop = REST_Y - 0.1;
add(new CylinderGeometry(0.075, 0.075, postTop - BED_Y - 0.14, 24), ground, 0, (postTop + BED_Y + 0.14) / 2, REST_BAR_Z);
add(new CylinderGeometry(0.1, 0.1, 0.06, 24), oxide, 0, BED_Y + 0.17, REST_BAR_Z);
add(new CylinderGeometry(0.11, 0.075, 0.08, 24), paint, 0, postTop + 0.02, REST_BAR_Z);
// The rest bar: a round top on a thin web; the gouge rides the top.
add(axial(0.03, LEN + 0.1), ground, 0, REST_Y - 0.03, REST_BAR_Z);
add(new BoxGeometry(LEN + 0.06, 0.08, 0.035), paint, 0, REST_Y - 0.08, REST_BAR_Z + 0.005);
