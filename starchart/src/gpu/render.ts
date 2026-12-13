// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Star Chart on WebGPURenderer: the Sun's disk pass and the grade, in TSL.
// It runs on WebGPU, or on WebGL2 through the same TSL.
// K: ../render.ts SKY (the Sun's path) and FINAL grade(), line for line.
// Open it with ?tsl; ?gl or ?gpu picks the backend.
import type { Renderer, RenderFrame } from '../render.ts';
import { LUTS, LUT_W, lutPixels } from '../render.ts';
import { MAX_STRANDS, NR, R, STRIDE } from '../sun.ts';
import { startRenderer, type Backend } from '../../../shared/backend.js';
import { cells, fbm, vn } from '../../../shared/star/noise.js';

// The spots' three parts: the leader whole, the follower broken.
const PART = [1, 0.7, 0.45], ALONG = [0.045, -0.05, -0.075], ACROSS = [0, 0, 0.018];

export async function makeGpuRender(canvas: HTMLCanvasElement): Promise<Renderer & { backend: Backend }> {
  const THREE = await import('three/webgpu');
  const { Fn, If, Loop, abs, cross, dot, exp, float, inverseSqrt, length, max, min, mix, normalize, pow, screenUV, smoothstep, sqrt, texture, uniform, uniformArray, vec2, vec3, vec4 } = await import('three/tsl');
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, { canvas, antialias: false, alpha: false });
  // The LUT bytes are display values: no conversion on the way out.
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);

  const lut = new THREE.DataTexture(lutPixels(), LUT_W, LUTS.length, THREE.RGBAFormat, THREE.UnsignedByteType);
  lut.minFilter = lut.magFilter = THREE.LinearFilter;
  lut.wrapS = lut.wrapT = THREE.ClampToEdgeWrapping;
  lut.generateMipmaps = false;
  lut.needsUpdate = true;

  const uView = uniform(new THREE.Vector4()), uToSun = uniform(new THREE.Matrix3()), uTime = uniform(0);
  const uDisk = uniform(new THREE.Vector4()), uDisk2 = uniform(new THREE.Vector4()), uTex = uniform(new THREE.Vector4());
  const uFar = uniform(0), uFull = uniform(0), uExpo = uniform(1), uRow = uniform(0), uFx3 = uniform(new THREE.Vector4());
  const uReg = uniformArray(Array.from({ length: NR }, () => new THREE.Vector4()), 'vec4');
  const uSpot = uniformArray(Array.from({ length: NR }, () => new THREE.Vector4()), 'vec4');

  // The disk pass: the Sun's hot light and its cool light.
  const sky = Fn(() => {
    // GL's quad UV starts at the bottom left.
    const P = uView.xy.add(vec2(screenUV.x, screenUV.y.oneMinus()).mul(2).sub(1).mul(uView.zw)).toVar();
    const r = length(P).toVar();
    const hot = float(0).toVar(), cool = float(0).toVar(), shade = float(1).toVar();
    const tb = uTime.mul(0.02).toVar();
    If(r.lessThan(R), () => {
      const mu = sqrt(max(float(1).sub(r.mul(r).div(R * R)), 0)).toVar();
      const n = vec3(P.div(R), mu).toVar();
      const q = uToSun.mul(n).toVar();
      // Granules boil: bright cells, dark lanes.
      const g0 = q.mul(uTex.x).add(vec3(0, 0, tb.mul(7.5))).toVar();
      const g7 = g0.mul(0.7);
      const gq = g0.add(vec3(vn(g7), vn(g7.add(3.1)), vn(g7.add(6.3))).mul(0.45)).toVar();
      const gran = smoothstep(-0.05, 0.9, cells(gq)).mul(vn(gq.mul(2.3)).mul(0.3).add(0.7)).toVar();
      // Swirls: noise bent by noise. The bake's still fields run live here.
      const wq = q.mul(uTex.y.mul(1.6)).toVar();
      const sb = vec4(fbm(wq.add(5.1)), fbm(wq.add(9.3)), fbm(q.mul(5).add(3.1)), fbm(q.mul(3).add(8))).toVar();
      const warp = vec3(fbm(wq.add(tb.mul(0.8))), sb.x, sb.y);
      const turb = fbm(q.mul(uTex.y).add(warp.mul(1.7)).add(vec3(0, 0, tb.mul(1.2))));
      // The supergranule network, warped so it never reads as tiles.
      const q9 = q.mul(9);
      const w = q.mul(22).add(vec3(vn(q9), vn(q9.add(5.2)), vn(q9.add(9.7))).mul(0.8));
      const net = float(1).sub(smoothstep(0, 0.25, cells(w.add(tb.mul(0.5))))).toVar();
      const mot = fbm(q.mul(14).add(vec3(0, tb, 0)));
      // Filaments: dark lanes of cool plasma.
      const fil = float(1).sub(smoothstep(0, 0.035, abs(sb.z.sub(0.5)))).mul(smoothstep(0.45, 0.65, sb.w));
      const tex = float(1).add(uDisk.y.mul(gran.sub(0.6).mul(0.35).add(turb.sub(0.5).mul(1.6)).add(mot.sub(0.5).mul(0.5)).add(net.mul(uTex.z))))
        .sub(fil.mul(0.55).mul(min(uDisk2.y, 1))).toVar();
      // From far away the detail melts into one glow.
      tex.assign(mix(tex, 1, uFar.mul(0.85)));
      const dark = pow(max(mu, 0.02), uTex.w);
      const bright = float(1).add(inverseSqrt(max(mu, 0.04)).sub(1).mul(0.6));
      hot.assign(uDisk.x.mul(max(tex, 0.08)).mul(mix(dark, bright, uDisk.z)));
      // Moss: bright plage under each region.
      Loop(NR, ({ i }) => {
        const rg = uReg.element(i);
        const dd = float(2).sub(dot(n, rg.xyz).mul(2));
        hot.addAssign(uDisk2.z.mul(uDisk.x).mul(exp(dd.div(-0.006)).mul(rg.w)).mul(net.mul(1.2).add(0.4).add(gran.mul(0.6))));
      });
      // Sunspots: a bipole along each region's axis, with faculae round it.
      Loop(NR, ({ i }) => {
        const sp = uSpot.element(i), sz = sp.w;
        If(sz.greaterThan(0), () => {
          const rc = uReg.element(i).xyz, re = sp.xyz, rf = cross(rc, re), dc = n.sub(rc);
          hot.mulAssign(float(1).add(sz.mul(0.35).mul(float(1).sub(mu)).mul(exp(dot(dc, dc).div(-0.004)))));
          for (let j = 0; j < 3; j++) {
            const at = normalize(rc.add(re.mul(ALONG[j])).add(rf.mul(ACROSS[j])));
            const a = length(n.sub(at)).div(sz.mul(PART[j]));
            const rag = vn(n.sub(at).mul(900).add(float(i).mul(3).add(j)));
            const pen = float(1).sub(smoothstep(0.032, rag.mul(0.4).add(0.8).mul(0.045), a));
            const umb = float(1).sub(smoothstep(0.014, 0.02, a));
            shade.mulAssign(float(1).sub(pen.mul(0.62)).sub(umb.mul(0.33)));
          }
        });
      });
      // The chromosphere glows red at the very edge.
      cool.addAssign(uDisk2.y.mul(0.5).mul(float(1).sub(smoothstep(0, 0.2, mu))));
    }).Else(() => {
      const h = r.sub(R).toVar();
      // The sky's direction in the star's frame: it turns with the star.
      const u = normalize(uToSun.mul(vec3(P, 0))).toVar();
      const st = fbm(u.mul(1.1).add(vec3(0, 0, h.mul(0.002).sub(tb.mul(0.1)).add(1.3))));
      const fine = fbm(u.mul(7.6).add(vec3(0, 0, h.mul(0.006).sub(tb.mul(0.3)).add(4.1))));
      hot.assign(uDisk.w.mul(exp(h.div(uDisk2.x).negate()).mul(fine.mul(0.8).add(0.6)).add(exp(h.div(-360)).mul(0.3).mul(st.mul(st).mul(1.2).add(0.4)))));
      // The chromosphere: a thin rim, and a fringe of spicules.
      const sh = float(3).add(pow(vn(u.mul(48).add(vec3(0, 0, uTime.mul(0.05).add(0.5)))), 2).mul(9));
      const fray = float(0.2).add(vn(u.mul(90).add(vec3(0, 5, uTime.mul(0.06)))).mul(1.2));
      const spic = vn(u.mul(143).add(vec3(0, 2, uTime.mul(0.08))));
      cool.addAssign(uDisk2.y.mul(exp(h.div(sh).negate()).mul(spic.mul(0.6).add(0.6)).add(exp(h.div(-4)).mul(0.3).mul(fray))));
    });
    return vec2(max(hot.mul(shade), 0), max(cool, 0));
  });

  // The grade: Star Chart's film curve, then the star's two ramps.
  const grade = Fn(([s]) => {
    const I = s.x.add(s.y).toVar();
    const x = I.mul(uExpo).mul(uFx3.y).mul(float(1).sub(uFull.mul(0.5))).mul(uFx3.w);
    const t = float(1).sub(exp(x.negate()));
    const a = texture(lut, vec2(t, uRow.mul(2).add(0.5).div(LUTS.length))).rgb;
    const b = texture(lut, vec2(t, uRow.mul(2).add(1.5).div(LUTS.length))).rgb;
    return mix(a, b, s.y.div(max(I, 1e-5)));
  });

  const material = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  material.colorNode = vec4(grade(sky()), 1);
  const quad = new THREE.QuadMesh(material);
  const data = new Float32Array(MAX_STRANDS * STRIDE);

  function resize(w: number, h: number) {
    renderer.setSize(w, h, false);
  }

  function frame(v: RenderFrame) {
    const B = v.band;
    uView.value.fromArray(v.view);
    uToSun.value.fromArray(v.toSun);
    uTime.value = v.time % 9600;
    uDisk.value.fromArray(B.disk);
    uDisk2.value.fromArray(B.disk2);
    uTex.value.fromArray(B.tex);
    uFar.value = v.far;
    uFull.value = v.full;
    uExpo.value = B.expo;
    uRow.value = B.row;
    uFx3.value.fromArray(v.fx3);
    for (let k = 0; k < NR; k++) {
      uReg.array[k].fromArray(v.regs, k * 4);
      uSpot.array[k].fromArray(v.spots, k * 4);
    }
    quad.render(renderer);
    return true;
  }

  return { resize, frame, data, warm: () => Promise.resolve(), ready: () => true, backend } as Renderer & { backend: Backend };
}
