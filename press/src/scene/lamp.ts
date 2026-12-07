// The one lamp: an enamel pendant over the bed, on a cord from the dark.
// Its warm spot lights the work and throws the shadows.
import {
  BackSide, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, Object3D, SphereGeometry, SpotLight, Vector2, Vector3,
} from 'three';
import { room } from '../env.ts';
import { scene } from './world.ts';

// The lamp light: warm, about 2700 K. power is in candela.
export const LAMP = { power: 70, angle: 0.72, soft: 0.7, color: 0xffc48a };
export type LampKey = 'power' | 'angle' | 'soft';

const enamel = new MeshPhysicalMaterial({ color: 0x33403a, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, envMap: room, envMapIntensity: 0.6, side: DoubleSide });
const cordMat = new MeshPhysicalMaterial({ color: 0x151515, roughness: 0.7 });
// The inside of the shade and the bulb glow with the lamp, not with the room.
const inner = new MeshBasicMaterial({ color: 0xffe6c2, side: BackSide });
const bulb = new MeshBasicMaterial({ color: 0xfff4e2 });
// No part of the lamp blocks its own light.
const noShadow = (o: Object3D) => { o.userData.noShadow = true; return o; };

// Where the shade hangs, and the point it lights.
const HANG = new Vector3(0.2, 3.5, 1.6);
const AIM = new Vector3(0.35, 0.3, 0.1);

export const lamp = new Group();
lamp.position.copy(HANG);
// The shade tips a little toward the bed.
lamp.lookAt(AIM);
scene.add(lamp);
const profile = [[0.04, 0], [0.07, 0.03], [0.16, 0.1], [0.3, 0.2], [0.34, 0.24], [0.345, 0.25]].map(([r, y]) => new Vector2(r, y));
// The cone opens along +z, toward the target.
const shade = new Mesh(new LatheGeometry(profile, 48).rotateX(Math.PI / 2), enamel);
const lining = new Mesh(new LatheGeometry(profile.map(v => new Vector2(v.x * 0.97, v.y + 0.004)), 48).rotateX(Math.PI / 2), inner);
const globe = new Mesh(new SphereGeometry(0.07, 20, 14), bulb);
globe.position.z = 0.12;
const cap = new Mesh(new CylinderGeometry(0.045, 0.06, 0.08, 20).rotateX(Math.PI / 2), enamel);
cap.position.z = -0.03;
lamp.add(noShadow(shade), noShadow(lining), noShadow(globe), noShadow(cap));
// The cord runs straight up into the dark.
const cord = new Mesh(new CylinderGeometry(0.012, 0.012, 6, 8), cordMat);
cord.position.set(HANG.x, HANG.y + 3, HANG.z);
scene.add(noShadow(cord));

export const spot = new SpotLight(LAMP.color, LAMP.power, 0, LAMP.angle, LAMP.soft, 2);
spot.position.copy(HANG).addScaledVector(AIM.clone().sub(HANG).normalize(), 0.14);
spot.target.position.copy(AIM);
spot.castShadow = true;
spot.shadow.mapSize.set(2048, 2048);
spot.shadow.camera.near = 0.3;
spot.shadow.camera.far = 12;
spot.shadow.bias = -0.0004;
spot.shadow.normalBias = 0.02;
// A soft edge, as from a frosted bulb.
spot.shadow.radius = 4;
scene.add(spot, spot.target);

export function setLamp(k: LampKey, v: number) {
  LAMP[k] = v;
  spot.intensity = LAMP.power;
  spot.angle = LAMP.angle;
  spot.penumbra = LAMP.soft;
}
