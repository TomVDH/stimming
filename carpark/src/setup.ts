// The stage, the canvas, the renderer and the intro.
import { ACESFilmicToneMapping, PCFShadowMap } from 'three';
import { WebGPURenderer } from 'three/webgpu';
import { startRenderer } from '../../shared/backend.js';
import { stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { state } from './state.ts';

mark('libs');

export const TOY = 'carpark';
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
export const markReady = () => mark('first-frame');
// The intro holds until the page, the font and the first frame are ready.
export let held = true;
playIntro({ ready: pageReady() }).finally(() => { held = false; });
mark('build');

export const stage = document.getElementById('stage')!;
/** The picture of the garage before this one, after a new pick. */
export const old = stage.querySelector('.still');
export const fail = () => { old?.remove(); stage.querySelector<HTMLElement>('.fail')!.hidden = false; };
// An error in the build shows the fail line and frees the intro.
addEventListener('error', () => { if (!state.ready) { fail(); markReady(); } });
const first = document.createElement('canvas');
first.setAttribute('aria-hidden', 'true');
// The new garage lies over the last one's picture.
if (old) old.after(first); else stage.prepend(first);
export let renderer: WebGPURenderer;
try {
  // WebGPU, or WebGL 2 where it is missing. The picture pass smooths the edges itself.
  ({ renderer } = await startRenderer(WebGPURenderer, { canvas: first, antialias: false, powerPreference: 'high-performance' }));
} catch (err) {
  fail();
  markReady();
  throw err;
}
// A failed WebGPU start puts a new canvas in the page.
export const canvas = renderer.domElement;
// three.js runs an empty frame callback without end; loop.ts asks for its own frames.
(renderer as unknown as { _animation: { stop(): void } })._animation.stop();
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
// PCF honours the light's shadow radius, for a soft edge.
renderer.shadowMap.type = PCFShadowMap;
