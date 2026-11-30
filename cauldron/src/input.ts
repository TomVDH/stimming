// The pointer and keys over the pot.
// The ladle rests on the rim; a press on it grabs it, and a drag stirs (Tom, 2026-11-29).
// Elsewhere a press waits until the pointer moves 7 px. A tap on a thing pushes it under;
// a tap on the soup throws the picked ingredient. A drag on a thing moves it;
// with a liquid picked, a drag on the soup pours; a drag on open soup does nothing else.
// Arrow keys stir: the ladle runs round the pot while one is held.
import { Raycaster, Vector2, type PerspectiveCamera } from 'three/webgpu';
import { soupR } from './scene/stage.ts';
import type { Fluid } from './sim/fluid.ts';
import type { Tint } from './sim/tint.ts';
import type { Imp } from './scene/ripples.ts';
import type { Body } from './sim/bodies.ts';

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
// A soup point clamped inside the wall.
const inside = (p: [number, number], lim: number): [number, number] => { const r = Math.hypot(p[0], p[1]); return r > lim ? [p[0] / r * lim, p[1] / r * lim] : p; };

export type Held = { tx: number; tz: number };
export type PourHandle = { held: Held | null; t: number; dur: number };
export type InputHooks = {
  fluid: Fluid; tint: Tint; imps: Imp[];
  level(): number; draining(): boolean; reduced(): boolean;
  thingAt(x: number, z: number): Body | null;
  tap(b: Body): void;
  throwAt(x: number, z: number): void;
  // A liquid pick starts a pour that follows the hand; null for a solid pick.
  pour(x: number, z: number, held: Held): PourHandle | null;
  drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number): void;
  clink(force: number, x: number): void;
  wake(): void;
  // How far a screen point lies from the ladle, in CSS pixels.
  ladle(cx: number, cy: number): number;
};
// A press this close to the ladle grabs it, in CSS pixels.
const GRAB = 26;

export function createInput(canvas: HTMLCanvasElement, camera: PerspectiveCamera, s: InputHooks) {
  const ray = new Raycaster(), ndc = new Vector2();
  // The spoon in soup units: where it is, where the hand wants it, its speed, its lift and lean.
  // It starts at its rest on the back rim, and comes down onto it as the page opens.
  const HOME = Math.atan2(-0.62, 0.45);
  const spoon = { on: false, rest: true, away: false, knock: false, x: Math.cos(HOME) * 0.82, z: Math.sin(HOME) * 0.82, tx: Math.cos(HOME) * 0.82, tz: Math.sin(HOME) * 0.82, vx: 0, vz: 0, lift: 1, lean: 1, clinkAt: 0 };
  let ptr: { id: number; x0: number; y0: number; mode: 'press' | 'grab' | 'stir' | 'pour' | 'none'; thing: Body | null; pour?: PourHandle } | null = null;
  let time = 0;

  // A screen point to the soup plane, in soup units.
  const soupAt = (cx: number, cy: number): [number, number] => {
    const r = canvas.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction, y = s.level(), rs = soupR(y);
    const t = (y - o.y) / Math.min(d.y, -1e-4);
    return [(o.x + d.x * t) / rs, (o.z + d.z * t) / rs];
  };
  const spoonDown = (x: number, z: number) => {
    if (s.draining()) return;
    if (spoon.lift >= 1) { spoon.x = x; spoon.z = z; }
    spoon.tx = x; spoon.tz = z;
    spoon.on = true; spoon.rest = false;
    s.imps.push([x, z, 0.08, -0.012]);
  };
  // Let go, the spoon slides to the wall and leans on the rim, at the back, and drips.
  const spoonUp = () => {
    if (!spoon.on) return;
    spoon.on = false;
    const a = Math.atan2(Math.min(spoon.z, -0.2), spoon.x || 0.3);
    spoon.rest = true; spoon.tx = Math.cos(a) * 0.82; spoon.tz = Math.sin(a) * 0.82; spoon.knock = true;
    const rs = soupR(s.level());
    for (let i = 0; i < 3 && !s.reduced(); i++) s.drop(spoon.x * rs + rand(-0.04, 0.04), s.level() + 0.12 + i * 0.05, spoon.z * rs, 0, rand(-0.3, 0), 0, rand(0.01, 0.016));
  };

  canvas.addEventListener('pointerdown', e => {
    if (ptr || e.button > 0) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
    const [sx, sz] = soupAt(e.clientX, e.clientY);
    // The ladle first: a press on it grabs it and stirs at once.
    if (!s.draining() && s.ladle(e.clientX, e.clientY) < GRAB) {
      ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, mode: 'stir', thing: null };
      const [lx, lz] = inside([sx, sz], 0.85);
      spoon.on = true; spoon.rest = false; spoon.tx = lx; spoon.tz = lz;
      canvas.classList.add('is-stirring'); canvas.style.cursor = 'grabbing';
      s.wake();
      return;
    }
    ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, mode: 'press', thing: s.draining() ? null : s.thingAt(sx, sz) };
    s.wake();
  });
  // Over the ladle the pointer shows a hand that can grab it.
  canvas.addEventListener('pointermove', e => {
    if (ptr || e.pointerType === 'touch') return;
    canvas.style.cursor = !s.draining() && s.ladle(e.clientX, e.clientY) < GRAB ? 'grab' : '';
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    if (ptr.mode === 'press' && Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) > 7) {
      const [sx, sz] = inside(soupAt(ptr.x0, ptr.y0), 0.85);
      // Drag on a thing: pick it up and pull it through the soup.
      if (ptr.thing) { ptr.mode = 'grab'; ptr.thing.held = { tx: sx, tz: sz }; }
      else {
        const p = s.draining() ? null : s.pour(sx, sz, { tx: sx, tz: sz });
        if (p) { ptr.mode = 'pour'; ptr.pour = p; }
        else ptr.mode = 'none';
      }
      if (ptr.mode !== 'none') canvas.classList.add('is-stirring');
    }
    const [sx, sz] = inside(soupAt(e.clientX, e.clientY), 0.85);
    if (ptr.mode === 'stir') { spoon.tx = sx; spoon.tz = sz; }
    else if (ptr.mode === 'grab') { const h = ptr.thing?.held as Held | undefined; if (h) { h.tx = sx; h.tz = sz; } }
    else if (ptr.mode === 'pour' && ptr.pour?.held) { ptr.pour.held.tx = sx; ptr.pour.held.tz = sz; }
    s.wake();
  });
  const up = (e: PointerEvent) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    if (ptr.mode === 'press' && e.type === 'pointerup') {
      if (ptr.thing && !ptr.thing.gone) s.tap(ptr.thing);
      else { const [sx, sz] = inside(soupAt(ptr.x0, ptr.y0), 0.82); s.throwAt(sx, sz); }
    }
    if (ptr.mode === 'stir') spoonUp();
    if (ptr.mode === 'grab' && ptr.thing) {
      // Let go: it drops back in with a small splash.
      const b = ptr.thing;
      b.held = null;
      b.vy -= 0.5;
      s.imps.push([b.x, b.z, 0.07, -0.014]);
    }
    // A drawn pour runs on a moment after the hand lifts.
    if (ptr.mode === 'pour' && ptr.pour) { const p = ptr.pour; p.held = null; p.dur = Math.max(p.t + 0.3, 0.9); }
    ptr = null;
    canvas.classList.remove('is-stirring'); canvas.style.cursor = '';
    s.wake();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);

  const keyStir = { dir: 0, a: 0 };
  const typing = (e: KeyboardEvent) => (e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable], .s2-sheet');
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
    const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    if (keyStir.dir === d) return;
    if (!keyStir.dir) { keyStir.a = Math.atan2(spoon.on ? spoon.z : 0.55, spoon.on ? spoon.x : 0); spoonDown(0.55 * Math.cos(keyStir.a), 0.55 * Math.sin(keyStir.a)); }
    keyStir.dir = d;
    s.wake();
  });
  addEventListener('keyup', e => {
    const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    if (d && keyStir.dir === d) { keyStir.dir = 0; if (!ptr) spoonUp(); s.wake(); }
  });
  addEventListener('blur', () => { if (keyStir.dir) { keyStir.dir = 0; spoonUp(); } });

  return {
    get stirring() { return spoon.on; },
    // Busy while the ladle moves; at rest on the rim it costs nothing.
    get busy() { return !!ptr || spoon.on || (spoon.lift > 0 && spoon.lift < 1) || Math.hypot(spoon.tx - spoon.x, spoon.tz - spoon.z) > 0.005; },
    spoon,
    // Throw out lifts the spoon away.
    lift() { keyStir.dir = 0; spoonUp(); },
    // Away: the ladle lifts off the rim, as while the pot tips; back: it rests again.
    away(on: boolean) { spoon.away = on; if (on) { keyStir.dir = 0; spoon.on = false; } },
    // Thick soup holds the spoon back: it lags the hand. The same maths as stepSpoon.
    frame(dt: number) {
      time += dt;
      if (keyStir.dir) {
        keyStir.a += keyStir.dir * dt * Math.PI * 2 / 1.6;
        spoon.tx = 0.55 * Math.cos(keyStir.a); spoon.tz = 0.55 * Math.sin(keyStir.a);
      }
      spoon.lift = clamp(spoon.lift + ((spoon.on || spoon.rest) && !spoon.away ? -dt / 0.18 : dt / 0.35), 0, 1);
      if (!spoon.on && spoon.lift >= 1) { spoon.vx = spoon.vz = 0; return; }
      // Resting, it leans further out over the rim.
      spoon.lean += ((spoon.rest ? 1 : 0) - spoon.lean) * (1 - Math.exp(-dt * 5));
      const T = s.tint.thick(), k = 1 - Math.exp(-dt / (0.04 + 0.22 * T));
      const ox = spoon.x, oz = spoon.z;
      spoon.x += (spoon.tx - spoon.x) * k;
      spoon.z += (spoon.tz - spoon.z) * k;
      spoon.vx = clamp((spoon.x - ox) / Math.max(dt, 1e-3), -4, 4);
      spoon.vz = clamp((spoon.z - oz) / Math.max(dt, 1e-3), -4, 4);
      // Coming to rest, it taps the iron once.
      if (spoon.rest && spoon.knock && Math.hypot(spoon.tx - spoon.x, spoon.tz - spoon.z) < 0.02) { spoon.knock = false; s.clink(0.5, spoon.x); }
      if (!spoon.on) return;
      s.fluid.stir(ox, oz, spoon.x, spoon.z, spoon.vx, spoon.vz, dt, T);
      // A bow wave ahead of the blade, a trough behind it.
      const sp = Math.hypot(spoon.vx, spoon.vz);
      if (sp > 0.05) {
        const ux = spoon.vx / sp, uz = spoon.vz / sp;
        s.imps.push([spoon.x + ux * 0.05, spoon.z + uz * 0.05, 0.07 + 0.04 * T, 0.002 * Math.min(sp, 3) * (1 + T)]);
        s.imps.push([spoon.x - ux * 0.07, spoon.z - uz * 0.07, 0.08 + 0.05 * T, -0.0035 * Math.min(sp, 3) * (1 + 0.8 * T)]);
      }
      // A hard stir knocks the spoon on the iron: a clink and a shiver of rings.
      const rr = Math.hypot(spoon.x, spoon.z), out = (spoon.x * spoon.vx + spoon.z * spoon.vz) / Math.max(rr, 1e-3);
      if (rr > 0.78 && out > 0.5 && time - spoon.clinkAt > 0.25) {
        spoon.clinkAt = time;
        s.clink(Math.min(out, 3), spoon.x);
        s.imps.push([spoon.x, spoon.z, 0.12, -0.008]);
      }
    },
  };
}
