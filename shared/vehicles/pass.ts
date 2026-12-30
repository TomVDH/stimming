// A small picture that some meshes draw into with shaders of their own, before the frame. Rays cost less there.
// The meshes keep their place and their shape: only the material changes for the pass.
import { Color, FloatType, HalfFloatType, NearestFilter, Vector2, WebGLRenderTarget } from 'three';
import type { Camera, DirectionalLight, Material, Mesh, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

const TINT = new Color(), size = new Vector2(), least = new Vector2(4, 4);
// The last lines of MeshNormalMaterial. Its colour line is not the same in three.js 0.170 and 0.187.
const LAST = /gl_FragColor = vec4\( (?:packNormalToRGB\( normal \)|normalize\( normal \) \* 0\.5 \+ 0\.5), diffuseColor\.a \);/, OPAQUE = 'gl_FragColor.a = 1.0;';
/** Puts glsl in the place of what MeshNormalMaterial writes. */
export function writes(shader: string, glsl: string): string {
  if (!LAST.test(shader)) throw new Error('no place for the small picture');
  return shader.replace(LAST, () => glsl).replace(OPAQUE, '');
}
/** layer is a camera layer that only this pass uses. share is the picture's size as a share of the frame.
 * exact holds full numbers. sun is the light whose shadow map the shaders read. */
export function makeLowPass(renderer: WebGLRenderer, { layer, share, exact = false, sun }: { layer: number; share: () => number; exact?: boolean; sun?: DirectionalLight }) {
  const target = new WebGLRenderTarget(4, 4, { type: exact ? FloatType : HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter });
  // The frame's size in pixels, or 0 while no picture is drawn.
  const frame = { value: new Vector2() };
  const list: { mesh: Mesh; was: Material | Material[]; own: Material }[] = [], made = new Map<string, Material>();
  let drawing: Camera | null = null;
  if (sun) {
    sun.layers.enable(layer);
    // The shadow map must hold all that casts. By now the pass has its own list of meshes, so the camera may see every layer.
    const place = sun.shadow.updateMatrices;
    sun.shadow.updateMatrices = function (...a: Parameters<typeof place>) { drawing?.layers.enable(0); place.apply(this, a); };
  }
  const swap = (on: boolean) => { for (const q of list) q.mesh.material = on ? q.own : q.was; };
  return {
    texture: target.texture, frame, target,
    /** Adds a mesh. make gives its material for this pass. Materials with the same shader share one, unless apart tells them from each other. */
    add(mesh: Mesh, make: (from: Material) => Material, apart = '') {
      const from = mesh.material as Material, key = `${from.customProgramCacheKey()}|${from.side}|${apart}`;
      mesh.layers.enable(layer);
      let own = made.get(key);
      if (!own) made.set(key, own = make(from));
      list.push({ mesh, was: from, own });
    },
    /** Draws the picture for this frame, or marks it as not drawn. */
    draw(scene: Scene, camera: PerspectiveCamera, on = true) {
      if (!on || !list.length) { frame.value.set(0, 0); return; }
      renderer.getDrawingBufferSize(frame.value);
      size.copy(frame.value).multiplyScalar(Math.min(1, Math.max(0.05, share()))).round().max(least);
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      const mask = camera.layers.mask, back = scene.background, clear = renderer.getClearAlpha(), tint = renderer.getClearColor(TINT).getHex(), shade = renderer.shadowMap.needsUpdate;
      swap(true);
      camera.layers.set(layer);
      scene.background = null;
      if (sun) drawing = camera; else renderer.shadowMap.needsUpdate = false;
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.setClearColor(tint, clear);
      if (!sun) renderer.shadowMap.needsUpdate = shade;
      drawing = null;
      scene.background = back;
      camera.layers.mask = mask;
      swap(false);
    },
    /** Builds the shaders of this pass beside the page, and no others. */
    async ready(scene: Scene, camera: Camera) {
      const own = { traverse: (f: (o: Object3D) => void) => list.forEach(q => f(q.mesh)), traverseVisible: () => {} } as unknown as Object3D;
      const mask = camera.layers.mask;
      swap(true);
      camera.layers.set(layer);
      renderer.setRenderTarget(target);
      const done = renderer.compileAsync(own, camera, scene);
      renderer.setRenderTarget(null);
      camera.layers.mask = mask;
      swap(false);
      await done;
    },
  };
}
