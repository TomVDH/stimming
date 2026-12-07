// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A giant's winds as a 2D fluid on a longitude-latitude grid, in texture passes.
// K: shared/fire.js: advection, curl, vorticity confinement, projection, curl-noise stir; 3D compute ported to 2D passes.
// The jets drive it; the shear between them rolls up into eddies.
// Two displacement maps carry the clouds; each resets while the other shows.
// Velocity is east and north, in km/s. Angles are radians. Time is true seconds.
import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, NodeMaterial, QuadMesh, RGBAFormat, RenderTarget, RepeatWrapping, type WebGPURenderer } from 'three/webgpu';
import { Fn, abs, cos, exp, float, fract, length, max, min, mix, mod, mx_noise_float, normalize, select, sin, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { PHASE_S, R_KM } from './bands.ts';

// The fluid's grid; the displacement maps are twice as fine.
export const NX = 512, NY = 256, MX = 1024, MY = 512;
// One cell, in radians, both ways.
const D = Math.PI / NY;
// Poleward of 82 degrees the wind is the target: the grid's cells grow too thin.
const LIM = 82 * Math.PI / 180;
// Pressure iterations a step; the last step's pressure is the first guess.
const JACOBI = 16;
// One step covers at most this much true time.
const DT_MAX = 1800;
// The hexagon's jet, in degrees from the north pole.
export const HEX_C = 13;
const DEG = 180 / Math.PI;

// A point on the unit sphere, as SphereGeometry lays out longitude.
export const sph = (lon, lat) => vec3(cos(lon).negate().mul(cos(lat)), sin(lat), sin(lon).mul(cos(lat)));

// The colatitude the bands follow, in degrees: round the north pole the jet runs on six straight sides.
export const bandColat = (lon, latD) => {
  const c = float(90).sub(latD);
  const hex = c.mul(cos(mod(lon, Math.PI / 3).sub(Math.PI / 6))).div(0.955);
  const h = c.sub(HEX_C).div(7);
  return mix(c, hex, exp(h.mul(h).negate()).mul(smoothstep(0, 1, latD)));
};

// 1 on the hexagon's band, 0 away from it; width in degrees.
export const hexBand = (latD, w = 5) => {
  const h = float(90).sub(latD).sub(HEX_C).div(w);
  return exp(h.mul(h).negate()).mul(smoothstep(0, 1, latD));
};

// Each map's phase is shifted a little by place, so no two regions reset at once.
export const jitter = p => mx_noise_float(p.mul(1.5)).mul(0.25);

// The jets' own turn at a latitude, in radians a true second.
export const omega = (prof, lat, rKm = R_KM) => prof.sample(vec2(lat.div(Math.PI).add(0.5), 0.5)).a.div(max(cos(lat), 0.05).mul(rKm));

// A giant's fluid: its size, its band lines, where it stays calm, its eddies.
export type FlowWorld = {
  // Equatorial radius in km.
  rKm: number;
  // One flow phase, in true seconds.
  phaseS: number;
  // The colatitude the bands follow, in degrees, at a longitude and latitude.
  colat: (lon, latD) => unknown;
  // 1 where eddies run, 0 where the shapes stay crisp.
  quiet: (latD) => unknown;
  // The stir's noise scale on the unit sphere, and how much finer it runs north.
  eddy: number;
  squash: number;
  // Optional: 1 where the jets blow, 0 inside a vortex that holds its place.
  calm?: (lon, lat) => unknown;
  // Optional: the vortices' own wind, east and north, in km/s.
  swirl?: (lon, lat) => unknown;
};

// Saturn: the hexagon bends the bands; the hexagon and the polar caps stay calm.
export const SATURN_FLOW: FlowWorld = {
  rKm: R_KM, phaseS: PHASE_S, colat: bandColat,
  quiet: latD => float(1).sub(hexBand(latD)).mul(smoothstep(4, 9, float(90).sub(abs(latD)))),
  // Saturn's eddies are small: about 3 degrees east, 1 north.
  eddy: 18, squash: 3,
};

// A profile as a texture: albedo in RGB, the east wind in km/s in A.
export function profileTexture(data: Float32Array) {
  const u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, data.length / 4, 1, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

const target = (prof, lon, lat, colat = bandColat) => {
  // The target wind runs along the band lines, at the band's own speed.
  const latD = lat.mul(DEG), e = 0.002;
  const ce = colat(lon, latD);
  const wind = prof.sample(vec2(float(90).sub(ce).div(180).add(0.5), 0.5)).a;
  const gEast = colat(lon.add(float(e).div(max(cos(lat), 0.05))), latD).sub(ce);
  const gNorth = colat(lon, latD.add(e * DEG)).sub(ce);
  // Colatitude falls to the north; east lies square to its gradient.
  const t = normalize(vec2(gNorth.negate(), gEast).add(vec2(1e-6, 0)));
  return t.mul(wind);
};

export type Flow = ReturnType<typeof makeFlow>;

// prof: the profile texture node, wind in A. giant: the world; Saturn by default.
export function makeFlow(prof, giant: FlowWorld = SATURN_FLOW) {
  // The wind the fluid relaxes to: the jets, calmed in the vortices, plus their swirl.
  const goal = (lon, lat) => {
    const t = target(prof, lon, lat, giant.colat), c = giant.calm ? t.mul(giant.calm(lon, lat)) : t;
    return giant.swirl ? c.add(giant.swirl(lon, lat)) : c;
  };
  // The jets' turn, calmed in the vortices.
  const jet = (lon, lat) => giant.calm ? omega(prof, lat, giant.rKm).mul(giant.calm(lon, lat)) : omega(prof, lat, giant.rKm);
  const rt = (w: number, h: number) => {
    const r = new RenderTarget(w, h, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
    r.texture.minFilter = r.texture.magFilter = LinearFilter;
    r.texture.wrapS = RepeatWrapping;
    r.texture.wrapT = ClampToEdgeWrapping;
    return r;
  };
  const vel = [rt(NX, NY), rt(NX, NY)], pre = [rt(NX, NY), rt(NX, NY)], curlT = rt(NX, NY), divT = rt(NX, NY), dis = [rt(MX, MY), rt(MX, MY)];
  let v = 0, p = 0, d = 0;
  const tV = texture(vel[0].texture), tP = texture(pre[0].texture), tC = texture(curlT.texture), tD = texture(divT.texture), tM = texture(dis[0].texture);
  // The displacement one step back, for a smooth blend between steps.
  const tL = texture(dis[1].texture);
  // relax: the share of the gap to the target closed this step.
  const U = { dt: uniform(0), time: uniform(0), relax: uniform(0), eps: uniform(3e-4), stir: uniform(1.5e-8), phase: uniform(0), prev: uniform(0) };

  const here = () => uv();
  const lonOf = q => q.x.mul(2 * Math.PI), latOf = q => q.y.sub(0.5).mul(Math.PI);
  const ex = vec2(1 / NX, 0), ey = vec2(0, 1 / NY);
  // cos at the rows above and below, never 0.
  const cosAt = lat => max(cos(lat), 0.02);

  const quiet = giant.quiet;
  // The stir: a streamfunction from noise, strongest where the jets shear.
  const psi = (lon, lat) => {
    const latD = lat.mul(DEG);
    const a = prof.sample(vec2(latD.add(1.5).div(180).add(0.5), 0.5)).a, b = prof.sample(vec2(latD.sub(1.5).div(180).add(0.5), 0.5)).a;
    const shear = abs(a.sub(b)).mul(8).add(0.15);
    const s = sph(lon, lat);
    return mx_noise_float(vec3(s.x, s.y.mul(giant.squash), s.z).mul(giant.eddy).add(vec3(0.3, 1, 0.7).mul(U.time.mul(2e-5)))).mul(shear).mul(quiet(latD));
  };
  // The stir's velocity: east is d psi north, north is minus d psi east, per radian.
  const stirAt = (lon, lat) => {
    const e = 0.004, c = cosAt(lat);
    const n = psi(lon, lat.add(e)).sub(psi(lon, lat.sub(e))).div(2 * e);
    const w = psi(lon.add(float(e).div(c)), lat).sub(psi(lon.sub(float(e).div(c)), lat)).div(2 * e);
    return vec2(n, w.negate());
  };

  // Vorticity times R, per radian: the curl's cell form.
  const curlPass = Fn(() => {
    const q = here(), lat = latOf(q), c = cosAt(lat);
    const vE = tV.sample(q.add(ex)).y, vW = tV.sample(q.sub(ex)).y;
    const uN = tV.sample(q.add(ey)).x.mul(cos(lat.add(D))), uS = tV.sample(q.sub(ey)).x.mul(cos(lat.sub(D)));
    return vec4(vE.sub(vW).sub(uN.sub(uS)).div(c.mul(2 * D)), 0, 0, 1);
  });

  // Advect, pull toward the jets, confine the vortices, stir.
  const velPass = Fn(() => {
    const q = here(), lon = lonOf(q), lat = latOf(q), c = cosAt(lat);
    const v0 = tV.sample(q).xy;
    const back = vec2(v0.x.div(c.mul(giant.rKm * 2 * Math.PI)), v0.y.div(giant.rKm * Math.PI)).mul(U.dt);
    const nv = tV.sample(q.sub(back)).xy.toVar();
    const tgt = goal(lon, lat);
    nv.addAssign(tgt.sub(nv).mul(U.relax));
    // Confinement spins small eddies back up, across the gradient of the curl's size.
    const w = tC.sample(q).x;
    const gx = abs(tC.sample(q.add(ex)).x).sub(abs(tC.sample(q.sub(ex)).x)).div(c);
    const gy = abs(tC.sample(q.add(ey)).x).sub(abs(tC.sample(q.sub(ey)).x));
    const N = vec2(gx, gy).div(length(vec2(gx, gy)).add(1e-5));
    nv.addAssign(vec2(N.y, N.x.negate()).mul(w).mul(U.eps.mul(U.dt).mul(1e-3)).mul(quiet(lat.mul(DEG))));
    nv.addAssign(stirAt(lon, lat).mul(U.stir.mul(U.dt)));
    return vec4(select(abs(lat).greaterThan(LIM), tgt, nv), 0, 1);
  });

  // The divergence times the cell size, in km/s.
  const divPass = Fn(() => {
    const q = here(), lat = latOf(q), c = cosAt(lat);
    const uE = tV.sample(q.add(ex)).x, uW = tV.sample(q.sub(ex)).x;
    const vN = tV.sample(q.add(ey)).y.mul(cos(lat.add(D))), vS = tV.sample(q.sub(ey)).y.mul(cos(lat.sub(D)));
    return vec4(uE.sub(uW).add(vN.sub(vS)).div(c.mul(2)), 0, 0, 1);
  });

  // One Jacobi sweep of the pressure, on the sphere's metric.
  // Past the limit a wall stands: the row beyond drops out.
  const jacobiPass = Fn(() => {
    const q = here(), lat = latOf(q), c = cosAt(lat);
    const cn = select(lat.add(D).greaterThan(LIM), float(0), cos(lat.add(D * 0.5)));
    const cs = select(lat.sub(D).lessThan(-LIM), float(0), cos(lat.sub(D * 0.5)));
    const ce = float(1).div(c.mul(c));
    const num = tP.sample(q.add(ex)).x.add(tP.sample(q.sub(ex)).x).mul(ce)
      .add(tP.sample(q.add(ey)).x.mul(cn).add(tP.sample(q.sub(ey)).x.mul(cs)).div(c))
      .sub(tD.sample(q).x);
    const den = ce.mul(2).add(cn.add(cs).div(c));
    return vec4(select(abs(lat).greaterThan(LIM), float(0), num.div(den)), 0, 0, 1);
  });

  // Subtract the pressure's gradient: the flow keeps no divergence.
  const gradPass = Fn(() => {
    const q = here(), lon = lonOf(q), lat = latOf(q), c = cosAt(lat);
    const gx = tP.sample(q.add(ex)).x.sub(tP.sample(q.sub(ex)).x).div(c.mul(2));
    const gy = tP.sample(q.add(ey)).x.sub(tP.sample(q.sub(ey)).x).div(2);
    const nv = tV.sample(q).xy.sub(vec2(gx, gy));
    return vec4(select(abs(lat).greaterThan(LIM), goal(lon, lat), nv), 0, 1);
  });

  // The two maps: RG for one, BA for the other, in radians.
  // Each holds the eddies' share only; the jets' own drift is Omega times the map's age.
  const disPass = Fn(() => {
    const q = here(), lat = latOf(q), c = cosAt(lat);
    const v0 = tV.sample(q).xy;
    const step = vec2(v0.x.div(c.mul(giant.rKm)), v0.y.div(giant.rKm)).mul(U.dt);
    const qd = q.sub(step.div(vec2(2 * Math.PI, Math.PI)));
    const old = tM.sample(qd);
    // The jets' turn here and where the cloud came from, in radians a second.
    const om = jet(lonOf(q), lat), omD = jet(lonOf(qd), latOf(qd));
    const j = jitter(sph(lonOf(q), lat));
    const carry = (e, k) => {
      const f = fract(U.phase.add(j).add(k)), f0 = fract(U.prev.add(j).add(k));
      const age = f0.mul(giant.phaseS);
      // A map that passed its reset this step starts again from 0.
      const next = e.add(step).sub(vec2(om.mul(age.add(U.dt)).sub(omD.mul(age)), 0));
      return select(f.lessThan(f0), vec2(0), next);
    };
    return vec4(carry(old.xy, 0), carry(old.zw, 0.5));
  });

  // The start: the target wind with eddies, no pressure, no displacement.
  const initPass = Fn(() => {
    const q = here(), lon = lonOf(q), lat = latOf(q);
    return vec4(goal(lon, lat).add(stirAt(lon, lat).mul(0.0012)), 0, 1);
  });
  const zeroPass = Fn(() => vec4(0));

  const quad = new QuadMesh();
  const mat = (node) => { const m = new NodeMaterial(); m.fragmentNode = node(); return m; };
  const M = { curl: mat(curlPass), vel: mat(velPass), div: mat(divPass), jacobi: mat(jacobiPass), grad: mat(gradPass), dis: mat(disPass), init: mat(initPass), zero: mat(zeroPass) };
  const run = (renderer: WebGPURenderer, m, target: RenderTarget) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };

  function step(renderer: WebGPURenderer, dt: number) {
    U.dt.value = dt;
    U.relax.value = 1 - Math.exp(-dt / 86400);
    tV.value = vel[v].texture;
    run(renderer, M.curl, curlT);
    tC.value = curlT.texture;
    run(renderer, M.vel, vel[1 - v]); v = 1 - v;
    tV.value = vel[v].texture;
    run(renderer, M.div, divT);
    tD.value = divT.texture;
    for (let i = 0; i < JACOBI; i++) {
      tP.value = pre[p].texture;
      run(renderer, M.jacobi, pre[1 - p]); p = 1 - p;
    }
    tP.value = pre[p].texture;
    run(renderer, M.grad, vel[1 - v]); v = 1 - v;
    tV.value = vel[v].texture;
    tM.value = dis[d].texture;
    run(renderer, M.dis, dis[1 - d]); d = 1 - d;
    tM.value = dis[d].texture;
    tL.value = dis[1 - d].texture;
  }

  return {
    U, maps: tM, last: tL,
    // Starts the fluid: the target wind with eddies.
    init(renderer: WebGPURenderer) {
      run(renderer, M.init, vel[0]); v = 0;
      for (const r of [...pre, ...dis]) run(renderer, M.zero, r);
      p = 0; d = 0;
      tV.value = vel[0].texture; tM.value = dis[0].texture; tL.value = dis[1].texture;
      renderer.setRenderTarget(null);
    },
    // Moves the fluid on by dt true seconds; phase is the maps' phase after it.
    advance(renderer: WebGPURenderer, dt: number, t: number, phase: number, prev: number) {
      const n = Math.max(1, Math.ceil(dt / DT_MAX));
      for (let i = 0; i < n; i++) {
        U.time.value = t - dt + dt * (i + 1) / n;
        // Only the first step crosses the phase.
        U.prev.value = i === 0 ? prev : phase; U.phase.value = phase;
        step(renderer, dt / n);
      }
      renderer.setRenderTarget(null);
    },
    velocity: () => vel[v], dispose() { for (const r of [...vel, ...pre, ...dis, curlT, divT]) r.dispose(); for (const m of Object.values(M)) m.dispose(); },
  };
}
