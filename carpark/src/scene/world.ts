// The scene, the camera and the lights. Each garage folder adds its own building.
// The ground is y 0; the open face looks along +z.
import { DirectionalLight, Group, HemisphereLight, type Mesh, PerspectiveCamera, Scene } from 'three';
import { type N, T } from '../gpu.ts';
import { site } from '../site.ts';
import { back } from './tone.ts';

export const scene = new Scene();
scene.background = back;
// The street's far ends melt into the stage. The power evens the mix out on the screen.
(scene as N).fogNode = T.fog(T.uniform(back), T.rangeFogFactor(110, 190).oneMinus().pow(1.4).oneMinus());
/** Each door's street and its machines, in street places. Doors with the same turn share one group. */
export const roads: Group[] = [];
for (const { turn } of site.doors) {
  const twin = roads.find(o => o.rotation.y === turn), road = twin ?? new Group();
  road.rotation.y = turn;
  if (!twin) scene.add(road);
  roads.push(road);
}
/** The solid ground of a garage. A tap stops at it. */
export const blocks: Mesh[] = [];
export const camera = new PerspectiveCamera(30, 16 / 9, 0.5, 300);

// A soft sky fill, one key from the front left, a cool rim.
// light.ts sets their levels from the hour.
export const fill = new HemisphereLight(0xd6dde6, 0x2a2622, 0.8);
export const key = new DirectionalLight(0xfff1e0, 2.0);
key.position.set(-14, 30, 26);
key.castShadow = true;
// The shadow box fits the garage and the near end of its street.
key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, site.sun);
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.04;
export const rim = new DirectionalLight(0xbcd0ff, 0.5);
rim.position.set(20, 12, -20);
scene.add(fill, key, rim);
