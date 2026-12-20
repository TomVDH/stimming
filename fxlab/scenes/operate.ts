// The operator camera on a lab scene: shared/operatorcam.ts moves the camera, a thin lens blurs the frame.
// Film then draws it: the shutter, the lens's faults and flare, and the medium (shared/film-tsl.ts).
// A click keys the operator in on that point, or on the airplane under it; a double click goes back out.
import * as GPU from 'three/webgpu';
import { MathUtils, Raycaster, Vector2, Vector3, type PerspectiveCamera, type WebGPURenderer } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { bokehGather } from '../../shared/bokeh-tsl.js';
import { filmClock } from '../../shared/film.js';
import { makeToyFilm } from '../../shared/film-tsl.js';
import { LENSES } from '../../shared/lens.js';
import { aimAt, makeOperator, type Subject } from '../../shared/operatorcam.js';
import { fOf } from '../operatorcard.js';
import type { LabScene } from './types.js';

const { Fn, abs, clamp, float, perspectiveDepthToViewZ, renderOutput, screenUV, select, smoothstep, texture, uniform, vec2, vec4 } = TSL as any;
/** The card's subjects, in the order of its subject knob. */
export const SUBJECTS = ['none', 'tower', 'lamp', 'pipe', 'plane', 'point'] as const;
const PLANE = 4, POINT = 5;
// The point that the last click keyed in on. Compare's two copies share it.
let key: { at: readonly [number, number, number]; far: boolean } = { at: [0, 0, -1], far: true };
// The operator lets go of an airplane this high or this far round, in radians.
const LOSE = [1.15, 1.4];
// Half the height of a 35 mm cine frame, in metres.
const GATE = 0.012;

export function makeOperate(renderer: WebGPURenderer, lab: LabScene, camera: PerspectiveCamera, frame: any, still: boolean, lost: () => void, ask: () => void) {
  const op = makeOperator({ still }), v: Record<string, number> = { tele: 0, subject: 1, lens: 0, stop: 0, blades: 0 }, lead = { yaw: 0, pitch: 0 };
  const u = { disc: uniform(0), focus: uniform(0), aspect: uniform(1), tall: uniform(1), blades: uniform(0), near: uniform(camera.near), far: uniform(camera.far) };
  const color = texture(frame.texture), depth = texture(frame.depthTexture);
  // The blur disc's radius at a point, in shares of the frame's height. The far layer stands at infinity.
  const discAt = (p: any) => {
    const z = perspectiveDepthToViewZ(depth.sample(p).r, u.near, u.far).negate();
    return clamp(abs(select(z.greaterThan(u.far.mul(0.95)), float(0), float(1).div(z)).sub(u.focus)).mul(u.disc), 0, 0.03);
  };
  const pipe = new (GPU as any).RenderPipeline(renderer, renderOutput(Fn(() => {
    const p = screenUV, r = discAt(p).toVar();
    const soft = bokehGather(TSL, color, p, vec2(r.div(u.aspect).div(u.tall), r.mul(u.tall)), {
      blades: u.blades, hotT: float(6), hotW: float(0.4), rim: float(0.15), lod: float(0),
      // A sharp point gives nothing to a blurred neighbour.
      weightAt: (q: any, rk: any) => smoothstep(0, 1, discAt(q).add(0.0008).div(rk.mul(r).add(1e-5))).add(0.02),
    });
    const clean = color.sample(p).level(0).rgb;
    return vec4(TSL.mix(clean, soft, smoothstep(0.0006, 0.0016, r)) as any, 1);
  })()));
  pipe.outputColorTransform = false;
  const film = makeToyFilm(TSL, GPU, renderer, { camera, depth: texture(frame.depthTexture), was: lab.was, reduced: still } as any), clock = filmClock(24);
  let ready: Promise<void> | null = null;
  const d = new Vector3(), at = new Vector2(), ray = new Raycaster(), UP = new Vector3(0, 1, 0);
  /** The subject's angles from the view as it stands, with the hand's own lead on it. */
  const subject = (): Subject | null => {
    const s = !v.tele ? undefined : v.subject === POINT ? key : lab.subjects?.()[SUBJECTS[v.subject]];
    if (!s) return null;
    d.set(...s.at);
    if (!s.far) d.sub(camera.position);
    const f = camera.getWorldDirection(new Vector3()), a = aimAt(f.toArray(), d.toArray(), s.far ? Infinity : d.length());
    return { ...a, yaw: a.yaw + lead.yaw, pitch: a.pitch + lead.pitch, ...(v.subject >= PLANE && { high: 0 }) };
  };
  /** The scene's lights, as Film takes them: the ones in or near the frame that nothing hides. */
  const lights = () => Object.values(lab.lights()).flatMap(l => {
    if (l.level <= 0.01) return [];
    d.set(...l.at);
    if (!l.far) d.sub(camera.position);
    const m = d.length(), half = Math.tan(camera.fov * MathUtils.DEG2RAD / 2);
    ray.set(camera.position, d.divideScalar(m));
    const hit = ray.intersectObject(lab.group, true)[0];
    if (hit && (l.far || hit.distance < m - l.radius * 1.5)) return [];
    d.add(camera.position).project(camera);
    if (d.z > 1 || Math.abs(d.x) > 1.3 || Math.abs(d.y) > 1.3) return [];
    return [{ at: [d.x / 2 + 0.5, d.y / 2 + 0.5] as [number, number], k: l.level, col: [...l.colour] as [number, number, number], r: (l.far ? l.radius : l.radius / m) / (2 * half) }];
  });
  const snap = (on: number) => { v.tele = on; lead.yaw = lead.pitch = 0; op.snap(!!on); };
  return {
    set(next: Record<string, number>) {
      op.set(next);
      if (next.subject !== undefined && next.subject !== v.subject) lead.yaw = lead.pitch = 0;
      for (const k of Object.keys(v)) if (next[k] !== undefined) v[k] = next[k];
      op.snap(!!v.tele);
      film.tune(next);
      film.setFinish(next);
      film.setMedium(next);
      film.setLens(next);
      clock.fps = film.look.fps;
      // The lens and the medium load on first use; the picture then draws again.
      if (film.ready !== ready) { ready = film.ready; ready.then(ask); }
      const glass = LENSES[v.lens - 1];
      // Wide open the rim is round; closed, the blades show. An anamorphic lens draws tall discs.
      u.blades.value = v.blades >= 3 ? v.blades : v.stop > 0 ? glass?.blades ?? 7 : 0;
      u.tall.value = Math.sqrt(glass?.squeeze ?? 1);
    },
    /** True when the film's next frame is due. */
    due: (now: number) => clock.due(now),
    optics: () => ({ mm: GATE * 1000 / Math.tan(camera.fov * MathUtils.DEG2RAD / 2), focus: u.focus.value as number }),
    /** A click at x, y in -1 to 1, y up: keys in on what is there. It returns the knobs it moved. */
    tap(x: number, y: number) {
      ray.setFromCamera(at.set(x, y), camera);
      const way = ray.ray.direction, plane = lab.subjects?.().plane;
      let hit = POINT;
      if (plane) {
        d.set(...plane.at).sub(camera.position);
        // The airplane counts from a little outside its wings.
        if (d.angleTo(way) < Math.max(26 / d.length(), camera.fov * MathUtils.DEG2RAD * 0.05)) hit = PLANE;
      }
      if (hit === POINT) {
        const near = ray.intersectObject(lab.group, true)[0];
        key = near ? { at: near.point.toArray(), far: false } : { at: way.toArray(), far: true };
      }
      if (v.tele) op.refocus();
      v.subject = hit;
      snap(1);
      return { tele: 1, subject: hit };
    },
    /** Back out to the wide view. */
    out() { snap(0); return { tele: 0 }; },
    /** A drag in CSS pixels moves the frame off its subject. False when there is none. */
    drag(dx: number, dy: number, h: number) {
      if (!v.tele || !v.subject) return false;
      const k = camera.fov * MathUtils.DEG2RAD / Math.max(1, h);
      lead.yaw += dx * k;
      lead.pitch += dy * k;
      return true;
    },
    /** Moves the posed camera on by dt. True while it still moves. */
    step(dt: number, hand: boolean) {
      let s = subject();
      // An airplane overhead is past what a hand can follow: the operator goes back to the wide view.
      if (s && v.subject === PLANE && (s.pitch > LOSE[0] || Math.abs(s.yaw) > LOSE[1])) { snap(0); s = null; lost(); }
      const fov = camera.fov * MathUtils.DEG2RAD, more = op.update(dt, s, { hand, fov }), o = op.out;
      camera.rotateOnWorldAxis(UP, o.yaw);
      camera.rotateX(o.pitch);
      camera.rotateZ(o.roll);
      camera.fov *= o.zoom;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      // The disc at one dioptre off: the lens opening over the frame's height.
      const half = Math.tan(camera.fov * MathUtils.DEG2RAD / 2);
      u.disc.value = GATE / half / fOf(v) / 2 / (2 * half);
      u.focus.value = o.focus;
      u.aspect.value = camera.aspect;
      return more;
    },
    show(now: number) {
      film.setLight(lights());
      renderer.setRenderTarget(film.frame(now) as any);
      pipe.render();
      renderer.setRenderTarget(null);
      film.render(now);
    },
    dispose() { film.dispose(); pipe.dispose(); },
  };
}
