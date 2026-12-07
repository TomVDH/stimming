// The post chain: the scene, then bloom with lens dirt, then tone mapping.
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

// Lit glass runs far past the threshold; painted metal stays under it.
// The Dev sheet edits these.
export const BLOOM = { strength: 1.2, radius: 0.6, threshold: 0.9, dirt: 1.6 };

// Four samples keep the edges smooth through the float target.
export const composer = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
export const bloom = bloomPass(THREE, UnrealBloomPass, { strength: BLOOM.strength, radius: BLOOM.radius, threshold: BLOOM.threshold, renderer });
composer.addPass(bloom);
composer.addPass(new OutputPass());

export function setBloom() {
  bloom.strength = BLOOM.strength;
  bloom.radius = BLOOM.radius;
  bloom.threshold = BLOOM.threshold;
  bloom.compositeMaterial.uniforms.uDirtK.value = BLOOM.dirt;
}
export function postSize(w: number, h: number) {
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
}
