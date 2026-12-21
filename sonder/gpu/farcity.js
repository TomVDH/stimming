// @ts-check
// Sonder on WebGPU: the Megacity on the horizon and its two turned copies.
// city.js lays the city out; only the material is new.
// The GLSL twin is cityMaterial in shared/megacity/protos.js.
import { makeMegacity } from '../../shared/megacity/city.js';
import { NEAR } from '../field.js';
import { cityBounds, compactInstances } from '../visibility.js';

/** The far city's tallest tower, in metres; see capCity in field.js. */
const CITY_CAP = 230;

// The twin of capCity in field.js: each tall instance shrinks toward the cap.
function capCity(THREE, g) {
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  g.traverse(o => {
    if (!o.isInstancedMesh) return;
    o.geometry.boundingBox ?? o.geometry.computeBoundingBox();
    const top = o.geometry.boundingBox.max.y;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, M);
      M.decompose(P, Q, S);
      const h = top * S.y, cap = CITY_CAP * (0.62 + 0.38 * ((Math.sin(P.x * 0.37 + P.z * 0.11) * 43758.5) % 1 + 1) % 1);
      if (h < cap * 0.5) continue;
      o.setMatrixAt(i, M.compose(P, Q, S.multiplyScalar(cap * Math.tanh(h / cap) / h)));
    }
  });
}

/**
 * @param {any} THREE three/webgpu
 * @param {any} T three/tsl
 * @param {Record<string, any>} U Shared uniforms: uFogC, uSky, uCam, uHazeD, uRoomT.
 * @param {{ keep?: (o: any) => any, hero?: { x: number, z: number } }} [opts]
 */
export function makeFarCity(THREE, T, U, { keep = o => o, hero = NEAR[0] } = {}) {
  const { Fn, float, vec2, vec3, vec4, floor, fract, mix, select, smoothstep, step, abs, dot, sin, cos, exp, exp2, log2, max, min, mod, normalize, length, fwidth, clamp, attribute, varying, positionGeometry, normalGeometry, cameraViewMatrix, cameraProjectionMatrix, screenSize } = T;
  const uWinK = T.uniform(0.7), uLampK = T.uniform(1);

  /* ---------- the layout, from city.js ---------- */
  // The page never ticks this city, so its vehicles stand.
  const city = makeMegacity({ uFogC: U.uFogC, uSky: U.uSky, uCam: U.uCam }, keep, { districts: ['tower', 'down'], alive: U.uRoomT });
  capCity(THREE, city.group);

  /* ---------- the vertex ---------- */
  // aPlace: x, z, then scale times sine and cosine of the yaw. aUp: y, scale.
  const aPlace = attribute('aPlace', 'vec4'), aUp = attribute('aUp', 'vec2'), aTurn = attribute('aTurn', 'vec3'), aCol = attribute('aCol', 'vec4'), aInfo = attribute('aInfo', 'vec3');
  const h1 = p => fract(sin(p.mul(12.9898)).mul(43758.5453));
  // A turn about y, by an angle's sine and cosine.
  const turn = (p, s, c) => vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s)));
  // Each crane slews to a random bearing, waits, and slews again.
  const id = h1(aTurn.z.mul(3.7).add(fract(dot(aPlace.xy, vec2(0.0137, 0.0291))).mul(41)));
  const t = U.uRoomT.div(id.mul(44).add(38)).add(id.mul(17)), k = floor(t);
  const angle = mix(h1(k.add(id.mul(91))), h1(k.add(1).add(id.mul(91))), smoothstep(0, 0.6, t.sub(k))).sub(0.5).mul(5);
  const slews = aTurn.z.greaterThan(0.5), sa = select(slews, sin(angle), float(0)), ca = select(slews, cos(angle), float(1));
  const pivot = vec3(aTurn.x, 0, aTurn.y);
  const p0 = turn(positionGeometry.sub(pivot), sa, ca).add(pivot), n0 = turn(normalGeometry, sa, ca);
  const placed = turn(p0, aPlace.z, aPlace.w);
  const w0 = vec3(placed.x.add(aPlace.x), p0.y.mul(aUp.y).add(aUp.x), placed.z.add(aPlace.y));
  const n1 = turn(n0, aPlace.z, aPlace.w), n = normalize(vec3(n1.x, n0.y.mul(aUp.y), n1.z));
  // A strut or a lamp thinner than a pixel swells to one, and dims.
  const uPx = float(2).div(cameraProjectionMatrix.element(1).element(1).mul(screenSize.y));
  const thick = aInfo.x.greaterThan(0), px = uPx.mul(0.55).mul(length(w0.sub(U.uCam))), thin = aInfo.x.mul(aUp.y);
  const w = w0.add(n.mul(select(thick, max(0, px.sub(thin)), float(0))));
  const cover = select(thick, clamp(thin.div(px), 0, 1), float(1));
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(w, 1)));

  const vP = varying(w, 'vCityP'), vN = varying(n, 'vCityN'), vUp = varying(normalGeometry.y, 'vCityUp'), vCol = varying(aCol, 'vCityCol');
  const vInfo = varying(vec3(cover, aInfo.yz.mul(aUp.y)), 'vCityInfo');

  /* ---------- the fragment ---------- */
  const h2 = p => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
  const material = new THREE.MeshBasicNodeMaterial();
  material.name = 'far-city';
  material.fog = false;
  material.transparent = true;
  material.side = THREE.DoubleSide;
  // The far plane never cuts a part.
  material.vertexNode = vec4(clip.xy, min(clip.z, clip.w.mul(0.99999)), clip.w);
  material.fragmentNode = Fn(() => {
    const N = normalize(vN);
    const kind = floor(vCol.a.mul(4.05).add(0.5)).toVar();
    // The cloud lights the city from above.
    const light = U.uSky.mul(max(N.y, 0).mul(0.9).add(0.5)).toVar();
    // Derivatives stay outside every branch.
    const g = vec2(vInfo.y.div(3), vInfo.z.div(3.6)).toVar(), cell = floor(g), f = fract(g), fw = fwidth(g).toVar();

    // Kind 4: a street with a dashed line and lamp pools.
    const gap = vCol.r.mul(1000), off = fract(vInfo.z.div(gap)).sub(0.5).mul(gap);
    const dash = step(abs(vInfo.y), 0.3).mul(step(fract(vInfo.z.div(14)), 0.4));
    const roadC = vec3(0.09).add(dash.mul(0.3)).mul(light).add(U.uSky.mul(0.2));
    const roadE = vec3(1, 0.5, 0.14).mul(uLampK).mul(exp(off.mul(off).negate().div(gap.mul(gap).mul(0.05))).mul(0.07).add(0.012));
    // Kind 3: a far lamp; a red one swells slowly.
    const red = vCol.g.lessThan(vCol.r.mul(0.2));
    const beat = sin(U.uRoomT.mul(0.42).sub(length(vP.xz).mul(0.0016))).mul(0.5).add(0.5), b2 = beat.mul(beat);
    const lampE = vCol.rgb.mul(8).mul(uLampK).mul(max(vInfo.x.mul(vInfo.x), 0.22)).mul(select(red, b2.mul(b2).mul(1.9).add(0.08), float(1)));
    // Kind 2: lit sheeting with a dark line at each slab.
    const sheetC = light.mul(0.4);
    const sheetE = vCol.rgb.mul(0.25).mul(step(0.14, fract(vP.y.div(3.6))).mul(0.28).add(0.72));
    // Kind 1: windows, a grid on each upright wall.
    const r = h2(cell.add(vCol.g.mul(31)));
    const lit = step(0.9, r).mul(step(0.18, f.x)).mul(step(f.x, 0.82)).mul(step(0.3, f.y)).mul(step(f.y, 0.78));
    const fine = clamp(float(1.6).sub(max(fw.x, fw.y).mul(2.4)), 0, 1).toVar();
    const tone = mix(vec3(1, 0.66, 0.34), vec3(0.62, 0.8, 1), step(0.8, fract(r.mul(7.3))));
    // Far walls hold points of light; cells double with distance.
    const lod = max(log2(max(fw.x, fw.y).mul(3.2)), 0).toVar(), l0 = floor(lod);
    const side = floor(vN.x.mul(2).add(0.5)).mul(7).add(floor(vN.z.mul(2).add(0.5)).mul(13)).toVar();
    const points = (l, share) => {
      const sc = exp2(l), q = g.div(sc), ci = floor(q), cf = fract(q);
      const kk = h2(ci.add(vCol.g.mul(131)).add(side).add(l.mul(17))), j = fract(kk.mul(57.3)), ww = fract(kk.mul(911.7));
      const o = cf.sub(vec2(j.mul(0.4).add(0.3), ww.mul(0.4).add(0.3))).div(max(fw.div(sc), vec2(0.02)));
      const on = step(0.8, kk).mul(exp(dot(o, o).mul(-1.1))).mul(share);
      const hue = select(j.lessThan(0.55), vec3(1, 0.6, 0.27), select(j.lessThan(0.8), vec3(1, 0.82, 0.56), vec3(0.6, 0.8, 1)));
      return hue.mul(on).mul(ww.mul(ww).mul(ww).mul(3.4).add(0.7));
    };
    const sparks = points(l0, float(1).sub(fract(lod))).add(points(l0.add(1), fract(lod))).mul(uWinK).mul(float(1).sub(fine));
    const upright = abs(vUp).lessThan(0.5);
    const wallE = select(upright, tone.mul(0.3).mul(uWinK).mul(mix(float(0.012), lit, fine)).add(sparks), vec3(0));
    const wallC = light.mul(0.05).add(select(upright, U.uSky.mul(0.25).mul(f.y).mul(fine), vec3(0)));

    const is4 = kind.greaterThan(3.5), is3 = kind.greaterThan(2.5), is2 = kind.greaterThan(1.5), is1 = kind.greaterThan(0.5);
    const c = select(is4, roadC, select(is3, vCol.rgb.mul(light), select(is2, sheetC, select(is1, wallC, vCol.rgb.mul(light)))));
    const em = select(is4, roadE, select(is3, lampE, select(is2, sheetE, select(is1, wallE, vec3(0)))));
    const dist = length(vP.sub(U.uCam));
    // The haze stops short of all, so a tower still shows.
    const fog = float(1).sub(exp(U.uHazeD.mul(1.2 * -0.42).mul(dist))).mul(0.9);
    let col = mix(c, U.uFogC, fog).add(em.mul(float(1).sub(fog.mul(0.8))));
    // A swollen strut fades toward the haze behind it.
    col = mix(U.uFogC, col, select(is3.and(is4.not()), float(1), vInfo.x));
    // The cloud deck takes what stands above it.
    return vec4(col, float(1).sub(smoothstep(1300, 2400, vP.y)));
  })();

  /* ---------- the meshes: three copies, no InstancedMesh ---------- */
  const group = new THREE.Group();
  const UP = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const at = (y, yaw) => new THREE.Matrix4().compose(new THREE.Vector3(0, 0, y), new THREE.Quaternion().setFromAxisAngle(UP, yaw), one);
  // The grid runs along (0.6, -0.8); this turn makes it run along -z.
  const yaw = Math.atan2(0.6, 0.8);
  const copies = [0, 1, 2].map(i => i ? at(hero.z, i * Math.PI * 2 / 3).multiply(at(-500 - hero.z, yaw)) : at(-500, yaw));
  const I = new THREE.Matrix4(), W = new THREE.Matrix4(), batches = [];
  for (const src of city.group.children.filter(o => o.isMesh)) {
    const base = src.geometry, n = src.isInstancedMesh ? src.count : 1, run = base.attributes.aRun;
    const bounds = cityBounds(base);
    const still = base.attributes.aTurn ?? new THREE.BufferAttribute(new Float32Array(base.attributes.position.count * 3), 3);
    for (const copy of copies) {
      const geo = keep(new THREE.InstancedBufferGeometry());
      geo.setIndex(base.index);
      for (const key of ['position', 'normal', 'aCol', 'aInfo']) geo.setAttribute(key, base.attributes[key]);
      geo.setAttribute('aTurn', still);
      const data = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 6), 6), all = new THREE.Box3(), boxes = [];
      for (let i = 0; i < n; i++) {
        if (src.isInstancedMesh) src.getMatrixAt(i, I); else I.identity();
        W.multiplyMatrices(copy, I);
        const e = W.elements, s = e[5];
        // A vehicle stands part way along its run, on its own nose.
        const go = run ? run.getZ(i) % Math.max(run.getY(i), 1) : 0, len = Math.hypot(e[0], e[2]) || 1;
        const x = e[12] + e[0] / len * go, z = e[14] + e[2] / len * go;
        data.array.set([x, z, e[8], e[10], e[13], s], i * 6);
        const box = bounds.clone().applyMatrix4(W).expandByScalar(5);
        box.min.x += x - e[12]; box.max.x += x - e[12]; box.min.z += z - e[14]; box.max.z += z - e[14];
        all.union(box);
        boxes.push(box);
      }
      geo.setAttribute('aPlace', new THREE.InterleavedBufferAttribute(data, 4, 0));
      geo.setAttribute('aUp', new THREE.InterleavedBufferAttribute(data, 2, 4));
      geo.instanceCount = n;
      geo.boundingBox = all;
      geo.boundingSphere = all.getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(geo, material), source = data.array.slice();
      group.add(mesh);
      batches.push(compactInstances(boxes, (dst, src) => {
        data.array.set(source.subarray(src * 6, src * 6 + 6), dst * 6);
      }, (count, changed) => {
        mesh.visible = count > 0;
        geo.instanceCount = count;
        if (changed) data.needsUpdate = true;
      }));
    }
  }

  return {
    object: group,
    cull(frustum) { for (const batch of batches) batch(frustum); },
    material,
    /** uWinK: how strong the windows glow. uLampK: the lamps. */
    uniforms: { uWinK, uLampK },
    dispose() { material.dispose(); },
  };
}
