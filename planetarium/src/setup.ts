// The stage, the canvas, storage and the intro.
import { stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

mark('libs');

export const TOY = 'planetarium';
export const markReady = () => mark('first-frame');
// A slow machine compiles for many seconds; the intro holds for it.
export const introDone = playIntro({ ready: pageReady(15000) });
mark('build');

// Settings persist per browser; storage is optional.
export const saved = (k: string) => { try { return localStorage.getItem(`stimming.${TOY}.${k}`); } catch { return null; } };
export const save = (k: string, v: string | number | boolean) => { try { localStorage.setItem(`stimming.${TOY}.${k}`, String(v)); } catch { /* storage is optional */ } };
export const qs = new URLSearchParams(location.search);

// The page's own HTML holds the stage.
export const stage = document.getElementById('stage')!;
export const fail = () => { stage.querySelector<HTMLElement>('.fail')!.hidden = false; };
export const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
