// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A far world's star seen up close: Star Chart's Sun-like face in TSL.
// K: starchart/render.js SKY, the photosphere path only.
// Granules, the supergranule network, swirls, filaments, plage, faculae, spots, the limb.
// Its colour is the Planck ramp; its tones are Star Chart's film curve.
import { AdditiveBlending, ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, Matrix3, Matrix4, MeshBasicNodeMaterial, Quaternion, RGBAFormat, Vector3, Vector4, type Object3D } from 'three/webgpu';
import { Fn, If, Loop, abs, clamp, cross, dot, exp, float, fwidth, inverseSqrt, length, max, min, mix, normalize, pow, smoothstep, sqrt, texture, uniform, uniformArray, uv as uvOf, vec2, vec3, vec4 } from 'three/tsl';
import { reduced } from '../../../../shared/stim.js';
import { cells, fbm, vn } from './noise.ts';
import { H_MAX, N, rampData } from './planck.ts';
import { toneY } from './tone.ts';
import { NR, ROWS, regionsOf } from './rows.ts';
import { starAngle, type Star, type StarId } from '../stars.ts';
import { FAR } from '../far.ts';
import { WORLDS } from '../bodies.ts';

// The spots' three parts: the leader whole, the follower broken.
const PART = [1, 0.7, 0.45], ALONG = [0.045, -0.05, -0.075], ACROSS = [0, 0, 0.018];

function rampTexture(tK: number) {
  const data = rampData(tK), u = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) u[i] = DataUtils.toHalfFloat(data[i]);
  const t = new DataTexture(u, N, 2, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// The orbit's period of the far world that circles this star, in days.
const orbitDays = (id: StarId) => {
  const w = (Object.keys(FAR) as (keyof typeof FAR)[]).find(k => FAR[k].star === id);
  return w ? WORLDS[w].dayH / 24 : 1;
};

export function makeStarFace() {
  const u = {
    // The disc's frame to the star's own frame, where y is the spin axis.
    toStar: uniform(new Matrix3()),
    // The star's angular radius from the eye: its sine and tangent.
    sinA: uniform(0.1), tanA: uniform(0.1),
    // Screen seconds: the granules boil on these.
    time: uniform(0),
    disk: uniform(new Vector4()), disk2: uniform(new Vector4()), tex: uniform(new Vector4()),
    cells: uniform(1),
    // The tone's light at the face's mean, h = 1.
    yc: uniform(1),
  };
  const reg = uniformArray(Array.from({ length: NR }, () => new Vector4()), 'vec4');
  const spot = uniformArray(Array.from({ length: NR }, () => new Vector4()), 'vec4');
  const ramps = new Map<StarId, DataTexture>();
  // A first ramp until a star shows.
  const base = rampTexture(5772), ramp = texture(base);
  const { toStar, sinA, tanA, time, disk, disk2, tex } = u;

  const shade = Fn(() => {
    const P = uvOf().mul(2).sub(1).toVar(), r = length(P).toVar();
    // The ray through this pixel; the star's centre stands d radii down -z.
    const v = normalize(vec3(P.mul(tanA), -1)).toVar();
    const d = float(1).div(sinA), b = v.z.negate().mul(d);
    const t = b.sub(sqrt(max(b.mul(b).sub(d.mul(d)).add(1), 0)));
    const n = normalize(v.mul(t).add(vec3(0, 0, d))).toVar();
    const mu = max(dot(n, v.negate()), 0).toVar();
    const q = toStar.mul(n).toVar();
    // A pixel's span on the sphere: detail under about two pixels fades out.
    const fw = length(fwidth(q)).toVar();
    const keep = (k: unknown) => float(1).sub(smoothstep(0.25, 0.6, fw.mul(k)));
    const edge = float(1).sub(smoothstep(float(1).sub(fwidth(r)), 1, r));
    const tb = time.mul(0.02).toVar();

    // Granules boil: bright cells, dark lanes; each cell lives about 7 s.
    // Noise bends the cells and blurs the lanes, so they never read as hexagons.
    const kG = keep(tex.x).mul(u.cells).toVar(), gran = float(0.6).toVar();
    If(kG.greaterThan(0.001), () => {
      const g0 = q.mul(tex.x).add(vec3(0, 0, tb.mul(7.5))).toVar();
      const g7 = g0.mul(0.7);
      const gq = g0.add(vec3(vn(g7), vn(g7.add(3.1)), vn(g7.add(6.3))).mul(0.45)).toVar();
      const g = smoothstep(-0.05, 0.9, cells(gq)).mul(vn(gq.mul(2.3)).mul(0.3).add(0.7));
      gran.assign(mix(0.6, g, kG));
    });
    // Swirls of plasma: noise bent by noise; they writhe over about a minute.
    const wq = q.mul(tex.y.mul(1.6)).toVar();
    const sb = vec4(fbm(wq.add(5.1)), fbm(wq.add(9.3)), fbm(q.mul(5).add(3.1)), fbm(q.mul(3).add(8))).toVar();
    const warp = vec3(fbm(wq.add(tb.mul(0.8))), sb.x, sb.y);
    const turb = mix(0.5, fbm(q.mul(tex.y).add(warp.mul(1.7)).add(vec3(0, 0, tb.mul(1.2)))), keep(tex.y.mul(3)));
    // The supergranule network, warped so it never reads as tiles.
    const kN = keep(44).mul(u.cells).toVar(), net = float(0).toVar();
    If(kN.greaterThan(0.001), () => {
      const q9 = q.mul(9);
      const w = q.mul(22).add(vec3(vn(q9), vn(q9.add(5.2)), vn(q9.add(9.7))).mul(0.8));
      net.assign(float(1).sub(smoothstep(0, 0.25, cells(w.add(tb.mul(0.5))))).mul(kN));
    });
    const mot = mix(0.5, fbm(q.mul(14).add(vec3(0, tb, 0))), keep(42));
    // Filaments: dark sinuous lanes of cool plasma seen from above.
    const fil = float(1).sub(smoothstep(0, 0.035, abs(sb.z.sub(0.5)))).mul(smoothstep(0.45, 0.65, sb.w)).mul(keep(40));
    const tx = float(1).add(disk.y.mul(gran.sub(0.6).mul(0.35).add(turb.sub(0.5).mul(1.6)).add(mot.sub(0.5).mul(0.5)).add(net.mul(tex.z))))
      .sub(fil.mul(0.55).mul(min(disk2.y, 1)));
    // The photosphere darkens to the limb; the corona brightens.
    const dark = pow(max(mu, 0.02), tex.w);
    const bright = float(1).add(inverseSqrt(max(mu, 0.04)).sub(1).mul(0.6));
    // h: the light over the face's mean.
    const h = max(tx, 0.08).mul(mix(dark, bright, disk.z)).toVar();

    // Moss: bright plage under each region; the spots darken it after.
    // Faculae: bright plage round a spot group, strongest toward the limb.
    // Sunspots: a bipole along each region's axis.
    const shadeS = float(1).toVar();
    const kR = keep(900).toVar();
    Loop(NR, ({ i }) => {
      const rg = reg.element(i), sp = spot.element(i), c = rg.xyz;
      const dd = float(2).sub(dot(q, c).mul(2)).toVar();
      h.addAssign(disk2.z.mul(exp(dd.div(-0.006))).mul(rg.w).mul(net.mul(1.2).add(0.4).add(gran.mul(0.6))));
      const sz = sp.w;
      If(sz.greaterThan(0).and(dd.lessThan(0.04)), () => {
        const dc = q.sub(c);
        h.mulAssign(float(1).add(sz.mul(0.35).mul(float(1).sub(mu)).mul(exp(dot(dc, dc).div(-0.004)))));
        const re = sp.xyz, rf = cross(c, re);
        for (let j = 0; j < 3; j++) {
          const at = normalize(c.add(re.mul(ALONG[j])).add(rf.mul(ACROSS[j])));
          const off = q.sub(at), a = length(off).div(sz.mul(PART[j]));
          const rag = mix(0.5, vn(off.mul(900).add(float(i).mul(3).add(j))), kR);
          // A full-size leader: a penumbra about 30 Mm across its radius.
          const pen = float(1).sub(smoothstep(0.032, rag.mul(0.4).add(0.8).mul(0.045), a));
          const umb = float(1).sub(smoothstep(0.014, 0.02, a));
          shadeS.mulAssign(float(1).sub(pen.mul(0.62)).sub(umb.mul(0.33)));
        }
      });
    });
    h.mulAssign(shadeS);

    // The tone: Star Chart's film curve, then its Sun ramp's light.
    const at = (v: unknown) => clamp(v, 0, 1).mul((N - 1) / N).add(0.5 / N);
    const y = ramp.sample(vec2(at(float(1).sub(exp(h.mul(disk.x).negate()))), 0.75)).r;
    // The colour: the Planck ramp at the light the eye sees.
    const col = ramp.sample(vec2(at(y.div(u.yc).div(H_MAX)), 0.25)).rgb;
    return vec4(col.mul(y).mul(edge), 1);
  });
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
  material.colorNode = shade();

  const B = new Matrix4(), R = new Matrix4(), M = new Matrix4(), turn = new Quaternion(), tq = new Quaternion();
  const pole = new Vector3(), ax = new Vector3(), x0 = new Vector3(), z0 = new Vector3();
  let shown: StarId | null = null, last = 0;

  function show(star: Star) {
    shown = star.id;
    const row = ROWS[star.id];
    u.disk.value.set(...row.disk); u.disk2.value.set(...row.disk2); u.tex.value.set(...row.tex);
    u.cells.value = row.cells;
    u.yc.value = toneY(1 - Math.exp(-row.disk[0]));
    const rs = regionsOf(star.id, row);
    for (let k = 0; k < NR; k++) {
      const g = rs[k];
      reg.array[k].set(g ? g.c[0] : 0, g ? g.c[1] : 1, g ? g.c[2] : 0, g ? g.moss : 0);
      spot.array[k].set(g ? g.e[0] : 1, g ? g.e[1] : 0, g ? g.e[2] : 0, g ? g.spot : 0);
    }
    if (!ramps.has(star.id)) ramps.set(star.id, rampTexture(star.tK));
    ramp.value = ramps.get(star.id);
  }

  // star: the star; au: the eye's distance from it; frame: the disc's turn.
  // world: the far world's spin object; its turn counts the orbits.
  function update(star: Star, au: number, frame: Quaternion, world: Object3D, sunDir: Vector3) {
    if (shown !== star.id) show(star);
    const now = performance.now() / 1000;
    if (!reduced()) u.time.value += Math.min(0.1, Math.max(0, now - last));
    last = now;
    const a = starAngle(star, au);
    u.sinA.value = Math.sin(a); u.tanA.value = Math.tan(a);
    // The star turns once per its day while the world turns once per orbit.
    const row = ROWS[star.id], s = world.rotation.y * orbitDays(star.id) / row.day;
    pole.set(0, 1, 0).transformDirection(world.matrixWorld);
    ax.copy(pole).applyQuaternion(tq.setFromAxisAngle(sunDir, row.tilt * Math.PI / 180));
    x0.crossVectors(ax, sunDir).normalize();
    z0.crossVectors(x0, ax);
    B.makeBasis(x0, ax, z0).premultiply(M.makeRotationFromQuaternion(turn.setFromAxisAngle(ax, s)));
    // Disc to scene, then scene to the star's frame.
    R.makeRotationFromQuaternion(frame).premultiply(B.transpose());
    u.toStar.value.setFromMatrix4(R);
  }

  return { material, update, u, dispose() { material.dispose(); for (const t of ramps.values()) t.dispose(); base.dispose(); } };
}

export type StarFace = ReturnType<typeof makeStarFace>;
