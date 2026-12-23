// QA: every thing model on a grid, in the reference stills' order.
// next.html?things shows them raw; ?things=cooked shows them cooked.
import { Color, DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene, WebGPURenderer } from 'three/webgpu';
import { KINDS } from './things/kinds.ts';
import type { ThingModule } from './things/types.ts';
import { forceGL } from '../../shared/backend.js';

export async function runGallery(canvas: HTMLCanvasElement) {
  const cooked = new URLSearchParams(location.search).get('things') === 'cooked';
  const renderer = new WebGPURenderer({ canvas, forceWebGL: forceGL(location.search, navigator.userAgent) });
  await renderer.init();
  const scene = new Scene();
  scene.background = new Color(0x3c3228);
  scene.add(new HemisphereLight(0xffffff, 0x443322, 1.2));
  const key = new DirectionalLight(0xfff0dd, 2.5);
  key.position.set(-2, 4, 3);
  scene.add(key);
  const ids = KINDS.map(k => k.id).filter(id => id !== 'hole');
  const COLS = 8, rows = Math.ceil(ids.length / COLS);
  const missing: string[] = [];
  await Promise.all(ids.map(async (id, n) => {
    let m: ThingModule | null = null;
    try { m = (await import(`./things/${id}.ts`)).thing; } catch { m = null; }
    if (!m) { missing.push(id); return; }
    const model = m.build();
    model.cook(cooked ? 1 : 0);
    const cell = new Group();
    // Each thing fills its cell by its bounding radius.
    cell.scale.setScalar(0.4 / KINDS.find(k => k.id === id)!.bound);
    cell.add(model.root);
    cell.rotation.set(0.5, 0.6, 0);
    cell.position.set((n % COLS) - (COLS - 1) / 2, (rows - 1) / 2 - Math.floor(n / COLS), 0);
    scene.add(cell);
  }));
  const r = canvas.getBoundingClientRect(), a = r.width / r.height;
  const h = rows / 2 + 0.3, w = Math.max(h * a, COLS / 2 + 0.3);
  const cam = new OrthographicCamera(-w, w, w / a, -w / a, 0.1, 50);
  cam.position.set(0, 0, 10);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(r.width, r.height, false);
  renderer.render(scene, cam);
  (window as unknown as { __gallery: unknown }).__gallery = { missing, render: () => renderer.render(scene, cam) };
}
