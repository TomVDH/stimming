// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The custom render: the room and the table sharp, blurred, mixed by depth, then the grade.
// The same passes as StagePass in beer/index.html at c1e9e727.
import { Fn, vec2, vec3, vec4, uv, uniform, texture, fract, sin, dot, float, normalize, abs, smoothstep, select, mix, screenCoordinate } from 'three/tsl';
import { HalfFloatType, Matrix4, MeshBasicNodeMaterial, QuadMesh, RenderTarget, Scene, Vector2, Vector3, type WebGPURenderer, type PerspectiveCamera, type Texture } from 'three/webgpu';
import { backdropRay } from '../shaders/room.ts';
import { gradeNode } from './grade.ts';

const rt = (depthBuffer = false) => new RenderTarget(4, 4, { type: HalfFloatType, depthBuffer });
// The quad's uv runs down the screen; GL's clip space runs up.
const ndc = () => vec2(uv().x.mul(2).sub(1), float(1).sub(uv().y.mul(2)));

// A two-pass blur: the room behind the glass is out of focus in a macro shot.
// Each pixel jitters its taps: the blur breaks into fine grain, as on film.
function blurMaterial(src: Texture, stepU) {
  const m = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  m.colorNode = Fn(() => {
    const j = fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
    let c = vec3(0), w = 0;
    for (let i = -6; i <= 6; i++) {
      const k = Math.exp(-(i * i) / 18);
      c = c.add(texture(src, uv().add(stepU.mul(float(i).add(j)))).rgb.mul(k));
      w += k;
    }
    return vec4(c.div(w), 1);
  })();
  return m;
}

export function createStage(renderer: WebGPURenderer) {
  // sharp: the room as drawn; across: the half-way blur; blur: the soft room; behind: the room as seen.
  const sharp = rt(true), across = rt(), blur = rt(), behind = rt();
  const back = new Scene();
  const cam = { pos: uniform(new Vector3()), r: uniform(new Vector3()), u: uniform(new Vector3()), f: uniform(new Vector3()), tan: uniform(new Vector2(1, 1)) };
  const roomMat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  roomMat.colorNode = Fn(() => {
    const n = ndc();
    const d = normalize(cam.f.add(cam.r.mul(n.x).mul(cam.tan.x)).add(cam.u.mul(n.y).mul(cam.tan.y)));
    return vec4(backdropRay(cam.pos, d), 1);
  })();
  const stepA = uniform(new Vector2()), stepB = uniform(new Vector2());
  const blurA = blurMaterial(sharp.texture, stepA), blurB = blurMaterial(across.texture, stepB);
  // Depth of field for the room: sharp where the table meets the glass.
  // Each pixel finds its point on the table plane; the blur grows with its distance from focus.
  const dof = { invProj: uniform(new Matrix4()), camW: uniform(new Matrix4()), p0: uniform(new Vector3()), n: uniform(new Vector3(0, 1, 0)),
    // Focus distance (cm), sharp half-width (cm), full-blur half-width (cm).
    foc: uniform(new Vector3(34, 2, 12)) };
  const dofMat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  dofMat.colorNode = Fn(() => {
    const v = dof.invProj.mul(vec4(ndc(), 1, 1));
    const dir = normalize(dof.camW.mul(vec4(v.xyz.div(v.w), 0)).xyz), o = cam.pos;
    const dn = dot(dir, dof.n);
    // Above the horizon the ray misses the table: the room stays soft.
    const t = dot(dof.p0.sub(o), dof.n).div(dn);
    const coc = select(dn.lessThan(-1e-4), smoothstep(dof.foc.y, dof.foc.z, abs(t.sub(dof.foc.x))), float(1));
    return vec4(mix(texture(sharp.texture, uv()).rgb, texture(blur.texture, uv()).rgb, coc), 1);
  })();
  const finalMat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  finalMat.colorNode = gradeNode(behind.texture);
  const quad = new QuadMesh();
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };
  let roomDpr = 1;
  return {
    back, behind, blur, cam,
    resize(w: number, h: number, dpr: number) {
      // The room is mostly blurred: it draws at a ratio of 1.25 at most.
      roomDpr = Math.min(dpr, 1.25);
      for (const t of [sharp, across, blur, behind]) t.setSize(Math.round(w * roomDpr), Math.round(h * roomDpr));
    },
    // The camera in the glass frame; g2w turns it into the room.
    // w2g places the table plane in the glass frame.
    aim(camera: PerspectiveCamera, w2g: Matrix4, up: Vector3) {
      const e = camera.matrixWorld.elements;
      cam.pos.value.setFromMatrixPosition(camera.matrixWorld);
      cam.r.value.set(e[0], e[1], e[2]).normalize();
      cam.u.value.set(e[4], e[5], e[6]).normalize();
      cam.f.value.set(-e[8], -e[9], -e[10]).normalize();
      const th = Math.tan(camera.fov * Math.PI / 360);
      cam.tan.value.set(th * camera.aspect, th);
      dof.invProj.value.copy(camera.projectionMatrixInverse);
      dof.camW.value.copy(camera.matrixWorld);
      dof.p0.value.setFromMatrixPosition(w2g);
      dof.n.value.copy(up);
      dof.foc.value.x = camera.position.distanceTo(dof.p0.value);
    },
    render(camera: PerspectiveCamera) {
      renderer.setRenderTarget(sharp);
      renderer.clear();
      pass(roomMat, sharp);
      renderer.render(back, camera);
      // Blur across, then down, into the blur target.
      const px = 1.35 * roomDpr;
      stepA.value.set(px / blur.width, 0);
      stepB.value.set(0, px / blur.height);
      pass(blurA, across);
      pass(blurB, blur);
      // Depth of field: the sharp and the blurred room, mixed by table depth.
      pass(dofMat, behind);
      pass(finalMat, null);
    },
    async compile(camera: PerspectiveCamera) {
      for (const m of [roomMat, blurA, blurB, dofMat, finalMat]) { quad.material = m; await renderer.compileAsync(quad, quad.camera); }
      await renderer.compileAsync(back, camera);
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
