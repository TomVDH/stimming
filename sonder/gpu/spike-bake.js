// @ts-check
// Capture every residential pane from the front, before the post passes.
import {
  Float32BufferAttribute, HalfFloatType, Mesh, MeshBasicMaterial, OrthographicCamera, RenderTarget, Scene,
} from 'three/webgpu';

/**
 * Unroll each storey into a strip. Keep the original room coordinates.
 * @param {any} renderer
 * @param {any[]} panes
 * @param {any[]} lights
 * @param {any} rooms
 * @param {(o: any) => any} keep
 */
export async function bakePanes(renderer, panes, lights, rooms, keep) {
  const scale = 18, bottom = Math.min(...panes.map(f => f.origin.y));
  const scene = new Scene(), rows = new Map();
  let width = 0, height = 0;
  for (const light of lights) scene.add(light.clone());
  const tiles = panes.map(f => {
    const y = Math.round((f.origin.y - bottom) * scale), x = rows.get(y) ?? 0;
    const w = Math.ceil(f.width * scale), h = Math.round(f.floors * f.floorH * scale);
    rows.set(y, x + w);
    width = Math.max(width, x + w);
    height = Math.max(height, y + h);
    return { f, x, y, w, h };
  });
  const target = keep(new RenderTarget(width, height, { type: HalfFloatType, depthBuffer: false }));
  const camera = new OrthographicCamera(0, width / scale, height / scale, 0, 1, 22000);
  // The room shader uses the eye position even with orthographic projection.
  camera.position.z = 20000;
  const faces = [];
  for (const { f, x, y, w, h } of tiles) {
    const g = f.mesh.geometry, pos = g.attributes.position;
    const tile = new Mesh(g, f.shader);
    tile.userData = f.mesh.userData;
    faces.push({ mesh: tile });
    tile.position.set(x / scale, y / scale, 0);
    tile.scale.x = w / (scale * f.width);
    scene.add(tile);
    // Inset by half a texel so adjacent rooms cannot bleed.
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[2 * i] = (x + 0.5 + (w - 1) * pos.getX(i) / f.width) / width;
      const v = (y + 0.5 + (h - 1) * pos.getY(i) / (f.floors * f.floorH)) / height;
      uv[2 * i + 1] = renderer.backend.isWebGPUBackend ? 1 - v : v;
    }
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  }
  const onTarget = fn => {
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try { return fn(); } finally { renderer.setRenderTarget(previous); }
  };
  await rooms.compile([{ faces }], m => onTarget(() => renderer.compileAsync(m, camera, scene)));
  onTarget(() => renderer.render(scene, camera));
  return keep(new MeshBasicMaterial({ map: target.texture }));
}
