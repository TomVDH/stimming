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

// Zoom and pan sit on top of the set view: zoom 1 is the set view.
// Pan reach grows with zoom, so zooming out comes home to the set view.
export const ZOOM_MAX = 6;
const PAN_MAX = 260, EASE = 10;
const Z = { z: 1, to: 1, px: 0, pz: 0, tpx: 0, tpz: 0 };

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
    const tx = CAM.tx + Z.px, tz = CAM.tz + Z.pz;
    top.position.set(tx, CAM.h / Z.z, tz);
    // Up on screen is north at bearing 0.
    top.up.set(Math.sin(a), 0, -Math.cos(a));
    top.lookAt(tx, 0, tz);
    top.aspect = aspect;
    // The lens spans the narrow side, so a tall phone shows the same junction.
    const t = Math.tan(CAM.fov * Math.PI / 360);
    top.fov = aspect < 1 ? Math.atan(t / aspect) * 360 / Math.PI : CAM.fov;
    top.updateProjectionMatrix();
  } else {
    // Bearing 0 looks from the south; the eye stands far out, as the view is parallel.
    const a = CAM.isoAz * Math.PI / 180, e = CAM.elev * Math.PI / 180, D = 1500;
    const ix = CAM.ix + Z.px, iz = CAM.iz + Z.pz;
    iso.position.set(ix + Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, iz + Math.cos(a) * Math.cos(e) * D);
    iso.up.set(0, 1, 0);
    iso.lookAt(ix, 0, iz);
    // The span fills the narrow side of the stage.
    const half = CAM.span / Z.z / 2;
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

// Keeps the pan inside the reach for zoom z.
function clampPan(z: number) {
  const max = PAN_MAX * (1 - 1 / z), l = Math.hypot(Z.tpx, Z.tpz);
  if (l > max) { Z.tpx *= max / l; Z.tpz *= max / l; }
}
// Zooms by factor about the ground point gx, gz, which stays under the pointer.
export function zoomBy(factor: number, gx?: number, gz?: number) {
  const to = Math.min(ZOOM_MAX, Math.max(1, Z.to * factor));
  if (gx !== undefined && gz !== undefined) {
    // The aim moves so the ground point keeps its place on screen.
    const ax = (view === 'top' ? CAM.tx : CAM.ix) + Z.tpx, az = (view === 'top' ? CAM.tz : CAM.iz) + Z.tpz, k = Z.to / to;
    Z.tpx += (gx - ax) * (1 - k);
    Z.tpz += (gz - az) * (1 - k);
  }
  Z.to = to;
  clampPan(to);
}
// Moves the view by a ground distance at once, for a drag.
export function panBy(dx: number, dz: number) {
  Z.tpx += dx; Z.tpz += dz;
  clampPan(Z.to);
  Z.px = Z.tpx; Z.pz = Z.tpz;
  aim();
}
// Back to the set view.
export function zoomHome(snap = false) {
  Z.to = 1; Z.tpx = Z.tpz = 0;
  if (snap) { Z.z = 1; Z.px = Z.pz = 0; aim(); }
}
// Eases zoom and pan towards their targets; true while they move.
export function zoomStep(dt: number, snap = false) {
  const k = snap ? 1 : 1 - Math.exp(-EASE * dt);
  const dz = Z.to - Z.z, dx = Z.tpx - Z.px, dy = Z.tpz - Z.pz;
  if (Math.abs(dz) < 1e-4 && Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) return false;
  Z.z += dz * k; Z.px += dx * k; Z.pz += dy * k;
  aim();
  return true;
}
