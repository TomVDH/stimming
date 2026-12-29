// Draws a lab scene into a half-float colour and depth target.
// A WebGPU effect samples the textures; a raw GLSL effect takes their GL handles.
import { DepthTexture, HalfFloatType, LinearFilter, NearestFilter, NodeMaterial, NoToneMapping, QuadMesh, RenderTarget, Scene, UnsignedIntType, type PerspectiveCamera, type WebGPURenderer } from 'three/webgpu';
import { renderOutput, texture } from 'three/tsl';
import type { LabScene } from './types.js';

export function makeShoot(renderer: WebGPURenderer, lab: LabScene, camera: PerspectiveCamera) {
  const scene = new Scene();
  scene.add(lab.group);
  (scene as any).backgroundNode = lab.background;
  scene.environment = lab.environment;
  // 24 bits: the WebGL2 backend cannot resolve a multisampled float depth.
  const depth = new DepthTexture(1, 1, UnsignedIntType);
  depth.minFilter = depth.magFilter = NearestFilter;
  const frame = new RenderTarget(1, 1, { type: HalfFloatType, samples: 4, depthTexture: depth, minFilter: LinearFilter, magFilter: LinearFilter });
  const out = new NodeMaterial();
  out.depthTest = out.depthWrite = false;
  out.fragmentNode = renderOutput(texture(frame.texture));
  const quad = new QuadMesh(out);
  let small: NodeMaterial | null = null;
  return {
    scene, frame,
    /** Draws the frame, w x h device pixels, in linear light. */
    draw(w: number, h: number) {
      if (frame.width !== w || frame.height !== h) frame.setSize(w, h);
      const map = renderer.toneMapping;
      renderer.toneMapping = NoToneMapping;
      lab.prepare(renderer, camera, w, h);
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.toneMapping = map;
    },
    /** Shows the frame through the renderer's own tone mapping. */
    show() { renderer.setRenderTarget(null); quad.render(renderer); },
    /** Copies the frame's linear light into a smaller target. */
    copy(to: RenderTarget) {
      if (!small) { small = new NodeMaterial(); small.depthTest = small.depthWrite = false; small.fragmentNode = texture(frame.texture); }
      const q = new QuadMesh(small);
      renderer.setRenderTarget(to);
      q.render(renderer);
      renderer.setRenderTarget(null);
    },
    /** Call after a raw GL pass: three forgets the state it thinks is set. */
    reset() {
      const b = renderer.backend as any;
      if (!b.isWebGLBackend) return;
      // Draw buffers belong to each framebuffer, so a raw pass leaves them.
      const kept = b.state.currentDrawbuffers;
      b.resetState();
      b.state.currentDrawbuffers = kept;
    },
    /** The frame's raw GL textures, on the WebGL2 backend only. */
    handles(): { color: WebGLTexture; depth: WebGLTexture } | null {
      const b = renderer.backend as any;
      if (!b.isWebGLBackend) return null;
      return { color: b.get(frame.texture).textureGPU, depth: b.get(depth).textureGPU };
    },
    dispose() { scene.remove(lab.group); frame.dispose(); depth.dispose(); out.dispose(); small?.dispose(); },
  };
}
