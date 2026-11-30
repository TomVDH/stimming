// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The cold wall below the beer level: fog, beads and runs, as its own pass.
// It draws the bowl's shell into two float targets per face: the pane once per pixel.
// The glass and the wall trace read them; the glass itself holds no pane code.
// Dry, the pass does not run and the readers get zero.
// The same maths as wetWall() in beer/glass.js at c1e9e727.
import { Fn, If, vec2, vec4, float, uniform, texture, atan, length, max, smoothstep, positionLocal, screenCoordinate, screenSize, frontFacing, select } from 'three/tsl';
import { BackSide, FloatType, FrontSide, MeshBasicNodeMaterial, NearestFilter, RenderTarget, Scene, type Mesh, type PerspectiveCamera, type WebGPURenderer } from 'three/webgpu';
import { wgPane } from '../shaders/wet.ts';
import { trace } from './trace.ts';

export const wet = {
  cold: uniform(0), level: uniform(0), flow: uniform(0), wetT: uniform(0),
  // 1 while the pass runs; 0 keeps the readers dry.
  on: uniform(0),
};

// The pane at this point of the wall: (offset, rim, glint) or (cover, fog, wetness, 0).
const paneNode = (part: 0 | 1) => Fn(() => {
  const vL = positionLocal;
  const w = wet.cold.mul(smoothstep(wet.level.add(0.9), wet.level.sub(0.2), vL.y)).mul(smoothstep(trace.gyb.sub(1.6), trace.gyb.add(0.3), vL.y));
  const out = vec4(0).toVar();
  If(w.greaterThan(0.003), () => {
    const beads = smoothstep(0.1, 0.6, wet.wetT), runs = smoothstep(0.45, 1, wet.wetT);
    // The pane wraps the wall: along its arc and up its height, in metres.
    const pw = vec2(atan(vL.x, vL.z).mul(max(length(vL.xz), 0.5)), vL.y).mul(0.01);
    const g = wgPane(pw, float(0.5), vec2(0, -1), wet.flow, w.mul(beads), beads.mul(0.45).add(0.55), w.mul(float(0.2).sub(runs.mul(0.08))), beads.mul(0.25), float(-1));
    out.assign(part === 0 ? vec4(g.off, g.rim, g.spec) : vec4(g.cover, g.fog, w, 0));
  });
  return out;
})();

const target = () => {
  const t = new RenderTarget(4, 4, { type: FloatType, depthBuffer: true });
  t.texture.minFilter = t.texture.magFilter = NearestFilter;
  return t;
};

export function createWetPass(renderer: WebGPURenderer) {
  const rts = { aF: target(), bF: target(), aB: target(), bB: target() };
  const mats = {
    aF: new MeshBasicNodeMaterial({ side: FrontSide }), bF: new MeshBasicNodeMaterial({ side: FrontSide }),
    aB: new MeshBasicNodeMaterial({ side: BackSide }), bB: new MeshBasicNodeMaterial({ side: BackSide }),
  };
  // outputNode writes all four channels; an opaque colorNode would force alpha to 1.
  mats.aF.outputNode = paneNode(0); mats.aB.outputNode = paneNode(0);
  mats.bF.outputNode = paneNode(1); mats.bB.outputNode = paneNode(1);
  const scene = new Scene();
  let shell: Mesh | null = null;
  const uvAt = () => screenCoordinate.xy.div(screenSize);
  return {
    rts,
    // The pane under this pixel, on the face being drawn.
    a: () => select(frontFacing, texture(rts.aF.texture, uvAt()), texture(rts.aB.texture, uvAt())).mul(wet.on),
    b: () => select(frontFacing, texture(rts.bF.texture, uvAt()), texture(rts.bB.texture, uvAt())).mul(wet.on),
    use(s: Mesh) { shell = s.clone(); scene.clear(); scene.add(shell); },
    sync(s: Mesh) { if (shell) shell.geometry = s.geometry; },
    resize(w: number, h: number) { for (const t of Object.values(rts)) t.setSize(w, h); },
    render(camera: PerspectiveCamera) {
      wet.on.value = wet.cold.value > 0.003 ? 1 : 0;
      if (!wet.on.value) return;
      renderer.setClearColor(0x000000, 0);
      for (const k of ['aF', 'bF', 'aB', 'bB'] as const) {
        shell!.material = mats[k];
        renderer.setRenderTarget(rts[k]);
        renderer.clear();
        renderer.render(scene, camera);
      }
    },
    async compile(camera: PerspectiveCamera) {
      for (const k of ['aF', 'bF', 'aB', 'bB'] as const) { shell!.material = mats[k]; await renderer.compileAsync(scene, camera); }
    },
  };
}
export type WetPass = ReturnType<typeof createWetPass>;
