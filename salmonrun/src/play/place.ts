// Load order: view/director runs first.
import '../view/director.ts';
import { Mesh } from 'three';
import { onLeave, placeHooks, scene, ui } from '../setup.ts';
import { DX, LENGTH, NX, WIDTH } from '../sim/bed.ts';
import { bed, refreshBed } from '../sim/solve.ts';
import { makeKeeper } from '../keeper/edits.ts';
import type { Kind, Rect } from '../keeper/edits.ts';
import { refreshGround } from '../world/ground.ts';
import { barkMaterial, logGeometry } from '../world/logs.ts';
import { year } from './year.ts';

export const keeper = makeKeeper(bed);

// The piece the bar's choice holds; null touches the water.
let tool: Kind | null = null;
export const placeTool = (): Kind | null => (year.at().season === 'summer' ? tool : null);
export function pickTool(v: string): void { tool = v === 'log' || v === 'boulder' || v === 'gravel' ? v : null; }
placeHooks.pick = pickTool;

// Placing works in summer only; the choice locks in the other seasons.
function lockChoice(): void {
  const c = ui.choice;
  if (!c) return;
  const summer = year.at().season === 'summer';
  if (!summer && c.value !== 'touch') c.set('touch', true);
  c.disabled = !summer;
}
year.onSeason(s => {
  if (s === 'summer') keeper.newYear();
  lockChoice();
});
lockChoice();

const logMat = barkMaterial(0.35);
const logMeshes = new Map<number, Mesh>();
const toGrid = (x: number, z: number): [number, number] => [z + WIDTH / 2, x + LENGTH / 2];

// A placed boulder shows as grey stone in the ground colours.
function stoneUp(xs: number, ys: number): void {
  const r = 0.6 * 2.45;
  for (let j = Math.floor((ys - r) / DX); j <= Math.floor((ys + r) / DX); j++) {
    for (let i = Math.floor((xs - r) / DX); i <= Math.floor((xs + r) / DX); i++) {
      if (i < 0 || i >= NX || j < 0) continue;
      const q = (((i + 0.5) * DX - xs) ** 2 + ((j + 0.5) * DX - ys) ** 2) / 0.36;
      const k = j * NX + i;
      if (k < bed.rock.length) bed.rock[k] = Math.max(bed.rock[k], Math.exp(-q * 0.9));
    }
  }
}

function changed(rect: Rect | null): boolean {
  if (!rect) return false;
  refreshBed(rect);
  refreshGround(rect);
  return true;
}

// A log's mesh: it lies on the band the keeper raised.
function addLogMesh(id: number, xs: number, ys: number, angle: number, len: number): void {
  const m = new Mesh(logGeometry(len, 0.3, id * 7), logMat);
  const k = Math.floor(ys / DX) * NX + Math.floor(xs / DX);
  m.position.set(ys - LENGTH / 2, bed.z[k] - 0.28, xs - WIDTH / 2);
  m.rotation.y = -angle;
  scene.add(m);
  logMeshes.set(id, m);
}

// A tap: picks up a piece placed this summer, or places a boulder or a default log.
export function tapAt(x: number, z: number): boolean {
  const [xs, ys] = toGrid(x, z);
  const hit = keeper.pieceAt(xs, ys);
  if (hit) {
    const ok = changed(keeper.remove(hit.id));
    if (ok) { const m = logMeshes.get(hit.id); if (m) { scene.remove(m); m.geometry.dispose(); logMeshes.delete(hit.id); } }
    return ok;
  }
  if (tool === 'boulder') {
    const ok = changed(keeper.place({ kind: 'boulder', xs, ys }));
    if (ok) { stoneUp(xs, ys); refreshGround({ i0: Math.floor(xs / DX) - 12, j0: Math.floor(ys / DX) - 12, i1: Math.floor(xs / DX) + 12, j1: Math.floor(ys / DX) + 12 }); }
    return ok;
  }
  if (tool === 'gravel') return changed(keeper.place({ kind: 'gravel', xs, ys }));
  if (tool === 'log') return logFrom(xs, ys, Math.PI / 2, 3);
  return false;
}

function logFrom(xs: number, ys: number, angle: number, len: number): boolean {
  const before = new Set(keeper.pieces().map(p => p.id));
  if (!changed(keeper.place({ kind: 'log', xs, ys, angle, len }))) return false;
  const p = keeper.pieces().find(q => !before.has(q.id))!;
  addLogMesh(p.id, xs, ys, angle, Math.min(6, Math.max(2, len)));
  return true;
}

// A drag: paints gravel as it goes, or lays a log from start to end.
let start: [number, number] | null = null;
let lastPaint: [number, number] | null = null;
export function dragStart(x: number, z: number): void {
  start = toGrid(x, z);
  lastPaint = null;
}
export function dragMove(x: number, z: number): void {
  if (tool !== 'gravel' || !start) return;
  const [xs, ys] = toGrid(x, z);
  if (lastPaint && Math.hypot(xs - lastPaint[0], ys - lastPaint[1]) < 0.35) return;
  lastPaint = [xs, ys];
  changed(keeper.place({ kind: 'gravel', xs, ys }));
}
export function dragEnd(x: number, z: number): void {
  if (tool === 'log' && start) {
    const [xs, ys] = toGrid(x, z);
    const dx = xs - start[0], dy = ys - start[1];
    const len = Math.hypot(dx, dy);
    if (len > 0.5) logFrom((xs + start[0]) / 2, (ys + start[1]) / 2, Math.atan2(dx, dy), len);
  }
  start = null;
}

// The winter flood scours a gravel patch: its cells wash bare.
export function washGravel(xs: number, ys: number, r = 0.5): void {
  const cells: number[] = [];
  for (let j = Math.floor((ys - r) / DX); j <= Math.floor((ys + r) / DX); j++) {
    for (let i = Math.floor((xs - r) / DX); i <= Math.floor((xs + r) / DX); i++) {
      if (i < 0 || i >= NX || j < 0 || j * NX + i >= bed.gravel.length) continue;
      if (Math.hypot((i + 0.5) * DX - xs, (j + 0.5) * DX - ys) <= r) cells.push(j * NX + i);
    }
  }
  changed(keeper.wash(cells));
}

onLeave(() => { for (const m of logMeshes.values()) m.geometry.dispose(); logMat.dispose(); });
