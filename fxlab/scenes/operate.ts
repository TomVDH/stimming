// The operator camera on a lab scene: shared/operatorcam.ts moves the camera, a thin lens blurs the frame.
// A click on the picture snaps the zoom. The operator follows its subject after the snap in.
import { MathUtils, NodeMaterial, QuadMesh, Vector3, type PerspectiveCamera, type WebGPURenderer } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { bokehGather } from '../../shared/bokeh-tsl.js';
import { makeOperator, type Subject } from '../../shared/operatorcam.js';
import type { LabScene } from './types.js';

const { Fn, abs, clamp, float, perspectiveDepthToViewZ, renderOutput, screenUV, select, smoothstep, texture, uniform, vec2, vec4 } = TSL as any;
/** The card's subjects, in the order of its subject knob. */
export const SUBJECTS = ['none', 'tower', 'lamp', 'pipe'] as const;
// Half the height of a 35 mm cine frame, in metres.
const GATE = 0.012;

export function makeOperate(renderer: WebGPURenderer, lab: LabScene, camera: PerspectiveCamera, frame: any, still: boolean) {
  const op = makeOperator({ still }), v: Record<string, number> = { lens: 0, subject: 1, stop: 2 };
  const u = { disc: uniform(0), focus: uniform(0), aspect: uniform(1), near: uniform(camera.near), far: uniform(camera.far) };
  const color = texture(frame.texture), depth = texture(frame.depthTexture);
  // The blur disc's radius at a point, in shares of the frame's height. The far layer stands at infinity.
  const discAt = (p: any) => {
    const z = perspectiveDepthToViewZ(depth.sample(p).r, u.near, u.far).negate();
    return clamp(abs(select(z.greaterThan(u.far.mul(0.95)), float(0), float(1).div(z)).sub(u.focus)).mul(u.disc), 0, 0.03);
  };
  const mat = new NodeMaterial();
  mat.depthTest = mat.depthWrite = false;
  mat.fragmentNode = renderOutput(Fn(() => {
    const p = screenUV, r = discAt(p).toVar();
    const soft = bokehGather(TSL, color, p, vec2(r.div(u.aspect), r), {
      blades: float(0), hotT: float(6), hotW: float(0.4), rim: float(0.15), lod: float(0),
      // A sharp point gives nothing to a blurred neighbour.
      weightAt: (q: any, rk: any) => smoothstep(0, 1, discAt(q).add(0.0008).div(rk.mul(r).add(1e-5))).add(0.02),
    });
    const clean = color.sample(p).level(0).rgb;
    return vec4(TSL.mix(clean, soft, smoothstep(0.0006, 0.0016, r)) as any, 1);
  })());
  const quad = new QuadMesh(mat);
  const eye = new Vector3(), d = new Vector3(), R = new Vector3(), U = new Vector3(), B = new Vector3(), UP = new Vector3(0, 1, 0);
  /** The subject's angles from the view as it stands. */
  const subject = (): Subject | null => {
    const s = v.lens ? lab.subjects?.()[SUBJECTS[v.subject]] : undefined;
    if (!s) return null;
    d.set(...s.at);
    if (!s.far) d.sub(eye.copy(camera.position));
    const dist = s.far ? Infinity : d.length();
    camera.matrixWorld.extractBasis(R, U, B);
    // Yaw turns round the world's upright; pitch is the difference of the two heights.
    const head = Math.atan2(-B.x, -B.z), tilt = Math.asin(-B.y);
    let yaw = Math.atan2(d.x, d.z) - head;
    yaw -= 2 * Math.PI * Math.round(yaw / (2 * Math.PI));
    return { yaw, pitch: Math.asin(d.y / d.length()) - tilt, dist };
  };
  return {
    set(next: Record<string, number>) {
      op.set(next);
      for (const k of Object.keys(v)) if (next[k] !== undefined) v[k] = next[k];
      op.snap(!!v.lens);
    },
    /** A click on the picture: snaps the zoom, and returns the knob it moved. */
    tap() { v.lens = v.lens ? 0 : 1; op.snap(!!v.lens); return { lens: v.lens }; },
    /** Moves the posed camera on by dt. True while it still moves. */
    step(dt: number, hand: boolean) {
      const fov = camera.fov * MathUtils.DEG2RAD, more = op.update(dt, subject(), { hand, fov }), o = op.out;
      camera.rotateOnWorldAxis(UP, o.yaw);
      camera.rotateX(o.pitch);
      camera.rotateZ(o.roll);
      camera.fov *= o.zoom;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      // The disc at one dioptre off: the lens opening over the frame's height.
      const half = Math.tan(camera.fov * MathUtils.DEG2RAD / 2);
      u.disc.value = GATE / half / v.stop / 2 / (2 * half);
      u.focus.value = o.focus;
      u.aspect.value = camera.aspect;
      return more;
    },
    show() { renderer.setRenderTarget(null); quad.render(renderer); },
    dispose() { mat.dispose(); },
  };
}
