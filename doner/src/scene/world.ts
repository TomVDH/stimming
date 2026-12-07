// The scene, the camera and the lights. The grill is in grill.ts.
// The spit is the y axis; the grill stands behind at -z.
import { Color, DirectionalLight, Fog, Group, HemisphereLight, PerspectiveCamera, Scene, SpotLight } from 'three';

// The meat: bottom and top height, and radius at each end.
export const MEAT_Y0 = -0.6;
export const MEAT_H = 1.2;
export const R_BOT = 0.2;
export const R_TOP = 0.34;
// The tray under the spit catches the slices.
export const TRAY = { y: -0.86, x: 0.48, z0: -0.22, z1: 0.62 };
// The counter top round the tray.
export const COUNTER_Y = -0.92;
// The board right of the tray: middle, size and height.
export const BOARD = { x: 0.86, z: 0.3, w: 0.56, d: 0.44, h: 0.025 };
export const BOARD_TOP = COUNTER_Y + BOARD.h;

export const scene = new Scene();
scene.background = new Color(0x110b08);
scene.fog = new Fog(0x110b08, 5, 14);
export const camera = new PerspectiveCamera(30, 16 / 9, 0.05, 40);

// Dim and warm: a low fill, a soft key, a warm rim.
// The burners and one lamp over the counter carry the scene.
export const fill = new HemisphereLight(0xffe2c4, 0x2a1a10, 0.35);
const key = new DirectionalLight(0xffdcb8, 1.0);
key.position.set(-2, 3, 4);
const rim = new DirectionalLight(0xffc89a, 0.8);
rim.position.set(2.5, 1.5, -3);
// The lamp over the counter lights the tray and the board.
export const lamp = new SpotLight(0xffc890, 5, 6, 0.75, 0.8, 2);
lamp.position.set(0.5, 1.7, 1.3);
lamp.target.position.set(0.4, -0.9, 0.3);
scene.add(fill, key, rim, lamp, lamp.target);

// The parts that turn with the spit.
export const spinning = new Group();
scene.add(spinning);
