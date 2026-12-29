// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1 or later.
// A small picture that some meshes draw into with materials of their own, before the frame: the WebGPURenderer half of pass.ts.
// The meshes keep their place and their shape: only the material changes for the pass.

/** layer is a camera layer that only this pass uses. share is the picture's size as a share of the frame. G is three/webgpu. */
export function makeLowPass(G, renderer, { layer, share }) {
  const target = new G.RenderTarget(4, 4, { type: G.HalfFloatType, minFilter: G.NearestFilter, magFilter: G.NearestFilter });
  const size = new G.Vector2(), tint = new G.Color(), list = [], made = new Map();
  let drawn = false;
  const swap = on => { for (const q of list) q.mesh.material = on ? q.own : q.was; };
  // Runs fn with the pass's own materials, layer and target, then puts everything back.
  function within(scene, camera, fn) {
    const mask = camera.layers.mask, back = scene.background, fog = scene.fog, was = renderer.getRenderTarget(), clear = renderer.getClearAlpha();
    renderer.getClearColor(tint);
    swap(true);
    camera.layers.set(layer);
    scene.background = scene.fog = null;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(target);
    try { return fn(); } finally {
      renderer.setRenderTarget(was);
      renderer.setClearColor(tint, clear);
      scene.background = back;
      scene.fog = fog;
      camera.layers.mask = mask;
      swap(false);
    }
  }
  return {
    target, texture: target.texture,
    /** True when the last draw() made a picture. */
    get drawn() { return drawn; },
    /** True for a material of the frame whose mesh draws here. */
    has: m => made.has(m),
    /** Adds a mesh. make gives its material for this pass, one for each material of the frame. */
    add(mesh, make) {
      const was = mesh.material;
      mesh.layers.enable(layer);
      if (!made.has(was)) made.set(was, make(was));
      list.push({ mesh, was, own: made.get(was) });
    },
    /** Draws the picture for this frame, or marks it as not drawn. */
    draw(scene, camera, on = true) {
      drawn = on && list.length > 0;
      if (!drawn) return;
      renderer.getDrawingBufferSize(size).multiplyScalar(Math.min(1, Math.max(0.05, share()))).round();
      const w = Math.max(4, size.x), h = Math.max(4, size.y);
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      within(scene, camera, () => renderer.render(scene, camera));
    },
    dispose() {
      target.dispose();
      for (const m of made.values()) m.dispose();
    },
  };
}
