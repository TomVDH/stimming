// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A black hole's debris: tidal-disruption streaks and the infall swirl.
// Instanced quads along each particle's motion, added into hdr before bloom.
// K: ../render.ts TDE_VS and TDE_FS.
import { R, BCRIT } from '../sun.ts';
import { TDE_STRIDE, MAX_TDE } from '../tde.ts';
import { MAX_INFALL } from '../infall.ts';
import { SWIRL_COPIES } from '../render.ts';

export function makeTde(THREE, TSL) {
  const { Fn, abs, attribute, clamp, cos, exp, float, fract, instanceIndex, length, max, pow, select, sin, smoothstep, sqrt, step, uniform, varyingProperty, vec2, vec3, vec4 } = TSL;
  const uRot = uniform(new THREE.Matrix3()), uView = uniform(new THREE.Vector4()), uHole = uniform(new THREE.Vector4());
  const uRes = uniform(new THREE.Vector2(1, 1)), uGain = uniform(1);
  const vUv = varyingProperty('vec2', 'vUv'), vCol = varyingProperty('vec2', 'vCol'), vTrail = varyingProperty('vec2', 'vTrail');

  // fine: the swirl's dot radius in device pixels; 0 draws the streaks.
  const make = (cap: number, div: number, fine: boolean, uFine) => {
    const geo = new THREE.InstancedBufferGeometry();
    const corners = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
    geo.setAttribute('aV', new THREE.Float32BufferAttribute(corners, 2));
    // Three wants a position: the quad draws from aV alone.
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(18), 3));
    const data = new Float32Array(cap * TDE_STRIDE);
    // div repeats each particle as div instances.
    const buf = new THREE.InstancedInterleavedBuffer(data, TDE_STRIDE, div);
    buf.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aA', new THREE.InterleavedBufferAttribute(buf, 4, 0));
    geo.setAttribute('aB', new THREE.InterleavedBufferAttribute(buf, 4, 4));
    geo.instanceCount = 0;
    const aA = attribute('aA', 'vec4'), aB = attribute('aB', 'vec4'), aV = attribute('aV', 'vec2');

    const vert = Fn(() => {
      const lx = aV.x, ly = aV.y;
      const c = cos(uHole.y), s = sin(uHole.y);
      const ap = aA.xyz.toVar(), av = aB.xyz.toVar();
      if (fine) {
        // Each swirl copy sits at its own azimuth on the same orbit.
        const k = float(instanceIndex.mod(SWIRL_COPIES));
        const hq = fract(vec3(k.mul(0.6180339), k.mul(0.4142136), k.mul(0.7320508)).add(aA.w.mul(7.13))).toVar();
        const a = k.mul(6.2831853 / SWIRL_COPIES).add(hq.x.mul(0.9));
        const ca = cos(a), sa = sin(a), rj = hq.y.sub(0.5).mul(0.12).add(1);
        ap.assign(vec3(ca.mul(ap.x).sub(sa.mul(ap.z)).mul(rj), ap.y.add(hq.z.sub(0.5).mul(0.25)), sa.mul(ap.x).add(ca.mul(ap.z)).mul(rj)));
        av.assign(vec3(ca.mul(av.x).sub(sa.mul(av.z)), av.y, sa.mul(av.x).add(ca.mul(av.z))));
      }
      // Hole frame to view space, as the hole's trace does.
      const pv = uRot.mul(vec3(ap.x, c.mul(ap.y).sub(s.mul(ap.z)), s.mul(ap.y).add(c.mul(ap.z)))).toVar();
      const vv = uRot.mul(vec3(av.x, c.mul(av.y).sub(s.mul(av.z)), s.mul(av.y).add(c.mul(av.z)))).toVar();
      // Lensing bends the far side of the stream over and under the shadow.
      const b = length(pv.xy).toVar();
      const beh = smoothstep(1.2, -2.2, pv.z).toVar();
      const lensW = beh.mul(smoothstep(28, 2, pv.z.negate()));
      const bApp = b.add(sqrt(b.mul(b).add(lensW.mul(4 * BCRIT * BCRIT)))).mul(0.5);
      const pos2 = select(b.greaterThan(1e-4), pv.xy.mul(bApp.div(b)), pv.xy);
      const occ = float(1).sub(beh.mul(smoothstep(1.35, 0.95, b)));
      const sc = R / BCRIT;
      const ppr = uRes.y.mul(sc).div(max(uView.w.mul(2), 1e-3)).toVar();
      const sz = abs(aA.w).toVar();
      const spd = length(vv.xy).toVar();
      const radPx = (fine ? uFine.mul(sz.mul(0.3).add(0.7)) : clamp(sz.mul(max(ppr.mul(0.095), 1.45)), 1.5, 24)).toVar();
      // The swirl draws small dots with a short faint trail.
      const lenPx = (fine ? clamp(spd.mul(ppr).mul(0.8), radPx, radPx.mul(4)) : clamp(spd.mul(ppr).mul(2.8), radPx, radPx.mul(9.5))).toVar();
      const lead = fine ? 1 : 0.35;
      vTrail.assign(vec2(float(1).sub(radPx.div(lenPx)), lenPx.div(radPx)));
      const dir = select(spd.greaterThan(1e-4), vv.xy.div(spd), vec2(1, 0)).toVar();
      const nrm = vec2(dir.y.negate(), dir.x);
      const offPx = dir.mul(lx.mul(lenPx).sub(lenPx.sub(radPx).mul(lead))).add(nrm.mul(ly.mul(radPx)));
      const ndc = pos2.mul(sc).sub(uView.xy).div(uView.zw).add(offPx.mul(2).div(uRes));
      // Doppler beaming shifts approaching gas toward cool blue-white.
      // A negative size flags a polar jet spark.
      const jet = select(aA.w.lessThan(0), float(1), float(0));
      const beta = clamp(vv.z.mul(0.95), -0.55, 0.55);
      const dop = clamp(float(1).div(float(1).sub(beta)), 0.45, 2.4);
      const coolM = clamp(jet.mul(0.92).add(smoothstep(-0.12, 0.52, beta).mul(0.72)).add(smoothstep(1.1, 3, aB.w).mul(0.35)), 0, 1).toVar();
      const L = aB.w.mul(occ).mul(pow(dop, 1.6)).mul(uGain).mul(fine ? 2 : 1).toVar();
      vUv.assign(vec2(lx, ly));
      vCol.assign(vec2(L.mul(float(1).sub(coolM)), L.mul(coolM)));
      return vec4(ndc, 0, 1);
    });
    const frag = Fn(() => {
      if (fine) {
        // A round head at the front, a faint tail behind it.
        const dx = vUv.x.sub(vTrail.x).mul(vTrail.y).toVar();
        const head = exp(dx.mul(dx).add(vUv.y.mul(vUv.y)).mul(-3));
        const tail = step(dx, 0).mul(smoothstep(-1, vTrail.x, vUv.x)).mul(exp(vUv.y.mul(vUv.y).mul(-3)));
        return vec4(vCol.mul(head.add(tail.mul(0.12))), 0, 1);
      }
      const tail = smoothstep(-1, 0.45, vUv.x).mul(exp(vUv.y.mul(vUv.y).mul(-2.8)));
      const head = exp(pow(vUv.x.sub(0.35), 2).add(vUv.y.mul(vUv.y)).mul(-5));
      const g = tail.mul(0.4).add(head.mul(0.95)).mul(smoothstep(1, 0.58, abs(vUv.x)));
      return vec4(vCol.mul(g), 0, 1);
    });
    const mat = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, transparent: true });
    mat.blending = THREE.CustomBlending;
    mat.blendSrc = mat.blendDst = mat.blendSrcAlpha = mat.blendDstAlpha = THREE.OneFactor;
    mat.vertexNode = vert();
    mat.colorNode = frag();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    return { geo, buf, data, div, scene };
  };

  const uFine = uniform(1);
  // Lazy: most stars have no hole.
  let swirl = null, tde = null;
  const cam = new THREE.OrthographicCamera();

  return {
    /** Adds the swirl, then the streaks, into the bound target. */
    draw(renderer, v, W: number, H: number) {
      const sets = [[v.swirlBuf, v.swirlCount, true], [v.tdeBuf, v.tdeCount, false]];
      if (!sets.some(([b, n]) => b && n > 0)) return;
      uRot.value.fromArray(v.rot);
      uView.value.fromArray(v.view);
      uHole.value.fromArray(v.hole);
      uRes.value.set(W, H);
      uGain.value = Math.max(0.15, 1 - 0.85 * v.far);
      uFine.value = 1.1 * (v.dpr ?? 1);
      const ac = renderer.autoClear;
      renderer.autoClear = false;
      // The swirl draws first, so a falling star's debris reads over it.
      for (const [b, n, fine] of sets) {
        if (!(b && n > 0)) continue;
        const s = fine ? (swirl ??= make(MAX_INFALL, SWIRL_COPIES, true, uFine)) : (tde ??= make(MAX_TDE, 1, false, uFine));
        const k = Math.min(n, s.data.length / TDE_STRIDE);
        s.data.set(b.subarray(0, k * TDE_STRIDE));
        s.buf.updateRanges.length = 0;
        s.buf.addUpdateRange(0, k * TDE_STRIDE);
        s.buf.needsUpdate = true;
        s.geo.instanceCount = k * s.div;
        renderer.render(s.scene, cam);
      }
      renderer.autoClear = ac;
    },
  };
}
