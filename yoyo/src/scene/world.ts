// The scene, the camera and the lights. The room lives in room.ts.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, PMREMGenerator, Scene } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from '../setup.ts';

export const scene = new Scene();
scene.background = new Color(0x241a14);
// The far room fades into a warm haze.
scene.fog = new Fog(0x241a14, 3, 8);
export const camera = new PerspectiveCamera(30, 16 / 9, 0.1, 30);

// A soft room reflection gives the lacquer its shine.
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
pmrem.dispose();

const fill = new HemisphereLight(0xffe2c4, 0x2a1a10, 0.7);
// One low warm key from the front left.
const key = new DirectionalLight(0xffcf9a, 2.2);
key.position.set(-1.6, 1.1, 1.8);
const rim = new DirectionalLight(0xbcd0ff, 0.8);
rim.position.set(1.8, 0.8, -1);
scene.add(fill, key, rim);
