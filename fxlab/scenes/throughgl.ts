// The effects that are raw GLSL only: the lab's own bench (bench.js) and Three post (postbench.js).
// Both run on the scene's WebGL2 context and read its frame.
import { Matrix4, Matrix3, Quaternion, Vector3 } from 'three/webgpu';
import type { Kit, Through } from './through.js';
import type { V3 } from './types.js';

// The Smoke card's first camera: 3.2 m from the plume with a tangent of 0.42.
const SMOKE_AT = 3.2 * 0.42;
// The terrace lamp for drops, in the Precip card's own lamp units.
const LAMP_K = 300;
// How much the sun adds to the plume's own light.
const SUN_K = 4;

/** Where the camera stands, for an effect with a space of its own. */
function sight({ lab, camera, view }: Kit) {
  const home = new Matrix4(), turn = new Matrix3(), q = new Quaternion(), p = new Vector3();
  return () => {
    const { eye, target, fov } = view(), f = camera.projectionMatrix.elements[5];
    home.lookAt(new Vector3(...eye), new Vector3(...target), new Vector3(0, 1, 0));
    q.setFromRotationMatrix(home).invert().multiply(camera.quaternion);
    turn.setFromMatrix4(home.makeRotationFromQuaternion(q));
    const { lamp, sun } = lab.lights();
    p.set(...(lamp?.at ?? [0, 0, 0]) as V3).applyMatrix4(camera.matrixWorldInverse);
    return {
      f, turn: turn.toArray(), tan: 1 / f, far: SMOKE_AT / Math.tan(fov * Math.PI / 360), light: 1 + SUN_K * (sun?.level ?? 0),
      lamp: p.toArray(), lampC: (lamp?.colour ?? [0, 0, 0]).map(c => c * LAMP_K * (lamp?.level ?? 0)),
    };
  };
}

/** The state a raw pass starts from; three leaves its own. */
function clean(gl: WebGL2RenderingContext) {
  for (const c of [gl.DEPTH_TEST, gl.CULL_FACE, gl.BLEND, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL]) gl.disable(c);
  gl.colorMask(true, true, true, true);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
}

type Post = (id: string, v: Record<string, any>) => Record<string, any>;

/** One card of bench.js, on the scene's frame. */
export async function throughBench(kit: Kit, id: string, post: Post): Promise<Through> {
  const { renderer, shoot, raw, ask, read } = kit, gl = raw!, look = sight(kit);
  const make = (await import('../bench.js' as string)).bench;
  clean(gl);
  const b = await make(gl, {
    stage: () => { const h = shoot.handles()!; return { tex: h.color, depthTex: h.depth, w: shoot.frame.width, h: shoot.frame.height, ...look() }; },
    // The bench may touch GL between two frames.
    poke: () => { shoot.reset(); ask(); },
  });
  b.open = true;
  shoot.reset();
  let now: Record<string, any> = {}, left: Record<string, any> | null = null, split = 0, t = 0;
  return {
    after: true, splits: ['values'],
    set(v, other = null, at = 0) { now = v; left = other; split = at; },
    tick(dt) { t += Math.min(0.05, dt); },
    grabs: () => b.wipes,
    show() {
      const { width: w, height: h } = renderer.domElement;
      clean(gl);
      if (left) b.draw(id, left, w, h, t, post(id, left));
      b.draw(id, now, w, h, t, post(id, now), undefined, left ? Math.round(split * w) : 0);
      shoot.reset();
      // A toy's rows move the knobs, so the panel follows.
      read({});
    },
    dispose() { b.open = false; },
  };
}

/** Three post: the three 0.170 chain of three-post.ts, on the scene's frame. */
export async function throughPost({ renderer, camera, shoot, raw }: Kit): Promise<Through> {
  const gl = raw!, chain = (await import('../postbench.js' as string)).onFrame(gl, camera);
  shoot.reset();
  let now: Record<string, any> = {}, left: Record<string, any> | null = null, split = 0;
  return {
    after: true, splits: ['values'],
    set(v, other = null, at = 0) { now = v; left = other; split = at; },
    show() {
      const { width: w, height: h } = renderer.domElement;
      clean(gl);
      chain.draw(shoot.handles(), w, h, now, left, split);
      shoot.reset();
    },
    dispose() { chain.dispose(); },
  };
}
