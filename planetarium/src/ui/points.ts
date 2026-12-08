// Moons as lit points with small names, over the stage, on the pull back only.
import { Vector3, type Camera, type Object3D } from 'three/webgpu';
import { NOTCH } from '../view/zoom.ts';
import { dotPx, satAt, type Sat } from '../world/satellites.ts';

// The points fade in just past the full view.
const FADE_A = NOTCH + 0.15, FADE_B = NOTCH + 0.7;
// A name sits this far right of its dot and needs this much height, in CSS px.
const GAP = 6, NAME_H = 13;
// The rings' outer edge, in the world's radii: no name sits over them.
const RING_R = 2.35;
// Titan's haze is orange; the icy moons are near white.
// Mars's moons are dark grey.
// Io is sulphur yellow; Ganymede and Callisto are darker ice and rock.
const TINT: Record<string, string> = {
  Titan: 'oklch(0.86 0.07 70)', Phobos: 'oklch(0.72 0.015 55)', Deimos: 'oklch(0.72 0.015 55)',
  Io: 'oklch(0.88 0.1 95)', Europa: 'oklch(0.92 0.03 80)', Ganymede: 'oklch(0.8 0.025 70)', Callisto: 'oklch(0.66 0.025 60)',
};
const ICE = 'oklch(0.95 0.01 250)';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type Item = { s: Sat; el: HTMLElement; dot: HTMLElement; name: HTMLElement; nw: number };
type Box = [number, number, number, number];
const hits = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export type PointsFrame = {
  // The world's moons, or none.
  list?: Sat[];
  worldKm: number;
  // The world's tilted frame; its spin is not used.
  group: Object3D;
  camera: Camera;
  // The Sun's direction.
  sun: Vector3;
  // The world's true clock, in seconds.
  t: number;
  // The zoom: past NOTCH is the pull back.
  z: number;
  // The canvas, in CSS px.
  w: number;
  h: number;
  // True hides the points, as in a camera cut.
  off: boolean;
};

export function makePoints(stage: HTMLElement) {
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden', visibility: 'hidden' });
  stage.append(layer);
  let items: Item[] = [], built: Sat[] | undefined;

  function build(list: Sat[]) {
    layer.replaceChildren();
    // Larger moons place their names first.
    items = [...list].sort((a, b) => b.rKm - a.rKm).map(s => {
      const el = document.createElement('div'), dot = document.createElement('i'), name = document.createElement('span');
      const d = dotPx(s);
      Object.assign(el.style, { position: 'absolute', left: '0', top: '0', willChange: 'transform' });
      Object.assign(dot.style, { position: 'absolute', width: `${d}px`, height: `${d}px`, left: `${-d / 2}px`, top: `${-d / 2}px`, borderRadius: '50%', background: TINT[s.name] ?? ICE });
      Object.assign(name.style, { position: 'absolute', left: `${GAP}px`, top: `${-NAME_H / 2}px`, font: '400 11px/13px var(--sans)', letterSpacing: '0.02em', color: 'oklch(0.9 0.01 250 / 0.8)', textShadow: 'var(--halo)', whiteSpace: 'nowrap' });
      name.textContent = s.name;
      el.append(dot, name);
      layer.append(el);
      return { s, el, dot, name, nw: 0 };
    });
    for (const it of items) it.nw = it.name.offsetWidth;
    built = list;
  }

  const v = new Vector3(), eye = new Vector3(), c = new Vector3(), sun = new Vector3(), to = new Vector3();
  // Projects a point in the scene to CSS px; null when off screen or behind the eye.
  const screen = (p: Vector3, f: PointsFrame): [number, number] | null => {
    c.copy(p).project(f.camera);
    if (c.z > 1 || Math.abs(c.x) > 1.05 || Math.abs(c.y) > 1.05) return null;
    return [(c.x + 1) / 2 * f.w, (1 - c.y) / 2 * f.h];
  };

  return {
    update(f: PointsFrame) {
      const k = f.off || !f.list ? 0 : smooth(FADE_A, FADE_B, f.z);
      layer.style.visibility = k > 0 ? '' : 'hidden';
      if (k <= 0 || !f.list) return;
      layer.style.opacity = String(k);
      if (built !== f.list) build(f.list);
      eye.setFromMatrixPosition(f.camera.matrixWorld);
      sun.copy(f.sun).normalize();
      // The rings' box on screen keeps names off them.
      const mid = screen(v.set(0, 0, 0), f);
      const edge = screen(f.group.localToWorld(v.set(RING_R, 0, 0)), f);
      const rr = mid && edge ? Math.hypot(edge[0] - mid[0], edge[1] - mid[1]) : 0;
      const placed: Box[] = mid ? [[mid[0] - rr, mid[1] - rr * 0.5, mid[0] + rr, mid[1] + rr * 0.5]] : [];
      for (const it of items) {
        f.group.localToWorld(v.set(...satAt(it.s, f.worldKm, f.t)));
        // Behind the world: the sight line passes within one radius, nearer than the moon.
        to.copy(v).sub(eye);
        const tc = -eye.dot(to) / to.lengthSq();
        const hidden = tc > 0 && tc < 1 && c.copy(to).multiplyScalar(tc).add(eye).length() < 1;
        const at = hidden ? null : screen(v, f);
        it.el.style.display = at ? '' : 'none';
        if (!at) continue;
        // In the world's shadow: behind it from the Sun, within one radius of the Sun's line.
        const s = v.dot(sun), dark = s < 0 && c.copy(sun).multiplyScalar(s).sub(v).length() < 1;
        // The lit share seen from the eye.
        const lit = (1 + sun.dot(c.copy(eye).sub(v).normalize())) / 2;
        it.dot.style.opacity = String(dark ? 0.15 : 0.45 + 0.55 * lit);
        it.el.style.transform = `translate3d(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px, 0)`;
        const box: Box = [at[0] - 2, at[1] - NAME_H / 2, at[0] + GAP + it.nw + 2, at[1] + NAME_H / 2];
        const room = !placed.some(b => hits(box, b));
        it.name.style.visibility = room ? '' : 'hidden';
        if (room) placed.push(box);
      }
    },
    dispose() { layer.remove(); },
  };
}
