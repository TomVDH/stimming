/* ---------- K2: bloom ---------- */
// Bloom on a float target; only bright sources cross the threshold.
// The look is the shared bloomPass: round falloff, smooth upsampling.
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import * as THREE from 'three';
import { quality } from '../../../shared/stim.js';
import { bloomPass } from '../../../shared/three-post.js';
import { game } from '../state.ts';
export function makeBloom(renderer: THREE.WebGLRenderer, strength: number, radius: number, threshold: number) {
  // A wide knee: lights ease into the bloom, so glows feather and do not pop.
  // No lens dirt and no halation: the toy keeps its own look.
  const bloom = bloomPass(THREE, UnrealBloomPass, { strength, radius, threshold, renderer, knee: 0.8, dirt: 0, halation: false });
  // The toy sizes its bloom: this skips the shared size rule.
  const full = UnrealBloomPass.prototype.setSize.bind(bloom);
  // Full size on High, 0.7 on Standard, half on the ladder's rung 2.
  bloom.setSize = (w, h) => { const m = game.rung >= 2 ? 0.5 : quality() === 'high' ? 1 : 0.7; full(Math.max(1, w * m), Math.max(1, h * m)); };
  return bloom;
}
