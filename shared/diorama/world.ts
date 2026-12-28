// A diorama's scene, its camera and its lights: the sky's fill, the sun or the moon, and a rear light.
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { DAYLIGHT_FX } from './day-fx.js';

/** What stands on this layer lies under the street and casts no shadow. The view shows it, and the puddles' mirror skips it. */
export const DEEP = 1;
type Three = readonly [number, number, number];
/** The host's sizes. low and high are the corners of what gets a sharp shadow, and mid is the point that the sun aims at.
 * sun is the way to the sun at the start. rear is the place of the rear light. */
export interface WorldPlace { dark?: Color; low: Three; high: Three; mid: Three; sun: Three; rear: Three; values?: Record<string, number> }
// The sun stands this far from the point that it aims at, in metres.
const AWAY = 130;
const UP = new Vector3(0, 1, 0);

/** Makes the scene. values holds the knobs of DAYLIGHT_FX; day.ts sets the lights by the hour. */
export function makeWorld({ dark = new Color(0x15171a), low, high, mid, sun, rear: behind, values = { ...DAYLIGHT_FX.defaults } }: WorldPlace) {
  const scene = new Scene(), camera = new PerspectiveCamera(26, 16 / 9, 0.5, 900);
  scene.background = dark.clone();
  camera.layers.enable(DEEP);
  const fill = new HemisphereLight(0xdfe4ea, 0x57544f, values.sky), key = new DirectionalLight(0xfff4e6, values.sun);
  key.target.position.set(...mid);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 2048);
  key.shadow.bias = -0.0005;
  const side = new Vector3(), rise = new Vector3(), at = new Vector3();
  let slides = false;
  /** Points the key light. dir is the way to it. The shadow box fits the block from there. */
  function aimKey(dir: Vector3) {
    key.position.copy(key.target.position).addScaledVector(dir, AWAY);
    side.crossVectors(UP, dir).normalize();
    rise.crossVectors(dir, side);
    const c = key.shadow.camera, least = [Infinity, Infinity, Infinity], most = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      at.set(...[0, 1, 2].map(k => (i >> k & 1 ? high : low)[k]) as [number, number, number]).sub(key.position);
      [at.dot(side), at.dot(rise), -at.dot(dir)].forEach((v, k) => { least[k] = Math.min(least[k], v); most[k] = Math.max(most[k], v); });
    }
    // A map that moves keeps its edges on whole texels of the light's own space.
    const { width, height } = key.shadow.mapSize, tx = (most[0] - least[0]) / width, ty = (most[1] - least[1]) / height, px = key.position.dot(side), py = key.position.dot(rise);
    const dx = !slides ? 0 : Math.round((px + least[0]) / tx) * tx - px - least[0], dy = !slides ? 0 : Math.round((py + least[1]) / ty) * ty - py - least[1];
    Object.assign(c, { left: least[0] + dx, right: most[0] + dx, bottom: least[1] + dy, top: most[1] + dy, near: Math.max(1, least[2] - 20), far: most[2] + 5 });
    c.updateProjectionMatrix();
    // A wide texel needs more room over a slope.
    key.shadow.normalBias = 0.1 * Math.max(1, (most[1] - least[1]) / 2048 / 0.059, (most[0] - least[0]) / 4096 / 0.059);
  }
  aimKey(new Vector3(...sun).normalize());
  const way = new Vector3();
  /** Moves the sharp shadows along x, for a street that is longer than one shadow map. half is how far they reach to each side of x.
   * The map moves by whole texels, so no shadow crawls. True when it moved. */
  function follow(x: number, half: number): boolean {
    if (Math.abs(x - mid[0]) < half * 0.1 && low[0] === mid[0] - half) return false;
    slides = true;
    low = [x - half, low[1], low[2]];
    high = [x + half, high[1], high[2]];
    mid = [x, mid[1], mid[2]];
    way.copy(key.position).sub(key.target.position).normalize();
    key.target.position.set(...mid);
    aimKey(way);
    return true;
  }
  // The rear light shows the block from behind. It casts no shadow.
  const rear = new DirectionalLight(0xe6ecf5, values.rear);
  rear.position.set(...behind);
  /** Takes the rear light's level again. */
  const tune = () => { rear.intensity = values.rear; rear.visible = values.rear > 0; };
  tune();
  scene.add(fill, key, key.target, rear);
  return { dark, scene, camera, values, fill, key, rear, aimKey, follow, tune };
}
export type World = ReturnType<typeof makeWorld>;
