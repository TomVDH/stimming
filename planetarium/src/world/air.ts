// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Earth's air, after Hillaire (2020): single scatter plus a multiple-scatter term.
// The shell draws the rays that miss the ground; Earth's material shades the rest.
// Both work in the globe's own space, where Earth is a unit sphere.
// Units in the shaders are km.
import { ClampToEdgeWrapping, CustomBlending, DataTexture, DataUtils, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, SphereGeometry, type MeshPhysicalNodeMaterial, type Vector3 } from 'three/webgpu';
import { Discard, Fn, Loop, abs, cameraPosition, dot, exp, float, length, max, min, mix, modelWorldMatrixInverse, normalize, output, positionLocal, pow, smoothstep, sqrt, step, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { H_MIE, H_RAY, MIE_E, MIE_G, MIE_S, MS, OZONE, RAY, RG, RT, TH, TW, multiScatterTable, sampleT, transmittanceTable } from './airtables.ts';

const HT = Math.sqrt(RT * RT - RG * RG), PI = Math.PI, G = MIE_G;
// View samples per ray.
const N = 20;
// The Sun's disc softens the edge of Earth's shadow, in zenith cosine.
const EDGE = 0.005;

// Half floats filter on every backend.
function half(data: Float32Array, w: number, h: number) {
  const u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, w, h, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// Near and far hits on a sphere at the origin; ok is 1 on a hit.
const sphere = (o, d, r) => {
  const b = dot(o, d), h = b.mul(b).sub(dot(o, o).sub(r * r));
  const s = sqrt(max(h, 0));
  return { near: b.negate().sub(s), far: b.negate().add(s), ok: step(0, h) };
};
const toTex = (x, n) => x.mul(1 - 1 / n).add(0.5 / n);

export type Air = { mesh: Mesh; strength: ReturnType<typeof uniform>; apply(m: MeshPhysicalNodeMaterial, cover?: unknown): void; through(rKm: number): [number, number, number]; dispose(): void };

// strength is the Sun's light in the air; 3 matches the scene's Sun.
export function makeAir(sunDir: Vector3): Air {
  const tT = transmittanceTable();
  const lutT = half(tT, TW, TH), lutMS = half(multiScatterTable(tT), MS, MS);
  const strength = uniform(3);
  // The Sun and the eye in the globe's own space.
  const sun = normalize(modelWorldMatrixInverse.mul(vec4(uniform(sunDir), 0)).xyz);
  const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.mul(RG);
  const vR = vec3(...RAY), vO = vec3(...OZONE);

  // Sunlight that reaches radius r at zenith cosine mu; none in Earth's shadow.
  const sunT = (r, mu) => {
    const rho = sqrt(max(r.mul(r).sub(RG * RG), 0));
    const b = r.mul(mu);
    const d = max(b.negate().add(sqrt(max(b.mul(b).sub(r.mul(r)).add(RT * RT), 0))), 0);
    const dMin = float(RT).sub(r), dMax = rho.add(HT);
    const uv = vec2(toTex(d.sub(dMin).div(dMax.sub(dMin)), TW), toTex(rho.div(HT), TH));
    const muH = sqrt(max(float(1).sub(float(RG * RG).div(r.mul(r))), 0)).negate();
    return texture(lutT, uv).level(0).rgb.mul(smoothstep(muH.sub(EDGE), muH.add(EDGE), mu));
  };
  const multi = (r, mu) => texture(lutMS, vec2(mu.mul(0.5).add(0.5), r.sub(RG).div(RT - RG))).level(0).rgb;

  // From o along d for len km: the light the air adds per unit of sunlight, and what it lets through.
  const march = (o, d, len) => {
    const mu = dot(d, sun);
    const pR = mu.mul(mu).add(1).mul(3 / (16 * PI));
    const pM = mu.mul(mu).add(1).mul(3 / (8 * PI) * (1 - G * G) / (2 + G * G)).div(pow(float(1 + G * G).sub(mu.mul(2 * G)), 1.5));
    const dt = len.div(N).toVar();
    const L = vec3(0).toVar(), T = vec3(1).toVar();
    Loop(N, ({ i }) => {
      const p = o.add(d.mul(float(i).add(0.5).mul(dt))).toVar();
      const r = length(p).toVar(), h = r.sub(RG);
      const dM = exp(h.div(-H_MIE));
      const sR = vR.mul(exp(h.div(-H_RAY))), sM = dM.mul(MIE_S);
      const ext = sR.add(dM.mul(MIE_E)).add(vO.mul(max(float(1).sub(abs(h.sub(25)).div(15)), 0))).toVar();
      const muS = dot(p, sun).div(r).toVar();
      const S = sunT(r, muS).mul(sR.mul(pR).add(sM.mul(pM))).add(multi(r, muS).mul(sR.add(sM)));
      // Each step integrates exactly over its length, so no light is lost.
      const Ts = exp(ext.mul(dt).negate()).toVar();
      L.addAssign(T.mul(S.sub(S.mul(Ts))).div(ext));
      T.mulAssign(Ts);
    });
    return { L, T };
  };

  // The shell: rays past the limb, against space.
  const shell = Fn(() => {
    const o = positionLocal.mul(RG).toVar();
    const d = normalize(o.sub(eye)).toVar();
    const g = sphere(o, d, RG);
    Discard(g.ok.mul(step(0, g.near)).greaterThan(0.5));
    const { L, T } = march(o, d, max(sphere(o, d, RT).far, 0));
    return vec4(L.mul(strength), float(1).sub(T.x.add(T.y).add(T.z).div(3)));
  });
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  material.colorNode = shell();
  // Premultiplied: the air adds its light and dims what lies behind.
  Object.assign(material, { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor });
  const geometry = new SphereGeometry(RT / RG, 160, 80);
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 1;

  // Earth's material: the sunlight crosses the air down, the view crosses it up.
  // Cloud tops stand above most of the air: they take about 40 % of its haze.
  function apply(m: MeshPhysicalNodeMaterial, cover = float(0)) {
    const n = normalize(positionLocal);
    // Cloud tops take the sunlight 6 km up.
    const down = mix(sunT(float(RG), dot(n, sun)), sunT(float(RG + 6), dot(n, sun)), cover).toVar();
    m.colorNode = m.colorNode.mul(down);
    const lum = max(dot(down, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    m.specularIntensityNode = m.specularIntensityNode ? m.specularIntensityNode.mul(lum) : lum;
    m.specularColorNode = down.div(lum);
    m.outputNode = Fn(() => {
      const g = n.mul(RG).toVar();
      const d = normalize(g.sub(eye)).toVar();
      const len = min(sphere(g, d.negate(), RT).far, length(g.sub(eye))).toVar();
      const { L, T } = march(g.sub(d.mul(len)), d, len);
      const Tc = mix(T, pow(T, 0.4), cover), Lc = L.mul(mix(float(1), float(0.4), cover));
      return vec4(output.rgb.mul(Tc).add(Lc.mul(strength)), output.a);
    })();
  }

  // Sunlight along a sight line whose closest point is r km from the centre.
  const through = (r: number): [number, number, number] => {
    if (r >= RT) return [1, 1, 1];
    const t = sampleT(tT, Math.max(r, RG + 0.01), 0);
    return [t[0] * t[0], t[1] * t[1], t[2] * t[2]];
  };

  return { mesh, strength, apply, through, dispose: () => { material.dispose(); geometry.dispose(); lutT.dispose(); lutMS.dispose(); } };
}
