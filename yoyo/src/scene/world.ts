// The near scene, the camera and the lights. The room lives in room.ts.
import { BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry } from 'three';
import { renderer } from '../setup.ts';

export const scene = new Scene();
export const camera = new PerspectiveCamera(30, 16 / 9, 0.1, 30);

renderer.shadowMap.enabled = true;
// PCF honours the light's shadow radius, for a soft edge.
renderer.shadowMap.type = PCFShadowMap;

// What the lacquer and brass mirror: a warm lamp, a cool window, a ceiling.
const shine = new Scene();
shine.add(new Mesh(new SphereGeometry(10, 32, 16), new MeshBasicMaterial({ color: 0x35271d, side: BackSide })));
function panel(color: number, power: number, w: number, h: number, x: number, y: number, z: number) {
  const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
  m.position.set(x, y, z);
  m.lookAt(0, 0, 0);
  shine.add(m);
}
panel(0xffb264, 7, 1.2, 1.4, 4, 0, -1.5);
panel(0x9db8ee, 2.2, 1.8, 2.4, -4, 1, 0.5);
panel(0xfff0dc, 2.6, 3, 1.2, 0.5, 3.5, 2.5);
const pmrem = new PMREMGenerator(renderer);
export const reflections = pmrem.fromScene(shine, 0.02).texture;
pmrem.dispose();
scene.environment = reflections;
scene.environmentIntensity = 0.6;

const fill = new HemisphereLight(0xffe6cc, 0x7a4630, 0.75);
// The key comes from the lamp side, a little in front.
const key = new DirectionalLight(0xffcb94, 2.1);
key.position.set(0.9, 0.8, 1.2);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 0.3, far: 4 });
key.shadow.radius = 4;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.004;
// The lamp behind rims the edges warm; the window cools the far side.
const rim = new DirectionalLight(0xffa860, 2.6);
rim.position.set(1.5, 0.1, -0.9);
const dusk = new DirectionalLight(0x93aee6, 0.8);
dusk.position.set(-1.6, 0.4, 0.2);
scene.add(fill, key, rim, dusk);
