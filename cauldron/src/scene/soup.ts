// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The soup's surface: a disc the ripples raise, shaded as today's core look.
// Colour from the dye, a wet gloss, the room in its mirror,
// and the iron below seen through thin broth. The same maths as soupSurface and soupBody.
import {
  Fn, float, vec2, vec3, vec4, uniform, texture, positionLocal, positionWorld, positionView, cameraPosition, screenUV,
  viewportSharedTexture, viewportDepthTexture, perspectiveDepthToViewZ, cameraNear, cameraFar,
  clamp, mix, smoothstep, max, min, exp, pow, log, dot, normalize, length, reflect,
} from 'three/tsl';
import { Mesh, MeshBasicNodeMaterial, RingGeometry, Vector3, type Texture } from 'three/webgpu';
import { soupR } from './stage.ts';
import { FE } from '../sim/fluid.ts';
import type { Dye } from './dye.ts';
import type { Ripples } from './ripples.ts';

// OKLab to linear sRGB, as lab2lin in index.html.
const lab2lin = (c) => {
  const l_ = c.x.add(c.y.mul(0.3963377774)).add(c.z.mul(0.2158037573));
  const m_ = c.x.sub(c.y.mul(0.1055613458)).sub(c.z.mul(0.0638541728));
  const s_ = c.x.sub(c.y.mul(0.0894841775)).sub(c.z.mul(1.291485548));
  const l = l_.mul(l_).mul(l_), m = m_.mul(m_).mul(m_), s = s_.mul(s_).mul(s_);
  return vec3(
    l.mul(4.0767416621).sub(m.mul(3.3077115913)).add(s.mul(0.2309699292)),
    l.mul(-1.2684380046).add(m.mul(2.6097574011)).sub(s.mul(0.3413193965)),
    l.mul(-0.0041960863).sub(m.mul(0.7034186147)).add(s.mul(1.707614701)),
  );
};
const KEY = new Vector3(-0.12, 0.45, -0.72).normalize();

export function createSoup(dye: Dye, ripples: Ripples) {
  const U = {
    level: uniform(0), rs: uniform(soupR(0)), dip: uniform(0), funnel: uniform(0),
    keyDir: uniform(KEY), keyCol: uniform(new Vector3(1.2, 1.02, 0.82).multiplyScalar(0.8)),
    soupK: uniform(0.75 + 0.35 * 0.5), fire: uniform(new Vector3(1, 0.42, 0.12)),
  };
  const tR = texture(ripples.tex()), tD = texture(dye.dye()), tA = texture(dye.aux()), tV = texture(dye.vel);
  const soupUV = (xz) => xz.div(U.rs).div(FE).mul(0.5).add(0.5);
  // The stir dips the middle and lifts the edge; the funnel deepens the centre.
  const dipAt = (r) => U.dip.mul(r.mul(r).sub(0.5)).sub(U.funnel.mul(float(1).div(r.mul(r).mul(14).add(1)).sub(0.19)));
  const surfH = (xz) => {
    const r = tR.sample(soupUV(xz)).level(0);
    return U.level.add(dipAt(min(length(xz).div(U.rs), 1))).add(r.x).add(r.z);
  };
  // The room in the soup's mirror: a dark sky, the fire low down, the lamp.
  const env = (r, rough) => {
    const c = mix(vec3(0.04, 0.028, 0.03), vec3(0.008, 0.009, 0.02), smoothstep(-0.1, 0.6, r.y)).toVar();
    c.addAssign(U.fire.mul(0.1).mul(exp(max(r.y, 0).mul(-4))));
    c.assign(mix(c, U.fire.mul(0.15), smoothstep(0, -0.4, r.y)));
    const k = max(dot(r, U.keyDir), 0), sh = mix(400, 20, clamp(rough.mul(3), 0, 1));
    return c.add(U.keyCol.mul(pow(k, sh).mul(sh).mul(0.06).add(pow(k, 16).mul(0.04))));
  };

  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true });
  mat.positionNode = Fn(() => {
    const xz = positionLocal.xz.mul(U.rs);
    return vec3(xz.x, surfH(xz), xz.y);
  })();
  mat.colorNode = Fn(() => {
    const p = positionWorld, rd = normalize(p.sub(cameraPosition)), uv = soupUV(p.xz);
    const dy = tD.sample(uv);
    const alb = max(lab2lin(dy.xyz.div(max(dy.w, 1e-3))), 0);
    const T = clamp(dy.w.sub(1).mul(0.3), 0, 1);
    // The normal: two ripple texels each way, smeared along the flow so glints streak.
    const e = U.rs.mul(FE * 4 / 256);
    const ex = vec2(e, 0), ez = vec2(0, e);
    const hx = surfH(p.xz.add(ex)).sub(surfH(p.xz.sub(ex))).toVar(), hz = surfH(p.xz.add(ez)).sub(surfH(p.xz.sub(ez))).toVar();
    const fv = tV.sample(uv).xy, sp = length(fv), st = smoothstep(0.05, 0.6, sp);
    const o = fv.div(max(sp, 1e-4)).mul(0.07).mul(st);
    for (const k of [-2, -1, 1, 2]) {
      const q = p.xz.add(o.mul(k));
      hx.addAssign(surfH(q.add(ex)).sub(surfH(q.sub(ex))).mul(st));
      hz.addAssign(surfH(q.add(ez)).sub(surfH(q.sub(ez))).mul(st));
    }
    const n = normalize(vec3(hx.negate(), e.mul(2).mul(st.mul(4).add(1)), hz.negate()));
    const v = rd.negate(), nv = max(dot(n, v), 0);
    const F = pow(float(1).sub(nv), 5).mul(0.98).add(0.02);
    // Light dies with depth: thin broth shows what lies under it; its own hue tints it.
    const mx = max(max(alb.x, alb.y), max(alb.z, 1e-3));
    const dens = mix(9, 90, T);
    const sig = dens.mul(log(clamp(alb.div(mx), 0.04, 1)).negate().mul(0.8).add(0.35));
    // How far the view runs under the surface before it meets the iron or a thing.
    const vz = perspectiveDepthToViewZ(viewportDepthTexture(), cameraNear, cameraFar);
    const tu = max(vz.div(normalize(positionView).z).sub(length(positionView)), 0);
    const below = viewportSharedTexture(screenUV).rgb;
    const Tr = exp(sig.mul(tu.mul(1.6)).negate());
    // The body: lit from above and warm from its own heat.
    const body = alb.mul(U.keyCol.mul(0.4).mul(max(dot(n, U.keyDir), 0)).add(vec3(1, 0.82, 0.62).mul(U.soupK.mul(0.42))).add(vec3(0.02, 0.022, 0.03)));
    const rough = mix(0.045, 0.09, T);
    const col = body.mul(vec3(1).sub(Tr)).add(below.mul(Tr));
    // The gloss reads a touch stronger than true Fresnel, so the surface looks wet.
    return col.add(env(reflect(rd, n), rough).mul(F.add(0.065)));
  })();

  const geo = new RingGeometry(0, 1, 192, 96);
  geo.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    // Each frame: this step's fields, the level and the stir's dip.
    update(level: number, omega: number, flick: number) {
      U.level.value = level;
      U.rs.value = soupR(level);
      U.dip.value = Math.min(omega * omega / 44, 0.2);
      U.funnel.value = Math.min(omega * omega * 0.006, 0.1);
      U.fire.value.set(flick, 0.42 * flick, 0.12 * flick);
      tR.value = ripples.tex(); tD.value = dye.dye(); tA.value = dye.aux();
    },
  };
}
