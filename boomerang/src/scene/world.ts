// The scene, the camera and the late sun.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { DAYTIME_FX } from '../../../shared/daytime-fx.js';
import { DEV_ROWS } from '../../../shared/devrows.js';
import { fxPreset, fxStored } from '../../../shared/fx-presets.js';
import { fxValues } from '../../../shared/fxrows.js';

const TOY = 'boomerang';
// Daytime's values: the hour sets the sky palette and the light.
// The toy keeps its own sun direction.
export const LIGHT = fxValues(DAYTIME_FX, TOY);
// Sky's values: the cloud cover. The module default, then the presets, then Dev.
const cover0 = Number(DEV_ROWS.sky.rows.find(r => r[0] === 'skCover')![5]);
export const SKYV: Record<string, number> = { skCover: cover0, ...fxPreset(TOY, 'sky'), ...fxStored(TOY, 'sky', ['skCover']) };
let day = dayAt(LIGHT.hour);
const rgb = (c: number[]) => new Color().setRGB(c[0], c[1], c[2]);
// The haze takes the horizon's colour, halfway round from the sun.
export const HAZE = rgb(day.sky.band).lerp(rgb(day.sky.anti), 0.5);
export const scene = new Scene();
const fog = new Fog(HAZE.getHex(), 35, 230);
scene.fog = fog;
export const camera = new PerspectiveCamera(58, 16 / 9, 0.05, 400);
camera.rotation.order = 'YXZ';
// The camera is in the scene, so the held boomerang draws.
scene.add(camera);

// The sun stands low, to the front left, for long shadows.
export const SUN = new Vector3(-0.82, 0.25, -0.42).normalize();
// The toy's own levels for the key light and the fill.
const KEY = 5.8, FILL = 0.85;

// The fill takes the sky's zenith colour; the ground colour is the grass.
const fill = new HemisphereLight(rgb(day.ambient), 0x6b5428, FILL);
scene.add(fill);
export const sun = new DirectionalLight(rgb(day.light), KEY * day.level);
sun.position.copy(SUN).multiplyScalar(110);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 2.5;
// The shadow box takes in the trees that throw shadow on the field.
const box = sun.shadow.camera;
box.left = box.bottom = -60;
box.right = box.top = 60;
box.near = 20;
box.far = 220;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.05;
scene.add(sun);

// The sky follows the light; sky.ts adds itself here.
type Palette = ReturnType<typeof dayAt>['sky'];
const followers: ((sky: Palette) => void)[] = [];
export const onLight = (fn: (sky: Palette) => void) => { followers.push(fn); };

// Sets the light, the haze and the sky for LIGHT.hour and SKYV.
export function relight() {
  day = dayAt(LIGHT.hour);
  sun.color.setRGB(day.light[0], day.light[1], day.light[2]);
  sun.intensity = KEY * day.level;
  fill.color.setRGB(day.ambient[0], day.ambient[1], day.ambient[2]);
  HAZE.copy(rgb(day.sky.band)).lerp(rgb(day.sky.anti), 0.5);
  fog.color.copy(HAZE);
  for (const fn of followers) fn(day.sky);
}
