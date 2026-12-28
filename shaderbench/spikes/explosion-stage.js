import * as G from 'three/webgpu';
import * as T from 'three/tsl';
import BloomNode from 'three/addons/tsl/display/BloomNode.js';
import { createExplosion } from '../../shared/explosion-tsl.js';
import { createSurge } from '../../shared/surge-tsl.js';
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { makeSmokeFire } from '../../shared/system-smokefire.js';
import { makeConditions } from '../../shared/conditions.js';
import { bloomPass } from '../../shared/three-post-tsl.js';
import { SURGE } from '../../shared/surge-fx.js';
import { desertAt, desertFlame, emit, framing, SHOTS, STEP } from './explosion-shot.js';
import { makeLand } from './explosion-land.js';
import { shotWind, startShot, tuneShot } from './explosion-directed.js';

const { Fn, If, dot, float, length, max, min, mix, normalize, screenUV, smoothstep, texture, uniform, vec2, vec3, vec4 } = T;
const vector = () => uniform(new G.Vector3());
const near = 75, far = 60000;
const over = (front, back) => front.rgb.add(back.mul(front.a.oneMinus()));

export async function makeStage(canvas, lost, high, shot = null) {
  if (!navigator.gpu) throw new Error('WebGPU required');
  const renderer = new G.WebGPURenderer({ canvas, alpha: false });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) {
    renderer.dispose();
    throw new Error('WebGPU required');
  }
  renderer.onDeviceLost = lost;
  renderer.toneMapping = G.ACESFilmicToneMapping;
  const makeScene = await shot?.scene();
  const grid = shot?.grid;
  const across = grid?.across ?? (high ? 96 : 80), width = grid?.width ?? 5600;
  const step = grid?.step ?? STEP;
  renderer.shadowMap.enabled = !!shot;
  const ex = createExplosion({
    THREE: G, TSL: T, renderer, cells: [across, grid?.up ?? across * 1.25, across],
    boxMin: [shot?.left ?? -width / 2, 0, -width / 2], cell: width / across, unit: 70,
    pressure: grid?.pressure ?? 18, soft: grid?.soft, noise: grid?.noise,
  });
  const flow = shot ? null : createSurge({ THREE: G, TSL: T, renderer, cells: 192, steps: 64 });
  const sky = makeSkyTSL(T);
  await ex.compile();
  ex.billows.set({ steps: grid?.steps ?? (high ? 192 : 144) });
  flow?.bake();
  const camera = new G.PerspectiveCamera(30, 1, near, far);
  const eye = vector(), right = vector(), up = vector(), back = vector();
  const sun = vector(), direct = vector(), fill = vector(), zenith = vector(), middle = vector();
  const band = vector(), opposite = vector(), fireAt = vector(), fire = vector();
  const time = uniform(0), rock = uniform(0), flash = uniform(0), solo = uniform(0);
  const terrain = new G.RenderTarget(1, 1, { type: G.HalfFloatType, depthTexture: new G.DepthTexture(1, 1), samples: shot ? 4 : 0 });
  const picture = new G.RenderTarget(1, 1, { type: G.HalfFloatType, depthBuffer: false });
  const soil = new G.NodeMaterial();
  soil.fragmentNode = Fn(() => {
    const p = T.positionWorld, normal = normalize(T.normalWorld).toVar();
    const q = p.xz.add(p.y.mul(vec2(0.37, -0.26))).toVar();
    const bed = sky.fbm(q.mul(0.002), 5).toVar(), gravel = sky.fbm(q.mul(0.049), 3).toVar();
    const shade = ex.shade(p, 0.25).toVar();
    const stone = mix(vec3(0.048, 0.042, 0.048), vec3(0.23, 0.21, 0.22), bed.mul(bed));
    const playa = mix(vec3(0.22, 0.108, 0.048), vec3(0.64, 0.44, 0.26), smoothstep(0.22, 0.73, bed));
    const strata = sky.N(vec2(p.y.mul(0.027).add(bed.mul(0.7)), q.x.mul(0.00024)));
    const sandstone = mix(vec3(0.16, 0.053, 0.038), vec3(0.5, 0.18, 0.09), strata);
    const basin = mix(playa, sandstone, smoothstep(30, 225, p.y));
    const albedo = mix(basin, stone, rock).mul(gravel.mul(0.72).add(0.69)).toVar();
    const nDotL = max(0, dot(normal, sun)).toVar();
    const L = fireAt.sub(p).toVar(), dist = dot(L, L).toVar();
    const hot = fire.mul(7e5).div(dist.add(2.5e5)).mul(max(dot(normal, normalize(L)), 0).add(0.12));
    const lit = fill.mul(normal.y.mul(0.45).add(0.3)).add(direct.mul(nDotL).mul(shade)).add(hot);
    const haze = sky.hazeMist(eye, p, mix(0.000035, 0.000045, rock), float(1750), float(0.00005), float(175));
    const air = mix(opposite, band, float(0.14)).mul(0.54);
    return vec4(mix(albedo.mul(lit), air, haze), 1);
  })();

  // Stop both volume marches at the first visible rock.
  const ground = texture(terrain.texture), depth = texture(terrain.depthTexture);
  const combine = new G.NodeMaterial();
  combine.depthTest = combine.depthWrite = false;
  combine.fragmentNode = Fn(() => {
    const xy = screenUV.mul(2).sub(1).toVar();
    const ray = normalize(right.mul(xy.x).sub(up.mul(xy.y)).sub(back)).toVar();
    const shell = ex.wave.shell(eye, ray);
    const dir = normalize(ray.sub(shell.bend.mul(0.006))).toVar();
    const uv = screenUV.add(vec2(dot(shell.bend, normalize(right)).negate(), dot(shell.bend, normalize(up))).mul(0.009)).toVar();
    const z = depth.sample(uv).r.toVar();
    const end = float(near * far).div(float(far).sub(z.mul(far - near))).div(dot(ray, back).negate()).toVar();
    const bg = ground.sample(uv).rgb.toVar();
    If(z.greaterThan(0.99999), () => {
      const air = sky.dusk(dir, sun, zenith, middle, band, opposite).toVar();
      const cloud = sky.clouds(dir, sun, time.mul(0.15), shot ? float(shot.cover) : mix(0.38, 0.7, rock),
        band.mul(0.8), zenith.mul(1.7), 6).toVar();
      bg.assign(mix(air, cloud.rgb, cloud.a.mul(mix(0.4, 0.72, rock))));
    });
    bg.addAssign(flash.mul(vec3(1, 0.67, 0.29)));
    const ring = ex.wave.dust(eye, ray, end, vec3(0.62, 0.35, 0.175).add(fire.mul(0.1)));
    const plume = ex.march(eye, dir, end).toVar();
    const dust = vec4(0).toVar();
    // Skip empty air between the observer and the edge of the run.
    const limit = mix(500, 2400, rock);
    const entry = eye.y.sub(limit).div(max(dir.y.negate(), 0.0001));
    const start = max(length(eye.xz).sub(4800), entry).toVar();
    const stop = min(end, length(eye).add(4800)).toVar();
    if (flow) If(stop.greaterThan(start).and(eye.y.add(dir.y.mul(start)).lessThanEqual(limit.add(1))), () => {
      dust.assign(flow.march(eye.add(dir.mul(start)), dir, stop.sub(start)));
    });
    const smoke = plume.rgb.add(middle.mul(plume.a).mul(0.034)).toVar();
    const land = over(ring.back, bg);
    const c = over(ring.front, over(dust, smoke.add(land.mul(plume.a.oneMinus())))).toVar();
    c.addAssign(shell.edge.mul(vec3(0.125, 0.092, 0.063)));
    return vec4(mix(c, vec3(plume.a).add(dust.a.mul(vec3(1, 0.37, 0.08))), solo), 1);
  })();
  const quad = new G.QuadMesh(combine);
  const base = texture(picture.texture);
  const glow = bloomPass(G, T, BloomNode, base, { renderer, strength: 0.29, threshold: 1.15, radius: 0.66, knee: 0.7, dirt: 0 });
  const output = new G.RenderPipeline(renderer, vec4(base.rgb.add(glow.rgb), 1));
  const plain = new G.RenderPipeline(renderer, base);

  let kind, land, air, wind, tuning, calmShot, frame = 0;
  function reset() {
    frame = 0;
    wind = shot ? shotWind(shot, tuning.wind) : SHOTS[kind].wind;
    ex.clear();
    if (shot) startShot(ex, shot, tuning, calmShot);
    else {
      ex.set(tuning ? { ...SHOTS.desert.gas, albedo: tuning.albedo } : SHOTS[kind].gas);
      ex.uniforms.uExReach.value = kind === 'desert' ? 1600 : 760;
    }
    ex.bounce.setScalar(shot ? 0.03 : 0.08);
    air.to(0);
    ex.sync();
  }
  function load(id, values, calm) {
    kind = id;
    const s = shot ?? SHOTS[id], volcano = id === 'eruption';
    tuning = volcano ? null : values;
    calmShot = calm;
    wind = shot ? shotWind(shot, values.wind) : s.wind;
    rock.value = +volcano;
    for (const [name, node] of Object.entries({ sun, direct, fill, zenith, middle, band, opposite })) node.value.fromArray(s[name]);
    sun.value.normalize();
    const key = sun.value.toArray();
    const day = { key, sun: key, light: s.direct, level: 1, ambient: s.fill };
    const weather = makeConditions({ direction: { x: 1, z: 0 }, mean: () => wind, gust: () => 1 });
    air = makeSmokeFire({ day, weather, light: () => ({ dir: key, sun: s.direct, sky: s.fill }) });
    air.join({ explosion: ex });
    land?.dispose();
    if (shot) {
      land = makeScene();
      reset();
      return;
    }
    flow.take(air.now);
    land = makeLand(kind, soil);
    flow.set({ ...SURGE, ...s.flow });
    const starts = volcano ? [[-198, 188, 0], [125, 239, 3], [259, -80, 6], [-200, -155, 8]] : [[0, 0, 0]];
    flow.over(land.height, { x: -4800, z: -4800, size: 9600 }, starts);
    reset();
  }
  function advance(calm) {
    const t = frame * step;
    if (kind === 'desert' && t >= SHOTS.desert.marks.Cap && t < SHOTS.desert.marks.Crown) {
      const next = desertAt((frame + 1) * STEP, tuning);
      wind = next.wind;
      ex.set(next.gas);
    }
    air.to(t);
    if (!shot) emit(ex, kind, t, calm);
    ex.step(step);
    frame++;
  }
  let w = 1, h = 1, pixels;
  function fit(budget) {
    pixels = budget;
    const k = Math.min(shot ? 3 : Infinity, devicePixelRatio, Math.sqrt(budget / (w * h)));
    // Keep centre rays off the gas grid's symmetry plane.
    const width = 2 * Math.ceil(w * k / 2), height = Math.ceil(h * k);
    renderer.setSize(width, height, false);
    camera.aspect = w / h;
    terrain.setSize(width, height);
    picture.setSize(width, height);
    if (grid?.previewSteps) ex.billows.set({ steps: Number.isFinite(budget) ? grid.previewSteps : grid.steps });
  }
  function draw(view, budget = shot ? Infinity : high ? 1800000 : 940000) {
    if (pixels !== budget) fit(budget);
    const t = frame * step, volcano = kind === 'eruption';
    const f = shot ? shot.frame(t, camera.aspect, view.fixed) : framing(kind, t, camera.aspect, view.fixed);
    const yaw = view.yaw, pitch = view.pitch, d = f.distance * Math.cos(pitch);
    camera.position.set(d * Math.sin(yaw), f.height + f.distance * Math.sin(pitch), d * Math.cos(yaw));
    camera.lookAt(f.x ?? 0, f.target, 0);
    const tan = f.span / (2 * f.distance * view.zoom);
    camera.fov = Math.atan(tan) * 360 / Math.PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right.value, up.value, back.value);
    right.value.multiplyScalar(tan * camera.aspect);
    up.value.multiplyScalar(tan);
    eye.value.copy(camera.position);
    time.value = t;
    solo.value = +view.mask;
    flash.value = ex.light.flash * (shot ? 0.75 : 1.7);
    fireAt.value.fromArray(ex.light.at);
    fire.value.set(1, 0.29, 0.065).multiplyScalar(ex.light.heat * (volcano ? 1.8 : 1.2) + flash.value);
    if (flow) {
      flow.u.fireAt.value.copy(fireAt.value);
      flow.u.fire.value.copy(fire.value).multiplyScalar(volcano ? 0.8 : 0.5);
      flow.u.reach.value = volcano ? 510 : 1200;
      flow.to(t - (volcano ? 3.6 : 0.45));
    }
    land.update(t, ex.light, calmShot);
    ex.sync();
    renderer.toneMappingExposure = view.mask ? 1 : (shot ? shot.exposure(t) : 0.95) / (1 + flash.value * 1.25);
    try {
      renderer.setRenderTarget(terrain);
      renderer.render(land.scene, camera);
      renderer.setRenderTarget(picture);
      quad.render(renderer);
    } finally {
      renderer.setRenderTarget(null);
    }
    (view.mask || !view.glow ? plain : output).render();
  }
  return {
    load, reset, advance, draw,
    calm(on) {
      calmShot = on;
      ex.set({ flash: on ? 0 : tuning.flash });
    },
    tint() {
      if (shot) tuneShot(ex, shot, tuning, calmShot);
      else ex.set({ albedo: tuning.albedo, flame: desertFlame(ex.light.flash) });
    },
    get frame() { return frame; },
    resize(width, height) {
      w = width;
      h = height;
      pixels = undefined;
    },
    dispose() {
      land?.dispose();
      for (const part of [plain, output, glow, combine, soil, terrain, picture, ex, flow, renderer]) part?.dispose();
    },
  };
}
