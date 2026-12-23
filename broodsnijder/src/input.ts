// grab.kind: loaf, lever or tap.
import * as THREE from 'three';
import { S, tween } from './util.ts';
import { vars } from './state.ts';
import { TOP } from './values.ts';
import { UPY } from './scene/camera.ts';
import { bedPlane, cuts, frozen, hit, lastMove, ndc, ray, stage } from './main.ts';
import { power, pressGreen, pressRed, setPower, toggleTray } from './machine/power.ts';
import { wake } from './loop.ts';
import { LEVER, Z0 } from './layout.ts';
import { bagIt, goHome, layIn, markTwinkle } from './fx/screen.ts';
import { V } from './fx/crumbs.ts';
export const grab: { kind: string; lever: boolean; id: number; x: number; y: number; moved: boolean; off: THREE.Vector3; a0: number; stir?: THREE.Vector3 | null } = { kind: '', lever: false, id: -1, x: 0, y: 0, moved: false, off: new THREE.Vector3(), a0: 0 };
export const SLOP = 8;

export function cast(e: PointerEvent) {
  const r = stage.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, vars.camera);
}
export function trayPoint(e: PointerEvent) {
  cast(e);
  vars.tray.group.getWorldPosition(V);
  bedPlane.set(UPY, -(V.y + vars.tray.bedY));
  if (!ray.ray.intersectPlane(bedPlane, hit)) return false;
  vars.tray.group.worldToLocal(hit);
  return true;
}
export function pick(e: PointerEvent) {
  cast(e);
  if (ray.intersectObject(vars.knobHit, false).length) return 'lever';
  if (ray.intersectObject(vars.machine.power.hit, false).length) return 'power';
  if (ray.intersectObject(vars.machine.green.hit, false).length) return 'green';
  if (ray.intersectObject(vars.machine.red.hit, false).length) return 'red';
  // The loaf comes first: at rest it sits in front of the drawer.
  if (S.loafOn && ray.intersectObject(vars.loaf.group, true).length) {
    const kind = S.mode === 'rest' ? 'loaf' : S.mode === 'fanned' ? 'tap' : '';
    if (kind) return kind;
  }
  // In the open drawer the grains come first: a drag stirs them, a tap still shuts the drawer.
  if (S.tray > 0.9 && ray.intersectObject(vars.tray.hitBed, false).length) return 'swirl';
  if (ray.intersectObject(vars.tray.hit, false).length || (S.tray > 0.5 && ray.intersectObject(vars.tray.hitBed, false).length)) return 'tray';
  return '';
}
export function hover(e: PointerEvent | null = lastMove) {
  if (!vars.camera || !e || grab.kind) return;
  const k = pick(e);
  stage.classList.toggle('grab', k === 'loaf' || k === 'lever' || k === 'swirl');
  stage.classList.toggle('tap', k === 'tap' || k === 'tray' || k === 'power' || k === 'green' || k === 'red');
}
export function endGrab() {
  grab.kind = ''; grab.lever = false; grab.id = -1;
  stage.classList.remove('drag');
}
// The loaf drops in when it is let go near the cradle, on screen.
export function nearCradle() {
  const a = V.set(0, TOP + 0.12, Z0).project(vars.camera).clone();
  const b = hit.copy(vars.loaf.group.position).setY(vars.loaf.group.position.y + 0.12).project(vars.camera);
  return Math.hypot((a.x - b.x) * vars.W, (a.y - b.y) * vars.H) / 2 < Math.max(70, Math.min(vars.W, vars.H) * 0.2);
}
export function release(e: PointerEvent | null, cancel: boolean) {
  if (!grab.kind || (e && e.pointerId !== grab.id)) return;
  const k = grab.kind, moved = grab.moved;
  // The secret knock: three quick taps on the lever knob arm a special for the next loaf.
  if (k === 'lever' && e && !cancel && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < SLOP && S.a < 0.05) {
    const now = performance.now();
    vars.knocks = vars.knocks.filter(t => now - t < 1400);
    vars.knocks.push(now);
    if (vars.knocks.length >= 3 && cuts && !frozen) {
      vars.knocks = [];
      S.armed = true;
      // A twinkle on the knob says it took.
      markTwinkle(V.set(0, LEVER.len, 0).applyMatrix4(vars.lever.matrixWorld));
      tween(0.45, t => { S.tw = t; }, v => v).then(() => { S.tw = 0; });
    }
  }
  endGrab();
  if (k === 'loaf' && S.mode === 'rest') {
    if (!cancel && moved && nearCradle()) layIn();
    else if (moved) goHome();
  } else if (k === 'tap' && !cancel && !moved) bagIt();
  else if ((k === 'tray' || k === 'swirl') && !cancel && !moved) toggleTray();
  else if (k === 'power' && !cancel && !moved) setPower(!power.on);
  else if (k === 'green' && !cancel && !moved) pressGreen();
  else if (k === 'red' && !cancel && !moved) pressRed();
  if (e) hover(e);
  wake();
}
