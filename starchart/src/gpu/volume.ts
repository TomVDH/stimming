// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The volume in TSL: the haze and the corona, marched live at half size.
// It blurs, then blends with its history, so the dither averages out.
// K: ../render.ts VOLFN and VOL (the live path), BLUR and ACC.
// To do: the bake, a binary's gas, a pulsar's beams and the dust puffs.
import { R } from '../sun.ts';
import { noiseVolume, NOISE_N } from '../render.ts';

export function makeVolume(THREE, TSL, renderer) {
  const { Break, Fn, If, Loop, abs, atan, clamp, cos, dot, exp, float, floor, fract, int, length, log, max, mix, normalize, pow, screenCoordinate, screenUV, select, sin, smoothstep, sqrt, texture, texture3D, uniform, vec2, vec3, vec4 } = TSL;

  const noise = new THREE.Data3DTexture(noiseVolume(NOISE_N), NOISE_N, NOISE_N, NOISE_N);
  noise.format = THREE.RedFormat;
  noise.type = THREE.UnsignedByteType;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;

  const uView = uniform(new THREE.Vector4()), uToSun = uniform(new THREE.Matrix3()), uTime = uniform(0);
  const uDens = uniform(0), uDust = uniform(0), uLight = uniform(0), uCorona = uniform(0), uBend = uniform(1), uPearl = uniform(0);
  // The march's steps: an int uniform, so D3D never unrolls the loop.
  const uN = uniform(32, 'int');

  const SIG = 0.0022, TAU = 6.2831853;
  const ABSORB = 2.0, AMBIENT = 0.12, POWDER = 0.59, MULTI = 1.0, G_HG = 0.55;
  const nz = (p) => texture3D(noise, p).r;
  const fbm3 = (p) => nz(p).mul(0.5).add(nz(p.mul(2.03).add(0.31)).mul(0.25)).add(nz(p.mul(4.01).add(0.67)).mul(0.125)).add(nz(p.mul(8.03).add(0.13)).mul(0.0625));
  // The haze's noise at q in the star's frame: the full sum, or the lite one for shadows.
  const hazeN = (q, drift, lite: boolean) => {
    const n = q.div(5800).add(drift).toVar();
    const w = vec3(nz(n.mul(0.6)), nz(n.mul(0.6).add(0.37)), nz(n.mul(0.6).add(0.71))).sub(0.5);
    return lite ? nz(n.add(w.mul(0.6))).mul(0.7).add(nz(n.mul(2.03).add(w).add(0.31)).mul(0.3)) : fbm3(n.add(w.mul(0.6)));
  };
  // The haze's shape: a shell, and the star's dust clouds.
  const hazeF = (f, r) => {
    const shell = exp(r.sub(R).negate().div(uDust.mul(160).add(320)));
    const cl = smoothstep(float(0.48).sub(uDust.mul(0.04)), 0.76, f);
    return shell.mul(cl.mul(2.4).add(0.08)).add(uDust.mul(0.15).mul(cl).mul(smoothstep(3.5 * R, R, r)));
  };
  const hazeQ = (q, drift, lite: boolean) => {
    const r = length(q);
    return select(r.lessThan(R), float(0), hazeF(hazeN(q, drift, lite), r));
  };
  // The corona: streamers on a warped sheet round the magnetic equator, plumes at the poles.
  const coronaQ = (q) => {
    const r = length(q).toVar();
    const u0 = q.div(r);
    const tw = uBend.mul(0.5).mul(log(r.div(R)));
    const cs = cos(tw), sn = sin(tw);
    const u = vec3(cs.mul(u0.x).add(sn.mul(u0.z)), u0.y, sn.negate().mul(u0.x).add(cs.mul(u0.z))).toVar();
    const phi = atan(u.x, u.z);
    const sheetLat = sin(phi.mul(2).add(0.7)).mul(0.3).add(sin(phi.mul(3).sub(1.3).add(uTime.mul(0.003))).mul(0.12));
    const w = pow(float(R).div(r), 0.6).mul(0.36);
    const dl = u.y.sub(sheetLat).div(w);
    const sheet = exp(dl.mul(dl).negate());
    // Fine rays: noise on the direction alone, so it holds along each radius.
    const ry = fbm3(u.mul(0.45).add(0.5));
    const rays = ry.mul(ry).mul(ry).mul(2.6).add(0.15);
    // Sampled round a circle, so the lumps wrap with no seam.
    const lumps = nz(vec3(cos(phi).mul(0.12), sin(phi).mul(0.12), 0.7)).mul(1.1).add(0.45);
    const polar = smoothstep(0.72, 0.95, abs(u.y)).mul(rays);
    const c = pow(float(R).div(r), 2.2).mul(sheet.mul(lumps).mul(rays.mul(0.7).add(0.5)).add(rays.mul(0.1)).add(polar.mul(0.3)));
    return select(r.lessThan(R), float(0), c);
  };
  // K3 lighting, after Fire's smoke shading.
  const hg = (c, g: number) => float(1 - g * g).div(pow(max(float(1 + g * g).sub(c.mul(2 * g)), 1e-4), 1.5)).mul(0.079577);
  const k3 = (tau, pw) => {
    const beer = exp(tau.negate());
    const base = mix(beer, beer.add(exp(tau.mul(-0.25)).mul(0.5)), MULTI);
    const powder = float(1).sub(exp(tau.mul(-2)));
    return clamp(mix(base, base.mul(powder), pw.mul(POWDER)).add(AMBIENT), 0, 1);
  };
  // Less haze straight in front of the disk, so the star's face stays clear.
  const face = (p) => float(1).sub(smoothstep(0.2 * R, 1.2 * R, p.z).mul(smoothstep(1.1 * R, 0.6 * R, length(p.xy))).mul(0.5));
  const drift = vec3(uTime.mul(0.00012), 0, uTime.mul(0.00006));
  const dens = (p, lite: boolean) => uDens.mul(face(p)).mul(hazeQ(uToSun.mul(p), drift, lite));
  // The self-shadow toward the star: three lite taps, then the K3 shading.
  const lightT = (p) => {
    const k = normalize(p).negate();
    const sum = dens(p.add(k.mul(40)), true).mul(40).add(dens(p.add(k.mul(110)), true).mul(70)).add(dens(p.add(k.mul(260)), true).mul(150));
    return k3(sum.mul(SIG * ABSORB * 0.5), smoothstep(R + 40, R + 300, length(p)));
  };

  const march = Fn(() => {
    const P = uView.xy.add(vec2(screenUV.x, screenUV.y.oneMinus()).mul(2).sub(1).mul(uView.zw)).toVar();
    const r = length(P).toVar();
    const reach = select(uCorona.greaterThan(0), float(3.4 * R), float(2.2 * R)).toVar();
    const out = vec4(0, 0, 0, 1).toVar();
    If(r.lessThanEqual(reach), () => {
      const z1 = select(r.lessThan(R), sqrt(max(float(R * R).sub(r.mul(r)), 0)), reach.negate());
      const dt = reach.sub(z1).div(float(uN)).toVar();
      // Interleaved gradient noise, stepped each frame so no pattern holds still.
      const j = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189).add(floor(uTime.mul(30)).mul(0.618034))).toVar();
      const T = float(1).toVar(), acc = float(0).toVar(), accL = float(0).toVar();
      Loop({ start: int(0), end: uN, type: 'int', condition: '<' }, ({ i }) => {
        const p = vec3(P, reach.sub(dt.mul(float(i).add(j)))).toVar();
        const cz = normalize(p).z.toVar();
        If(uCorona.greaterThan(0), () => {
          // Thomson scattering: brightest seen side on.
          const cor = T.mul(coronaQ(uToSun.mul(p))).mul(cz.mul(cz).add(1).mul(0.75)).mul(dt).mul(0.0009).mul(uCorona);
          acc.addAssign(cor.mul(float(1).sub(uPearl)));
          accL.addAssign(cor.mul(uPearl));
        });
        const d = dens(p, false).toVar();
        If(d.greaterThanEqual(0.002), () => {
          const rr = length(p);
          // The light falls with the square of the distance from the star.
          const Ls = uLight.mul(R * R).div(rr.mul(rr));
          const ph = hg(cz, G_HG).mul(12.56637);
          const al = float(1).sub(exp(d.mul(SIG).mul(dt).negate()));
          const hz = T.mul(al).mul(0.6).mul(Ls).mul(lightT(p)).mul(ph);
          acc.addAssign(hz.mul(float(1).sub(uPearl)));
          accL.addAssign(hz.mul(uPearl));
          T.mulAssign(float(1).sub(al));
        });
        If(T.lessThan(0.02), () => { Break(); });
      });
      out.assign(vec4(acc, 0, accL, T));
    });
    return out;
  });

  const rt = () => new THREE.RenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const volA = rt(), volB = rt();
  let volH = rt(), volO = rt();
  const quadOf = (node) => {
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    m.colorNode = node;
    return new THREE.QuadMesh(m);
  };
  const marchQ = quadOf(march());
  // The blur: five taps along one axis.
  const blurQ = (src, sx: number, sy: number) => {
    const t = texture(src.texture);
    const uStep = uniform(new THREE.Vector2());
    const q = quadOf(Fn(() => {
      const s = uStep.mul(vec2(sx, sy));
      return t.sample(screenUV).mul(0.4).add(t.sample(screenUV.add(s)).add(t.sample(screenUV.sub(s))).mul(0.2)).add(t.sample(screenUV.add(s.mul(2))).add(t.sample(screenUV.sub(s.mul(2)))).mul(0.1));
    })());
    return { q, uStep };
  };
  const blurH = blurQ(volA, 1, 0), blurV = blurQ(volB, 0, 1);
  // The history blend: high while the view rests, low while it moves.
  const tCur = texture(volA.texture), tHist = texture(volH.texture), uW = uniform(0);
  const accQ = quadOf(Fn(() => mix(tCur.sample(screenUV), tHist.sample(screenUV), uW))());
  let histOk = false;
  // The volume the final pass reads.
  const tOut = texture(volH.texture);

  function resize(w: number, h: number) {
    // The volume marches at half size; the blur hides the dither.
    const vw = Math.max(2, w >> 1), vh = Math.max(2, h >> 1);
    for (const t of [volA, volB, volH, volO]) t.setSize(vw, vh);
    blurH.uStep.value.set(1 / vw, 1 / vh);
    blurV.uStep.value.set(1 / vw, 1 / vh);
    histOk = false;
  }

  // Returns true when the volume holds light this frame.
  function draw(v): boolean {
    const on = v.volDens > 0 || v.corona > 0;
    if (!on) { histOk = false; return false; }
    uView.value.fromArray(v.view);
    uToSun.value.fromArray(v.toSun);
    uTime.value = v.time % 9600;
    uDens.value = v.volDens;
    uDust.value = v.band.dust;
    uLight.value = v.volLight;
    uCorona.value = v.corona;
    uBend.value = v.bend;
    uPearl.value = v.band.pearl ?? 0;
    uN.value = Math.max(1, Math.round(32 * (v.march ?? 1)));
    renderer.setRenderTarget(volA);
    marchQ.render(renderer);
    renderer.setRenderTarget(volB);
    blurH.q.render(renderer);
    renderer.setRenderTarget(volA);
    blurV.q.render(renderer);
    // This frame mixes with the history; the result is the next history.
    tHist.value = volH.texture;
    uW.value = histOk ? v.volHold ?? 0 : 0;
    renderer.setRenderTarget(volO);
    accQ.render(renderer);
    [volH, volO] = [volO, volH];
    tOut.value = volH.texture;
    histOk = true;
    return true;
  }

  return { resize, draw, tOut };
}
