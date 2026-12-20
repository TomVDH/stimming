// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: rushing fog for WebGPURenderer, RUSH_FOG in fogvolume.js (stimming-444t).
// The layers, the march and the Dev rows are the GLSL's: puffs, ground drift, gust fronts, curtains, banks.
// This file imports no three.js code. It runs on WebGPU and on the WebGL2 backend.
//
// makeRushFogTSL() gives the parts; call them inside Fn():
//   const R = makeRushFogTSL(TSL, { flow, noise, gust, light, open });
//   R.set(values);                          // the keys of DEV_ROWS.rushfog and DEV_ROWS.rushbody
//   R.U.uRfTravel.value += dt * wind;       // metres that the air has moved
//   const f = R.march(ro, d, tEnd, jitter); // inscatter in rgb, transmittance in a
//
// makeRushFog() is the pass: its own depth, a half-size march, a short history, an edge-aware blend.
//   const fog = makeRushFog(TSL, GPU, renderer, scene, camera, { light });
//   pipe.outputNode = fog.over(pipe.outputNode); // linear light in and out
//   fog.move(dt * wind); fog.gusts(u => strength); fog.render(dt); // once a frame, before the pipeline
// camera must stand still between size changes, with no smoothing offset: pass a clone.
import { bodyUniforms, rushUniforms } from './fogvolume.js';
import { bakeNoise } from './cloudnoise.js';

type N = unknown;
export interface RushHost {
  /** A three.js Vector3: the way the air moves, any length. The host may change it. */
  flow: { set(x: number, y: number, z: number): unknown };
  /** A tiling noise at s: r soft value, g soft cells, b banks. */
  noise(s: N): N;
  /** Gust strength u metres downwind of the world's origin. */
  gust(u: N): N;
  /** The host's light at p, per steradian. fine is 1 in the near span and 0 in the tail. */
  light(p: N, d: N, t: N, g: N, fine: number): N;
  /** 1 in the open, 0 where no fog goes, such as inside a house. */
  open?: (p: N) => N;
  /**
   * Bends the air round a wall: p in metres along the air's path, up, and across it.
   * Without it the air moves straight along flow.
   */
  path?: (p: N) => N;
}
export interface RushFog {
  /** Puts the fog over a frame in linear light. */
  over(base: N): N;
  /** Sets the module's values: the keys of DEV_ROWS.rushfog and DEV_ROWS.rushbody. */
  set(v: Record<string, number>): void;
  /** The way the air moves, seen from above. */
  flow(x: number, z: number): void;
  /** Moves the air by metres. */
  move(metres: number): void;
  /** Fills the gust line: strength at u metres downwind of the world's origin, 0 to about 2. */
  gusts(at: (u: number) => number): void;
  /**
   * The share of light that comes through from dist metres away, 0 to 1.
   * u is the place on the screen, from the top left. It works in a vertex stage.
   */
  seen(u: N, dist: N): N;
  /** Draws the fog for this frame. */
  render(dt: number): void;
  /** Drops the history: after a cut or a jump. */
  reset(): void;
  dispose(): void;
  /** The march's size in pixels. */
  readonly size: { x: number; y: number };
}

/** Henyey-Greenstein per steradian, smPhase() in smoke.js. c is the cosine between the light's way and the eye's. */
export function rushPhase(T, c: N, g: number): N {
  return T.float(1 - g * g).div(T.max(T.float(1 + g * g).sub(c.mul(2 * g)), 1e-4).pow(1.5)).mul(0.079577);
}

export function makeRushFogTSL(T, host: RushHost) {
  const { Fn, If, Loop, Break, float, int, vec2, vec3, vec4, uniform, dot, length, max, min, mix, exp, smoothstep } = T;
  const U = Object.fromEntries(Object.entries(rushUniforms()).map(([k, v]) => [k, uniform(v)]));
  U.uRfFlow = uniform(host.flow);
  U.uRfTravel = uniform(0);
  // The bodies have no GLSL: at 0 this is RUSH_FOG.
  for (const [k, v] of Object.entries(bodyUniforms())) U[k] = uniform(v);

  // p in the flow's frame: along the flow, up, across it.
  const frame = host.path ?? (p => {
    const f = U.uRfFlow.xz.div(max(length(U.uRfFlow.xz), 1e-6));
    return vec3(dot(p.xz, f), p.y, dot(p.xz, vec2(f.y.negate(), f.x)));
  });
  const gustAt = p => host.gust(frame(p).x);

  // Extinction per metre at p, in gust g.
  const dens = Fn(([p, g]) => {
    // k and gk are vars: TSL else sets a shared value in the first If alone.
    const q = frame(p).toVar(), a = q.x.sub(U.uRfTravel).toVar(), k = float(1).div(U.uRfSize).toVar(), s = float(0).toVar(), gk = U.uRfGust.mul(g).add(1).toVar(), rise = U.uRfLift.mul(g).add(1).toVar();
    // Puffs: soft lumps stretched along the flow (Whiteout's air).
    If(U.uRfPuff.greaterThan(0), () => {
      const s1 = vec3(a.mul(0.02), q.y.mul(0.06), q.z.mul(0.045)).mul(k).toVar();
      const puff = host.noise(s1).r.mul(0.65).add(host.noise(s1.mul(3.3).add(vec3(0.37, 0.11, 0.73))).g.mul(0.35)).toVar();
      s.addAssign(U.uRfPuff.mul(gk).mul(puff.mul(puff).mul(1.6).add(0.2)));
    });
    // Ground drift: low, fast streaks along the flow.
    If(U.uRfDrift.greaterThan(0), () => {
      const gn = host.noise(vec3(a.sub(U.uRfTravel.mul(U.uRfDriftRun)).mul(0.05), q.y.mul(0.4), q.z.mul(0.3)).mul(k)).g.toVar();
      s.addAssign(U.uRfDrift.mul(g.mul(1.6).add(1)).mul(exp(max(q.y, 0).negate().div(U.uRfDriftH.mul(rise)))).mul(gn.mul(gn).mul(1.5).add(0.25)));
    });
    // Curtains: tall thin sheets along the flow. Banks: large slow blobs (Window seat's wisps).
    If(U.uRfCurtain.greaterThan(0).or(U.uRfBank.greaterThan(0)), () => {
      const w = vec3(a, q.y, q.z).mul(k).toVar(), c = U.uRfCover;
      const n = host.noise(w.div(vec3(136, 30, 9))).r.mul(0.78).add(host.noise(w.div(vec3(68, 10, 3.2)).add(0.37)).g.mul(0.22));
      const b = host.noise(w.div(vec3(408, 80, 26)).add(0.71)).b;
      const sheet = U.uRfCurtain.mul(smoothstep(float(0.64).sub(c.mul(0.16)), float(0.78).sub(c.mul(0.14)), n));
      s.addAssign(gk.mul(max(sheet, U.uRfBank.mul(0.85).mul(smoothstep(float(0.62).sub(c.mul(0.2)), float(0.76).sub(c.mul(0.2)), b)))));
    });
    // Bodies: the fog parts into drifts with clear air between them.
    If(U.uRfPart.greaterThan(0), () => {
      const b = vec3(a.mul(0.6), q.y.mul(0.8), q.z).div(U.uRfBody).mul(0.25).toVar();
      const n = host.noise(b.add(0.19)).r.mul(0.7).add(host.noise(b.mul(2.7).add(0.53)).r.mul(0.3));
      // The densest parts grow denser, so the street keeps its fog.
      s.mulAssign(mix(float(1), smoothstep(0.36, 0.66, n).mul(2), U.uRfPart));
    });
    // The fog lies low: it thins with height.
    If(U.uRfLow.greaterThan(0), () => {
      const h = U.uRfLow.mul(rise).toVar();
      // The top rises and sinks as the air goes by: at 1, from about half the height to twice.
      If(U.uRfSwell.greaterThan(0), () => {
        const w = vec3(a.mul(0.7), U.uRfTravel.mul(0.15), q.z).div(U.uRfSwellSize).mul(0.25);
        h.mulAssign(exp(host.noise(w.add(0.43)).r.sub(0.5).mul(U.uRfSwell).mul(5)));
      });
      s.mulAssign(mix(exp(max(q.y, 0).negate().div(h)), 1, U.uRfAloft));
    });
    return s;
  });

  // March from ro along d to tEnd. Returns inscatter in rgb, transmittance in a.
  // Even steps from Start to Near span, then the tail's longer steps to Tail.
  const march = Fn(([ro, d, tEnd, jitter]) => {
    const tA = min(tEnd, U.uRfFar).toVar(), tB = min(tEnd, U.uRfTail).toVar(), Tr = float(1).toVar(), S = vec3(0).toVar();
    const span = (from, to, steps, fine) => {
      const dt = to.sub(from).div(max(steps, 1)).toVar();
      If(dt.greaterThan(0), () => {
        Loop({ start: int(0), end: int(steps), type: 'int', condition: '<' }, ({ i }) => {
          // The rest is hidden: no more steps.
          If(Tr.lessThan(0.004), () => { Break(); });
          const t = from.add(dt.mul(float(i).add(jitter))).toVar(), p = ro.add(d.mul(t)).toVar(), g = gustAt(p).toVar();
          let sig = dens(p, g);
          if (host.open) sig = sig.mul(host.open(p));
          const al = float(1).sub(exp(sig.mul(dt).negate())).toVar();
          If(al.greaterThan(0), () => {
            S.addAssign(Tr.mul(al).mul(host.light(p, d, t, g, fine)));
            Tr.mulAssign(float(1).sub(al));
          });
        });
      });
    };
    span(U.uRfNear, tA, U.uRfSteps, 1);
    // A tail at or under the near span has no length, so it takes no step.
    span(tA, tB, U.uRfTailSteps, 0);
    return vec4(S, Tr);
  });

  return {
    U, frame, gustAt, dens, march,
    set(v) { for (const [k, x] of Object.entries({ ...rushUniforms(v), ...bodyUniforms(v) })) U[k].value = x; },
  };
}

// The gust line: samples, and the metres it spans each way from the world's origin.
const GUSTS = 64, REACH = 128;
// The march keeps this many seconds of frames.
const MEMORY = 0.14;
// With a still camera, the depth draws again once in this many frames: the set hardly moves.
const DEPTH_EVERY = 12;
// A moving camera finds the last frame's fog at this depth, in metres, or at a nearer surface.
const MIDST = 12;

/**
 * The whole effect as one pass.
 * o.light, o.open and o.path are the host's, as in RushHost.
 * o.scale is the march's share of the frame's size; o.bake is the noise's edge, 32 or 64.
 */
export function makeRushFog(T, G, renderer, scene, camera, o: Pick<RushHost, 'light' | 'open' | 'path'> & { scale?: number; bake?: number }): RushFog {
  const { Fn, abs, dot, exp, float, floor, fract, getViewPosition, length, max, min, mix, perspectiveDepthToViewZ, screenCoordinate, select, texture, textureLoad, ivec2, texture3D, uniform, uv, vec2, vec4 } = T;
  const scale = o.scale ?? 0.5, edge = o.bake ?? 64;

  const noiseTex = new G.Data3DTexture(bakeNoise(edge), edge, edge, edge);
  noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = G.RepeatWrapping;
  noiseTex.minFilter = noiseTex.magFilter = G.LinearFilter;
  noiseTex.unpackAlignment = 1;
  noiseTex.needsUpdate = true;
  const line = new Uint16Array(GUSTS), gustTex = new G.DataTexture(line, GUSTS, 1, G.RedFormat, G.HalfFloatType);
  gustTex.minFilter = gustTex.magFilter = G.LinearFilter;
  gustTex.needsUpdate = true;

  const R = makeRushFogTSL(T, {
    flow: new G.Vector3(1, 0, 0),
    noise: s => texture3D(noiseTex, s, 0),
    gust: u => texture(gustTex, vec2(u.div(REACH * 2).add(0.5), 0.5), 0).r,
    light: o.light, open: o.open, path: o.path,
  });

  const full = uniform(new G.Vector2(2, 2)), half = uniform(new G.Vector2(1, 1)), eye = uniform(new G.Vector3()), world = uniform(new G.Matrix4()), unproject = uniform(new G.Matrix4()), near = uniform(camera.near), far = uniform(camera.far), lastView = uniform(new G.Matrix4());
  const turn = uniform(0), keep = uniform(0), on = uniform(0);

  // The depth draws with one plain material: no light, no shadow, no sky.
  const depthTex = new G.DepthTexture(2, 2, G.FloatType), depthRT = new G.RenderTarget(2, 2, { depthTexture: depthTex, samples: 0 });
  const flat = new G.Scene();
  flat.children = scene.children;
  flat.matrixWorldAutoUpdate = false;
  flat.overrideMaterial = new G.MeshBasicNodeMaterial({ colorWrite: false });

  const target = () => new G.RenderTarget(1, 1, { type: G.HalfFloatType, format: G.RGBAFormat, minFilter: G.LinearFilter, magFilter: G.LinearFilter, depthBuffer: false, generateMipmaps: false });
  let now = target(), old = target();
  const oldNode = texture(old.texture), nowNode = texture(now.texture), thin = [];

  // The march and the blend read one depth pixel for each fog pixel.
  const under = h => floor(h.mul(full)).add(0.5).div(full);
  const depthAt = u => texture(depthTex, u).r;
  const reach = z => perspectiveDepthToViewZ(z, near, far).negate();

  const mat = new G.NodeMaterial();
  mat.depthTest = mat.depthWrite = false;
  mat.fragmentNode = Fn(() => {
    const u = uv(), z = depthAt(under(u)).toVar(), view = getViewPosition(u, z, unproject).toVar(), far1 = length(view);
    const d = world.mul(vec4(view.div(far1), 0)).xyz.toVar();
    // No surface: the march runs to the end of its tail.
    const tEnd = select(z.greaterThan(0.99999), float(1e4), far1);
    const j = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189).add(turn.mul(0.618034)));
    const was = lastView.mul(vec4(eye.add(d.mul(min(tEnd, MIDST))), 1)).toVar(), ndc = was.xy.div(was.w), from = vec2(ndc.x.mul(0.5).add(0.5), ndc.y.mul(-0.5).add(0.5)).toVar();
    // The last frame holds no fog past its edges.
    const inside = from.x.greaterThan(0).and(from.x.lessThan(1)).and(from.y.greaterThan(0)).and(from.y.lessThan(1));
    return mix(R.march(eye, d, tEnd, j), oldNode.sample(from), select(inside, keep, 0));
  })();
  const quad = new G.QuadMesh(mat);

  const size = new G.Vector2();
  const seenBy = new G.Matrix4(), nowView = new G.Matrix4();
  let frames = 0, fresh = true, shown = false;
  const fit = () => {
    renderer.getDrawingBufferSize(size);
    if (size.x === full.value.x && size.y === full.value.y) return;
    full.value.copy(size);
    half.value.set(Math.max(1, Math.ceil(size.x * scale)), Math.max(1, Math.ceil(size.y * scale)));
    depthRT.setSize(size.x, size.y);
    for (const t of [now, old]) t.setSize(half.value.x, half.value.y);
    fresh = true;
  };

  return {
    size: half.value,
    over: base => Fn(() => {
      const c = vec4(base).toVar(), u = uv(), at = u.mul(half).toVar(), mid = floor(at).add(0.5).toVar(), off = at.sub(mid).toVar(), z = reach(depthAt(u)).toVar();
      const sum = vec4(0).toVar(), all = float(0).toVar();
      // Nine fog pixels hold each step of the dither about once, so it goes.
      // Place and depth weigh them: no fog bleeds over an edge.
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        const h = mid.add(vec2(x, y)).div(half).clamp(vec2(0.5).div(half), vec2(1).sub(vec2(0.5).div(half))).toVar();
        const gap = abs(off.sub(vec2(x, y))), place = float(1.5).sub(gap.x).mul(float(1.5).sub(gap.y)).max(1e-3);
        const w = place.div(abs(reach(depthAt(under(h))).sub(z)).div(max(z, 0.1)).add(0.01)).toVar();
        sum.addAssign(nowNode.sample(h).mul(w));
        all.addAssign(w);
      }
      const fog = mix(vec4(0, 0, 0, 1), sum.div(all), on);
      return vec4(c.rgb.mul(fog.a).add(fog.rgb), c.a);
    })(),
    set(v) {
      R.set(v);
      shown = ['puff', 'drift', 'curtain', 'bank'].some(k => v[k] > 0);
      on.value = shown ? 1 : 0;
    },
    flow(x, z) { R.U.uRfFlow.value.set(x, 0, z); },
    move(metres) { R.U.uRfTravel.value += metres; },
    gusts(at) {
      for (let k = 0; k < GUSTS; k++) line[k] = G.DataUtils.toHalfFloat(at(((k + 0.5) / GUSTS - 0.5) * REACH * 2));
      gustTex.needsUpdate = true;
    },
    // The fog counts as even along the ray: the pass keeps no depth of its own.
    seen(u, dist) {
      // A load, not a sample: GLSL's textureLod gives a depth texture as a vec4.
      const at = ivec2(u.mul(full).clamp(vec2(0), full.sub(1)));
      const end = min(reach(textureLoad(depthTex, at).r), max(R.U.uRfFar, R.U.uRfTail)), through = texture(now.texture, u, 0);
      thin.push(through);
      return mix(float(1), through.a.max(1e-4).pow(dist.div(max(end, 0.1)).clamp(0, 1)), on);
    },
    render(dt) {
      // With no layer on, nothing draws.
      if (!shown) { fresh = true; return; }
      fit();
      const to = renderer.getRenderTarget();
      lastView.value.copy(nowView);
      nowView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      world.value.copy(camera.matrixWorld);
      unproject.value.copy(camera.projectionMatrixInverse);
      eye.value.setFromMatrixPosition(camera.matrixWorld);
      near.value = camera.near; far.value = camera.far;
      // The depth follows a camera that moves, each frame.
      if (fresh || frames % DEPTH_EVERY === 0 || !seenBy.equals(nowView)) {
        seenBy.copy(nowView);
        renderer.setRenderTarget(depthRT);
        renderer.render(flat, camera);
      }
      [now, old] = [old, now];
      oldNode.value = old.texture;
      nowNode.value = now.texture;
      for (const n of thin) n.value = now.texture;
      keep.value = fresh ? 0 : Math.exp(-dt / MEMORY);
      turn.value = frames++ % 64;
      fresh = false;
      renderer.setRenderTarget(now);
      quad.render(renderer);
      renderer.setRenderTarget(to);
    },
    reset() { fresh = true; },
    dispose() {
      for (const x of [noiseTex, gustTex, depthTex, depthRT, now, old, mat, flat.overrideMaterial]) x.dispose();
      flat.children = [];
    },
  };
}
