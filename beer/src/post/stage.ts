// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The custom render: the room and the table sharp, blurred, mixed by depth, then the grade.
// The same passes as StagePass in beer/index.html at c1e9e727.
import { Fn, vec2, vec3, vec4, uv, uniform, texture, fract, sin, dot, float, normalize, abs, smoothstep, select, mix, min, screenCoordinate, positionGeometry } from 'three/tsl';
import { HalfFloatType, Matrix4, Mesh, MeshBasicNodeMaterial, PlaneGeometry, QuadMesh, RenderTarget, Scene, Vector2, Vector3, type WebGPURenderer, type PerspectiveCamera, type Texture } from 'three/webgpu';
import type { Trace } from '../scene/trace.ts';
import type { WetPass } from '../scene/wetpass.ts';
import { backdropRay, room, toW } from '../shaders/room.ts';
import { gradeNode } from './grade.ts';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

const rt = (depthBuffer = false, samples = 0, stencilBuffer = false) => new RenderTarget(4, 4, { type: HalfFloatType, depthBuffer, samples, stencilBuffer });
// A picture drawn as the first thing in a scene: the glass's transmission sees it as the backdrop.
// The plane's uv runs up the screen; the quad passes' uv runs down.
function backdropQuad(src: Texture) {
  const m = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  m.vertexNode = vec4(positionGeometry.xy, 0, 1);
  m.colorNode = texture(src, vec2(uv().x, uv().y.oneMinus()));
  const q = new Mesh(new PlaneGeometry(2, 2), m);
  q.frustumCulled = false;
  q.renderOrder = -10;
  return q;
}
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

// A pass that draws before the middle layer: the beer's march.
type Prepass = { resize(w: number, h: number): void; render(c: PerspectiveCamera): void; compile(c: PerspectiveCamera): Promise<void> };
export function createStage(renderer: WebGPURenderer, trace: Trace, wetPass: WetPass) {
  const prepasses: Prepass[] = [];
  // sharp: the room as drawn; across: the half-way blur; blur: the soft room; behind: the room as seen.
  const sharp = rt(true), across = rt(), blur = rt(), behind = rt();
  // Four samples smooth the edges of the glass, the bottle and the jet.
  // mid: the inside of the glass over the room; top: the glass over that.
  // The middle keeps a stencil: the glass's silhouette clips what is inside it.
  const midRT = rt(true, 4, true), topRT = rt(true, 4);
  const back = new Scene(), mid = new Scene(), top = new Scene();
  // The lifted bottle, drawn sharp over the room the beer refracts.
  const sharpScene = new Scene();
  const copyMat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  copyMat.colorNode = texture(behind.texture, uv());
  top.add(backdropQuad(midRT.texture));
  // The stream's transmission sees the room as the middle's backdrop.
  mid.add(backdropQuad(behind.texture));
  const cam = { pos: uniform(new Vector3()), r: uniform(new Vector3()), u: uniform(new Vector3()), f: uniform(new Vector3()), tan: uniform(new Vector2(1, 1)) };
  const roomMat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  roomMat.colorNode = Fn(() => {
    const n = ndc();
    const d = normalize(cam.f.add(cam.r.mul(n.x).mul(cam.tan.x)).add(cam.u.mul(n.y).mul(cam.tan.y)));
    // The camera is in the glass frame; the back wall stands in the room.
    // So the wall stays still when the glass tilts.
    return vec4(backdropRay(toW(cam.pos), normalize(room.g2w.mul(vec4(d, 0)).xyz)), 1);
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
  // A light bloom: only the brightest glints glow (strength 0.13, radius 0.5, threshold 1.4).
  // A very hot pixel lights the blur kernels to their cut-off: a square glow.
  // Capped at the bloom's input, each glow stays round; the image keeps its highlights.
  const glow = bloom(min(texture(topRT.texture), vec4(3)), 0.13, 0.5, 1.4);
  finalMat.colorNode = gradeNode(topRT.texture, glow);
  const quad = new QuadMesh();
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };
  let roomDpr = 1;
  return {
    back, mid, top, sharp: sharpScene, behind, blur, cam, prepasses, midRT, topRT,
    resize(w: number, h: number, dpr: number) {
      // The room is mostly blurred: it draws at a ratio of 1.25 at most.
      roomDpr = Math.min(dpr, 1.25);
      for (const t of [sharp, across, blur, behind]) t.setSize(Math.round(w * roomDpr), Math.round(h * roomDpr));
      for (const t of [midRT, topRT]) t.setSize(Math.round(w * dpr), Math.round(h * dpr));
      trace.resize(Math.round(w * dpr), Math.round(h * dpr));
      wetPass.resize(Math.round(w * dpr), Math.round(h * dpr));
      for (const p of prepasses) p.resize(Math.round(w * dpr), Math.round(h * dpr));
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
      // The beer refracts this picture, with the lifted bottle drawn sharp in it.
      pass(copyMat, blur);
      if (sharpScene.children.some(o => o.visible)) { renderer.setRenderTarget(blur); renderer.render(sharpScene, camera); }
      for (const p of prepasses) p.render(camera);
      // The middle: the room as seen, then what is inside the glass.
      renderer.setRenderTarget(midRT);
      renderer.clear();
      renderer.render(mid, camera);
      // The wet wall, the wall trace, then the glass over the middle.
      wetPass.render(camera);
      trace.render(camera);
      renderer.setRenderTarget(topRT);
      renderer.clear();
      renderer.render(top, camera);
      pass(finalMat, null);
    },
    // time(name, job) runs one compile; ?compile logs each one's time.
    async compile(camera: PerspectiveCamera, time: (name: string, job: () => Promise<unknown>) => Promise<void>) {
      const named: [string, MeshBasicNodeMaterial][] = [['room', roomMat], ['blur', blurA], ['blur 2', blurB], ['depth of field', dofMat], ['copy', copyMat], ['grade', finalMat]];
      for (const [name, m] of named) { quad.material = m; await time(name, () => renderer.compileAsync(quad, quad.camera)); }
      await time('wet wall', () => wetPass.compile(camera));
      for (const p of prepasses) await time('beer march', () => p.compile(camera));
      await time('wall trace', () => trace.compile(camera));
      for (const [name, sc] of [['back scene', back], ['middle scene', mid], ['top scene', top], ['sharp bottle', sharpScene]] as const) await time(name, () => renderer.compileAsync(sc, camera));
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
