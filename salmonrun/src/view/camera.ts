// Load order: view/tracers runs first.
import './tracers.ts';
import { CAM, camHooks, camera } from '../setup.ts';
import type { CamKey } from '../setup.ts';

// A redraw hook; loop.ts sets it.
export const viewHooks: { draw?(): void } = {};

// The one view, from CAM.
function aim(): void {
  camera.position.set(CAM.ex, CAM.ey, CAM.ez);
  camera.lookAt(CAM.lx, CAM.ly, CAM.lz);
  if (camera.fov !== CAM.fov) { camera.fov = CAM.fov; camera.updateProjectionMatrix(); }
}
aim();

// The canvas's aspect; main.ts calls it on resize.
export function applyCamera(a: number): void {
  camera.aspect = a;
  camera.updateProjectionMatrix();
}

/* ---------- Dev: move the view ---------- */
camHooks.set = (key: CamKey, v: number) => {
  CAM[key] = v;
  aim();
  viewHooks.draw?.();
};
// Copy gives the CAM line for setup.ts.
camHooks.copy = () => {
  const r = (v: number) => Math.round(v * 100) / 100;
  const line = `export const CAM = { ${(Object.keys(CAM) as CamKey[]).map(k => `${k}: ${r(CAM[k])}`).join(', ')} };`;
  void navigator.clipboard?.writeText(line).catch(() => {});
  console.info(line);
};
