// Renderer setup for Havoc (three r187): WebGPU first, WebGL 2 as the fallback.
import * as THREE from 'three/webgpu';
import WebGPU from 'three/addons/capabilities/WebGPU.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SunLightNode } from 'three/addons/lights/SunLightNode.js';
import { forceGL } from '../../../shared/backend.js';
import type { TierName } from '../engine/quality.ts';

interface RendererOpts {
  tier?: TierName;
  debug?: boolean;
  webgl?: boolean;
}
export interface LostInfo {
  reason?: string | null;
  message: string;
}

// SunLight needs its node registered before the first compile.
SunLight.registerNode(SunLightNode);

export async function createRenderer(canvas: HTMLCanvasElement, { tier = 'high', debug = true, webgl = false } = {}) {
  // Without WebGPU three draws on WebGL 2; the flag skips a doomed adapter request.
  // Zen and Firefox take WebGL 2 too, by the shared rule.
  const forceWebGL = webgl || forceGL(location.search, navigator.userAgent) || !WebGPU.isAvailable();
  if (forceWebGL && !document.createElement('canvas').getContext('webgl2')) throw new Error('Neither WebGPU nor WebGL 2 is available');
  const renderer = new THREE.WebGPURenderer({ canvas, forceWebGL, antialias: false, powerPreference: 'high-performance', trackTimestamp: debug });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // Each pipeline pass would reset the counters; the app resets once per frame.
  renderer.info.autoReset = false;
  await renderer.init();

  const timer = new THREE.Timer();
  timer.connect(document);

  const lostHandlers: ((info: LostInfo) => void)[] = [];
  renderer.onDeviceLost = (info) => { for (const fn of lostHandlers) fn(info); };

  // A zero size breaks the aspect ratio, so the call is refused.
  function resize(w: number, h: number) {
    if (!(w > 0 && h > 0)) return false;
    renderer.setSize(w, h, false);
    return true;
  }

  return { renderer, timer, tier, resize, onDeviceLost: (fn: (info: LostInfo) => void) => lostHandlers.push(fn) };
}

export function showBanner(text: string, actionLabel: string, action: () => void) {
  document.querySelector('.banner')?.remove();
  const el = document.createElement('div');
  el.className = 'banner';
  el.setAttribute('role', 'alert');
  el.textContent = text;
  if (actionLabel) {
    const btn = document.createElement('button');
    btn.textContent = actionLabel;
    btn.addEventListener('click', action);
    el.append(btn);
  }
  document.body.append(el);
  return el;
}
