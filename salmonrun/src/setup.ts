import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { initPage, pageReady, stage } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

// The Dev camera rows edit one shot of keeper/shots.ts at a time.
// eye and look are world metres; x runs downstream, y up, z to the viewer.
const CAM = { ex: -4.5, ey: 6.5, ez: 8.5, lx: -4, ly: 0.3, lz: -1.5, fov: 50 };
export type CamKey = keyof typeof CAM;

// The Dev rows' hooks; view/camera, view/model and loop.ts fill them.
export const camHooks: { set?(key: CamKey, v: number): void; copy?(): void; shot?(id: string): void } = {};
// The Dev fish lineup; view/director fills it.
export const fishHooks: { lineup?(on: boolean): void } = {};

// The bar's piece choice; play/place.ts fills it.
export const placeHooks: { pick?(v: string): void } = {};

// The bar's way into the year; loop.ts fills it.
export const yearHooks: { next?(): void; look?(): void } = {};
export const modelHooks: { view?(v: string): void; mesh?(on: boolean): void; tracers?(on: boolean): void; flow?(q: number): void } = {};

// The first discharge in cubic metres per second.
export const FLOW = 2;
// Trees, ferns, nurse logs and the bear stay off while the creek's look is worked on.
// Tom, 2026-11-29: "take off decor -- lets just keep the creek".
export const DECOR = false;

// One Dev slider for the camera.
const camRow = (key: CamKey, label: string, min: number, max: number, step: number) =>
  ({ type: 'slider' as const, id: `cam-${key}`, group: 'Camera', label, min, max, step, value: CAM[key], onInput: (v: number) => camHooks.set?.(key, v) });

export const ui = initPage({
  id: 'salmonrun',
  bar: {
    // Piece: Touch the water, or place a log, a boulder or gravel (summer only).
    choice: {
      label: 'Piece', value: 'touch', display: 'segments',
      options: [{ value: 'touch', label: 'Touch' }, { value: 'log', label: 'Log' }, { value: 'boulder', label: 'Boulder' }, { value: 'gravel', label: 'Gravel' }],
      onPick: (v: string) => placeHooks.pick?.(v),
    },
    // Next season: the year jumps to the start of the next one.
    // Free look: the camera is yours until you press it again.
    actions: [
      { verb: 'skip', label: 'Next season', key: 'N', onPress: () => yearHooks.next?.() },
      { verb: 'look', label: 'Free look', key: 'F', onPress: () => yearHooks.look?.() },
    ],
    // Dev: the flow model's own views, and the camera, with ?dev.
    dev: [
      { type: 'choice', id: 'model-view', group: 'Model', label: 'View', display: 'segments', value: 'scene',
        options: [{ value: 'scene', label: 'Scene' }, { value: 'depth', label: 'Depth' }, { value: 'speed', label: 'Speed' }, { value: 'froude', label: 'Froude' }],
        onPick: (v: string) => modelHooks.view?.(v) },
      { type: 'toggle', id: 'model-mesh', group: 'Model', label: 'Mesh', value: false, onToggle: (on: boolean) => modelHooks.mesh?.(on) },
      { type: 'toggle', id: 'model-tracers', group: 'Model', label: 'Tracers', value: false, onToggle: (on: boolean) => modelHooks.tracers?.(on) },
      { type: 'toggle', id: 'fish-lineup', group: 'Fish', label: 'Fish look', hint: 'One fish of each kind, still, where the camera looks', value: false, onToggle: (on: boolean) => fishHooks.lineup?.(on) },
      { type: 'slider', id: 'model-flow', group: 'Model', label: 'Discharge (m³/s)', min: 0.25, max: 8, step: 0.25, value: FLOW, onInput: (v: number) => modelHooks.flow?.(v) },
      { type: 'choice', id: 'cam-shot', group: 'Camera', label: 'Shot', display: 'stepper', value: 'auto',
        options: ['auto', 'plan', 'follow', 'leap', 'wide', 'gravel', 'shallows'].map(v => ({ value: v, label: v })),
        onPick: (v: string) => camHooks.shot?.(v) },
      camRow('ex', 'Eye downstream', -24, 24, 0.1),
      camRow('ey', 'Eye up', 0.3, 12, 0.05),
      camRow('ez', 'Eye toward you', -12, 16, 0.1),
      camRow('lx', 'Look downstream', -24, 24, 0.1),
      camRow('ly', 'Look up', -2, 4, 0.05),
      camRow('lz', 'Look toward you', -12, 12, 0.1),
      camRow('fov', 'Lens (fov)', 15, 80, 0.5),
      { type: 'button', id: 'cam-copy', group: 'Camera', label: 'Shot line', text: 'Copy', onClick: () => camHooks.copy?.() },
    ],
    help: [
      ['click', 'Touch the water, or place the chosen piece'],
      ['drag', 'Lay a log, or paint gravel'],
      ['click', 'Pick up a piece placed this summer'],
      ['n', 'Next season'],
      ['f', 'Free look: drag to turn, scroll to zoom, right-drag to pan; F again to let go'],
    ],
  },
});

// The intro holds until the page, its font and the first frame are in.
// The cap keeps a failed boot from holding the intro.
playIntro({ ready: pageReady(12000) });

export const stageEl = document.getElementById('stage')!;
const failEl = stageEl.querySelector<HTMLElement>('.fail')!;

export let renderer: WebGLRenderer;

// Shows the fail line and hides the canvas and the controls.
// Without a text, the line keeps its WebGL 2 text.
export function fail(text?: string): void {
  if (text) failEl.textContent = text;
  failEl.hidden = false;
  // A failure frees the intro, so the fail line shows.
  stage('first-frame');
  if (renderer) renderer.domElement.style.visibility = 'hidden';
  ui.hideControls();
}

try {
  renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  fail();
  throw err;
}
renderer.setClearColor(0x1b2420, 1);
stageEl.prepend(renderer.domElement);

// The solve needs a float target it can draw to.
export const fullFloat = renderer.extensions.has('EXT_color_buffer_float');
if (!fullFloat && !renderer.extensions.has('EXT_color_buffer_half_float')) {
  fail();
  throw new Error('salmonrun: no float render target');
}

let failed = false;
// A boot failure shows the line and logs the error once.
export function bootFail(err: unknown): void {
  if (failed) return;
  failed = true;
  fail('Salmon run could not start.');
  console.error(err);
}
// Until the boot ends, the first uncaught error is a boot failure.
// preventDefault stops a second report of that error.
const onError = (e: ErrorEvent): void => {
  if (failed) return;
  e.preventDefault();
  bootFail(e.error ?? e.message);
};
addEventListener('error', onError);
// main.ts ends the boot after the first frame.
export function booted(): void {
  removeEventListener('error', onError);
}

// A lost context shows the fail line.
// preventDefault lets the browser give the context back.
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  fail('Salmon run lost its WebGL context. Reload the page.');
});

export const scene = new Scene();
export const camera = new PerspectiveCamera(CAM.fov, 1, 0.1, 200);

// Each module adds the GPU objects it owns with onLeave.
const leaveFns: (() => void)[] = [];
export const onLeave = (fn: () => void): void => { leaveFns.push(fn); };
// A page that goes into the back-forward cache keeps everything.
addEventListener('pagehide', (e) => {
  if (e.persisted) return;
  for (const fn of leaveFns) fn();
  renderer.dispose();
});
