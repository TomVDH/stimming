// The stage, the canvas, the renderer and the intro.
import { ACESFilmicToneMapping, Vector3, WebGLRenderer } from 'three';
import { stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

mark('libs');

export const TOY = 'albedo';
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
export const markReady = () => mark('first-frame');
playIntro({ ready: pageReady(9000) });
mark('build');

export const stage = document.getElementById('stage')!;
export const fail = () => { stage.querySelector<HTMLElement>('.fail')!.hidden = false; };
export const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
export let renderer: WebGLRenderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  fail();
  markReady();
  throw err;
}
renderer.toneMapping = ACESFilmicToneMapping;

// The scene's shared uniforms. The Megacity reads the first five.
// Light values carry the exposure, so the shaders add no scale.
export const U = {
  uFogC: { value: new Vector3() },
  uSky: { value: new Vector3() },
  uCam: { value: new Vector3() },
  uKeyD: { value: new Vector3(0, 1, 0) },
  uKeyC: { value: new Vector3() },
  uBounce: { value: new Vector3() },
  uSunD: { value: new Vector3(0, 1, 0) },
  // The sun's disc, in the frame's light.
  uSunC: { value: new Vector3() },
  uSunE: { value: 0 },
  uExpo: { value: 1 },
  uEye: { value: 0.1 },
  // The town haze per metre at sea level, and the smoke's optical depth.
  uHaze: { value: 1 / 36000 },
  uSmoke: { value: 0.04 },
  // The fog layer from weather(): density per metre at sea level, its height in metres, its colour.
  uFogD: { value: 0 },
  uFogH: { value: 200 },
  uFogL: { value: new Vector3() },
  // The lamps' share of their night level: 0 by day, 1 from civil dusk.
  uLampK: { value: 0 },
  // The clock's night: its share, the moon's direction, the stars, their clock.
  uNight: { value: 0 },
  uMoonD: { value: new Vector3(0, 1, 0) },
  uStars: { value: 0 },
  uStarT: { value: 0 },
};
