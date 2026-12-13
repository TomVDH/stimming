// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A far world's star seen up close: Star Chart's Sun-like face in TSL.
// K: starchart/render.js SKY: the photosphere, the corona and the chromosphere.
// Granules, the supergranule network, swirls, filaments, plage, faculae, spots, the limb.
// Past the limb: the corona's streamers, the chromosphere and its spicules.
// Its tones are Star Chart's film curve over both channels.
// The face takes the Planck ramp; the corona the star's colour; the chromosphere H-alpha.
import { AdditiveBlending, ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, Matrix3, Matrix4, MeshBasicNodeMaterial, Quaternion, RGBAFormat, Vector3, Vector4, type Object3D } from 'three/webgpu';
import { Fn, If, Loop, abs, clamp, cross, dot, exp, float, fwidth, inverseSqrt, length, max, min, mix, normalize, pow, smoothstep, sqrt, step, texture, uniform, uniformArray, uv as uvOf, vec2, vec3, vec4 } from 'three/tsl';
import { reduced } from '../../../../shared/stim.js';
import { cells, fbm, vn } from '../../../../shared/star/noise.js';
import { H_MAX, N, rampColour, rampData } from '../../../../shared/star/planck.js';
import { MM, chromoColour, reachTan } from '../../../../shared/star/rim.js';
import { toneY } from '../../../../shared/star/tone.js';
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
    // The sine of the star's angular radius from the eye.
    sinA: uniform(0.1),
    // Screen seconds: the granules boil on these.
    time: uniform(0),
    disk: uniform(new Vector4()), disk2: uniform(new Vector4()), tex: uniform(new Vector4()),
    cells: uniform(1),
    // The tone's light at the face's mean, h = 1.
    yc: uniform(1),
    // The billboard's half-width, as a tangent: it reaches past the limb.
    tanQ: uniform(0.1),
    // The star's radius in Mm: heights over the limb take Star Chart's units.
    rmm: uniform(MM),
    coolW: uniform(1),
    // The corona's colour: the star's own light.
    cs: uniform(new Vector3(1, 1, 1)),
    // The chromosphere's colour: H-alpha's pink-red.
    ch: uniform(new Vector3(...chromoColour())),
  };
  const reg = uniformArray(Array.from({ length: NR }, () => new Vector4()), 'vec4');
  const spot = uniformArray(Array.from({ length: NR }, () => new Vector4()), 'vec4');
  const ramps = new Map<StarId, DataTexture>();
  // A first ramp until a star shows.
  const base = rampTexture(5772), ramp = texture(base);
  const { toStar, sinA, time, disk, disk2, tex } = u;

  const shade = Fn(() => {
    const P = uvOf().mul(2).sub(1).toVar(), r = length(P).toVar();
    // The ray through this pixel; the star's centre stands d radii down -z.
    const v = normalize(vec3(P.mul(u.tanQ), -1)).toVar();
    const d = float(1).div(sinA), b = v.z.negate().mul(d).toVar();
    // The ray's closest pass to the centre, in star radii; under 1 it hits.
    const c = sqrt(max(d.mul(d).sub(b.mul(b)), 0)).toVar();
    const t = b.sub(sqrt(max(float(1).sub(c.mul(c)), 0)));
    const n = normalize(v.mul(t).add(vec3(0, 0, d))).toVar();
    const mu = max(dot(n, v.negate()), 0).toVar();
    const q = toStar.mul(n).toVar();
    // A pixel's span on the sphere: detail under about two pixels fades out.
    const fw = length(fwidth(q)).toVar();
    const keep = (k: unknown) => float(1).sub(smoothstep(0.25, 0.6, fw.mul(k)));
    const edge = float(1).sub(smoothstep(float(1).sub(fwidth(c)), 1, c)).toVar();
    const tb = time.mul(0.02).toVar();
    // Over the limb: the closest point's direction in the star's frame, and its height in Mm.
    // Derivatives stay out of the branches: WGSL needs them in uniform flow.
    const pc = v.mul(b).add(vec3(0, 0, d));
    const ud = toStar.mul(pc.div(max(length(pc), 1e-6))).toVar();
    const fu = length(fwidth(ud)).toVar();
    const keepU = (k: number) => float(1).sub(smoothstep(0.25, 0.6, fu.mul(k)));
    const hm = c.sub(1).mul(u.rmm).toVar();
    const wh = fwidth(hm).toVar();
    // exp(-h / s), averaged over the pixel: a layer under a pixel keeps its light, not its peak.
    const ex = (s: unknown) => exp(hm.div(s).negate()).mul(float(s).div(float(s).add(wh)));
    // The light of each channel: the face, the corona, the chromosphere.
    const xf = float(0).toVar(), xh = float(0).toVar(), xc = float(0).toVar();

    If(c.lessThan(1), () => {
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
        const rg = reg.element(i), sp = spot.element(i), rc = rg.xyz;
        const dd = float(2).sub(dot(q, rc).mul(2)).toVar();
        h.addAssign(disk2.z.mul(exp(dd.div(-0.006))).mul(rg.w).mul(net.mul(1.2).add(0.4).add(gran.mul(0.6))));
        const sz = sp.w;
        If(sz.greaterThan(0).and(dd.lessThan(0.04)), () => {
          const dc = q.sub(rc);
          h.mulAssign(float(1).add(sz.mul(0.35).mul(float(1).sub(mu)).mul(exp(dot(dc, dc).div(-0.004)))));
          const re = sp.xyz, rf = cross(rc, re);
          for (let j = 0; j < 3; j++) {
            const at = normalize(rc.add(re.mul(ALONG[j])).add(rf.mul(ACROSS[j])));
            const off = q.sub(at), a = length(off).div(sz.mul(PART[j]));
            const rag = mix(0.5, vn(off.mul(900).add(float(i).mul(3).add(j))), kR);
            // A full-size leader: a penumbra about 30 Mm across its radius.
            const pen = float(1).sub(smoothstep(0.032, rag.mul(0.4).add(0.8).mul(0.045), a));
            const umb = float(1).sub(smoothstep(0.014, 0.02, a));
            shadeS.mulAssign(float(1).sub(pen.mul(0.62)).sub(umb.mul(0.33)));
          }
        });
      });
      xf.assign(h.mul(shadeS).mul(disk.x));
      // The chromosphere glows red at the very edge.
      xc.assign(disk2.y.mul(0.5).mul(smoothstep(0.2, 0, mu)));
    });

    If(c.greaterThanEqual(1), () => {
      // The corona: the inner glow with fine rays, and broad streamers.
      // The noise is long along each radius: streaks; it turns with the star.
      const st = fbm(ud.mul(1.1).add(vec3(0, 0, hm.mul(0.002).sub(tb.mul(0.1)).add(1.3))));
      const fine = mix(0.5, fbm(ud.mul(7.6).add(vec3(0, 0, hm.mul(0.006).sub(tb.mul(0.3)).add(4.1)))), keepU(15));
      xh.assign(disk.w.mul(ex(disk2.x).mul(fine.mul(0.8).add(0.6)).add(ex(360).mul(0.3).mul(st.mul(st).mul(1.2).add(0.4)))));
      // The chromosphere: a thin bright rim, and a ragged fringe of spicules.
      const sh = float(3).add(pow(mix(0.5, vn(ud.mul(48).add(vec3(0, 0, time.mul(0.05).add(0.5)))), keepU(48)), 2).mul(9));
      // The rim frays along the limb, so it never reads as a drawn outline.
      const fray = float(0.2).add(mix(0.5, vn(ud.mul(90).add(vec3(0, 5, time.mul(0.06)))), keepU(90)).mul(1.2));
      const spic = mix(0.5, vn(ud.mul(143).add(vec3(0, 2, time.mul(0.08)))), keepU(143));
      xc.assign(disk2.y.mul(ex(sh).mul(spic.mul(0.6).add(0.6)).add(ex(4).mul(0.3).mul(fray))));
      // The billboard's edge: the rim fades out before it.
      const out = float(1).sub(smoothstep(0.85, 1, r));
      xh.mulAssign(out); xc.mulAssign(out);
    });

    // The tone: Star Chart's film curve over both channels, then its Sun ramp's light.
    const at = (v: unknown) => clamp(v, 0, 1).mul((N - 1) / N).add(0.5 / N);
    const xcw = xc.mul(u.coolW);
    const xs = xf.add(xh).add(xcw).toVar();
    const y = ramp.sample(vec2(at(float(1).sub(exp(xs.negate()))), 0.75)).r;
    // The face's colour: the Planck ramp at the face's own light.
    const yf = ramp.sample(vec2(at(float(1).sub(exp(xf.negate()))), 0.75)).r;
    const cf = ramp.sample(vec2(at(yf.div(u.yc).div(H_MAX)), 0.25)).rgb;
    // Each channel's colour, weighed by its light.
    const col = cf.mul(xf).add(u.cs.mul(xh)).add(u.ch.mul(xcw)).div(max(xs, 1e-6));
    // The face's edge is smoothed; over the limb the rim takes the whole pixel.
    return vec4(col.mul(y).mul(max(edge, step(1, c))), 1);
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
    u.rmm.value = star.rSun * MM;
    u.coolW.value = row.coolW;
    u.cs.value.set(...rampColour(1, star.tK));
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
  // Returns the billboard's half-width as a tangent.
  function update(star: Star, au: number, frame: Quaternion, world: Object3D, sunDir: Vector3) {
    if (shown !== star.id) show(star);
    const now = performance.now() / 1000;
    if (!reduced()) u.time.value += Math.min(0.1, Math.max(0, now - last));
    last = now;
    const a = starAngle(star, au);
    u.sinA.value = Math.sin(a);
    u.tanQ.value = reachTan(u.sinA.value, star.rSun);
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
    return u.tanQ.value;
  }

  return { material, update, u, dispose() { material.dispose(); for (const t of ramps.values()) t.dispose(); base.dispose(); } };
}

export type StarFace = ReturnType<typeof makeStarFace>;
