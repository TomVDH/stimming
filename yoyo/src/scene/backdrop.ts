// The room, rendered once and blurred like a wide lens. It costs nothing per frame.
import { HalfFloatType, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { renderer } from '../setup.ts';
import { camera, scene } from './world.ts';
import { arrange, room, WALL_Z } from './room.ts';

// blur: the lens disc radius, as a share of the height.
export const LENS = { blur: 0.013 };
// dirty asks the next draw to bake again.
export const backdrop = { dirty: true };

const sharp = new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 });
const soft = new WebGLRenderTarget(2, 2, { type: HalfFloatType, depthBuffer: false });
const lens = new ShaderMaterial({
  uniforms: { map: { value: sharp.texture }, radius: { value: new Vector2() } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D map; uniform vec2 radius; varying vec2 vUv;
    void main() {
      vec3 sum = vec3(0.0);
      // A golden spiral fills the disc evenly.
      for (int i = 0; i < 160; i++) {
        float r = sqrt((float(i) + 0.5) / 160.0), a = float(i) * 2.399963;
        sum += texture2D(map, vUv + vec2(cos(a), sin(a)) * r * radius).rgb;
      }
      // The corners fall off, as in a real lens.
      vec2 d = vUv - 0.5;
      float fall = 1.0 - 0.9 * dot(d, d);
      // Fine static grain hides banding in the dark wall.
      float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      gl_FragColor = vec4(sum / 160.0 * fall * (1.0 + grain * 0.025), 1.0);
    }`,
  depthTest: false,
  depthWrite: false,
});
const quad = new FullScreenQuad(lens);
const size = new Vector2();

export function bake() {
  if (!backdrop.dirty) return;
  backdrop.dirty = false;
  renderer.getDrawingBufferSize(size);
  // Half size is enough for a soft picture.
  const w = Math.max(2, Math.round(size.x / 2)), h = Math.max(2, Math.round(size.y / 2));
  sharp.setSize(w, h);
  soft.setSize(w, h);
  arrange(Math.tan(camera.fov * Math.PI / 360) * (camera.position.z - WALL_Z) * camera.aspect);
  lens.uniforms.radius.value.set(LENS.blur * h / w, LENS.blur);
  renderer.setRenderTarget(sharp);
  renderer.render(room, camera);
  renderer.setRenderTarget(soft);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  scene.background = soft.texture;
}
