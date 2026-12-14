// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The strands in TSL: loops, ropes, prominences and ribbons, drawn additive into hdr.
// K: ../render.ts STRAND_VS and STRAND_FS.
import { MAX_STRANDS, R, STRIDE } from '../sun.ts';

// Samples along each strand: K, ../render.ts NS.
const NS = 56;

export function makeStrands(THREE, TSL, data: Float32Array) {
  const { Fn, If, abs, acos, attribute, clamp, cos, cross, dot, exp, float, floor, fract, length, max, min, mix, normalize, pow, select, sin, smoothstep, sqrt, uniform, varyingProperty, vec2, vec3, vec4 } = TSL;

  // Each strand is a ribbon of NS samples: two triangles per step.
  const ids: number[] = [];
  for (let i = 0; i < NS - 1; i++) {
    for (const [k, sd] of [[i, -1], [i, 1], [i + 1, -1], [i + 1, -1], [i, 1], [i + 1, 1]]) ids.push(k, sd);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('aV', new THREE.Float32BufferAttribute(ids, 2));
  // Three wants a position: the ribbon draws from aV alone.
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(ids.length / 2 * 3), 3));
  const buf = new THREE.InstancedInterleavedBuffer(data, STRIDE);
  buf.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < 4; i++) geo.setAttribute('a' + 'ABCD'[i], new THREE.InterleavedBufferAttribute(buf, 4, i * 4));
  geo.instanceCount = 0;

  const uRot = uniform(new THREE.Matrix3()), uView = uniform(new THREE.Vector4()), uRes = uniform(new THREE.Vector2(1, 1));
  const uBend = uniform(new THREE.Vector2()), uTime = uniform(0), uRain = uniform(0), uGain = uniform(1);
  // The optic sees the strands in z: EUV 171 lives on loops.
  const uOptB = uniform(0);

  const hv = (i) => { const a = fract(i.mul(0.1031)); const b = a.mul(a.add(33.33)); return fract(b.mul(b.add(b))); };
  const nv = (x) => { const i = floor(x), f = fract(x); const g = f.mul(f).mul(float(3).sub(f.mul(2))); return mix(hv(i), hv(i.add(1)), g); };
  const n2 = (p) => {
    const i = floor(p), f = fract(p);
    const g = f.mul(f).mul(vec2(3).sub(f.mul(2)));
    const a = hv(i.x.add(i.y.mul(57))), b = hv(i.x.add(1).add(i.y.mul(57)));
    const c = hv(i.x.add(i.y.add(1).mul(57))), d = hv(i.x.add(1).add(i.y.add(1).mul(57)));
    return mix(mix(a, b, g.x), mix(c, d, g.x), g.y);
  };

  const aA = attribute('aA', 'vec4'), aB = attribute('aB', 'vec4'), aC = attribute('aC', 'vec4'), aD = attribute('aD', 'vec4');
  const curve = (s) => {
    const A = aA.xyz, B = aB.xyz;
    const om = acos(clamp(dot(A, B), -1, 1));
    const base = select(om.lessThan(1e-4), A, A.mul(sin(float(1).sub(s).mul(om))).add(B.mul(sin(s.mul(om)))).div(sin(om)));
    const side = normalize(cross(A, B).add(vec3(1e-6)));
    const up = normalize(base.mul(cos(aB.w)).add(side.mul(sin(aB.w))));
    // Steep legs, a round top: a semi-ellipse.
    const lift = aA.w.mul(sqrt(max(s.mul(4).mul(float(1).sub(s)), 0)));
    const p = base.mul(R).add(up.mul(lift)).toVar();
    If(aD.x.greaterThan(0), () => {
      const tng = normalize(B.sub(A).add(vec3(1e-6)));
      // An erupting rope swells into a bulb: its upper legs bow outward.
      If(aD.w.equal(2).or(aD.w.equal(4)).or(aD.w.equal(6)), () => {
        p.subAssign(tng.mul(sin(s.mul(6.2832))).mul(0.3).mul(max(aA.w.sub(30), 0)));
      });
      const ax2 = normalize(cross(up, tng));
      const a = aD.y.mul(6.2832).mul(s).add(aD.z);
      p.addAssign(up.mul(cos(a)).add(ax2.mul(sin(a))).mul(aD.x.mul(sqrt(sin(s.mul(3.14159))))));
    });
    return p;
  };
  // A pulsar's bent light.
  const bendP = (p) => {
    const rho = length(p), q = length(p.xy);
    const ca = float(1).sub(float(1).sub(p.z.div(rho)).mul(float(1).sub(uBend.y)));
    const bent = vec3(p.xy.mul(rho).mul(sqrt(max(float(1).sub(ca.mul(ca)), 0))).div(max(q, 1e-4)), ca.mul(rho));
    return select(uBend.x.greaterThan(0).and(q.greaterThan(1e-4)), bent, p);
  };
  const px = (p) => p.xy.sub(uView.xy).div(uView.zw).mul(0.5).add(0.5).mul(uRes);

  const vV = varyingProperty('float', 'vV'), vS = varyingProperty('float', 'vS'), vI = varyingProperty('float', 'vI');
  const vDrain = varyingProperty('float', 'vDrain'), vPh = varyingProperty('float', 'vPh'), vKind = varyingProperty('float', 'vKind');
  const vHgt = varyingProperty('float', 'vHgt'), vU = varyingProperty('float', 'vU'), vP = varyingProperty('vec3', 'vP');

  const vert = Fn(() => {
    const aV = attribute('aV', 'vec2');
    const s = aV.x.div(NS - 1).toVar(), side = aV.y;
    const ds = 0.5 / (NS - 1);
    const c = curve(s).toVar();
    const p = bendP(uRot.mul(c)).toVar();
    const p1 = bendP(uRot.mul(curve(min(s.add(ds), 1)))).toVar();
    const p0 = bendP(uRot.mul(curve(max(s.sub(ds), 0)))).toVar();
    const sp = px(p);
    const t2 = px(p1).sub(px(p0));
    const tn = select(length(t2).greaterThan(1e-4), normalize(t2), vec2(1, 0));
    const nr = vec2(tn.y.negate(), tn.x);
    const ppm = uRes.y.div(uView.w.mul(2));
    const wpx = aC.x.mul(ppm).toVar();
    // A plasma tube: its along coordinate counts in tube widths.
    const om = acos(clamp(dot(aA.xyz, aB.xyz), -1, 1));
    const u = s.mul(om.mul(R).add(aA.w.mul(1.6))).div(max(aC.x, 0.5));
    // A tube swells and pinches along its length, and thins at its feet.
    If(aD.w.greaterThanEqual(5), () => {
      wpx.mulAssign(nv(u.mul(0.35).add(aC.z.mul(5.3))).mul(0.75).add(0.6).mul(mix(0.55, 1, smoothstep(0, 0.18, min(s, float(1).sub(s))))));
    });
    const wq = max(wpx, 1.5);
    // A thread seen along its length looks brighter: a longer path.
    const t3 = normalize(p1.sub(p0).add(vec3(1e-6)));
    // Ribbons lie in the dense chromosphere: no path boost.
    const los = select(aD.w.equal(1).or(aD.w.equal(7)), float(1), float(1).div(max(length(t3.xy), 0.3)));
    vI.assign(aC.y.mul(wpx.div(wq)).mul(los));
    vV.assign(side);
    vS.assign(s);
    vDrain.assign(aC.w);
    vPh.assign(aC.z);
    vKind.assign(aD.w);
    vHgt.assign(length(c).sub(R));
    vU.assign(u);
    vP.assign(p);
    const q = sp.add(nr.mul(side).mul(wq).mul(1.6));
    return vec4(q.div(uRes).mul(2).sub(1), 0, 1);
  });

  // A plasma tube's light across and along it: braided threads, knots, a ragged edge.
  const tube = (v, u, sd) => {
    const x0 = v.mul(1.6).add(nv(u.mul(0.5).add(sd.mul(3.1))).sub(0.5).mul(0.45));
    const x = x0.mul(n2(vec2(x0.mul(2), u.mul(0.9).add(sd))).sub(0.5).mul(0.35).add(1));
    const body = exp(x.mul(x).mul(-2.2));
    // Two thread layers wind opposite ways, so the threads cross and merge.
    const a = n2(vec2(x.mul(2.6).add(u.mul(0.32)), u.mul(0.22).add(sd.mul(7))));
    const b = n2(vec2(x.mul(3.4).sub(u.mul(0.27)), u.mul(0.3).add(sd.mul(11))));
    const th = a.mul(b).mul(2.4);
    // Knots: bright blobs that ride along the tube.
    const kn = nv(u.mul(0.45).sub(uTime.mul(0.12)).add(sd.mul(13)));
    return body.mul(th.mul(th).add(0.3)).mul(kn.mul(kn).mul(1.1).add(0.45));
  };

  const frag = Fn(() => {
    const prof = select(vKind.greaterThanEqual(5), tube(vV, vU, vPh), exp(vV.mul(vV).mul(-5.12)));
    // The sun hides what stands behind it.
    const r = length(vP.xy);
    const zs = sqrt(max(float(R * R).sub(r.mul(r)), 0));
    const vis = max(smoothstep(R - 0.8, R + 0.8, r), smoothstep(-1.5, 0.8, vP.z.sub(zs)));
    const rib = vKind.equal(1).or(vKind.equal(7));
    // The cool chromosphere dims the feet, except on the ribbons.
    const feet = select(rib, float(1), mix(0.35, 1, smoothstep(0, 6, vHgt)));
    const foot = min(vS, float(1).sub(vS)).toVar();
    // Upflows: faint ripples that climb from the feet.
    const rip = float(1).add(sin(foot.mul(7).sub(uTime.mul(0.32)).add(vPh).mul(6.2832)).mul(0.22).mul(float(1).sub(smoothstep(0.08, 0.4, foot))));
    const I = vI.mul(rip).mul(float(1).sub(vDrain.mul(0.72).mul(smoothstep(0, 0.5, foot.add(vDrain.mul(0.25)))))).toVar();
    // Rain: knots fall down both legs as the loop drains.
    If(vDrain.greaterThan(0), () => {
      const k = float(0).toVar();
      for (let j = 0; j < 3; j++) {
        const u = clamp(vDrain.mul(1.5).sub(j * 0.25), 0, 1);
        const at = u.mul(u).mul(0.48);
        const w = u.mul(0.01).add(0.012);
        const on = u.greaterThan(0).and(u.lessThan(1));
        k.addAssign(select(on, exp(pow(foot.sub(float(0.5).sub(at)).div(w), 2).negate()).mul(float(1).sub(u.mul(0.6))), float(0)));
      }
      I.addAssign(vI.mul(uRain).mul(k).mul(1.6));
    });
    // An erupting rope: cool knots ride its fibres, so it reads as torn plasma.
    If(vKind.equal(2), () => {
      const fr = vS.mul(26).add(vPh.mul(7.3)).sub(uTime.mul(0.15));
      const kr = nv(fr).mul(0.6).add(nv(fr.mul(2.3).add(3)).mul(0.6));
      I.mulAssign(kr.mul(kr).mul(1.3).add(0.25));
    });
    // Prominences: knots of cool plasma slide down toward the feet.
    If(vKind.greaterThanEqual(3).and(vKind.lessThan(5)), () => {
      const fl = foot.mul(40).add(uTime.mul(0.6)).add(vPh.mul(13));
      const kn = nv(fl).mul(0.7).add(nv(fl.mul(2.7).add(5)).mul(0.5));
      I.mulAssign(kn.mul(kn).mul(1.1).add(0.35));
    });
    const cf = select(vKind.equal(5), float(0), select(vKind.equal(2).or(vKind.equal(6)), float(0.8), select(rib, float(0.5), select(vKind.greaterThanEqual(3), float(1), float(0)))));
    const L = I.mul(prof).mul(vis).mul(feet).mul(uGain);
    return vec4(L.mul(float(1).sub(cf)), L.mul(cf), L.mul(uOptB), 1);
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
  const cam = new THREE.OrthographicCamera();

  // The optics' share of strand light, by optic.
  const OPT_B: Record<number, number> = { 2: 0.5, 4: 1.2, 5: 0.6 };

  function draw(renderer, v, W: number, H: number, opt: number) {
    const n = Math.min(v.count, MAX_STRANDS);
    if (n <= 0) return;
    uRot.value.fromArray(v.rot);
    uView.value.fromArray(v.view);
    uRes.value.set(W, H);
    uTime.value = v.time % 9600;
    uBend.value.fromArray(v.nsBend);
    uRain.value = v.band.rain;
    uGain.value = (1 + 0.9 * v.lens) * v.off;
    uOptB.value = OPT_B[opt] ?? 0;
    if (v.data !== data) data.set(v.data.subarray(0, n * STRIDE));
    buf.updateRanges.length = 0;
    buf.addUpdateRange(0, n * STRIDE);
    buf.needsUpdate = true;
    geo.instanceCount = n;
    // The strands add to the disk pass: no clear.
    const ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(scene, cam);
    renderer.autoClear = ac;
  }

  return { draw };
}
