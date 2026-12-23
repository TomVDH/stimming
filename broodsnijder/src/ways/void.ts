/* ---------- the void ---------- */
// Where the loaf flies in a fly take: clear of the machine.
import * as THREE from 'three';
import { vars } from '../state.ts';
export const VOID = new THREE.Vector3(0, 4, 0);
// Streaks for the backdrop: long light and dark strokes along x. The tile repeats.
export function streakTexture() {
  const n = 512, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, n, n);
  let seed = 41;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const y = r() * n, h = 1 + r() * r() * 16, x = r() * n, len = 120 + r() * 380;
    g.fillStyle = r() < 0.5 ? `rgba(255, 255, 255, ${0.5 + r() * 0.5})` : `rgba(30, 20, 24, ${0.25 + r() * 0.45})`;
    // Each stroke tapers to a point at both ends, and wraps across the edge.
    for (const dx of [0, -n]) {
      g.beginPath();
      g.moveTo(x + dx, y); g.lineTo(x + dx + len * 0.5, y - h / 2); g.lineTo(x + dx + len, y); g.lineTo(x + dx + len * 0.5, y + h / 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}
// Stars for the orbit takes: a black sky, many faint points, a few bright ones.
export function starTexture() {
  const n = 1024, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#020308'; g.fillRect(0, 0, n, n);
  let seed = 97;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const big = r() < 0.04, a = big ? 1.2 + r() * 1.3 : 0.4 + r() * 0.6;
    g.fillStyle = `rgba(${220 + r() * 35 | 0}, ${225 + r() * 30 | 0}, 255, ${big ? 0.95 : 0.25 + r() * 0.5})`;
    g.beginPath(); g.arc(r() * n, r() * n, a, 0, 6.3); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}

// The void hides the machine, the counter, the bag and the crumbs.
// keepMachine: the machine stays, alone among the stars.
export function setVoid(on: boolean, keepMachine = false) {
  if (!vars.machine) return;
  vars.voidOn = on;
  for (const o of [vars.counter, vars.bag, vars.crumbs.im, vars.sparks.im, vars.tray.spill]) o.visible = !on;
  vars.machine.group.visible = !on || keepMachine;
}
