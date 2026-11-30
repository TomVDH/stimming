// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The real wall, as its own pass: each view ray goes through the glass profile, face to face.
// The ray bends where it enters, crosses the glass, and bends where it leaves.
// Then it runs on through the air to the far wall, or to the depth behind.
// The glass material reads one texel of this pass; it has no loops of its own.
// The same maths as TRACE in beer/glass.js at c1e9e727.
// Windows: FXC unrolls loops, so the loop ends are uniforms and reads take level 0.
import { Fn, If, Loop, Break, vec2, vec3, vec4, float, bool, uniform, texture, select, length, normalize, dot, max, cross, refract, reflect, positionWorld, normalWorldGeometry, faceDirection, cameraPosition, modelWorldMatrix, modelWorldMatrixInverse } from 'three/tsl';
import { BackSide, FloatType, FrontSide, MeshBasicNodeMaterial, NearestFilter, RenderTarget, Scene, type Mesh, type PerspectiveCamera, type WebGPURenderer } from 'three/webgpu';
import { profTex } from './profile.ts';

// The wall trace's controls, shared by the trace and the glass.
export const trace = {
  on: uniform(0.48), behind: uniform(9.1), ds: uniform(0.14),
  gh: uniform(16), gyb: uniform(5), ior: uniform(2),
  // Step counts as uniforms: the compiler cannot unroll them.
  steps: uniform(80, 'int'), halves: uniform(8, 'int'), bounces: uniform(3, 'int'), airSteps: uniform(41, 'int'),
};

const gtProf = (y) => texture(profTex, vec2(y.div(26), 0.5)).level(0);
// True where a point in the glass frame lies in the glass.
const gtIn = Fn(([p]) => {
  const g = gtProf(p.y), r = length(p.xz);
  return p.y.greaterThanEqual(0).and(p.y.lessThanEqual(trace.gh)).and(r.lessThan(g.x)).and(r.greaterThanEqual(g.y));
});
// The glass's outward normal at a surface point.
const gtNormal = Fn(([p]) => {
  const g = gtProf(p.y), r = length(p.xz);
  const rh = vec3(p.x, 0, p.z).div(max(r, 1e-4));
  // Slopes over the smoothing span: the sampled outline has small bumps.
  const s = gtProf(p.y.add(trace.ds)).sub(gtProf(max(p.y.sub(trace.ds), 0))).div(trace.ds.mul(2));
  // The inner wall faces the bowl; the outer wall faces the room.
  const inner = normalize(rh.negate().add(vec3(0, s.y, 0)));
  const outer = normalize(rh.sub(vec3(0, s.x, 0)));
  const side = select(g.y.greaterThan(0).and(r.lessThan(g.x.add(g.y).mul(0.5))), inner, outer);
  return select(p.y.lessThan(0.03), vec3(0, -1, 0), side);
});

// The traced exit in the world (xyz) and the length inside the glass (w).
// wetA, when given, bends the normal as the drops on the wall do.
const traceNode = (wetA?: () => any) => Fn(() => {
  // The geometry's normal, turned on the back face, as three's transmission sees it.
  const n0 = normalWorldGeometry.mul(faceDirection);
  const n = wetA ? bendNormal(n0, vec3(0, 1, 0), wetA().xy) : n0, v = normalize(cameraPosition.sub(positionWorld)), ior = trace.ior;
  const inv = modelWorldMatrixInverse;
  const p = inv.mul(vec4(positionWorld, 1)).xyz.toVar();
  const d = normalize(inv.mul(vec4(refract(v.negate(), normalize(n), float(1).div(ior)), 0)).xyz).toVar();
  // Thin bowl glass takes fine steps; the solid stem takes coarse ones.
  const h = select(p.y.greaterThan(trace.gyb), float(0.05), float(0.1));
  p.addAssign(d.mul(0.004));
  const exit = p.toVar(), dir = d.toVar(), N = d.negate().toVar(), len = float(0).toVar();
  Loop({ start: 0, end: trace.bounces, type: 'int' }, () => {
    const a = p.toVar(), c = p.toVar(), left = bool(false).toVar();
    Loop({ start: 0, end: trace.steps, type: 'int' }, () => {
      c.assign(a.add(d.mul(h)));
      If(gtIn(c).not(), () => { left.assign(true); Break(); });
      a.assign(c);
      len.addAssign(h);
    });
    If(left.not(), () => { Break(); });
    Loop({ start: 0, end: trace.halves, type: 'int' }, () => {
      const m = a.add(c).mul(0.5);
      If(gtIn(m), () => { a.assign(m); }).Else(() => { c.assign(m); });
    });
    // refract() and reflect() need the normal against the ray; the outward normal runs with it.
    const No = gtNormal(c), Nn = select(dot(d, No).greaterThan(0), No.negate(), No);
    exit.assign(c); dir.assign(d); N.assign(Nn);
    // Light leaves the glass, unless it meets the face too steeply.
    const out = refract(d, Nn, ior);
    If(dot(out, out).greaterThan(0), () => { Break(); });
    d.assign(reflect(d, Nn));
    p.assign(a);
  });
  // Into the room, the ray runs the depth behind.
  // Into the bowl, it runs to the far wall or out of the mouth.
  const t = refract(dir, N, ior).toVar();
  If(dot(t, t).lessThan(1e-6), () => { t.assign(reflect(dir, N)); });
  const air = trace.behind.toVar();
  // Out through the underside, the ray meets the table at once.
  If(N.y.greaterThan(0.5), () => { air.assign(0.02); });
  const ge = gtProf(exit.y);
  If(ge.y.greaterThan(0).and(length(exit.xz).lessThan(ge.x.add(ge.y).mul(0.5))), () => {
    const q = exit.toVar();
    Loop({ start: 1, end: trace.airSteps, type: 'int' }, ({ i }) => {
      q.addAssign(t.mul(0.3));
      // A radius test cannot step over the thin far wall.
      If(q.y.greaterThan(trace.gh).or(length(q.xz).greaterThanEqual(gtProf(q.y).y)), () => { air.assign(float(i).mul(0.3)); Break(); });
    });
  });
  const end = modelWorldMatrix.mul(vec4(exit.add(normalize(t).mul(air)), 1)).xyz;
  return vec4(end, len);
});

// Drops bend the normal along the wall's arc and its height.
export const bendNormal = (n, up, off) => {
  const t = normalize(cross(up, n)), b = cross(n, t);
  return normalize(n.sub(t.mul(off.x).add(b.mul(off.y)).mul(60)));
};

const target = () => {
  const t = new RenderTarget(4, 4, { type: FloatType, depthBuffer: true });
  t.texture.minFilter = t.texture.magFilter = NearestFilter;
  return t;
};

// front holds the front faces' trace; back the back faces' (the shell only).
export function createTrace(renderer: WebGPURenderer, wetA: () => any) {
  const front = target(), back = target();
  // The shell is wet below the beer; the solid foot never is.
  // outputNode writes all four channels; an opaque colorNode would force alpha to 1.
  const matF = new MeshBasicNodeMaterial({ side: FrontSide });
  matF.outputNode = traceNode(wetA)();
  const matFoot = new MeshBasicNodeMaterial({ side: FrontSide });
  matFoot.outputNode = traceNode()();
  const matB = new MeshBasicNodeMaterial({ side: BackSide });
  matB.outputNode = traceNode(wetA)();
  const scene = new Scene();
  let shell: Mesh | null = null, foot: Mesh | null = null;
  return {
    front, back,
    use(s: Mesh, f: Mesh) {
      shell = s.clone(); foot = f.clone();
      scene.clear();
      scene.add(shell, foot);
    },
    // Geometry may change with the beer; the clones share it.
    sync(s: Mesh, f: Mesh) { shell!.geometry = s.geometry; foot!.geometry = f.geometry; },
    resize(w: number, h: number) { front.setSize(w, h); back.setSize(w, h); },
    render(camera: PerspectiveCamera) {
      shell!.material = matF; foot!.material = matFoot; foot!.visible = true;
      renderer.setRenderTarget(front);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      shell!.material = matB; foot!.visible = false;
      renderer.setRenderTarget(back);
      renderer.clear();
      renderer.render(scene, camera);
    },
    async compile(camera: PerspectiveCamera) {
      shell!.material = matF; foot!.material = matFoot; await renderer.compileAsync(scene, camera);
      shell!.material = matB; await renderer.compileAsync(scene, camera);
    },
  };
}
export type Trace = ReturnType<typeof createTrace>;
