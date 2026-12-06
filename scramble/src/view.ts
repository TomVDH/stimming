// The cameras: Top, straight down with north up; Iso, a parallel view from a corner.
import type { OrthographicCamera, PerspectiveCamera } from 'three';
import { onQuality, pixelRatio } from '../../shared/stim.js';
import { renderer, stage } from './setup.ts';
import { iso, top } from './world.ts';

// Top: eye height, lens, bearing, and the ground point under the eye.
// Iso: the ground span across the narrow side, eye height in degrees, bearing, aim point.
// The Dev sheet (?dev) edits these; Copy view puts them on the clipboard as JSON.
export const CAM = { h: 420, fov: 34, az: 0, tx: 0, tz: 0, span: 220, elev: 45, isoAz: 45, ix: 0, iz: 0 };
export type CamKey = keyof typeof CAM;
export const VIEWS = [{ id: 'top', label: 'Top' }, { id: 'iso', label: 'Iso' }] as const;
export type ViewKey = typeof VIEWS[number]['id'];
export const isView = (v: string | null): v is ViewKey => VIEWS.some(x => x.id === v);

let view: ViewKey = 'top';
export let camera: PerspectiveCamera | OrthographicCamera = top;
let aspect = 1;

export function setView(v: ViewKey) {
  view = v;
  camera = v === 'iso' ? iso : top;
  aim();
}
export function aim() {
  if (view === 'top') {
    const a = CAM.az * Math.PI / 180;
    top.position.set(CAM.tx, CAM.h, CAM.tz);
    // Up on screen is north at bearing 0.
    top.up.set(Math.sin(a), 0, -Math.cos(a));
    top.lookAt(CAM.tx, 0, CAM.tz);
    top.aspect = aspect;
    // The lens spans the narrow side, so a tall phone shows the same junction.
    const t = Math.tan(CAM.fov * Math.PI / 360);
    top.fov = aspect < 1 ? Math.atan(t / aspect) * 360 / Math.PI : CAM.fov;
    top.updateProjectionMatrix();
  } else {
    // Bearing 0 looks from the south; the eye stands far out, as the view is parallel.
    const a = CAM.isoAz * Math.PI / 180, e = CAM.elev * Math.PI / 180, D = 1500;
    iso.position.set(CAM.ix + Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, CAM.iz + Math.cos(a) * Math.cos(e) * D);
    iso.up.set(0, 1, 0);
    iso.lookAt(CAM.ix, 0, CAM.iz);
    // The span fills the narrow side of the stage.
    const half = CAM.span / 2;
    const hw = aspect < 1 ? half : half * aspect, hh = aspect < 1 ? half / aspect : half;
    iso.left = -hw; iso.right = hw; iso.top = hh; iso.bottom = -hh;
    iso.updateProjectionMatrix();
  }
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(w, h));
  renderer.setSize(w, h, false);
  aspect = w / h;
  aim();
}
onQuality(() => resize());

// The two views as JSON, to paste back as the new defaults.
export function viewJSON() {
  const r = (v: number) => Math.round(v * 100) / 100;
  return JSON.stringify({
    top: { h: r(CAM.h), fov: r(CAM.fov), az: r(CAM.az), tx: r(CAM.tx), tz: r(CAM.tz) },
    iso: { span: r(CAM.span), elev: r(CAM.elev), isoAz: r(CAM.isoAz), ix: r(CAM.ix), iz: r(CAM.iz) },
  }, null, 2);
}
