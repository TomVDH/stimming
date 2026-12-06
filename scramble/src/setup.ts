// The stage, the canvas, the renderer and the intro.
import { ACESFilmicToneMapping, PCFSoftShadowMap, WebGLRenderer } from 'three';
import { stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

mark('libs');

export const TOY = 'scramble';
export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
export const markReady = () => mark('first-frame');
// The intro holds until the page, the font and the first frame are ready.
export let held = true;
playIntro({ ready: pageReady() }).finally(() => { held = false; });
mark('build');

// Settings persist per browser; storage is optional.
export const saved = (k: string) => { try { return localStorage.getItem(`stimming.${TOY}.${k}`); } catch { return null; } };
export const save = (k: string, v: string | number | boolean) => { try { localStorage.setItem(`stimming.${TOY}.${k}`, String(v)); } catch { /* storage is optional */ } };
export const qs = new URLSearchParams(location.search);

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
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;
