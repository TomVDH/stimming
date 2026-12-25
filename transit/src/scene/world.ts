// The scene, the camera and the lights.
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';

export const DARK = new Color(0x15171a);
export const scene = new Scene();
scene.background = DARK.clone();
export const camera = new PerspectiveCamera(26, 16 / 9, 0.5, 900);
/** What stands on this layer lies under the street and casts no shadow. The view shows it, and the puddles' mirror skips it. */
export const DEEP = 1;
camera.layers.enable(DEEP);

/** The light levels; the Dev sheet (?dev) edits them. */
export const LIGHT = { key: 3.6, rear: 0, fill: 1.5 };
export const fill = new HemisphereLight(0xdfe4ea, 0x57544f, LIGHT.fill);
// By default the key comes over the viewer's left shoulder, so it reaches into the cut.
export const key = new DirectionalLight(0xfff4e6, LIGHT.key);
key.target.position.set(-7, 0, -26);
key.castShadow = true;
key.shadow.mapSize.set(4096, 2048);
key.shadow.bias = -0.0005;
// What gets a sharp shadow: the block and the square, from corner to corner.
const LOW = [-84, -2, -140], HIGH = [84, 25, 30], AWAY = 130;
const side = new Vector3(), rise = new Vector3(), at = new Vector3(), UP = new Vector3(0, 1, 0);
/** Points the key light. dir is the way to it. The shadow box fits the block from there. */
export function aimKey(dir: Vector3) {
  key.position.copy(key.target.position).addScaledVector(dir, AWAY);
  side.crossVectors(UP, dir).normalize();
  rise.crossVectors(dir, side);
  const c = key.shadow.camera, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 8; i++) {
    at.set(...[0, 1, 2].map(k => (i >> k & 1 ? HIGH : LOW)[k]) as [number, number, number]).sub(key.position);
    [at.dot(side), at.dot(rise), -at.dot(dir)].forEach((v, k) => { low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); });
  }
  Object.assign(c, { left: low[0], right: high[0], bottom: low[1], top: high[1], near: Math.max(1, low[2] - 20), far: high[2] + 5 });
  c.updateProjectionMatrix();
  // A wide texel needs more room over a slope.
  key.shadow.normalBias = 0.1 * Math.max(1, (high[1] - low[1]) / 2048 / 0.059, (high[0] - low[0]) / 4096 / 0.059);
}
aimKey(new Vector3(-36, 47, 86).normalize());
// The rear light shows the block from behind. It casts no shadow.
export const rear = new DirectionalLight(0xe6ecf5, LIGHT.rear);
rear.position.set(30, 30, -106);
rear.visible = LIGHT.rear > 0;
scene.add(fill, key, key.target, rear);
