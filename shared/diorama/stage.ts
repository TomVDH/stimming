// A diorama's page: the stage, the canvas, the renderer, the intro, and the state of the frame loop.
import { PCFShadowMap, WebGLRenderer } from 'three';
import { stage as mark, pageReady } from '../stim.js';
import { intro as playIntro } from '../intro.js';

/** Makes the canvas in #stage. An error in the build shows the stage's .fail line and frees the intro. */
export function makeStage() {
  mark('libs');
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  const state = { visible: true, raf: 0, lastT: 0, ready: false };
  const markReady = () => mark('first-frame');
  // The intro holds until the page, the font and the first frame are ready.
  let held = true;
  playIntro({ ready: pageReady(60000) }).finally(() => { held = false; });
  mark('build');

  const stage = document.getElementById('stage')!;
  const fail = () => { stage.querySelector<HTMLElement>('.fail')!.hidden = false; };
  addEventListener('error', () => { if (!state.ready) { fail(); markReady(); } });
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    fail();
    markReady();
    throw err;
  }
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  // PCF honours the light's shadow radius, for a soft edge.
  renderer.shadowMap.type = PCFShadowMap;
  // held() is true while the intro plays.
  return { stage, canvas, renderer, state, fail, markReady, held: () => held };
}
export type Stage = ReturnType<typeof makeStage>;
