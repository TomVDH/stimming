// Load order: view/tracers runs first.
import './tracers.ts';
import { CAM, camHooks, camera } from '../setup.ts';
import type { CamKey } from '../setup.ts';

let aspect = 1;

export function applyCamera(a = aspect): void {
  aspect = a;
  camera.position.set(CAM.ex, CAM.ey, CAM.ez);
  camera.lookAt(CAM.lx, CAM.ly, CAM.lz);
  camera.fov = CAM.fov;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

// A redraw hook; loop.ts sets it.
export const viewHooks: { draw?(): void } = {};

camHooks.set = (key: CamKey, v: number) => { CAM[key] = v; applyCamera(); viewHooks.draw?.(); };
// Copy gives the CAM line for setup.ts.
camHooks.copy = () => {
  const r = (v: number) => Math.round(v * 100) / 100;
  const line = `export const CAM = { ${Object.entries(CAM).map(([k, v]) => `${k}: ${r(v)}`).join(', ')} };`;
  void navigator.clipboard?.writeText(line).catch(() => {});
  console.info(line);
};
