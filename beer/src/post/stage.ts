// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The custom render: the room sharp, blurred across and down, then the grade.
// The same passes as StagePass in beer/index.html at c1e9e727.
import { Fn, vec2, vec3, vec4, uv, uniform, texture, fract, sin, dot, exp, float, normalize, screenCoordinate } from 'three/tsl';
import { HalfFloatType, MeshBasicNodeMaterial, QuadMesh, RenderTarget, Vector2, Vector3, type WebGPURenderer, type PerspectiveCamera, type Texture } from 'three/webgpu';
import { backdropRay } from '../shaders/room.ts';
import { gradeNode } from './grade.ts';

const rt = () => new RenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });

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
  const sharp = rt(), across = rt(), blur = rt();
  const cam = { pos: uniform(new Vector3()), r: uniform(new Vector3()), u: uniform(new Vector3()), f: uniform(new Vector3()), tan: uniform(new Vector2(1, 1)) };
  const roomMat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  roomMat.colorNode = Fn(() => {
    // The quad's uv runs down the screen; the ray's up runs up.
    const n = vec2(uv().x.mul(2).sub(1), float(1).sub(uv().y.mul(2)));
    const d = normalize(cam.f.add(cam.r.mul(n.x).mul(cam.tan.x)).add(cam.u.mul(n.y).mul(cam.tan.y)));
    return vec4(backdropRay(cam.pos, d), 1);
  })();
  const stepA = uniform(new Vector2()), stepB = uniform(new Vector2());
  const blurA = blurMaterial(sharp.texture, stepA), blurB = blurMaterial(across.texture, stepB);
  const finalMat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  finalMat.colorNode = gradeNode(blur.texture);
  const quad = new QuadMesh();
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };
  let roomDpr = 1;
  return {
    blur, cam,
    resize(w: number, h: number, dpr: number) {
      // The room is mostly blurred: it draws at a ratio of 1.25 at most.
      roomDpr = Math.min(dpr, 1.25);
      for (const t of [sharp, across, blur]) t.setSize(Math.round(w * roomDpr), Math.round(h * roomDpr));
    },
    // The camera in the glass frame; g2w turns it into the room.
    aim(camera: PerspectiveCamera) {
      const e = camera.matrixWorld.elements;
      cam.pos.value.setFromMatrixPosition(camera.matrixWorld);
      cam.r.value.set(e[0], e[1], e[2]).normalize();
      cam.u.value.set(e[4], e[5], e[6]).normalize();
      cam.f.value.set(-e[8], -e[9], -e[10]).normalize();
      const th = Math.tan(camera.fov * Math.PI / 360);
      cam.tan.value.set(th * camera.aspect, th);
    },
    render() {
      pass(roomMat, sharp);
      const px = 1.35 * roomDpr;
      stepA.value.set(px / blur.width, 0);
      stepB.value.set(0, px / blur.height);
      pass(blurA, across);
      pass(blurB, blur);
      pass(finalMat, null);
    },
    async compile() {
      for (const m of [roomMat, blurA, blurB, finalMat]) { quad.material = m; await renderer.compileAsync(quad, quad.camera); }
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
