// Stand-in input until the paddle and the throws land (plan 3).
// A drag over the soup stirs it; a click splashes a colour.
// Shift-click splashes fat; Alt-click splashes glitter.
import { Raycaster, Vector2, type PerspectiveCamera } from 'three/webgpu';
import { soupR } from './scene/stage.ts';
import type { Fluid } from './sim/fluid.ts';
import type { Tint, Lab } from './sim/tint.ts';
import type { Imp } from './scene/ripples.ts';

// Today's ingredient tints, in OKLCH.
const TINTS: Lab[] = [[0.62, 0.16, 52], [0.76, 0.085, 90], [0.78, 0.025, 220], [0.42, 0.19, 358], [0.64, 0.15, 138], [0.34, 0.05, 60],
  [0.82, 0.13, 92], [0.56, 0.19, 32], [0.47, 0.045, 62], [0.7, 0.1, 130], [0.55, 0.2, 30], [0.6, 0.07, 120], [0.75, 0.08, 125],
  [0.78, 0.07, 12], [0.72, 0.06, 70], [0.2, 0.03, 300], [0.42, 0.16, 300], [0.75, 0.08, 40]];
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

export function createInput(canvas: HTMLCanvasElement, camera: PerspectiveCamera, s: { fluid: Fluid; tint: Tint; imps: Imp[]; level(): number }) {
  const ray = new Raycaster(), ndc = new Vector2();
  // The spoon in soup units: where it is, where the hand wants it, its speed.
  const spoon = { on: false, x: 0, z: 0, tx: 0, tz: 0, vx: 0, vz: 0 };
  let down: { x: number; y: number; t: number } | null = null;

  // A pointer to the soup plane, in soup units; null off the soup.
  const soupAt = (e: PointerEvent): [number, number] | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction, y = s.level();
    if (d.y >= 0) return null;
    const t = (y - o.y) / d.y, rs = soupR(y), x = (o.x + d.x * t) / rs, z = (o.z + d.z * t) / rs;
    return Math.hypot(x, z) < 0.98 ? [x, z] : null;
  };

  canvas.addEventListener('pointerdown', e => {
    const p = soupAt(e);
    if (!p) return;
    canvas.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
    spoon.on = true; spoon.x = spoon.tx = p[0]; spoon.z = spoon.tz = p[1];
  });
  canvas.addEventListener('pointermove', e => {
    if (!spoon.on) return;
    const p = soupAt(e);
    if (p) { spoon.tx = p[0]; spoon.tz = p[1]; }
  });
  const up = (e: PointerEvent) => {
    if (!spoon.on) return;
    spoon.on = false;
    // A short press that barely moved is a click: it splashes.
    if (down && performance.now() - down.t < 250 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      const type = e.shiftKey ? 1 : e.altKey ? 2 : 0;
      s.tint.emit({ x: spoon.x, z: spoon.z, r: 0.12, mass: type ? 0.25 : 0.3, tint: type ? null : TINTS[Math.floor(Math.random() * TINTS.length)], type });
      s.imps.push([spoon.x, spoon.z, 0.08, -0.01]);
    }
    down = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  return {
    get stirring() { return spoon.on; },
    // Thick soup holds the spoon back: it lags the hand. The same maths as stepSpoon.
    frame(dt: number) {
      if (!spoon.on) { spoon.vx = spoon.vz = 0; return; }
      const T = s.tint.thick(), k = 1 - Math.exp(-dt / (0.04 + 0.22 * T));
      const ox = spoon.x, oz = spoon.z;
      spoon.x += (spoon.tx - spoon.x) * k;
      spoon.z += (spoon.tz - spoon.z) * k;
      spoon.vx = clamp((spoon.x - ox) / Math.max(dt, 1e-3), -4, 4);
      spoon.vz = clamp((spoon.z - oz) / Math.max(dt, 1e-3), -4, 4);
      s.fluid.stir(ox, oz, spoon.x, spoon.z, spoon.vx, spoon.vz, dt, T);
      // A bow wave ahead of the blade, a trough behind it.
      const sp = Math.hypot(spoon.vx, spoon.vz);
      if (sp > 0.05) {
        const ux = spoon.vx / sp, uz = spoon.vz / sp;
        s.imps.push([spoon.x + ux * 0.05, spoon.z + uz * 0.05, 0.07 + 0.04 * T, 0.002 * Math.min(sp, 3) * (1 + T)]);
        s.imps.push([spoon.x - ux * 0.07, spoon.z - uz * 0.07, 0.08 + 0.05 * T, -0.0035 * Math.min(sp, 3) * (1 + 0.8 * T)]);
      }
    },
  };
}
