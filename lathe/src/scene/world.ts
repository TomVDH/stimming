// The scene, the camera and the lights. The lathe itself lives in rig.ts.
// The spin axis is the x axis; the headstock stands at -x.
import { Color, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene } from 'three';

// The blank: length and start radius in scene units.
export const LEN = 3;
export const R0 = 0.42;
// The tool rest: the height of its top under the axis, and its distance in front.
export const REST_Y = -0.11;
export const REST_Z = R0 + 0.14;
// The rest bar's centre line; the gouge rides its top.
export const REST_BAR_Z = REST_Z + 0.02;

export const scene = new Scene();
scene.background = new Color(0x15120f);
export const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 60);

// A soft fill and one key from above and in front.
scene.add(new HemisphereLight(0xdcd6cc, 0x2a241e, 0.9));
const key = new DirectionalLight(0xfff1dc, 2.4);
key.position.set(-2.5, 5, 4);
scene.add(key);
const rim = new DirectionalLight(0xbcd0ff, 0.6);
rim.position.set(3, 2, -4);
scene.add(rim);

// The parts that turn with the piece; the rig adds its own.
export const spinning = new Group();
scene.add(spinning);
