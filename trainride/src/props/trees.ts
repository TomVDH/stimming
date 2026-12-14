// Load order: props/kit runs first.
import './kit.ts';
import * as THREE from 'three';
import { rnd } from '../world/base.ts';
import { HIDE, PW, joinParts, kind, placer, propMesh } from './kit.ts';
import type { Part } from './kit.ts';

{
  // Trees: a 2.4 km patch of candidates, none past 1 km; far woods are painted.
  const TP = 2400, n = PW * 128, d = new Float32Array(n * 4);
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
  const crown = [[2.6, 0, 4.7, 0], [2.0, 1.3, 4.0, 0.6], [1.9, -1.1, 4.2, -0.7], [1.6, 0.2, 6.2, 0.2]];
  // Leaf cards: quads on the crown that turn to the eye and break its outline.
  // Each vertex keeps the card's centre; corner holds the offset and the half size.
  // A local seed keeps the shared rnd() sequence, so the houses do not change.
  const withCards = (g: THREE.BufferGeometry, blobs: number[][], softC: number[]) => {
    let sd = 7;
    const r1 = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const n0 = g.attributes.position.count, P = [], N = [], T = [], C = [];
    for (const [r, x, y, z] of blobs) {
      for (let k = 0; k < 16; k++) {
        const u = r1() * 2 - 1, a = r1() * 6.283, s = Math.sqrt(1 - u * u);
        const d = [s * Math.cos(a), u, s * Math.sin(a)];
        if (d[1] < -0.6) continue;
        const p = [x + d[0] * r * 0.8, y + d[1] * r * 0.8, z + d[2] * r * 0.8];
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
  const leafy = withCards(joinParts([
    [new THREE.CylinderGeometry(0.18, 0.28, 3.4, 6).translate(0, 1.5, 0), 0],
    ...crown.map(([r, x, y, z]): Part => [new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), 1, [0, 4.8, 0]]),
  ], 0.55), crown, [0, 4.8, 0]);
  // A spruce tier: a skirt of n branches from its apex, tips drooping, notches between.
  // An inset fan closes it from below, so a tree on the slope above shows its underside.
  const skirt = (r: number, h: number, yb: number, n: number, rot: number) => {
    const P = [], ring = [];
    for (let i = 0; i < 2 * n; i++) {
      const a = rot + i * Math.PI / n, tip = i % 2 === 0, rr = tip ? r : r * 0.55;
      ring.push([Math.cos(a) * rr, tip ? yb - 0.1 * r : yb + 0.15 * h, Math.sin(a) * rr]);
    }
    const top = [0, yb + h, 0], under = [0, yb + 0.25 * h, 0];
    for (let i = 0; i < ring.length; i++) {
      const b = ring[i], c = ring[(i + 1) % ring.length];
      P.push(...top, ...c, ...b, ...under, ...b, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    return g;
  };
  const spruce = joinParts([
    [new THREE.CylinderGeometry(0.15, 0.25, 2.2, 6).translate(0, 1.0, 0), 0],
    // Seven tiers, each turned from the last, so the branches never line up.
    ...Array.from({ length: 7 }, (_, k): Part => { const t = k / 6; return [skirt(2.4 - 1.85 * t, 2.6 - t, 1.3 + 7.0 * t, 7, k * 0.9), 1, [0, 5.5, 0]]; }),
    [new THREE.ConeGeometry(0.3, 1.2, 6).translate(0, 10.0, 0), 1, [0, 5.5, 0]],
  ], 0.35);
  const treeVS = (kind: number, shrub: boolean) =>/* glsl */`
  attribute vec3 corner;
  varying float vTint, vY;
  // A card's corner, and its seed; the seed is below zero off the cards.
  varying vec3 vCd;
  // The point in the crown's own space: 1 at its outer surface.
  varying vec3 vLc;
  // The broadleaf form: 0 common, 1 wide, 2 poplar, 3 birch.
  varying float vVar;
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float kind = floor(q.w / 10.0), sc = q.w - kind * 10.0;
    ${shrub ? '' : `if (kind != ${kind}.0) { ${HIDE} }`}
    float yaw = hash1(q.xz * 0.013) * 6.283, c = cos(yaw), s = sin(yaw);
    mat2 R = mat2(c, -s, s, c);
    vec3 p = position * sc;
    vVar = 0.0;
    vec2 S = vec2(1.0);
    ${kind === 0 && !shrub ? `
    // Four forms share one mesh: the crown stretches from its base, 3 m up.
    float fv = hash1(q.xz * 0.31 + 2.7);
    vVar = fv < 0.55 ? 0.0 : fv < 0.7 ? 1.0 : fv < 0.85 ? 2.0 : 3.0;
    S = vVar == 1.0 ? vec2(1.3, 0.9) : vVar == 2.0 ? vec2(0.42, 1.65) : vVar == 3.0 ? vec2(0.72, 1.15) : vec2(1.0);
    if (part > 0.5) { p.xz *= S.x; p.y = 3.0 * sc + (p.y - 3.0 * sc) * S.y; }` : ''}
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
    }
    vLc = (position - vec3(0.0, ${shrub ? '3.6' : '4.8'}, 0.0)) / 3.6;
    vLc.xz = R * vLc.xz;
    vN = n;
    vPart = part;
    vTint = hash1(q.xz * 0.071);
    vY = position.y / 10.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`;
  const treeFS = (kind: number) =>/* glsl */`
  varying float vTint, vY;
  varying vec3 vCd, vLc;
  varying float vVar;
  void main() {
    if (vCd.z >= 0.0) {
      // A card shows a clump of leaves: five discs with a ragged rim.
      float m = -1.0;
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        vec2 c = (vec2(hash1(vec2(vCd.z * 91.0 + fi, 3.1)), hash1(vec2(vCd.z * 37.0 + fi, 7.7))) - 0.5) * 0.9;
        m = max(m, 1.0 - length(vCd.xy - c) / (0.35 + 0.2 * hash1(vec2(vCd.z * 13.0 + fi, 1.3))));
      }
      m += (vnoise(vCd.xy * 5.0 + vCd.z * 50.0) - 0.5) * 0.5 + (vnoise(vCd.xy * 13.0 + vCd.z * 20.0) - 0.5) * 0.3;
      if (m < 0.0) discard;
    }
    vec3 N = normalize(vN);
    vec3 alb = vec3(0.12, 0.085, 0.055);
    if (vPart > 0.5) {
      alb = ${kind === 1 ? 'mix(vec3(0.035, 0.07, 0.04), vec3(0.055, 0.095, 0.045), vTint)' : 'mix(vec3(0.07, 0.125, 0.04), vec3(0.12, 0.16, 0.05), vTint)'};
      // Clumps of leaves, faded before they can shimmer.
      float cl = vnoise(vP.xz * 1.3 + vP.y * 0.9);
      alb *= 0.9 + 0.2 * mix(cl, 0.5, smoothstep(0.3, 0.9, length(fwidth(vP.xz * 1.3))));
    }
    ${kind === 1 ? '' : `
    // Birch leaves are light and yellow; poplar leaves dark and a little blue.
    if (vVar > 2.5) alb = vPart > 0.5 ? alb * vec3(1.15, 1.12, 1.0) + vec3(0.02, 0.025, 0.0) : vec3(0.46, 0.45, 0.42) * (0.55 + 0.45 * step(0.3, vnoise(vec2(vP.y * 7.0, vP.x * 3.0 + vP.z * 3.0))));
    else if (vVar > 1.5 && vPart > 0.5) alb *= vec3(0.8, 0.9, 1.0);`}
    // The lower crown and the trunk see less sky.
    float ao = smoothstep(0.0, 0.8, vY);
    ${kind === 1 ? '' : `
    // Leaves deep in the crown see little sky.
    float rr = length(vLc), cav = smoothstep(0.3, 0.95, rr) * step(0.5, vPart) + step(vPart, 0.5);
    ao *= mix(0.4, 1.0, cav);`}
    vec3 c = propLit(vP, N, alb, ao, vPart * 0.6);
    ${kind === 1 ? '' : `
    // The crown shades its own far side; the sunward edge keeps full light.
    float sunSide = smoothstep(-0.5, 0.6, dot(vLc / max(rr, 1e-3), uSun));
    c *= mix(1.0, mix(0.5, 1.0, sunSide) * mix(0.7, 1.0, cav), uDay * step(0.5, vPart));`}
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
  }`;
  kind('tree:leafy');
  propMesh(leafy, trees, treeVS(0, false), treeFS(0), { keep: w => w < 10 });
  kind('tree:spruce');
  propMesh(spruce, trees, treeVS(1, false), treeFS(1), { keep: w => w >= 10 });
  const bush = crown.map(([r, x, y, z]) => [r, x, y - 1.2, z]);
  kind('shrub');
  propMesh(withCards(joinParts(bush.map(([r, x, y, z]) => [new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), 1, [0, 3.6, 0]]), 0.6), bush, [0, 3.6, 0]), shrubs, treeVS(0, true), treeFS(0));
}
