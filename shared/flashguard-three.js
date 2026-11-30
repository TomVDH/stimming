// @ts-check
// The flash guard for three.js: every UnrealBloomPass reads its scene safely.
// Import it once, before the module that builds the bloom pass:
//   import '../shared/flashguard-three.js';
//   import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
// It edits the high-pass shader source. A pass built later compiles the guarded copy.
// A module instance is shared, so one import guards the whole page.
import { LuminosityHighPassShader } from 'three/addons/shaders/LuminosityHighPassShader.js';
import { FLASHGUARD } from './flashguard.js';

const READ = 'vec4 texel = texture2D( tDiffuse, vUv );';
const fs = LuminosityHighPassShader.fragmentShader;
if (!fs.includes('fgSafe')) {
  if (fs.includes(READ)) {
    LuminosityHighPassShader.fragmentShader = fs
      .replace('void main() {', `${FLASHGUARD}\n\t\tvoid main() {`)
      .replace(READ, 'vec4 texel = texture2D( tDiffuse, vUv ); texel.rgb = fgSafe( texel.rgb );');
  } else {
    console.warn('flashguard-three: the high-pass shader changed; the bloom is not guarded.');
  }
}
