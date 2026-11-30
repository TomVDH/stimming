// Load order: state runs first.
import './state.ts';
import * as THREE from 'three';
import { stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';

mark('libs');

export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
export const markReady = () => mark('first-frame');
// The intro holds until the page, the font and the first frame are ready.
// The ride holds still until the intro clears, so it starts in the tunnel.
export let held = true;
playIntro({ ready: pageReady() }).finally(() => { held = false; });
mark('build');

/* ---------- settings ---------- */
// The toy's folder name, read from the page address, as the intro reads it.
// Every page on this engine keeps its own settings.
const parts = location.pathname.split('/').filter(Boolean);
if (parts.length && parts[parts.length - 1].endsWith('.html')) parts.pop();
export const TOY = parts[parts.length - 1] || 'trainride';
// Settings persist per browser; storage is optional.
const saved = (k: string) => { try { return localStorage.getItem(`stimming.${TOY}.${k}`); } catch { return null; } };
export const save = (k: string, v: string | number | boolean) => { try { localStorage.setItem(`stimming.${TOY}.${k}`, String(v)); } catch { /* storage is optional */ } };
export const opts = {
  // The ride opens clear; Drift then moves the weather on by itself.
  mode: 'clear',
  drift: saved('drift') !== '0',
  express: saved('express') === '1',
  wet: saved('wet') || '1',
  speed: saved('speed') != null ? +saved('speed')! : 0.6,
  time: saved('time') || 'night',
};
// The five hours, in order; an old saved 'day' reads as afternoon.
export const HOUR_KEYS = ['morning', 'noon', 'afternoon', 'evening', 'night'];
if (opts.time === 'day') opts.time = 'afternoon';
// QA can open a look with ?time=, ?mode= and ?x=; these are not saved.
export const qs = new URLSearchParams(location.search);
if (qs.get('time')) opts.time = qs.get('time')!;
if (qs.get('mode')) opts.mode = qs.get('mode')!;
// The Speed slider maps to cruise speed in metres per second.
export const cruise = (v: number) => v * 45;

export const stage = document.getElementById('stage')!;
export const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
export let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
  markReady();
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
