// The scene, the camera and the lights. The lathe itself lives in rig.ts.
// The spin axis is the x axis; the headstock stands at -x.
import { Color, DirectionalLight, Fog, Group, HemisphereLight, PerspectiveCamera, Scene, SpotLight } from 'three';

// The blank: length and start radius in scene units.
export const LEN = 3;
export const R0 = 0.42;
// The tool rest: the height of its top under the axis, and its distance in front.
export const REST_Y = -0.11;
export const REST_Z = R0 + 0.14;
// The rest bar's centre line; the gouge rides its top.
export const REST_BAR_Z = REST_Z + 0.02;

export const scene = new Scene();
scene.background = new Color(0x1c1712);
// Far parts of the shop fade into the warm dark.
scene.fog = new Fog(0x1c1712, 9, 22);
export const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 60);

// A dim shop: a cool sky fill over warm wood, a window from the front left, a faint rim.
// The machine lamp (lamp.ts) leads.
export const fill = new HemisphereLight(0xcfd6e0, 0x3a2a1c, 0.6);
const daylight = new DirectionalLight(0xdfe8ff, 0.55);
daylight.position.set(-2.5, 5, 4);
const rim = new DirectionalLight(0xbcd0ff, 0.35);
rim.position.set(3, 2, -4);
scene.add(fill, daylight, rim);
// A soft warm wash from a ceiling light falls on the wall and the bench.
const wash = new SpotLight(0xffd2a0, 7, 0, 0.95, 1, 2);
wash.position.set(1.4, 2.8, 2.2);
wash.target.position.set(0.4, 0.2, -1.55);
scene.add(wash, wash.target);

// The parts that turn with the piece; the rig adds its own.
export const spinning = new Group();
scene.add(spinning);
