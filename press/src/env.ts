// A soft room for reflections: no file, built from boxes at start.
import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from './setup.ts';

const pmrem = new PMREMGenerator(renderer);
export const room = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
