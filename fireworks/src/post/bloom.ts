/* ---------- end water ---------- */

/* ---------- K2: bloom ---------- */
// Bloom on a float target; only bright sources cross the threshold.
// Fireworks runs it at full size; rung 2 of the ladder halves it.
// The look is the shared bloomPass: round falloff, smooth upsampling.
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import * as THREE from 'three';
import { quality } from '../../../shared/stim.js';
import { bloomPass } from '../../../shared/three-post.js';
import { game } from '../state.ts';
import { FX } from '../main.ts';
export function makeBloom(renderer: THREE.WebGLRenderer, strength: number, radius: number, threshold: number) {
  // A hard knee, no lens dirt and no halation keep the toy's own look.
  const bloom = bloomPass(THREE, UnrealBloomPass, { strength, radius, threshold, renderer, knee: 0.01, dirt: 0, halation: false });
  // The toy sizes its bloom: this skips the shared size rule.
  const full = UnrealBloomPass.prototype.setSize.bind(bloom);
  // Full size on High, 0.7 on Standard, half on the ladder's rung 2.
  bloom.setSize = (w, h) => { const m = (game.rung >= 2 ? 0.5 : quality() === 'high' ? 1 : 0.7) * FX.bloomScale; full(Math.max(1, w * m), Math.max(1, h * m)); };
  return bloom;
}
