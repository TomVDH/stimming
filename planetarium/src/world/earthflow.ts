// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Earth's winds carry the Blue Marble cloud map: the clouds travel, shear and roll up.
// The map starts as NASA's picture; each fluid step moves it on, with no reset.
// Carried clouds thin from their edges; NASA's picture grows new ones in drifting patches.
// The advection is MacCormack's: one step forward, one back, half the error removed.
import { ClampToEdgeWrapping, HalfFloatType, LinearFilter, NearestFilter, NodeMaterial, QuadMesh, RGBAFormat, RenderTarget, RepeatWrapping, type Texture, type WebGPURenderer } from 'three/webgpu';
import { Fn, cos, float, floor, max, min, mx_noise_float, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { makeFlow, profileTexture, sph, type FlowWorld } from './flow.ts';
import { makeHurricanes } from './hurricanes.ts';
import { NU, NV } from './storms.ts';

// Earth's mean radius in km.
export const R_KM = 6371;
// The texels of the profile, pole to pole.
const PROFILE_N = 512;
// The cloud field's size, as the cloud map's.
const MAP_W = 2048, MAP_H = 1024;
// The warm-up runs one day in this many advances.
const WARM = 24, WARM_S = 86400;
// One fluid step, in true seconds.
// Smaller steps round away in the half-float maps.
const CHUNK = 1800;
// Carried clouds lose this much reflectance a true second: thin ones go in hours.
const THIN = 0.1 / 86400;
// In a patch, the picture's clouds grow in over about 4 h.
const GROW = 4 * 3600;
// The patches: their noise scale on the unit sphere, and one noise unit's drift time.
const PATCH = 2.5, PATCH_S = 2 * 86400;
// A hurricane's own clouds build in over about 3 h.
const STORM_GROW = 3 * 3600;
// At most this many steps a frame; past that the clock skips ahead.
const STEPS_MAX = 8;

// The zonal wind at cloud height, south to north: latitude, then the east wind in m/s.
// Trade winds near the equator, the westerlies and their jets, the polar easterlies.
// The southern westerlies blow harder: no land breaks them.
const WINDS: [number, number][] = [
  [-90, 0], [-78, -4], [-66, 4], [-50, 20], [-36, 12], [-24, -2], [-12, -6], [0, -5],
  [12, -6], [24, -2], [34, 10], [42, 16], [56, 6], [70, -3], [80, -4], [90, 0],
];

const ease = (t: number) => t * t * (3 - 2 * t);

// The east wind at a latitude, in km/s.
export function wind(lat: number): number {
  let i = 1;
  while (i < WINDS.length - 1 && WINDS[i][0] < lat) i++;
  const [l0, u0] = WINDS[i - 1], [l1, u1] = WINDS[i];
  const t = Math.min(1, Math.max(0, (lat - l0) / (l1 - l0)));
  return (u0 + (u1 - u0) * ease(t)) / 1000;
}

// The profile: no albedo, the east wind in km/s in A.
function profileData(n = PROFILE_N): Float32Array {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out[i * 4 + 3] = wind(-90 + 180 * (i + 0.5) / n);
  return out;
}

// Earth's eddies are the weather systems: about 1500 km across.
const FLOW: FlowWorld = {
  rKm: R_KM, phaseS: 43200,
  colat: (_lon, latD) => float(90).sub(latD),
  quiet: () => float(1),
  eddy: 4, squash: 1.5,
};

export type EarthFlow = ReturnType<typeof makeEarthFlow>;

// photo: the Blue Marble cloud map, its reflectance in R.
export function makeEarthFlow(photo: Texture) {
  const profile = profileTexture(profileData());
  const flow = makeFlow(texture(profile), FLOW);
  // Earth's jets shear little, so the stir works harder: eddies near 3 m/s.
  flow.U.stir.value = 3e-7;
  // No vorticity confinement: small curls marble the clouds; fronts stay broad.
  flow.U.eps.value = 0;

  const rt = () => {
    const r = new RenderTarget(MAP_W, MAP_H, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
    r.texture.minFilter = r.texture.magFilter = LinearFilter;
    r.texture.wrapS = RepeatWrapping;
    r.texture.wrapT = ClampToEdgeWrapping;
    return r;
  };
  const field = [rt(), rt()], ahead = rt();
  // The lightning's cells: one texel a 3-degree cell.
  const cells = new RenderTarget(NU, NV, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
  cells.texture.minFilter = cells.texture.magFilter = NearestFilter;
  cells.texture.wrapS = RepeatWrapping;
  cells.texture.wrapT = ClampToEdgeWrapping;
  let f = 0;
  const tF = texture(field[0].texture), tA = texture(ahead.texture), tV = texture(flow.velocity().texture);
  // dt: one step's true seconds; age: true seconds since the last step; drift: the patches' clock.
  const dt = uniform(0), age = uniform(0), thin = uniform(0), grow = uniform(0), drift = uniform(0), stormGrow = uniform(0);
  const storms = makeHurricanes(R_KM);

  // The step back along the wind over s true seconds, in map units.
  const back = (q, s) => {
    // The hurricanes spin the clouds round them.
    const v = tV.sample(q).xy.add(storms.wind(q)), c = max(cos(q.y.sub(0.5).mul(Math.PI)), 0.02);
    return vec2(v.x.div(c.mul(R_KM * 2 * Math.PI)), v.y.div(R_KM * Math.PI)).mul(s);
  };
  const texel = vec2(1 / MAP_W, 1 / MAP_H);

  const seedPass = Fn(() => vec4(texture(photo, uv()).r, 0, 0, 1));
  const aheadPass = Fn(() => { const q = uv(); return vec4(tF.sample(q.sub(back(q, dt))).r, 0, 0, 1); });
  // Back again from the forward step; half the round trip's error comes off.
  // The result stays within the four texels it came from, so no ringing grows.
  const fixPass = Fn(() => {
    const q = uv(), src = q.sub(back(q, dt));
    const a = tA.sample(q).r, round = tA.sample(q.add(back(q, dt))).r;
    const v = a.add(tF.sample(q).r.sub(round).mul(0.5));
    const corner = floor(src.div(texel).sub(0.5)).add(0.5).mul(texel);
    const s00 = tF.sample(corner).r, s10 = tF.sample(corner.add(vec2(texel.x, 0))).r;
    const s01 = tF.sample(corner.add(vec2(0, texel.y))).r, s11 = tF.sample(corner.add(texel)).r;
    const lo = min(min(s00, s10), min(s01, s11)), hi = max(max(s00, s10), max(s01, s11));
    const c = max(v.clamp(lo, hi).sub(thin), 0);
    // New clouds only add: clear sky in the picture erases nothing.
    const p = sph(q.x.mul(2 * Math.PI), q.y.sub(0.5).mul(Math.PI)).mul(PATCH).add(vec3(drift, drift.mul(0.7), drift.mul(0.4)));
    const g = smoothstep(-0.05, 0.25, mx_noise_float(p)).mul(grow);
    const n = c.add(max(texture(photo, q).r.sub(c), 0).mul(g));
    // Each hurricane keeps feeding its core and bands.
    return vec4(n.add(max(storms.clouds(q).sub(n), 0).mul(stormGrow)), 0, 0, 1);
  });

  // A cell's mean cloud in R; its region's, about 22 degrees across, in G.
  const cellPass = Fn(() => {
    const q = uv();
    let thick = float(0), around = float(0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) thick = thick.add(tF.sample(q.add(vec2((i - 1.5) / 4 / NU, (j - 1.5) / 4 / NV))).r);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) around = around.add(tF.sample(q.add(vec2((i - 2.5) * 1.25 / NU, (j - 2.5) * 1.25 / NV))).r);
    return vec4(thick.div(16), around.div(36), 0, 1);
  });

  const quad = new QuadMesh();
  const mat = node => { const m = new NodeMaterial(); m.fragmentNode = node(); return m; };
  const M = { seed: mat(seedPass), ahead: mat(aheadPass), fix: mat(fixPass), cells: mat(cellPass) };
  const run = (renderer: WebGPURenderer, m, target: RenderTarget) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };

  // Moves the cloud field on by one fluid step.
  const carry = (renderer: WebGPURenderer, s: number) => {
    dt.value = s;
    thin.value = THIN * s;
    grow.value = 1 - Math.exp(-s / GROW);
    drift.value = (flowT / PATCH_S) % 1000;
    stormGrow.value = 1 - Math.exp(-s / STORM_GROW);
    storms.step(flowT, s);
    tV.value = flow.velocity().texture;
    tF.value = field[f].texture;
    run(renderer, M.ahead, ahead);
    run(renderer, M.fix, field[1 - f]);
    f = 1 - f;
    tF.value = field[f].texture;
    run(renderer, M.cells, cells);
    renderer.setRenderTarget(null);
  };

  // The cloud reflectance at map point q, carried on since the last step.
  const cloud = q => tF.sample(q.sub(back(q, age))).r;

  let flowT = 0, warm = false;
  // The first time Earth shows, the winds run one day, so the eddies stand.
  // Then the clouds start from NASA's picture.
  const warmUp = (renderer: WebGPURenderer, t: number) => {
    warm = true;
    for (let k = 1; k <= WARM; k++) flow.advance(renderer, WARM_S / WARM, t - WARM_S + WARM_S * k / WARM, 0, 0);
    tV.value = flow.velocity().texture;
    storms.start(t);
    run(renderer, M.seed, field[f]);
    tF.value = field[f].texture;
    run(renderer, M.cells, cells);
    renderer.setRenderTarget(null);
    flowT = t;
  };
  return {
    flow, cloud, age, storms, field: () => field[f], cells: cells.texture,
    // Starts the fluid; the clouds show NASA's picture until Earth's clock runs.
    start(renderer: WebGPURenderer) {
      flow.init(renderer);
      storms.start(0);
      run(renderer, M.seed, field[f]);
      tF.value = field[f].texture;
      run(renderer, M.cells, cells);
      renderer.setRenderTarget(null);
    },
    // Moves the clouds on to true time t, in seconds.
    update(renderer: WebGPURenderer, t: number) {
      if (!warm) warmUp(renderer, t);
      if (t < flowT) flowT = t;
      for (let k = 0; k < STEPS_MAX && t - flowT >= CHUNK; k++) {
        flowT += CHUNK;
        flow.advance(renderer, CHUNK, flowT, 0, 0);
        carry(renderer, CHUNK);
      }
      // Far behind, the clock skips: the clouds jump rather than stall.
      if (t - flowT >= CHUNK) flowT = t - (t - flowT) % CHUNK;
      age.value = t - flowT;
    },
    dispose() { for (const r of [...field, ahead, cells]) r.dispose(); for (const m of Object.values(M)) m.dispose(); flow.dispose(); profile.dispose(); },
  };
}
