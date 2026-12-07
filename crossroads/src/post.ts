// The post chain: the scene, bloom, the flare, tone mapping, then the photo pass.
// Bloom comes from shared/three-post.ts, as Observatory uses it.
import * as THREE from 'three';
import { HalfFloatType, WebGLRenderTarget } from 'three';
// The flash guard edits the bloom shader, so it loads first.
import '../../shared/flashguard-three.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { bloomPass } from '../../shared/three-post.js';
import { renderer } from './setup.ts';
import { camera, scene } from './world.ts';
import { flarePass } from './flare.ts';
import { photoPass, setPhoto } from './photo.ts';

// Lit glass runs far past the threshold; painted metal stays under it.
// The Dev sheet edits these.
// Tom, 2026-12-06: the first bloom was far too strong; this is a trace.
export const BLOOM = { strength: 0.22, radius: 0.3, threshold: 2.2, dirt: 0 };

// Four samples keep the edges smooth through the float target.
export const composer = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
export const bloom = bloomPass(THREE, UnrealBloomPass, { strength: BLOOM.strength, radius: BLOOM.radius, threshold: BLOOM.threshold, renderer });
composer.addPass(bloom);
composer.addPass(flarePass);
composer.addPass(new OutputPass());
// After tone mapping, as on film: grain, vignette, fringes.
composer.addPass(photoPass);
const size = { w: 2, h: 2 };

export function setBloom() {
  bloom.strength = BLOOM.strength;
  bloom.radius = BLOOM.radius;
  bloom.threshold = BLOOM.threshold;
  bloom.compositeMaterial.uniforms.uDirtK.value = BLOOM.dirt;
}
export function postSize(w: number, h: number) {
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  size.w = w * renderer.getPixelRatio(); size.h = h * renderer.getPixelRatio();
}
// Draws one frame through the chain.
export function render() {
  setPhoto(size.w, size.h);
  composer.render();
}
