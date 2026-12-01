// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The beer: a lathe of the glass's inner wall, from the floor to the level, closed on top.
// Each pixel follows its ray through the beer: refract in, cross the beer, refract out.
// Split in two for Windows: the march pass finds the exit; the beer's own shader colours it.
// The same maths as BEER_VS and BEER_FS in beer/body.js at c1e9e727.
import { Fn, If, Loop, Break, vec2, vec3, vec4, float, uniform, attribute, varying, texture, select, normalize, length, dot, max, clamp, mix, exp, pow, atan, smoothstep, refract, reflect, min,
  positionLocal, positionWorld, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate, screenSize } from 'three/tsl';
import { BufferGeometry, Float32BufferAttribute, FloatType, Mesh, MeshBasicNodeMaterial, NearestFilter, RenderTarget, Scene, Vector2, Vector3, Vector4, type PerspectiveCamera, type Texture, type WebGPURenderer } from 'three/webgpu';
import { GMAX } from '../sim/vessel.ts';
import { profTex } from './profile.ts';
import { trace } from './trace.ts';
import { room, LAMP_POS, BACK_Z, toW, studio } from '../shaders/room.ts';
import { noise, safe } from '../shaders/noise.ts';
import { cloud, cloudAt } from './plume.ts';

export const body = {
  level: uniform(0), slope: uniform(new Vector2()), sigma: uniform(new Vector3()),
  haze: uniform(0), surge: uniform(0), clear: uniform(0), depthK: uniform(1),
  // Dev: backlight, shimmer, creamy band, side darkening (1 each).
  liq: uniform(new Vector4(1, 1, 1, 1)),
  // Loop ends as uniforms: the compiler cannot unroll them.
  bounces: uniform(2, 'int'), steps: uniform(36, 'int'), halves: uniform(8, 'int'), hits: uniform(6, 'int'),
};

// The profile at a height, read at level 0: loops and the vertex stage need it.
export const gp = (y) => texture(profTex, vec2(clamp(y.div(GMAX), 0, 1), 0.5)).level(0);
// The level over a point: the surface tilts with the swirl and the pour.
export const LEV = (xz) => body.level.add(dot(body.slope, xz));
// Where a tilted level meets the inner wall in one direction: radius, height.
export const wallHit = Fn(([dir, lev]) => {
  const y = clamp(lev, trace.gyb.add(0.02), trace.gh).toVar();
  const r = gp(y).y.toVar();
  Loop({ start: 0, end: body.hits, type: 'int' }, () => {
    y.assign(clamp(lev.add(dot(body.slope, dir.mul(r))), trace.gyb.add(0.02), trace.gh));
    r.assign(mix(r, gp(y).y, 0.7));
  });
  return vec2(r, y);
});
const inBeer = Fn(([p]) => p.y.greaterThan(trace.gyb).and(p.y.lessThan(LEV(p.xz))).and(length(p.xz).lessThan(gp(p.y).y)));

// The body's shape from a unit lathe: aTS is (height fraction, radial fraction).
// part 0 gives the position, part 1 the normal; each vertex works both out.
const bodyShape = (part: 0 | 1) => Fn(() => {
  const aTS = attribute('aTS', 'vec2');
  const dir = normalize(positionLocal.xz.add(1e-6));
  // The top is one flat plane; its edge sits where that plane meets the wall.
  const wh = wallHit(dir, body.level);
  const pos = vec3(0).toVar(), n = vec3(0).toVar();
  If(aTS.x.greaterThan(0.999), () => {
    const xz = dir.mul(wh.x).mul(aTS.y);
    pos.assign(vec3(xz.x, clamp(LEV(xz), trace.gyb.add(0.05), trace.gh), xz.y));
    n.assign(select(aTS.y.lessThan(0.999), normalize(vec3(body.slope.x.negate(), 1, body.slope.y.negate())), normalize(vec3(dir.x, gp(pos.y).w.negate(), dir.y))));
  }).Else(() => {
    const y = mix(trace.gyb.add(0.05), max(wh.y, trace.gyb.add(0.05)), aTS.x);
    const P = gp(y);
    pos.assign(vec3(dir.x.mul(P.y), y, dir.y.mul(P.y)));
    n.assign(normalize(vec3(dir.x, P.w.negate(), dir.y)));
  });
  return part === 0 ? pos : n;
})();
const bodyPosition = bodyShape(0);
const vN = varying(bodyShape(1), 'vBeerN');
// The shaped point, passed on: positionWorld would give the unit lathe here.
// The glass frame is the world: the mesh has no transform.
const vPos = varying(bodyPosition, 'vBeerPos');

// The march: exit point and path length (A), exit direction (B).
const marchNode = (part: 0 | 1) => Fn(() => {
  const vW = vPos;
  const v = normalize(cameraPosition.sub(vW)), n = normalize(vN);
  const d = refract(v.negate(), n, 1 / 1.333);
  // March out of the beer, then bisect to the wall, the floor or the surface.
  // A ray that meets the surface from below too steeply reflects: the silver underside.
  const t = float(0).toVar(), st = float(0.4);
  const X = vW.toVar(), P0 = vW.toVar(), dd = d.toVar(), d2 = d.toVar();
  Loop({ start: 0, end: body.bounces, type: 'int' }, () => {
    const tt = float(0).toVar();
    Loop({ start: 0, end: body.steps, type: 'int' }, () => {
      If(inBeer(P0.add(dd.mul(tt.add(st)))).not(), () => { Break(); });
      tt.addAssign(st);
    });
    const a = tt.toVar(), b = tt.add(st).toVar();
    Loop({ start: 0, end: body.halves, type: 'int' }, () => {
      const m = a.add(b).mul(0.5);
      If(inBeer(P0.add(dd.mul(m))), () => { a.assign(m); }).Else(() => { b.assign(m); });
    });
    t.addAssign(b);
    X.assign(P0.add(dd.mul(b)));
    const P = gp(X.y);
    // The surface's normal at the top; the wall's or the floor's below it.
    const wallN = select(X.y.lessThanEqual(trace.gyb.add(0.02)), vec3(0, -1, 0), normalize(vec3(X.x, P.w.negate().mul(length(X.xz)), X.z)));
    const nx = select(X.y.greaterThanEqual(LEV(X.xz).sub(0.03)), normalize(vec3(body.slope.x.negate(), 1, body.slope.y.negate())), wallN).toVar();
    d2.assign(refract(dd, nx.negate(), 1.333));
    If(dot(d2, d2).greaterThan(1e-4), () => { Break(); });
    dd.assign(reflect(dd, nx.negate()));
    d2.assign(dd);
    P0.assign(X.sub(nx.mul(0.03)));
  });
  return part === 0 ? vec4(X, t) : vec4(d2, 0);
})();

const target = () => {
  const t = new RenderTarget(4, 4, { type: FloatType, depthBuffer: true });
  t.texture.minFilter = t.texture.magFilter = NearestFilter;
  return t;
};

export function bodyGeometry(rows = 72, cols = 128, caps = 24): BufferGeometry {
  const pos: number[] = [], ts: number[] = [], idx: number[] = [];
  const ring = (t: number, s: number) => { const b = pos.length / 3; for (let j = 0; j <= cols; j++) { const a = j / cols * Math.PI * 2; pos.push(Math.sin(a), 0, Math.cos(a)); ts.push(t, s); } return b; };
  let prev = ring(0, 1);
  for (let i = 1; i <= rows; i++) {
    const cur = ring(i / rows, 1);
    for (let j = 0; j < cols; j++) idx.push(prev + j, prev + j + 1, cur + j, prev + j + 1, cur + j + 1, cur + j);
    prev = cur;
  }
  prev = ring(1, 0.9999);
  for (let i = caps - 1; i >= 0; i--) {
    const cur = ring(1, Math.max(i / caps, 0.0005));
    for (let j = 0; j < cols; j++) idx.push(prev + j, prev + j + 1, cur + j, prev + j + 1, cur + j + 1, cur + j);
    prev = cur;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aTS', new Float32BufferAttribute(ts, 2));
  g.setIndex(idx);
  return g;
}

// behind: the room as seen, which the beer refracts.
export function createBeer(renderer: WebGPURenderer, behind: Texture) {
  const A = target(), B = target();
  const at = (rt) => texture(rt.texture, screenCoordinate.xy.div(screenSize));
  const mat = new MeshBasicNodeMaterial({ depthWrite: false });
  mat.positionNode = bodyPosition;
  mat.colorNode = Fn(() => {
    const vW = vPos;
    const v = normalize(cameraPosition.sub(vW)), n = normalize(vN);
    const c = max(dot(n, v), 0);
    // Against the glass, beer reflects almost nothing: only the open top is a mirror.
    const F = pow(float(1).sub(c), 5).mul(0.98).add(0.02).mul(select(vW.y.lessThan(LEV(vW.xz).sub(0.03)), float(0.04), float(1)));
    const a = at(A), X = a.xyz, t = a.w, d2 = at(B).xyz;
    // The room behind, seen along the exit ray.
    const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(X.add(d2.mul(40)), 1)));
    const uv0 = clamp(clip.xy.div(clip.w).mul(0.5).add(0.5), 0.001, 0.999);
    const behindC = texture(behind, vec2(uv0.x, uv0.y.oneMinus())).rgb;
    // A broad light panel stands behind the glass, as in a product shot.
    // Rays the glass bends away from it read dark, so the edges deepen.
    const Ld = normalize(vec3(LAMP_POS[0] * 0.4, LAMP_POS[1] + 4, BACK_Z).sub(toW(X)));
    const k = max(dot(normalize(room.g2w.mul(vec4(normalize(d2), 0)).xyz), Ld), 0);
    const panel = pow(k, 8).mul(0.22).add(pow(k, 24).mul(1.2)).add(pow(k, 80).mul(1.4)).mul(body.liq.x);
    // The panel is brighter at its top; the beer is brightest high and darkens toward the floor.
    const lift = smoothstep(trace.gyb, LEV(X.xz).add(1), X.y);
    let light = behindC.add(room.lamp.mul(panel).mul(lift.mul(0.8).add(0.4)));
    // The curved beer gathers light into soft moving streaks: a caustic shimmer.
    const ang = atan(X.x, X.z);
    const sh = noise(vec2(ang.mul(4).add(room.time.mul(0.1)), X.y.mul(0.18).sub(room.time.mul(0.04)))).mul(noise(vec2(ang.mul(7).sub(room.time.mul(0.07)), X.y.mul(0.3))));
    // Sharpened: bright streaks and darker gaps give the body depth.
    light = light.mul(mix(float(1), smoothstep(0.12, 0.45, sh).mul(0.85).add(0.78), body.liq.y));
    // Beer-Lambert along the true path gives the gold its depth.
    const T = exp(body.sigma.negate().mul(t).mul(body.depthK));
    let col = light.mul(T);
    // Haze and the surge scatter a little light forward, tinted by the beer.
    // The bubble cloud clears from the floor up.
    const sg0 = body.surge.mul(smoothstep(body.clear.sub(1), body.clear.add(1), vW.y.add(X.y).mul(0.5)));
    // With the solver, the cloud's shape comes from its flow.
    const cl = cloudAt(vW).add(cloudAt(vW.add(X).mul(0.5))).add(cloudAt(X));
    const sg = select(cloud.k.w.greaterThan(0.5), min(max(cl.sub(0.21), 0), 1.2).mul(0.9).div(3), sg0);
    const ext = body.haze.mul(0.5).add(sg.mul(0.12)).mul(t);
    col = col.mul(exp(ext.negate())).add(room.lamp.mul(0.45).mul(exp(body.sigma.negate().mul(t.mul(0.6).add(0.8)))).mul(float(1).sub(exp(ext.negate()))));
    // Subsurface: haze and fine bubbles scatter the lamp through the body.
    const ss = body.haze.mul(1.5).add(0.045).add(sg.mul(0.3)).mul(float(1).sub(exp(t.mul(-0.35))));
    col = col.add(room.lamp.mul(exp(body.sigma.negate().mul(t.mul(0.7).add(0.5)))).mul(ss).mul(lift.mul(0.4).add(0.8)));
    // Just under the head the beer is full of fine bubbles: a bright, creamy band.
    col = col.add(room.lamp.mul(exp(body.sigma.mul(-1.2))).mul(0.35).mul(body.liq.z).mul(smoothstep(LEV(vW.xz).sub(0.7), LEV(vW.xz).sub(0.02), vW.y)));
    // Toward the sides the bowl bends the view off the backlight: deeper, darker gold.
    const sideK = select(vW.y.lessThan(LEV(vW.xz).sub(0.05)), smoothstep(0.1, 0.92, c), float(1));
    col = col.mul(mix(vec3(1), mix(vec3(0.52, 0.42, 0.24), vec3(1), sideK), body.liq.w));
    col = col.mul(float(1).sub(F)).add(studio(vW, reflect(v.negate(), n)).mul(F));
    return vec4(safe(col), 1);
  })();
  const mesh = new Mesh(bodyGeometry(), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  // The march pass draws the same body into its own targets.
  const marchA = new MeshBasicNodeMaterial();
  marchA.positionNode = bodyPosition;
  marchA.outputNode = marchNode(0);
  const marchB = new MeshBasicNodeMaterial();
  marchB.positionNode = bodyPosition;
  marchB.outputNode = marchNode(1);
  const scene = new Scene();
  const twin = new Mesh(mesh.geometry, marchA);
  twin.frustumCulled = false;
  scene.add(twin);
  return {
    mesh,
    resize(w: number, h: number) { A.setSize(w, h); B.setSize(w, h); },
    render(camera: PerspectiveCamera) {
      if (!mesh.visible) return;
      renderer.setClearColor(0x000000, 0);
      for (const [m, rt] of [[marchA, A], [marchB, B]] as const) {
        twin.material = m;
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(scene, camera);
      }
    },
    async compile(camera: PerspectiveCamera) {
      for (const m of [marchA, marchB]) { twin.material = m; await renderer.compileAsync(scene, camera); }
    },
  };
}
export type Beer = ReturnType<typeof createBeer>;
