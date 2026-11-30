// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The fire: the solver's smoke and heat, marched as a volume under the pot.
// The march ends at the scene's depth, so the pot, the legs and the floor hide what lies behind them.
import {
  Fn, If, Loop, float, vec3, vec4, uniform, texture, screenCoordinate, positionWorld, positionView, cameraPosition,
  cameraNear, cameraFar, screenUV, perspectiveDepthToViewZ, clamp, mix, smoothstep, max, min, exp, pow, fract, dot, normalize, length,
  mx_noise_float,
} from 'three/tsl';
import { BackSide, BoxGeometry, Color, DepthTexture, CustomBlending, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, type WebGPURenderer } from 'three/webgpu';
import { linFit, reduced } from '../../../shared/stim.js';
import { FG, AW, AH, S3, gridOf, createFireSolver } from './fire-solver.ts';

const lin = (L: number, C: number, h: number) => vec3(...(linFit(L, C, h) as [number, number, number]));
// The Fire toy's wood ramp and smoke tint.
const RS = lin(0.93, 0.11, 95), RM = lin(0.72, 0.19, 52), RE = lin(0.6, 0.24, 30), SMOKE = lin(0.8, 0.03, 50);
// The lamp's direction, the same as today.
const LDIR = vec3(-0.1196, 0.6781, -0.718);
const BMIN = vec3(...FG.min), BMAX = BMIN.add(vec3(FG.nx, FG.ny, FG.nz).mul(FG.cell));
const GROUND = FG.min[1];

export type Fire = { mesh: Mesh; solver: ReturnType<typeof createFireSolver>; compile(): Promise<void>; step(dt: number): void; setHeat(h: number): void; light(): Color };

export function createFire(renderer: WebGPURenderer): Fire {
  const solver = createFireSolver(renderer);
  const tD = texture(solver.dye());
  const U = { fi: uniform(4.5), flick: uniform(1), frame: uniform(0), steps: uniform(24) };
  const FIRE_COL = vec3(1, 0.42, 0.12);

  const ramp = (t) => mix(mix(RE.mul(smoothstep(0.05, 0.35, t)), RM, smoothstep(0.35, 0.65, t)), RS, smoothstep(0.65, 1, t));
  // One read of the volume: smoke, heat and age, with Fire's fine detail.
  const fireAt = (p) => {
    const d = S3(tD, gridOf(p));
    const D = d.x.mul(mx_noise_float(p.mul(15).sub(vec3(0, d.z.mul(2.2), 0))).mul(0.35).add(0.85));
    return vec3(max(D, 0), d.y, d.z);
  };

  // The scene's depth, drawn before the fire: the post chain sets it.
  const tSceneDepth = texture(new DepthTexture(1, 1));
  const mat = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false });
  mat.blending = CustomBlending;
  mat.blendSrc = OneFactor;
  mat.blendDst = OneMinusSrcAlphaFactor;
  const out = Fn(() => {
    const ro = cameraPosition, rd = normalize(positionWorld.sub(ro));
    // The box's entry; its back face is the exit.
    const ib = BMIN.sub(ro).div(rd), ob = BMAX.sub(ro).div(rd);
    const tn = min(ib, ob);
    const t0 = max(max(max(tn.x, tn.y), tn.z), 0);
    // The scene's depth ends the march: the pot's front, the soup, the floor.
    const vz = perspectiveDepthToViewZ(tSceneDepth.sample(screenUV).x, cameraNear, cameraFar);
    const tScene = vz.div(normalize(positionView).z);
    const t1 = min(length(positionWorld.sub(ro)), tScene);
    const fl = vec3(0).toVar(), Tf = float(1).toVar();
    If(t1.greaterThan(t0), () => {
      const dt = t1.sub(t0).div(U.steps);
      // A frame-stepped dither hides the step bands.
      const jit = fract(fract(dot(screenCoordinate.xy, vec3(0.06711056, 0.00583715, 0).xy)).mul(52.9829189).add(U.frame.mul(0.618034)));
      const t = t0.add(dt.mul(jit)).toVar();
      // Fire's emission power: 6 minus the glow spread, at Temperature 1.
      const pw = 0.6;
      Loop(24, () => {
        const p = ro.add(rd.mul(t)), f = fireAt(p);
        If(f.x.greaterThan(0.003).or(f.y.greaterThan(0.003)), () => {
          // A soft knee holds the core back, so thin tongues show beside it.
          const e = ramp(clamp(f.y, 0, 1)).mul(pow(max(f.y, 0), pw)).mul(f.x.add(0.15)).mul(U.fi).div(f.y.mul(f.y).mul(0.1).add(1));
          // Smoke: two taps toward the lamp, then Beer, multi-scatter and powder.
          const sum = f.x.greaterThan(0.05).select(S3(tD, gridOf(p.add(LDIR.mul(0.12)))).x.add(S3(tD, gridOf(p.add(LDIR.mul(0.36)))).x), 0);
          const tau = sum.mul(0.48), beer = exp(tau.negate()), ms = exp(tau.mul(-0.25)).mul(0.5);
          const lt = clamp(beer.add(ms).mul(mix(1, float(1).sub(exp(tau.mul(-2))), 0.59)).add(0.5), 0, 1);
          const sc = SMOKE.mul(f.x).mul(vec3(0.16, 0.145, 0.13).mul(lt).add(FIRE_COL.mul(U.flick).mul(0.25).mul(exp(p.y.sub(GROUND).mul(-0.8)))));
          fl.addAssign(Tf.mul(e.add(sc)).mul(dt));
          Tf.mulAssign(exp(f.x.mul(dt).mul(-0.6)));
        });
        t.addAssign(dt);
      });
    });
    return vec4(fl, float(1).sub(Tf));
  });
  mat.fragmentNode = out();

  const size = [FG.nx * FG.cell, FG.ny * FG.cell, FG.nz * FG.cell];
  const mesh = new Mesh(new BoxGeometry(...size), mat);
  mesh.position.set(FG.min[0] + size[0] / 2, FG.min[1] + size[1] / 2, FG.min[2] + size[2] / 2);
  mesh.renderOrder = 10;
  // The fire draws in its own pass, on layer 1, over the finished scene.
  mesh.layers.set(1);
  mesh.userData.setDepth = (t) => { tSceneDepth.value = t; };
  mesh.frustumCulled = false;

  let heat = 0.5, time = 0, acc = 0, flick = 1;
  const col = new Color();
  return {
    mesh,
    // QA: the solver, for timing and readback.
    solver,
    compile: () => solver.compile(),
    // Fire runs at 1.2 speed; steps are up to 1/50 s, two at most a frame.
    step(dt) {
      time += dt;
      acc += dt * 1.2;
      const n = Math.min(2, Math.ceil(acc / 0.024 - 1e-6));
      if (n > 0) { const h = acc / n; for (let i = 0; i < n; i++) solver.step(h, time, heat); acc = 0; }
      tD.value = solver.dye();
      const k = reduced() ? 0 : 0.07 * Math.sin(time * 13.1) + 0.05 * Math.sin(time * 7.3 + 1) + 0.04 * Math.sin(time * 23.7 + 2);
      flick = (0.35 + 1.1 * heat) * (1 + k);
      U.flick.value = flick;
      U.fi.value = 4.5 * flick / (0.35 + 1.1 * heat);
      U.frame.value = (U.frame.value + 1) % 64;
    },
    setHeat(h) { heat = h; },
    // The fire's light for the room, in linear colour.
    light: () => col.setRGB(flick, 0.42 * flick, 0.12 * flick),
  };
}

export { AW, AH };
