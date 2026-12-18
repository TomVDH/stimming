// @ts-check
// Sonder: from a pointer to a window.
// A ray finds a tower; the tower's faces give the floor and the column.
import { Matrix4, Vector3 } from 'three';
import { baysAt } from '../shared/megacity/vancouver.js';

/** Pixels a pointer moves before a tap becomes a drag. */
export const SLOP = 8;

const D = new Vector3();
/**
 * The window at a point in a tower's own frame, or null off the glass.
 * @param {any[]} faces The tower's faces (vancouver.js layout).
 * @param {Vector3} p
 * @returns {{ face: number, floor: number, col: number } | null} col counts in the tower's slot.
 */
export function cellAt(faces, p) {
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i];
    D.subVectors(p, f.origin);
    if (Math.abs(D.dot(f.normal)) > (f.reach ?? (f.bend ? 1.2 : 0.6))) continue;
    const u = D.dot(f.tangent), y = p.y - f.origin.y;
    if (u < 0 || u > f.width || y < 0 || y > f.floors * f.floorH) continue;
    const c = Math.floor(u / f.pitch), fl = Math.floor(y / f.floorH);
    // Columns of other floors can stand in the same place.
    if (f.lone && baysAt(f, fl)[c].kind === 'wall') continue;
    const dx = u - (c + 0.5) * f.pitch, yIn = y - fl * f.floorH;
    // The frame, the mullion and the slab band are no window.
    if (Math.abs(dx) > f.glassW / 2 || Math.abs(dx) < 0.025 || yIn < f.sill || yIn > f.floorH - 0.32) return null;
    return { face: i, floor: fl, col: f.col0 + c };
  }
  return null;
}

/**
 * What a pointer stroke is: its first clear move decides.
 * @param {boolean} onWindow True when the stroke began on a window.
 * @param {number[][]} path The pointer's points, in CSS pixels.
 * @returns {'tap' | 'wave' | 'scan'}
 */
export function gestureOf(onWindow, path) {
  const [x0, y0] = path[0];
  for (const [x, y] of path) {
    const dx = x - x0, dy = y - y0;
    if (Math.hypot(dx, dy) < SLOP) continue;
    return onWindow && Math.abs(dx) > Math.abs(dy) ? 'wave' : 'scan';
  }
  return 'tap';
}

const M = new Matrix4(), P = new Vector3();
/**
 * The window under a ray, near or far, or null.
 * @param {import('three').Raycaster} ray
 * @param {any} field From makeField.
 */
export function pickWindow(ray, field) {
  const hit = ray.intersectObjects(field.pickables, false)[0];
  if (!hit) return null;
  const o = hit.object;
  if (o.userData.tower !== undefined) {
    const tower = field.near[o.userData.tower];
    const cell = cellAt(tower.faces, tower.group.worldToLocal(P.copy(hit.point)));
    return cell && { ...cell, slot: tower.slot, tower };
  }
  if (o.userData.far !== undefined && hit.instanceId !== undefined) {
    const entry = field.far[o.userData.far], tower = entry.towers[hit.instanceId];
    o.getMatrixAt(hit.instanceId, M);
    M.premultiply(o.matrixWorld).invert();
    const cell = cellAt(tower.faces, P.copy(hit.point).applyMatrix4(M));
    return cell && { ...cell, slot: tower.slot, tower };
  }
  return null;
}
