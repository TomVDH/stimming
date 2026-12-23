// Load order: props/kit runs first.
import './kit.ts';
import * as THREE from 'three';
import { TOY, qs } from '../setup.ts';
import { rnd } from '../world/base.ts';
import { HIDE, PW, joinParts, kind, placer, propMesh } from './kit.ts';
import type { Part } from './kit.ts';

{
  // Trees: a 2.4 km patch of candidates, none past 1 km; far woods are painted.
  const TP = 2400, n = PW * 128, d = new Float32Array(n * 4);
  // The track stays at z=0. Split by lateral distance so a passing tree
  // never switches model. Keep the full models on the inspection bench.
  const split = TOY === 'trainride' && !qs.has('sheet') && !qs.has('fulltrees');
  for (let i = 0; i < n; i++) d.set([rnd() * TP, -(16 + 1000 * rnd() ** 1.35), rnd() * 1000, 0], i * 4);
  const trees = placer(d, /* glsl */`
  vec4 place(vec4 a) {
    vec2 wk = wrapP(a.x, ${TP}.0), xz = vec2(wk.x, a.y);
    float k = wk.y, h = hash1(vec2(a.z * 0.0371, k + 0.5));
    if (atStation(xz, 40.0) || shore(xz) < 3.0 || onRoad(xz, 7.0) || inYard(xz, 8.0)) return vec4(0.0);
    float s = slopeAt(xz, 6.0), y = land(xz);
    if (s > 0.6 || y + 20.0 > 1350.0 + (hash1(vec2(k, a.z)) - 0.5) * 300.0) return vec4(0.0);
    float f = forestAt(xz, s), tw = town(xz);
    // Woods stand thick; the open meadow keeps a few lone trees.
    // Towns keep street and garden trees.
    if (h > f * 0.92 + 0.02 * (1.0 - f) + 0.05 * tw - tw * f * 0.6) return vec4(0.0);
    // Spruce holds the high, steep ground; broadleaf the low.
    float sp = clamp((smoothstep(250.0, 900.0, y + 20.0) + s * 1.5) * 0.7 + 0.2, 0.1, 0.95);
    // The real woods give the conifer share and the canopy height.
    vec3 wm = woodsAt(xz);
    float hk = 1.0;
    if (wm.x >= 0.0) { sp = wm.y; hk = wm.z > 2.0 ? clamp(wm.z / 24.0, 0.6, 1.4) : 1.0; }
    float kind = hash1(vec2(a.z * 0.133, k + 4.0)) < sp ? 1.0 : 0.0;
    ${split ? 'if (-xz.y > 230.0) kind += 2.0;' : ''}
    return vec4(xz.x, y, xz.y, (0.7 + 0.6 * hash1(vec2(a.z, k + 9.0))) * hk + kind * 10.0);
  }`);
  // Shrubs: a low fringe along the line, beyond the second track.
  const SP = 900, ns = PW * 32, ds = new Float32Array(ns * 4);
  for (let i = 0; i < ns; i++) ds.set([rnd() * SP, -(11 + 60 * rnd() ** 1.3), rnd() * 1000, 0], i * 4);
  const shrubs = placer(ds, /* glsl */`
  vec4 place(vec4 a) {
    vec2 wk = wrapP(a.x, ${SP}.0), xz = vec2(wk.x, a.y);
    float h = hash1(vec2(a.z * 0.0291, wk.y + 0.5));
    if (atStation(xz, 20.0) || shore(xz) < 2.0 || onRoad(xz, 4.0) || inYard(xz, 4.0)) return vec4(0.0);
    if (h > 0.08 - town(xz) * 0.8) return vec4(0.0);
    return vec4(xz.x, land(xz), xz.y, 0.18 + 0.18 * hash1(vec2(a.z, wk.y + 9.0)));
  }`);
  // Seven blobs at mixed heights; the trunk shows below the lowest.
  const crown = [[2.4, 0, 6.4, 0], [1.9, 1.5, 5.4, 0.6], [1.8, -1.4, 5.7, -0.7], [1.6, 0.3, 8.0, 0.3], [1.5, -0.6, 5.3, 1.5], [1.4, 1.3, 7.3, -1.0], [1.3, -1.2, 7.2, 1.1]];
  const CC = [0, 6.4, 0];
  // Leaf cards: quads on the crown that turn to the eye and break its outline.
  // Each vertex keeps the card's centre; corner holds the offset and the half size.
  // A local seed keeps the shared rnd() sequence, so the houses do not change.
  const withCards = (g: THREE.BufferGeometry, blobs: number[][], softC: number[]) => {
    let sd = 7;
    const r1 = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const n0 = g.attributes.position.count, P = [], N = [], T = [], C = [];
    for (const [r, x, y, z] of blobs) {
      for (let k = 0; k < 20; k++) {
        const u = r1() * 2 - 1, a = r1() * 6.283, s = Math.sqrt(1 - u * u);
        const d = [s * Math.cos(a), u, s * Math.sin(a)];
        // Cards sit all round the blob, the shade side too.
        if (d[1] < -0.75) continue;
        const p = [x + d[0] * r * 0.92, y + d[1] * r * 0.92, z + d[2] * r * 0.92];
        // A card deep inside a neighbour blob never shows.
        if (blobs.some(b => b !== null && (b[1] !== x || b[2] !== y) && Math.hypot(p[0] - b[1], p[1] - b[2], p[2] - b[3]) < b[0] * 0.75)) continue;
        // The card's normal leans from its blob toward the crown's centre.
        const o = [p[0] - softC[0], p[1] - softC[1], p[2] - softC[2]], ol = Math.hypot(...o) || 1;
        const n = d.map((v, i) => v * 0.5 + o[i] / ol * 0.5), nl = Math.hypot(...n);
        const hs = r * (0.38 + 0.16 * r1());
        for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
          P.push(...p); N.push(...n.map(v => v / nl)); T.push(1); C.push(cx, cy, hs);
        }
      }
    }
    const cat = (name: string, add: number[], sz: number) =>new THREE.Float32BufferAttribute([...g.attributes[name].array, ...add], sz);
    const out = new THREE.InstancedBufferGeometry();
    out.setAttribute('position', cat('position', P, 3));
    out.setAttribute('normal', cat('normal', N, 3));
    out.setAttribute('part', cat('part', T, 1));
    out.setAttribute('corner', new THREE.Float32BufferAttribute([...new Array(n0 * 3).fill(0), ...C], 3));
    return out;
  };
  // A limb: a thin open cone from a to b.
  const limb = (a: number[], b: number[], r0: number, r1: number) => {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = v.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, 5, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
    return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  const leafy = withCards(joinParts([
    [new THREE.CylinderGeometry(0.14, 0.3, 5.0, 6).translate(0, 2.3, 0), 0],
    [limb([0, 3.4, 0], [1.5, 5.4, 0.6], 0.13, 0.06), 0],
    [limb([0, 3.9, 0], [-1.4, 5.7, -0.7], 0.12, 0.06), 0],
    [limb([0, 3.6, 0], [-0.6, 5.3, 1.5], 0.11, 0.06), 0],
    ...(TOY === 'trainride' ? [
      [limb([.52, 4.1, .21], [1.86, 4.74, -.14], .072, .025), 0],
      [limb([-.38, 4.39, -.19], [-1.92, 4.88, .14], .08, .02), 0],
    ] as Part[] : []),
    ...crown.map(([r, x, y, z]): Part => [new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), 1, CC]),
  ], 0.85), crown, CC);
  // A spruce tier: a skirt of n branches from its apex, tips drooping, notches between.
  // Each branch arches out, then droops. An inset fan closes it from below.
  // The sk attribute holds the radial fraction e, an unwrapped ring index and the tier.
  const skirt = (r: number, h: number, yb: number, n: number, rot: number, tier: number) => {
    const P: number[] = [], K: number[] = [], A: number[][] = [], B: number[][] = [], m = 2 * n;
    for (let i = 0; i < m; i++) {
      const a = rot + i * Math.PI / n, tip = i % 2 === 0, rr = tip ? r : r * 0.55;
      const yE = tip ? yb - 0.18 * r : yb + 0.15 * h;
      A.push([Math.cos(a) * rr * 0.5, yb + h + (yE - yb - h) * 0.38, Math.sin(a) * rr * 0.5]);
      B.push([Math.cos(a) * rr, yE, Math.sin(a) * rr]);
    }
    const top = [0, yb + h, 0], under = [0, yb + 0.25 * h, 0];
    const v = (p: number[], e: number, i: number) => { P.push(...p); K.push(e, i, tier); };
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, w = i + 1;
      v(top, 0, i); v(A[j], 0.5, w); v(A[i], 0.5, i);
      v(A[i], 0.5, i); v(A[j], 0.5, w); v(B[j], 1, w);
      v(A[i], 0.5, i); v(B[j], 1, w); v(B[i], 1, i);
      v(under, 0.3, i); v(B[i], 1, i); v(B[j], 1, w);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('sk', new THREE.Float32BufferAttribute(K, 3));
    g.computeVertexNormals();
    return g;
  };
  const sprParts: Part[] = [
    [new THREE.CylinderGeometry(0.15, 0.25, 2.2, 6).translate(0, 1.0, 0), 0],
    // Seven tiers, each turned from the last, so the branches never line up.
    ...Array.from({ length: 7 }, (_, k): Part => { const t = k / 6; return [skirt(2.4 - 1.85 * t, 2.6 - t, 1.3 + 7.0 * t, 8, k * 0.9, k + 1), 1, [0, 5.5, 0]]; }),
    [new THREE.ConeGeometry(0.3, 1.2, 6).translate(0, 10.0, 0), 1, [0, 5.5, 0]],
  ];
  const spruce = joinParts(sprParts, 0.35);
  {
    // Parts without sk get zeros, so they never take the rim cut.
    const sk: number[] = [];
    for (const [g] of sprParts) {
      const c = (g.index ? g.toNonIndexed() : g).attributes.position.count, s = g.getAttribute('sk');
      if (s) sk.push(...Array.from(s.array)); else for (let i = 0; i < c * 3; i++) sk.push(0);
    }
    spruce.setAttribute('sk', new THREE.Float32BufferAttribute(sk, 3));
  }
  const treeVS = (kind: number, shrub: boolean, far = false) =>/* glsl */`
  attribute vec3 corner, sk;
  varying float vTint, vY;
  // A card's corner, and its seed; the seed is below zero off the cards.
  varying vec3 vCd;
  // The point in the crown's own space: 1 at its outer surface.
  varying vec3 vLc;
  // Spruce tier data: radial fraction, ring index, tier.
  varying vec3 vSk;
  // The broadleaf form: 0 common, 1 wide, 2 poplar, 3 birch.
  varying float vVar;
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float kind = floor(q.w / 10.0), sc = q.w - kind * 10.0;
    ${shrub ? '' : `if (kind != ${kind + (far ? 2 : 0)}.0) { ${HIDE} }`}
    float yaw = hash1(q.xz * 0.013) * 6.283, c = cos(yaw), s = sin(yaw);
    mat2 R = mat2(c, -s, s, c);
    vec3 pos = position;
    ${kind === 0 ? `
    // Low-frequency lumps push the crown out and in along its soft normal.
    if (part > 0.5) {
      float ofs = hash1(q.xz * 0.027) * 30.0;
      float lump = vnoise(pos.xz * 0.55 + pos.y * 0.8 + ofs) + 0.5 * vnoise(pos.xz * 1.3 - pos.y * 1.1 + ofs * 1.7);
      pos += normalize(normal) * (lump - 0.75) * 1.1;
    }` : ''}
    vec3 p = pos * sc;
    vVar = 0.0;
    vec2 S = vec2(1.0);
    ${kind === 0 && !shrub ? `
    // Four forms share one mesh: the crown stretches from its base, 4.2 m up.
    float fv = hash1(q.xz * 0.31 + 2.7);
    vVar = fv < 0.55 ? 0.0 : fv < 0.7 ? 1.0 : fv < 0.85 ? 2.0 : 3.0;
    S = vVar == 1.0 ? vec2(1.3, 0.9) : vVar == 2.0 ? vec2(0.42, 1.45) : vVar == 3.0 ? vec2(0.72, 1.15) : vec2(1.0);
    if (part > 0.5) { p.xz *= S.x; p.y = 4.2 * sc + (p.y - 4.2 * sc) * S.y; }` : ''}
    // Shrubs grow wide and low.
    ${shrub ? 'p.xz *= 1.5;' : ''}
    p.xz = R * p.xz;
    vec3 n = part > 0.5 ? normalize(normal / vec3(S.x, S.y, S.x)) : normal;
    n.xz = R * n.xz;
    vP = q.xyz + p - vec3(0.0, 0.4 * sc, 0.0);
    vCd = vec3(0.0, 0.0, -1.0);
    if (corner.z > 0.0) {
      // Cards shrink away past 120 m, before their cut edges can shimmer.
      float hs = corner.z * sc * smoothstep(220.0, 120.0, length(vP - cameraPosition));
      vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vP += (rt * corner.x + up * corner.y) * hs;
      vCd = vec3(corner.xy, fract(sin(dot(position, vec3(12.99, 78.23, 37.72)) + q.x * 0.37) * 43758.55));
      // Each card sits at its own depth in front of the crown.
      // Parallel cards at one depth would fight in stripes.
      vP += normalize(cameraPosition - vP) * hs * (0.3 + 0.6 * vCd.z);
    }
    vLc = (position - vec3(0.0, ${shrub ? '3.8' : '6.4'}, 0.0)) / 3.6;
    vLc.xz = R * vLc.xz;
    vN = n;
    vPart = part;
    vSk = sk;
    vTint = hash1(q.xz * 0.071);
    vY = position.y / 10.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`;
  const treeFS = (kind: number) =>/* glsl */`
  varying float vTint, vY;
  varying vec3 vCd, vLc, vSk;
  varying float vVar;
  void main() {
    bool card = vCd.z >= 0.0;
    if (card) {
      // The seed is equal at all corners, but interpolation adds tiny errors.
      // Rounding keeps the hash steady across the card.
      float sd = floor(vCd.z * 512.0 + 0.5) / 512.0;
      // A card shows a clump of leaves: five discs with a ragged rim.
      float m = -1.0;
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        vec2 c = (vec2(hash1(vec2(sd * 91.0 + fi, 3.1)), hash1(vec2(sd * 37.0 + fi, 7.7))) - 0.5) * 0.9;
        m = max(m, 1.0 - length(vCd.xy - c) / (0.35 + 0.2 * hash1(vec2(sd * 13.0 + fi, 1.3))));
      }
      m += (vnoise(vCd.xy * 5.0 + sd * 50.0) - 0.5) * 0.5 + (vnoise(vCd.xy * 13.0 + sd * 20.0) - 0.5) * 0.3;
      if (m < 0.0) discard;
    }
    ${kind === 1 ? `
    // Spruce: the angle round the tier; the tufts and streaks fade with distance.
    float ang = vSk.y * 0.3927;
    float aw = 1.0 - smoothstep(0.25, 0.8, fwidth(ang) * 60.0);
    float sw = 1.0 - smoothstep(0.25, 0.8, fwidth(ang) * 200.0);
    if (vPart > 0.5 && vSk.x > 0.0) {
      // Needle tufts cut the tier rim; far off the cut settles to its mean.
      float tf = 0.5 + 0.3 * sin(ang * 41.0 + vSk.z * 1.7) + 0.2 * sin(ang * 97.0 + vSk.z * 4.1);
      if (vSk.x > 1.0 - 0.34 * mix(0.5, tf, aw)) discard;
    }` : ''}
    vec3 N = normalize(vN);
    // Cards wrap the light, so the shade side stays green.
    if (card) N = normalize(N + vec3(0.0, 0.6, 0.0));
    // Bark: grey brown, with vertical streaks that fade with distance.
    float bn = vnoise(vec2((vP.x + vP.z) * 7.0, vP.y * 0.6));
    bn = mix(bn, 0.5, smoothstep(0.5, 1.2, length(fwidth(vP.xz * 7.0))));
    vec3 alb = vec3(0.105, 0.09, 0.075) * (0.7 + 0.6 * bn);
    if (vPart > 0.5) {
      alb = ${kind === 1 ? 'mix(vec3(0.035, 0.07, 0.04), vec3(0.055, 0.095, 0.045), vTint)' : 'mix(vec3(0.07, 0.125, 0.04), vec3(0.12, 0.16, 0.05), vTint)'};
      // Clumps of leaves, faded before they can shimmer.
      float cl = vnoise(vP.xz * 1.3 + vP.y * 0.9);
      alb *= 0.9 + 0.2 * mix(cl, 0.5, smoothstep(0.3, 0.9, length(fwidth(vP.xz * 1.3))));
    }
    ${kind === 1 ? `
    // Fine needle streaks run along each branch.
    if (vPart > 0.5) alb *= 0.82 + 0.36 * mix(0.5, 0.5 + 0.3 * sin(ang * 131.0 + vSk.z * 2.3) + 0.2 * sin(ang * 211.0 + vSk.z), sw);` : `
    // Birch leaves are light and yellow; poplar leaves dark and a little blue.
    if (vVar > 2.5) alb = vPart > 0.5 ? alb * vec3(1.15, 1.12, 1.0) + vec3(0.02, 0.025, 0.0) : vec3(0.46, 0.45, 0.42) * (0.55 + 0.45 * step(0.3, vnoise(vec2(vP.y * 7.0, vP.x * 3.0 + vP.z * 3.0))));
    else if (vVar > 1.5 && vPart > 0.5) alb *= vec3(0.8, 0.9, 1.0);`}
    // The lower crown and the trunk see less sky.
    float ao = smoothstep(0.0, 0.8, vY);
    ${kind === 1 ? `
    // Each tier's underside sees little sky.
    if (vPart > 0.5) ao *= mix(0.5, 1.0, smoothstep(-0.4, 0.25, N.y));` : `
    // Leaves deep in the crown see little sky.
    float rr = length(vLc), cav = smoothstep(0.3, 0.95, rr) * step(0.5, vPart) + step(vPart, 0.5);
    ao *= mix(card ? 0.65 : 0.4, 1.0, cav);`}
    vec3 c = propLit(vP, N, alb, ao, vPart * 0.6);
    ${kind === 1 ? '' : `
    // The crown shades its own far side; the sunward edge keeps full light.
    float sunSide = smoothstep(-0.5, 0.6, dot(vLc / max(rr, 1e-3), uSun));
    c *= mix(1.0, mix(card ? 0.8 : 0.5, 1.0, sunSide) * mix(0.7, 1.0, cav), uDay * step(0.5, vPart));
    // Thin leaves glow warm green when the sun stands behind the crown.
    vec3 vd = normalize(vP - cameraPosition);
    float bl = pow(max(dot(vd, uSun), 0.0), 3.0) * uDay * (1.0 - uRain) * step(0.5, vPart);
    c += alb * sunC() * vec3(1.0, 1.4, 0.35) * bl * (card ? 0.6 : 0.3);`}
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
  }`;
  kind('tree:leafy');
  propMesh(leafy, trees, treeVS(0, false), treeFS(0), { keep: w => w < 10 });
  kind('tree:spruce');
  propMesh(spruce, trees, treeVS(1, false), treeFS(1), { keep: w => w >= 10 && w < 20 });
  if (split) {
    // Match the near crowns and their seeded forms, without invisible leaf
    // cards or internal branches. Smooth the low-poly faces toward the crown.
    const trunk: Part = [new THREE.CylinderGeometry(.14,.26,4.6,4,1,true).translate(0,2.2,0),0];
    const grove = joinParts([trunk, ...crown.map(([r,x,y,z]): Part =>
      [new THREE.IcosahedronGeometry(r*1.09,0).translate(x,y,z),1,CC])], .92);
    const fir = joinParts([trunk, ...Array.from({length:5}, (_,i): Part =>
      [new THREE.ConeGeometry(2.26-.39*i,4.05-.32*i,7,1,true)
        .rotateY(i*.63).translate(0,3.25+1.48*i,0),1,[0,5.5,0]])], .35);
    for (const [species,geo] of [grove,fir].entries()) {
      const zero = new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
      geo.setAttribute('corner',zero);
      geo.setAttribute('sk',zero);
      kind(species ? 'tree:far-spruce' : 'tree:far-leafy');
      propMesh(geo, trees, treeVS(species,false,true), treeFS(species), {
        keep: w => Math.floor(w/10) === 2+species,
      });
    }
  }
  const bush = crown.map(([r, x, y, z]) => [r, x, y - 2.6, z]);
  kind('shrub');
  propMesh(withCards(joinParts(bush.map(([r, x, y, z]) => [new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), 1, [0, 3.8, 0]]), 0.6), bush, [0, 3.8, 0]), shrubs, treeVS(0, true), treeFS(0));
}
