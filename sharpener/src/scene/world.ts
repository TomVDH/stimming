// The scene, the camera and the lights. One scene unit is 1 cm.
import { Color, DirectionalLight, Fog, Group, HemisphereLight, PerspectiveCamera, Scene, SpotLight, Vector3 } from 'three';
import { bake } from '../env.ts';

export const scene = new Scene();
scene.background = new Color(0x150f0b);
// The far desk fades into the dim room.
scene.fog = new Fog(0x150f0b, 23, 48);
bake(scene);
scene.environmentIntensity = 0.4;
export const camera = new PerspectiveCamera(28, 16 / 9, 0.5, 120);

// A dim room: a soft fill over a warm desk.
export const fill = new HemisphereLight(0xb8c4dc, 0x3a2616, 0.5);
// A faint cool window from the front right keeps the near faces readable.
const sky = new DirectionalLight(0xc8d6ff, 0.6);
sky.position.set(6, 7, 10);
// The one desk lamp: its bulb, low at the left.
export const lamp = new SpotLight(0xffc98a, 360, 0, 0.95, 0.85, 2);
lamp.position.set(-7.7, 4.9, -1.3);
lamp.target.position.set(0.2, 0.8, 0.8);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.radius = 5;
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.02;
lamp.shadow.camera.near = 2.5;
lamp.shadow.camera.far = 40;
scene.add(fill, sky, lamp, lamp.target);

// The book, the sharpener and the pencil, turned a little toward the viewer.
export const rig = new Group();
rig.rotation.y = -0.35;
scene.add(rig);

// The pencil's height, and the pencil's way in, in rig terms.
export const AXIS_Y = 2.3;
export const MOUTH = new Vector3(1.3, AXIS_Y, 0);
// The blade's slot, where the shaving comes out.
export const SLOT = new Vector3(-0.2, 3.08, 0.2);
// The same points in the world.
export const toWorld = (v: Vector3) => v.clone().applyEuler(rig.rotation);
