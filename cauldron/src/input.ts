// The pointer over the soup: a drag stirs it, a click adds the picked ingredient there.
import { Raycaster, Vector2, type PerspectiveCamera } from 'three/webgpu';
import { soupR } from './scene/stage.ts';
import type { Fluid } from './sim/fluid.ts';
import type { Tint } from './sim/tint.ts';
import type { Imp } from './scene/ripples.ts';

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

export function createInput(canvas: HTMLCanvasElement, camera: PerspectiveCamera, s: { fluid: Fluid; tint: Tint; imps: Imp[]; level(): number; click(x: number, z: number): void }) {
  const ray = new Raycaster(), ndc = new Vector2();
  // The spoon in soup units: where it is, where the hand wants it, its speed.
  const spoon = { on: false, x: 0, z: 0, tx: 0, tz: 0, vx: 0, vz: 0, lift: 1 };
  let down: { x: number; y: number; t: number } | null = null;
  // The arrow keys stir: the paddle circles the pot, one turn in 1.6 s.
  const keyStir = { dir: 0, a: 0 };
  addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const d = e.key === 'ArrowLeft' ? -1 : 1;
    if (keyStir.dir !== d) { keyStir.dir = d; keyStir.a = Math.atan2(spoon.z, spoon.x); spoon.on = true; }
  });
  addEventListener('keyup', e => {
    if ((e.key === 'ArrowLeft' && keyStir.dir < 0) || (e.key === 'ArrowRight' && keyStir.dir > 0)) { keyStir.dir = 0; spoon.on = false; }
  });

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
    // A short press that barely moved is a click: it adds an ingredient there.
    if (down && performance.now() - down.t < 250 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) s.click(spoon.x, spoon.z);
    down = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  return {
    get stirring() { return spoon.on; },
    spoon,
    // Thick soup holds the spoon back: it lags the hand. The same maths as stepSpoon.
    frame(dt: number) {
      // It dips in fast and lifts away slower.
      if (keyStir.dir) {
        keyStir.a += keyStir.dir * dt * Math.PI * 2 / 1.6;
        spoon.tx = 0.55 * Math.cos(keyStir.a); spoon.tz = 0.55 * Math.sin(keyStir.a);
      }
      spoon.lift = Math.min(1, Math.max(0, spoon.lift + (spoon.on ? -dt / 0.18 : dt / 0.35)));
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
