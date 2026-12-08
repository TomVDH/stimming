// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Thin air on a world: one scatter, Rayleigh and Mie, in one shell.
// The shell works in the globe's own space, where the world is a unit sphere.
// Each sight line is marched; each step takes the Sun's light through the air.
// The planet's shadow cuts the light, so a backlit rim lights past the limb.
import { CustomBlending, FrontSide, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, SphereGeometry, type Vector3 } from 'three/webgpu';
import { Fn, Loop, cameraPosition, dot, exp, float, length, max, min, mix, modelWorldMatrixInverse, normalize, pow, positionLocal, smoothstep, sqrt, step, uniform, vec3, vec4 } from 'three/tsl';
import { AIR_LOOKS, type AirLook } from './airlooks.ts';
import type { WorldId } from './bodies.ts';

// View samples per ray.
const N = 24;
// The Sun's disc softens the shadow's edge, in zenith cosine.
const EDGE = 0.005;
// The scene's Sun gives 3; one scatter spreads it over 4 pi.
const SUN_I = 3 / (4 * Math.PI);

export type AirShell = { mesh: Mesh; strength: ReturnType<typeof uniform>; top: number; dispose(): void };

// The shell's share, 0 to 1, by whether the depth buffer can part it from the ground.
// thick: the shell's depth in scene units; d: the eye's distance; near: the near plane.
// A far world behind a moon gets steps of about d² / near · 2⁻²³; thinner than a few steps, the shell z-fights.
// Tom, 2026-12-07: 'haze flickering has now come for jupiter again when looking at calisto with it in the bg'.
export function shellFade(thick: number, d: number, near: number) {
  const k = thick / (d * d / near * 2 ** -23);
  const t = Math.min(1, Math.max(0, (k - 4) / 4));
  return t * t * (3 - 2 * t);
}

// The Sun's path out of the air, in vertical columns, as airmass() in airlooks.ts.
const airmass = (mu, h: number) => {
  const x0 = Math.sqrt(Math.PI / (2 * h));
  const up = float(1).div(max(mu, 0).add(1 / x0));
  const down = float(2).sub(exp(min(mu, 0).mul(x0))).mul(x0);
  return mix(down, up, step(0, mu));
};

export function makeAirShell(sunDir: Vector3, look: AirLook): AirShell {
  const strength = uniform(1);
  const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz;
  const sun = normalize(modelWorldMatrixInverse.mul(vec4(uniform(sunDir), 0)).xyz);
  const rt = 1 + look.top, g = look.g;
  const ray = vec3(...look.ray), mieC = vec3(...look.mieColour);
  // Extinction per unit length at the ground: the depth over the scale height.
  const kRay = ray.div(look.hRay), kMie = look.mie / look.hMie;

  const shell = Fn(() => {
    const o = positionLocal.toVar();
    const d = normalize(o.sub(eye)).toVar();
    // The line runs from the shell to the ground, or out the far side.
    const b = dot(o, d), oo = dot(o, o);
    const out = b.negate().add(sqrt(max(b.mul(b).sub(oo).add(rt * rt), 0)));
    const hg = b.mul(b).sub(oo).add(1);
    const ground = b.negate().sub(sqrt(max(hg, 0)));
    const len = mix(out, ground, step(0, hg).mul(step(0, ground)));
    const c = dot(d, sun);
    const pRay = c.mul(c).add(1).mul(0.75);
    const pMie = float(1 - g * g).div(pow(float(1 + g * g).sub(c.mul(2 * g)), 1.5));
    const dt = max(len, 0).div(N).toVar();
    const L = vec3(0).toVar(), T = vec3(1).toVar();
    Loop(N, ({ i }) => {
      const p = o.add(d.mul(float(i).add(0.5).mul(dt))).toVar();
      const r = length(p).toVar(), h = max(r.sub(1), 0);
      const nRay = exp(h.div(-look.hRay)).toVar(), nMie = exp(h.div(-look.hMie)).toVar();
      const sRay = kRay.mul(nRay), sMie = nMie.mul(kMie);
      const ext = sRay.add(sMie).toVar();
      const muS = dot(p, sun).div(r).toVar();
      // Below this zenith cosine, the planet hides the Sun.
      const muH = sqrt(max(float(1).sub(float(1).div(r.mul(r))), 0)).negate();
      const lit = smoothstep(muH.sub(EDGE), muH.add(EDGE), muS);
      const tauS = ray.mul(nRay).mul(airmass(muS, look.hRay)).add(nMie.mul(look.mie).mul(airmass(muS, look.hMie)));
      const S = exp(tauS.negate()).mul(lit).mul(sRay.mul(pRay).add(mieC.mul(sMie).mul(pMie)));
      // Each step integrates exactly over its length.
      const Ts = exp(ext.mul(dt).negate()).toVar();
      L.addAssign(T.mul(S.sub(S.mul(Ts))).div(max(ext, 1e-6)));
      T.mulAssign(Ts);
    });
    // The air hides what lies behind it by its mean extinction.
    return vec4(L.mul(strength).mul(SUN_I), float(1).sub(T.x.add(T.y).add(T.z).div(3)));
  });

  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: FrontSide });
  material.colorNode = shell();
  // Premultiplied: the air adds its light and dims what lies behind.
  Object.assign(material, { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor });
  // The geometry holds the size, so the mesh's own space stays the world's.
  const geometry = new SphereGeometry(rt, 128, 64);
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 1;
  return { mesh, strength, top: look.top, dispose: () => { material.dispose(); geometry.dispose(); } };
}

// A shell for each world with a look.
export function makeAirShells(sunDir: Vector3): Map<WorldId, AirShell> {
  const out = new Map<WorldId, AirShell>();
  for (const [id, look] of Object.entries(AIR_LOOKS) as [WorldId, AirLook][]) out.set(id, makeAirShell(sunDir, look));
  return out;
}
