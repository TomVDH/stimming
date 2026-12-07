// The scene, the camera and the lights. One scene unit is 1 cm.
import { Color, Fog, Group, HemisphereLight, PerspectiveCamera, Scene, SpotLight, Vector3 } from 'three';
import { bake } from '../env.ts';

export const scene = new Scene();
scene.background = new Color(0x1b1511);
scene.fog = new Fog(0x1b1511, 30, 60);
bake(scene);
scene.environmentIntensity = 0.3;
export const camera = new PerspectiveCamera(28, 16 / 9, 0.5, 120);

// A dim room: a cool fill over a warm desk.
export const fill = new HemisphereLight(0xcfd6e0, 0x3a2a1c, 0.55);
// The one desk lamp, high at the left.
export const lamp = new SpotLight(0xffd9a8, 900, 0, 0.7, 0.8, 2);
lamp.position.set(-8, 14, 6);
lamp.target.position.set(0, 1, 0.5);
lamp.castShadow = true;
lamp.shadow.mapSize.set(1024, 1024);
lamp.shadow.radius = 4;
lamp.shadow.bias = -0.0004;
lamp.shadow.camera.near = 6;
lamp.shadow.camera.far = 40;
scene.add(fill, lamp, lamp.target);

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
