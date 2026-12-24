// The stage, the canvas, the renderer and the intro.
import { ACESFilmicToneMapping, PCFShadowMap, WebGLRenderer } from 'three';
import { stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { state } from './state.ts';

mark('libs');

export const TOY = 'transit';
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
export const markReady = () => mark('first-frame');
// The intro holds until the page, the font and the first frame are ready.
export let held = true;
playIntro({ ready: pageReady() }).finally(() => { held = false; });
mark('build');

export const stage = document.getElementById('stage')!;
export const fail = () => { stage.querySelector<HTMLElement>('.fail')!.hidden = false; };
// An error in the build shows the fail line and frees the intro.
addEventListener('error', () => { if (!state.ready) { fail(); markReady(); } });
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
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
// PCF honours the light's shadow radius, for a soft edge.
renderer.shadowMap.type = PCFShadowMap;
