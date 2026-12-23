// The near aircraft as three.js meshes, drawn into the outside target.
// The outside shader draws the sky, the land and the clouds there first.
import * as THREE from 'three';
import { lookup } from '../../shared/skybake.js';
import { Z_ROOT, Z_FOLD, TIP_SPAN, WINGLET, camber, edges, frame, half, skin } from './wingplan.js';
import { RUSH_FOG, rushUniforms } from '../../shared/fogvolume.js';
import { FOG_SHADE } from './shader.js';
import { shIrradiance, type Probe } from './probe.js';
import { SKIN_FN, SKIN_GLSL, stencilSheet } from './wingskin.js';

type Vec3 = [number, number, number];
type SurfVec3 = THREE.Vector3 & { surf?: Vec3 };
export interface WingSky {
  b: { L: Float32Array; T: Float32Array };
  sunAz: number[];
  sun: Vec3;
  sunL: number[];
  h: { floor: number[] };
}
export interface WingCreateOpts {
  renderer: THREE.WebGLRenderer;
  NAC: { a: number[]; b: number[]; r: number };
  // The span of each flap-track fairing.
  FAIR_Z: number[];
  noiseTex: THREE.Texture | null;
  WING_LIGHT: { p: Vec3; aim: Vec3; k: number };
}
export interface WingUpdateOpts {
  basis: { R: Vec3; U: Vec3; F: Vec3; focal: number };
  bank: number; pitch?: number; sky: WingSky; HOR: number; W: number; H: number; t: number;
  flash: number; strobe: number; tip: Vec3; turb: number;
  bolt: { level: number; dir: THREE.Vector3 } | null;
  fogLevel?: number; wet?: number; veil?: number; storm?: number; wisp?: Vec3; rush?: Record<string, number>;
  // A sub-pixel shift of the camera, in target pixels, with the target's size.
  jitter?: [number, number, number, number];
  // How much cloud lies below, 0 to 1.
  cover?: number;
  shake?: boolean; gust?: number; seatDx?: number; nav?: Vec3; beam?: number;
  elmo?: number; lamp?: number; mirror?: boolean; fogSun?: number[];
  probe?: Probe | null;
  // Light passes between the wing and the winglet.
  share?: boolean;
}

const V = (x: number, y: number, z: number): SurfVec3 => new THREE.Vector3(x, y, z);

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

// Lofts closed sections into one mesh, with caps at both ends.
// Every section runs the same way round, so one test sets the winding for all.
function loft(sections: SurfVec3[][]) {
  const M = sections[0].length, pos: number[] = [], idx: number[] = [];
  const cen = sections.map(s => s.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / M));
  // A point may carry its place on the skin: chord fraction, span, chord.
  const surf: number[] = [], sf = (p: SurfVec3) => surf.push(...(p.surf || [0, 0, -1]));
  sections.forEach(s => s.forEach(p => { pos.push(p.x, p.y, p.z); sf(p); }));
  const P = (i: number) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a: number, b: number, c: number, out: THREE.Vector3) => {
    const n = P(b).sub(P(a)).cross(P(c).sub(P(a)));
    idx.push(...(n.dot(out) >= 0 ? [a, b, c] : [a, c, b]));
  };
  const quads: number[][] = [];
  let sum = 0;
  for (let j = 0; j < sections.length - 1; j++) for (let k = 0; k < M; k++) {
    const a = j * M + k, b = j * M + (k + 1) % M, c = a + M, d = b + M;
    const mid = P(a).add(P(d)).multiplyScalar(0.5), out = mid.sub(cen[j].clone().lerp(cen[j + 1], 0.5));
    sum += P(d).sub(P(a)).cross(P(c).sub(P(b))).dot(out);
    quads.push([a, b, c, d]);
  }
  quads.forEach(([a, b, c, d]) => idx.push(...(sum >= 0 ? [a, b, d, a, d, c] : [a, d, b, a, c, d])));
  // Each cap zips the upper and lower skins together, inside the outline.
  // A centre fan would spill past thin, cambered sections.
  // The caps take their own vertices, so their normals stay off the skin.
  const axis = cen[cen.length - 1].clone().sub(cen[0]);
  const sideN = idx.length;
  ([[0, axis.clone().negate()], [sections.length - 1, axis]] as [number, THREE.Vector3][]).forEach(([j, out]) => {
    const c0 = pos.length / 3;
    sections[j].forEach(p => { pos.push(p.x, p.y, p.z); sf(p); });
    let i = 0, k = M - 1, up = true;
    while (k - i > 1) {
      if (up) { tri(c0 + i, c0 + i + 1, c0 + k, out); i++; } else { tri(c0 + i, c0 + k - 1, c0 + k, out); k--; }
      up = !up;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSurf', new THREE.Float32BufferAttribute(surf, 3));
  g.setIndex(idx);
  g.userData.loft = true;
  // Group 0 is the skin; group 1 is the end caps, the seam faces.
  g.addGroup(0, sideN, 0); g.addGroup(sideN, idx.length - sideN, 1);
  g.computeVertexNormals();
  return g;
}

// Fog streaks and wing flex, shared by every aircraft material.
// The outside pass marches the same fog, so the two meet seamlessly.
const FOG_U = {
  uFogN: { value: null as THREE.Texture | null }, uFogLvl: { value: 0 }, uFogWisp: { value: V(0, 0, 0) },
  uRfFlow: { value: V(1, 0, 0) }, uRfTravel: { value: 0 },
  ...Object.fromEntries(Object.entries(rushUniforms()).map(([k, value]) => [k, { value }])),
  uUpW: { value: V(0, 1, 0) }, uSpanW: { value: V(0, 0, 1) }, uFlex: { value: new THREE.Vector2() },
  uTipP: { value: V(0, 0, 0) }, uStrobeL: { value: 0 }, uNavL: { value: V(1, 0.1, 0.05) },
  uStencil: { value: null as THREE.Texture | null }, uFlip: { value: 1 },
  uSH: { value: Array.from({ length: 9 }, () => V(0, 0, 0)) }, uProbeK: { value: 0 },
  uTopB: { value: V(0, 0, 0) }, uLetB: { value: V(0, 0, 0) },
};
// The wing's joints, in chord fractions and span metres.
// The slats end at SLAT; the spoilers run from SPOIL to LIP; the flap nose sits at FLAP.
const SLAT = 0.135, SLAT_LOW = 0.05, SPOIL = 0.6, SPAR = 0.7, FLAP = 0.715, LIP = 0.765;
const Z_SLAT = 2.0, Z_AIL = 23.4;
// The bare middle runs between these chord fractions, out to BARE_Z.
const BARE0 = 0.16, BARE1 = 0.585, BARE_Z = 22.4;
const WING_DEFS = Object.entries({ SLAT, SPOIL, LIP, Z_SLAT, Z_AIL, TIP_SPAN, BARE0, BARE1, BARE_Z }).map(([k, v]) => `\n#define ${k} ${v.toFixed(4)}`).join('');
// The wing bends in its first two modes; s runs root to tip.
const BEND_GLSL = `
float bendAt(float span) {
  float s = clamp((span - 1.2) / 24.0, 0.0, 1.1);
  return uFlex.x * s * s + uFlex.y * s * s * (1.0 - s) * 4.0;
}`;
function fogFlex(m: THREE.Material, painted = false, gapPart = false) {
  // Each variant of the patch needs its own compiled program.
  m.customProgramCacheKey = () => `wing-${painted}-${gapPart}`;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, FOG_U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform vec3 uUpW, uSpanW; uniform vec2 uFlex;
attribute vec3 aSurf;
varying vec3 vFogW, vSurf;${BEND_GLSL}`)
      .replace('#include <project_vertex>', `vec4 wpos = modelMatrix * vec4(transformed, 1.0);
wpos.xyz += uUpW * bendAt(dot(wpos.xyz, uSpanW));
vFogW = wpos.xyz; vSurf = aSurf;
vec4 mvPosition = viewMatrix * wpos;
gl_Position = projectionMatrix * mvPosition;`);
    if (painted) sh.fragmentShader = sh.fragmentShader
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>${SKIN_GLSL}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  normal = normalize(normal + 0.012 * (viewMatrix * vec4(vec3(skinG.x, 0.0, 0.0) + uSpanW * skinG.y, 0.0)).xyz);`)
      // A gap takes less sky light and mirrors less sky.
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  reflectedLight.indirectDiffuse *= skinOcc; reflectedLight.indirectSpecular *= skinOcc;
  // A high sun lights the rims evenly, so they show again.
  skinHide = mix(skinHide, 1.0, smoothstep(0.15, 0.5, dot(normal, directionalLights[0].direction)));
  reflectedLight.directDiffuse *= skinHide; reflectedLight.directSpecular *= skinHide;
  #ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect *= skinOcc; clearcoatSpecularDirect *= skinHide;
  #endif`)
      // Bare metal carries no clear coat.
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
  #ifdef USE_CLEARCOAT
  // The dry bare middle is dull; the film of rain covers it as well.
  material.clearcoat *= (1.0 - skinLip) * mix(1.0, smoothstep(0.2, 0.9, material.clearcoat), skinBare);
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      // The live probe takes the place of the still sky's soft light.
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  vec3 wn = inverseTransformDirection(geometryNormal, viewMatrix), pl = max(getLightProbeIrradiance(uSH, geometryNormal), 0.0);
  // Side and lower faces sit in the joints, in shade.
  float gap = ${painted ? 'vSurf.z > 0.0 && dot(vFogW, uSpanW) < ' + Z_FOLD.toFixed(1) + ' ? smoothstep(0.1, 0.7, dot(wn, uUpW)) : 1.0' : gapPart ? '0.0' : '1.0'};
  iblIrradiance = mix(iblIrradiance, pl * mix(0.15, 1.0, gap), uProbeK);
  // The winglet and the wing's top face each other at the fold.
  // Each lights the other by the share of view it fills.
  float up = max(dot(vFogW, uUpW) + 0.3, 0.0), inb = max(${(Z_FOLD + 2).toFixed(1)} - dot(vFogW, uSpanW), 0.0);
  iblIrradiance += uTopB * max(-dot(wn, uSpanW), 0.0) * 0.5 * (1.0 - up / sqrt(up * up + 4.0));
  iblIrradiance += uLetB * max(dot(wn, uUpW), 0.0) * 0.5 * (1.0 - inb / sqrt(inb * inb + 6.0)) * 1.5 / sqrt(2.25 + inb * inb);`)
      .replace('#include <common>', `#include <common>${WING_DEFS}
uniform highp sampler3D uFogN; uniform float uFogLvl; uniform vec3 uFogWisp;
uniform vec3 uTipP, uNavL; uniform float uStrobeL;
${RUSH_FOG}
vec4 rfNoise(vec3 s) { return textureLod(uFogN, s, 0.0); }
float rfGust(float u) { return 0.0; }
${FOG_SHADE}
vec3 rfAir;
// The outside pass uses the same two falloffs for the tip lights.
vec3 rfLight(vec3 p, vec3 d, float t, float g, float fine) {
  float ft = length(p - uFogWisp - uTipP);
  return rfAir * fogShade(p) + vec3(0.9, 0.95, 1.0) * uStrobeL * 3.0 * exp(-ft / 6.0) + uNavL * 0.03 / (1.0 + ft * ft / 4.0);
}
uniform vec3 uSpanW, uUpW, uSH[9], uTopB, uLetB; uniform float uProbeK;
varying vec3 vFogW, vSurf;${painted ? SKIN_FN : ''}`)
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
  float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  // Rushing fog between the eye and the skin veils the wing.
  vec4 near = vec4(0.0, 0.0, 0.0, 1.0);
  if (uFogLvl > 0.05) {
    float L = length(vFogW);
    rfAir = fogColor;
    near = rfMarch(uFogWisp, vFogW / L, L, 0.5);
    // The murk fills only what the near fog leaves clear.
    fogFactor = max(fogFactor - 1.0 + near.a, 0.0) / max(near.a, 1e-3);
  }
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor) * near.a + near.rgb;
#endif`);
  };
}

// The shadow pass bends the wing as the colour pass does.
// An unbent caster throws false shade on the flexed skin.
const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
depthMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, FOG_U);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
uniform vec3 uUpW, uSpanW; uniform vec2 uFlex;${BEND_GLSL}`)
    .replace('#include <project_vertex>', `vec4 wpos = modelMatrix * vec4(transformed, 1.0);
wpos.xyz += uUpW * bendAt(dot(wpos.xyz, uSpanW));
vec4 mvPosition = viewMatrix * wpos;
gl_Position = projectionMatrix * mvPosition;`);
};

export function createWing3({ renderer, NAC, FAIR_Z, noiseTex, WING_LIGHT }: WingCreateOpts) {
  FOG_U.uFogN.value = noiseTex;
  FOG_U.uStencil.value = stencilSheet(renderer);

  // A skin point, with its place for the paint.
  const at = (s: number, z: number, side: number): SurfVec3 => {
    const p = V(...skin(s, z, side));
    p.surf = [s, z, frame(z).c];
    return p;
  };
  // The same point, moved d metres into the wing along the skin's normal.
  const inset = (s: number, z: number, side: number, d: number): SurfVec3 => {
    const p = at(s, z, side), h = 0.002;
    const a = s < h ? at(h, z, -side) : at(s - h, z, side), b = at(Math.min(s + h, 1), z, side), l = Math.hypot(b.x - a.x, b.y - a.y);
    p.x -= side * (b.y - a.y) / l * d; p.y += side * (b.x - a.x) / l * d;
    return p;
  };
  // Stations from a to b, close together at both ends.
  const cosine = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, k) => a + (b - a) * (1 - Math.cos(Math.PI * k / n)) / 2);
  const span = (z0: number, z1: number, step = 0.4) => {
    const n = Math.ceil((z1 - z0) / step);
    return Array.from({ length: n + 1 }, (_, i) => lerp(z0, z1, i / n));
  };
  // Upper points run aft, lower points run forward: one closed ring.
  const ring = (ss: number[], pt: (s: number, side: number) => SurfVec3) => [...ss.map(s => pt(s, 1)), ...ss.slice(1).reverse().map(s => pt(s, -1))];

  // The main box, from the nose to the rear spar.
  // Behind a slat the nose sits 3 cm deep, and the skin rises to its true line aft.
  const BOX_S = [...cosine(0, SLAT - 0.012, 9), SLAT - 0.004, SLAT, ...cosine(SLAT, SPOIL - 0.003, 16).slice(1), SPOIL - 0.001, SPOIL + 0.002, 0.65, SPAR];
  const boxPart = (z0: number, z1: number, slatted: boolean) => loft(span(z0, z1).map(z => {
    const c = frame(z).c;
    return ring(BOX_S, (s, side) => {
      // Under the spoilers the skin sinks into a well.
      if (side > 0 && s > SPOIL) return inset(s, z, side, 0.04);
      if (!slatted) return at(s, z, side);
      const end = side > 0 ? SLAT : SLAT_LOW, aft = (s - end) * c;
      return inset(s, z, side, aft < -0.01 ? 0.03 : 0.02 * (1 - Math.min(1, Math.max(0, aft / 0.45))) ** 2);
    });
  }));
  // A slat: a thin shell round the nose, on the wing's true line.
  // Its upper edge thins to 6 mm, so a fine step shows behind it.
  const slat = (z0: number, z1: number) => loft(span(z0, z1).map(z => {
    const up = cosine(0, SLAT, 12).slice(1).reverse(), low = cosine(0, SLAT_LOW, 7);
    const path: [number, number][] = [...up.map(s => [s, 1] as [number, number]), ...low.map(s => [s, -1] as [number, number])];
    const deep = (s: number, side: number) => 0.006 + 0.018 * Math.min(1, ((side > 0 ? SLAT : SLAT_LOW) - s) / 0.03);
    return [...path.map(([s, side]) => at(s, z, side)), ...path.slice().reverse().map(([s, side]) => inset(s, z, side, deep(s, side)))];
  }));
  // A thin plate on the upper skin: a spoiler, or the fixed shroud.
  // Past the rear spar it overhangs the flap nose as the cove lip.
  // Close stations at its rims keep them crisp; only the lip has a bevel.
  // A bevel at the hinge would catch a low sun as a row of dots.
  const plate = (s0: number, s1: number, z0: number, z1: number, deep = 0) => loft(span(z0, z1).map(z => {
    const c = frame(z).c, ss = [s0, ...Array.from({ length: 9 }, (_, k) => lerp(s0 + 0.001 / c, s1 - 0.008 / c, k / 8)), s1];
    const up = ss.map((s, i) => inset(s, z, 1, deep + (i === ss.length - 1 ? 0.004 : 0)));
    return [...up, ...ss.slice().reverse().map(s => inset(s, z, 1, deep + 0.016))];
  }));
  // A flap: the wing's own skin aft of s0, with an elliptic nose.
  // The nose drops 5 cm under the lip and meets the true line at the trailing edge.
  const DROP = 0.05;
  const flapSection = (s0: number, z: number) => {
    const nose = (1 - s0) * 0.16;
    return ring(cosine(s0, 1, 20), (s, side) => {
      const u = at(s, z, 1), l = at(s, z, -1), x = Math.min(1, (s - s0) / nose);
      const p = V(u.x, (u.y + l.y) / 2 - DROP * (1 - (s - s0) / (1 - s0)) + side * (u.y - l.y) / 2 * Math.sqrt(x * (2 - x)), z);
      p.surf = u.surf;
      return p;
    });
  };
  const flap = (s0: number, z0: number, z1: number) => loft(span(z0, z1, 0.3).map(z => flapSection(s0, z)));

  // Grey polyurethane topcoat: a soft sheen when dry, a glossy film in rain.
  const DRY = { roughness: 0.46, clearcoat: 0.6, clearcoatRoughness: 0.24 };
  const WET = { roughness: 0.38, clearcoat: 1.0, clearcoatRoughness: 0.06 };
  const paint = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.34, 0.35, 0.37), ...DRY });
  const flapPaint = paint.clone() as THREE.MeshPhysicalMaterial; flapPaint.color.setRGB(0.3, 0.31, 0.33);
  const dark = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.6, metalness: 0.4 });
  const metal = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.7, 0.7, 0.72), roughness: 0.22, metalness: 1 });

  const air = new THREE.Group();
  // Seam faces sit in the gaps, out of the light.
  const seam = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.05, 0.05, 0.055), roughness: 0.8 });
  // Every material writes alpha 0: the cabin pass reads it as no sky.
  // The shadow pass draws front faces, as the mesh mirror flips them.
  [paint, flapPaint, dark, metal, seam].forEach(m => {
    Object.assign(m, {
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor, shadowSide: THREE.FrontSide,
    });
    fogFlex(m, m === paint || m === flapPaint, m === seam);
  });
  // The view's axes are left-handed, so the camera matrix mirrors.
  // Each mesh mirrors its geometry and its scale: the world stays put.
  // The negative scale tells three.js to flip the front face.
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material = paint, parent: THREE.Object3D = air) => {
    geo.scale(1, 1, -1);
    // Parts off the wing carry no skin detail.
    if (!geo.attributes.aSurf) geo.setAttribute('aSurf', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(-1), 3));
    const m = new THREE.Mesh(geo, geo.userData.loft ? [mat, seam] : mat);
    m.customDepthMaterial = depthMat;
    m.scale.z = -1;
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  // The nose is fixed at the root, over the engine pylon and past the last slat.
  const Z0 = Z_ROOT;
  ([[Z0, Z_SLAT, false], [Z_SLAT, 6.7, true], [6.7, 8.3, false], [8.3, 23.1, true], [23.1, Z_AIL, false]] as [number, number, boolean][])
    .forEach(([a, b, s]) => add(boxPart(a, b, s)));
  // Seven slats, two inboard of the engine and five outboard, 3 cm apart.
  [[2.0, 4.35], [4.35, 6.7], [8.3, 11.26], [11.26, 14.22], [14.22, 17.18], [17.18, 20.14], [20.14, 23.1]]
    .forEach(([a, b]) => add(slat(a + 0.015, b - 0.015)));
  // Each moving surface turns about its hinge line.
  // The role sets how it answers the bank.
  const hinged: { piv: THREE.Group; axis: THREE.Vector3; role: string; ph: number }[] = [];
  const hinge = (geo: THREE.BufferGeometry, a: THREE.Vector3, b: THREE.Vector3, mat: THREE.Material, role: string) => {
    const piv = new THREE.Group(); piv.position.copy(a); air.add(piv);
    geo.translate(-a.x, -a.y, -a.z);
    add(geo, mat, piv);
    hinged.push({ piv, axis: b.clone().sub(a).normalize(), role, ph: hinged.length * 2.39 });
    return piv;
  };
  // Flap hinges sit on the nose's centre line.
  const noseAt = (z: number) => at(FLAP + 0.02, z, 1).lerp(at(FLAP + 0.02, z, -1), 0.5).add(V(0, -DROP, 0));
  const flapPart = (z0: number, z1: number, role: string) => hinge(flap(FLAP, z0, z1), noseAt(z0), noseAt(z1), flapPaint, role);
  // Seams between surfaces are 3 cm wide.
  flapPart(Z0 + 0.3, 7.985, 'flap');
  flapPart(8.015, 9.785, 'flaperon');
  flapPart(9.815, 17.385, 'flap');
  flapPart(17.415, 23.3, 'aileron');
  // Seven spoilers form the cove lip over the flaps; fixed shroud elsewhere.
  const cuts = [2.0, 4.2, 6.4, 8.6, 10.8, 13.0, 15.2, 17.4];
  for (let i = 0; i < cuts.length - 1; i++) {
    const z0 = cuts[i] + 0.025, z1 = cuts[i + 1] - 0.025;
    const piv = hinge(plate(SPOIL, LIP, z0, z1), at(SPOIL, z0, 1), at(SPOIL, z1, 1), paint, 'spoiler');
    // A dark seal on the outboard edge fills the gap and turns with the spoiler.
    // Without it, the sun reaches the flap nose and shows as white dashes.
    add(plate(SPOIL, LIP, z1, z1 + 0.05, 0.006).translate(-piv.position.x, -piv.position.y, -piv.position.z), seam, piv);
  }
  add(plate(SPOIL, LIP, Z0, 1.975));
  add(plate(SPOIL, LIP, 1.975, 2.025, 0.006), seam);
  add(plate(SPOIL, LIP, 17.425, Z_AIL - 0.015));
  // The well's floor is dark, so the gaps between the spoilers read as gaps.
  add(plate(SPOIL, SPAR, Z0, Z_AIL, 0.022), seam);

  // The tip past the aileron and the winglet are one skin, so no joint shows.
  // The section planes lean from upright to the fold's own slope before it starts.
  const tipS = cosine(0, 1, 22), w0 = WINGLET(0), lean0 = Math.atan2(-w0.nz, w0.ny);
  const tipRing = (le: number, c: number, y: number, z: number, lean: number, th: number, cam: number, sp: number) => ring(tipS, (s, side) => {
    const h = (cam * camber(s) + side * th * half(s)) * c;
    const p = V(le - s * c, y + Math.cos(lean) * h, z - Math.sin(lean) * h);
    p.surf = [s, sp, c];
    return p;
  });
  add(loft([
    ...span(Z_AIL, Z_FOLD, 0.15).slice(0, -1).map(z => { const f = frame(z); return tipRing(f.le, f.c, f.yc, z, lean0 * (z - Z_AIL) / (Z_FOLD - Z_AIL), f.t, 1, z); }),
    ...Array.from({ length: 41 }, (_, i) => {
      const u = i / 40, w = WINGLET(u);
      return tipRing(w.le, w.c, w.y, w.z, Math.atan2(-w.nz, w.ny), lerp(0.1, 0.08, u), 1 - Math.min(1, u * 2), lerp(Z_FOLD, TIP_SPAN, u));
    }),
  ]));

  // Static wicks: thin rods aft of the outer trailing edges.
  // They bleed charge into the air, so St Elmo's fire burns at their tips.
  const WICK = 0.18;
  const wickTips: THREE.Object3D[] = [];
  // Each fire point holds its streamer length in m and its heading.
  const fire = (at: THREE.Vector3, len: number, dir: THREE.Vector3, parent: THREE.Object3D = air) => {
    const o = new THREE.Object3D();
    o.position.copy(at); o.userData = { len, dir: dir.normalize() };
    parent.add(o); wickTips.push(o);
  };
  const wick = (base: THREE.Vector3, parent: THREE.Object3D = air) => {
    const g = new THREE.CylinderGeometry(0.003, 0.005, WICK, 6);
    g.rotateZ(Math.PI / 2);
    g.translate(base.x - WICK / 2 + 0.03, base.y, base.z);
    add(g, dark, parent);
    fire(V(base.x - WICK + 0.03, base.y, base.z), 0.7, V(-1, 0, 0), parent);
  };
  // The aileron carries three; they turn with it.
  const ail = hinged.find(h => h.role === 'aileron')!.piv;
  [18.6, 20.4, 22.2].forEach(z => {
    const te = at(1, z, 1).lerp(at(1, z, -1), 0.5);
    wick(te.sub(ail.position), ail);
  });
  // One on the fixed tip, three up the winglet's trailing edge.
  wick(at(1, 23.8, 1).lerp(at(1, 23.8, -1), 0.5));
  [0.4, 0.7, 0.97].forEach(u => { const w = WINGLET(u); wick(V(w.le - w.c, w.y, w.z)); });
  // The fire also sits on the winglet's sharp edge, in shorter tufts.
  [0.3, 0.5, 0.6, 0.8, 0.88].forEach(u => { const w = WINGLET(u); fire(V(w.le - w.c, w.y, w.z), 0.35, V(-1, 0.3, 0)); });
  // The winglet's point carries the longest streamers.
  { const w = WINGLET(1); fire(V(w.le - w.c, w.y, w.z), 0.9, V(-0.8, 1, 0.1)); }

  // The nacelle hangs on a pylon, clear of the lower skin.
  const nz = NAC.a[2], low = at(0.15, nz, -1).y;
  const ny = low - 0.45 - NAC.r, L = NAC.b[0] - NAC.a[0] + 1.2, nx = NAC.a[0] + 0.6;
  const prof: [number, number][] = [[0.55, 0], [0.75, 0.5], [1.15, 1.6], [1.4, 3.2], [1.45, L - 1], [1.42, L - 0.3], [1.3, L], [1.15, L - 0.15]];
  const nac = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * NAC.r / 1.45, y)), 48);
  nac.rotateZ(-Math.PI / 2); nac.translate(nx, ny, nz);
  add(nac, paint);
  const fan = new THREE.CircleGeometry(NAC.r * 0.8, 40); fan.rotateY(Math.PI / 2); fan.translate(nx + L - 0.35, ny, nz);
  add(fan, dark);
  const spin = new THREE.ConeGeometry(0.35, 0.6, 24); spin.rotateZ(-Math.PI / 2); spin.translate(nx + L - 0.1, ny, nz);
  add(spin, metal);
  const nozzle = new THREE.ConeGeometry(0.42, 1.0, 24); nozzle.rotateZ(Math.PI / 2); nozzle.translate(nx - 0.45, ny, nz);
  add(nozzle, metal);
  const pyl = new THREE.BoxGeometry(5.4, low - ny + 0.3, 0.32); pyl.translate(nx + 1.6, (low + ny) / 2 + 0.1, nz);
  add(pyl, paint);

  // Flap-track fairings: deep, narrow canoes under the flaps.
  // Each hangs from the lower skin and ends in a point aft of the trailing edge.
  FAIR_Z.forEach(z => {
    const { le, c } = frame(z), te = edges(z)[1], k = 0.55 + 0.45 * Math.min(1, c / 6);
    const x0 = le - 0.5 * c, x1 = te - 1.25 * k;
    add(loft(Array.from({ length: 34 }, (_, i) => {
      const u = 0.002 + 0.996 * (1 - Math.cos(Math.PI * i / 33)) / 2, x = lerp(x0, x1, u);
      // Full at 45 percent of its length, blunt ahead and fine aft.
      const f = u < 0.45 ? Math.sqrt(1 - (1 - u / 0.45) ** 2) : Math.cos(Math.PI / 2 * (u - 0.45) / 0.55) ** 0.9;
      const s = Math.min(1, (le - x) / c), up = skin(s, z, 1)[1], low = skin(s, z, -1)[1];
      // The top hides in the wing, but never comes out above it.
      const top = low + Math.min(0.1, (up - low) * 0.4) - 0.05 * Math.max(0, (s - 0.85) / 0.15) - 0.1 * Math.max(0, te - x);
      const hh = Math.max(0.33 * k * f, 0.003), hw = Math.max(0.21 * k * f, 0.003);
      return Array.from({ length: 28 }, (_, j) => {
        const a = 2 * Math.PI * j / 28, ca = Math.cos(a), sa = Math.sin(a);
        // A rounded box: flat sides over a round keel.
        return V(x, top - hh + hh * Math.sign(sa) * Math.abs(sa) ** 0.8, z + hw * Math.sign(ca) * Math.abs(ca) ** 0.8);
      });
    })), flapPaint);
  });

  const scene = new THREE.Scene();
  scene.add(air);
  // St Elmo's fire: thin streamers fan out from each sharp point.
  // It adds light and leaves alpha alone, so the cabin pass still sees no sky.
  const nFire = wickTips.length, SPAN = 2;
  const brushPos = new Float32Array(nFire * 3), brushDir = new Float32Array(nFire * 3);
  const brushGeo = new THREE.BufferGeometry();
  brushGeo.setAttribute('position', new THREE.BufferAttribute(brushPos, 3));
  brushGeo.setAttribute('aDir', new THREE.BufferAttribute(brushDir, 3));
  brushGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(wickTips.map((_, i) => i * 1.37 + 0.4), 1));
  brushGeo.setAttribute('aLen', new THREE.Float32BufferAttribute(wickTips.map(o => o.userData.len), 1));
  const BRUSH = { uElmo: { value: 0 }, uT: { value: 0 }, uPx: { value: 300 } };
  const brushes = new THREE.Points(brushGeo, new THREE.ShaderMaterial({
    uniforms: BRUSH, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `uniform float uPx; attribute float aSeed, aLen; attribute vec3 aDir;
varying float vSeed, vLen, vM; varying vec2 vDir;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  // The depth stands 0.8 m nearer, so the glow veils the skin.
  vec4 fore = projectionMatrix * vec4(mv.xy, mv.z + 0.8, 1.0);
  gl_Position.z = fore.z / fore.w * gl_Position.w;
  gl_PointSize = clamp(uPx * ${SPAN.toFixed(1)} / max(-mv.z, 0.5), 8.0, 400.0);
  // vM is the size of one pixel in m.
  vM = ${SPAN.toFixed(1)} / gl_PointSize;
  vDir = (viewMatrix * vec4(aDir, 0.0)).xy;
  vSeed = aSeed; vLen = aLen;
}`,
    fragmentShader: `uniform float uElmo, uT; varying float vSeed, vLen, vM; varying vec2 vDir;
float h(float a, float b) { return fract(sin(dot(vec2(a, b), vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 q = (gl_PointCoord * 2.0 - 1.0) * vec2(1.0, -1.0) * ${(SPAN / 2).toFixed(1)};
  float r = length(q);
  // The fire hops: each point burns for about a second, then rests.
  float s = uT * 0.9 + vSeed * 3.7, f = fract(s);
  float act = step(0.45, h(floor(s), vSeed)) * smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.7, f);
  // Each burn has its own strength.
  act *= 0.35 + 0.65 * h(floor(s), vSeed + 0.5);
  // A strike lights them all.
  float on = max(act, smoothstep(1.0, 1.5, uElmo));
  if (on < 0.002) discard;
  vec2 d = normalize(vDir + 1e-4);
  float line = 0.0;
  for (int i = 0; i < 9; i++) {
    float n = vSeed * 7.0 + float(i) * 1.7;
    // Each streamer jumps to a new path about 12 times a second.
    float k = floor(uT * (9.0 + 6.0 * h(n, 1.0)) + 9.0 * h(n, 2.0));
    float a = (h(k, n) - 0.5) * 2.3, L = vLen * (0.35 + 0.65 * h(k, n + 0.3));
    vec2 e = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
    float x = dot(q, e), y = dot(q, vec2(-e.y, e.x)), u = x / L;
    // The path bends more toward its end.
    y += L * 0.1 * u * sin(u * 7.0 + 6.3 * h(k, n + 0.6));
    float w = max(0.75 * vM, 0.004 + 0.012 * u);
    line += step(0.3, h(k, n + 0.9)) * step(0.0, x) * exp(-y * y / (w * w)) * pow(max(1.0 - u, 0.0), 0.9);
  }
  float c = max(0.9 * vM, 0.012), core = exp(-r * r / (c * c));
  // The fog round the point takes a faint glow.
  float flick = 0.7 + 0.3 * h(floor(uT * 17.0), vSeed);
  float halo = (0.08 * exp(-r / 0.12) + 0.045 * exp(-r / 0.35)) * smoothstep(${(SPAN / 2).toFixed(1)}, ${(SPAN / 4).toFixed(1)}, r) * flick;
  vec3 violet = vec3(0.42, 0.36, 1.0);
  vec3 col = violet * (line * 0.5 + halo) + vec3(0.7, 0.66, 1.0) * core * 0.16 * flick;
  gl_FragColor = vec4(col * on * uElmo, 0.0);
}`,
  }));
  brushes.frustumCulled = false; brushes.visible = false;
  // The brushes draw after the outside pass, which fills every bare pixel.
  // The wing's depth still hides a brush behind it.
  const glow = new THREE.Scene();
  glow.add(brushes);
  const sun = new THREE.DirectionalLight(0xffffff, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 120 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const flashL = new THREE.AmbientLight(0xb8bdff, 0);
  scene.add(flashL);
  // The nearest bright flash lights the skin from its own side.
  // A flash is a glowing cloud kilometres wide, not a point.
  // So most of its light is soft fill, which gives no hot spots.
  const boltL = new THREE.DirectionalLight(0xc8ccff, 0);
  const boltH = new THREE.HemisphereLight(0xc8ccff, 0x0c0d14, 0);
  scene.add(boltL, boltL.target, boltH);
  // The sunlit deck and land below fill the faces that the sun misses.
  // Only the ground half shines, so upper skins take none of it.
  const bounce = new THREE.HemisphereLight(0x000000, 0xffffff, 0);
  // Inside a bank, the fog's own light falls on the skin from all sides.
  const fogL = new THREE.AmbientLight(0xffffff, 0);
  scene.add(bounce, fogL);
  // A fog bank swallows the wing; the shader sets the bank's density.
  scene.fog = new THREE.FogExp2(0x000000, 0);
  // The tip strobe and the nav light light the skin near the tip.
  const strobeL = new THREE.PointLight(0xffffff, 0, 30, 2), navL = new THREE.PointLight(0xff2010, 0.4, 14, 2);
  scene.add(strobeL, navL);
  // The wing light: a fuselage lamp ahead of the root lights the leading edge.
  // Crews use it to check the edge for ice at night.
  // It sits on the aircraft, so it banks and moves with the seat.
  const wingL = new THREE.SpotLight(0xfff2dc, 0, 60, 0.36, 0.45, 2);
  wingL.position.set(...WING_LIGHT.p); wingL.target.position.set(...WING_LIGHT.aim);
  // Its shadow keeps the beam off the parts under the wing.
  // The map redraws with the sun's, five times a second.
  wingL.castShadow = true;
  wingL.shadow.mapSize.set(1024, 1024);
  wingL.shadow.camera.near = 1; wingL.shadow.camera.far = 60;
  wingL.shadow.bias = -0.0005; wingL.shadow.normalBias = 0.03;
  air.add(wingL, wingL.target);

  const cam = new THREE.PerspectiveCamera(50, 1, 0.3, 400);
  const mo: { t: number | null; bank: number; rate: number; shadowT: number; pose: number[]; wet: number; f: number[]; fv: number[]; bolt: number } = { t: null, bank: 0, rate: 0, shadowT: -1, pose: [], wet: 0, f: [0, 0], fv: [0, 0], bolt: 0 };
  cam.matrixAutoUpdate = false;
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envFor: WingSky | null = null, envRT: THREE.WebGLRenderTarget | null = null;

  // The baked sky as an equirect map, so the paint mirrors the same sky.
  // It follows the shader's satin squash of the reflected ray.
  function bakeEnv(sky: WingSky, HOR: number) {
    const W = 256, H = 128, data = new Float32Array(W * H * 4);
    // The horizon band's mean colour: the hue of the hour's dominant light.
    const band = [0, 0, 0];
    for (let k = 0; k < 8; k++) lookup(sky.b.L, HOR + 0.02, k / 7 * Math.PI, HOR).forEach((v, c) => { band[c] += v; });
    const by = 0.3 * band[0] + 0.5 * band[1] + 0.2 * band[2] || 1;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const phi = ((i + 0.5) / W - 0.5) * 2 * Math.PI, th = ((j + 0.5) / H - 0.5) * Math.PI;
      const dx = Math.cos(th) * Math.cos(phi), dz = Math.cos(th) * Math.sin(phi), lh = Math.hypot(dx, dz) || 1;
      const ph = Math.acos(Math.max(-1, Math.min(1, (dx * sky.sunAz[0] + dz * sky.sunAz[1]) / lh)));
      // Satin paint never mirrors the ground: it sees the sky just above.
      // Level rays meet the eye's own horizon, where the glow band lies.
      // The sheen dims with height, so it shows the curve.
      const up = Math.max(th, 0), c = lookup(sky.b.L, HOR + 0.01 + up * 0.55, ph, HOR), o = (j * W + i) * 4;
      // Grey paint keeps half the sky's colour.
      // That colour leans to the horizon band's hue, so violet upper sky does not tint it.
      const y = 0.3 * c[0] + 0.5 * c[1] + 0.2 * c[2];
      // Sunlit clouds ring the horizon, and thin cirrus lies above them.
      // The baked sky is clear, so their light goes in here.
      const cl = 0.032 * Math.exp(-up / 0.22) + 0.007;
      for (let k = 0; k < 3; k++) data[o + k] = (y + c[k] * 0.4 + y * band[k] / by * 0.6) / 2 + sky.h.floor[k] + sky.sunL[k] * cl;
      data[o + 3] = 1;
    }
    const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    if (envRT) envRT.dispose();
    envRT = pmrem.fromEquirectangular(tex);
    tex.dispose();
    scene.environment = envRT.texture;
  }

  return {
    scene, cam, glow,
    // Poses the aircraft and the lights for this frame, in the outside pass's view.
    // strobe and lamp scale the tip lights on skin and fog.
    // fogSun is the sun's share of the fog's light.
    update({ basis, bank, pitch = 0, sky, HOR, W, H, t, flash, strobe, tip, turb, bolt, fogLevel = 0, wet = 0, veil = 1, storm = 0, wisp = [0, 0, 0], rush = {}, shake = true, gust = 0, seatDx = 0, nav = [1, 0.1, 0.05], beam = 0, elmo = 0, lamp = 1, mirror = false, fogSun = [0, 0, 0], jitter, cover = 0.5, probe = null, share = false }: WingUpdateOpts) {
      if (envFor !== sky) { bakeEnv(sky, HOR); envFor = sky; }
      // The skin wets fast in rain and dries over about half a minute.
      const dtw = mo.t === null ? 1 : Math.min(1, Math.max(0, t - mo.t));
      mo.wet += (wet - mo.wet) * Math.min(1, dtw * (wet > mo.wet ? 0.5 : 0.08));
      for (const m of [paint, flapPaint]) for (const k in DRY) m[k as keyof typeof DRY] = DRY[k as keyof typeof DRY] + (WET[k as keyof typeof DRY] - DRY[k as keyof typeof DRY]) * mo.wet;
      // Pitch turns about the span axis, after the bank: Rz(pitch) Rx(bank).
      air.rotation.set(bank, 0, pitch, 'ZYX');
      // An aft seat sees the whole aircraft further forward.
      air.position.x = seatDx;
      navL.color.setRGB(...nav);
      // The roll rate drives the controls; a low-pass keeps them smooth.
      const dt = mo.t === null ? 0 : t - mo.t;
      if (dt > 1e-4) mo.rate += ((bank - mo.bank) / dt - mo.rate) * Math.min(1, dt * 1.2);
      mo.t = t; mo.bank = bank;
      // The gust's lift bends the wing in its first two modes, 1.1 Hz and 3.2 Hz.
      // An updraft lifts the tip about 9 cm per m/s; a downdraft drops it.
      // The airflow damps both modes hard, so the wing never rings.
      const sd = Math.min(dt, 0.05), g = shake ? gust : 0;
      ([[1.1, 0.6, 0.09], [3.2, 0.7, 0.006]] as const).forEach(([hz, z, perMs], j) => {
        const w = 2 * Math.PI * hz;
        mo.fv[j] += (w * w * (perMs * g - mo.f[j]) - 2 * z * w * mo.fv[j]) * sd;
        mo.f[j] = Math.max(-0.9, Math.min(0.9, mo.f[j] + mo.fv[j] * sd));
      });
      FOG_U.uFlex.value.set(mo.f[0], mo.f[1]);
      air.updateMatrix();
      FOG_U.uUpW.value.set(0, 1, 0).applyQuaternion(air.quaternion);
      FOG_U.uSpanW.value.set(0, 0, 1).applyQuaternion(air.quaternion);
      FOG_U.uFogLvl.value = fogLevel;
      FOG_U.uFlip.value = mirror ? -1 : 1;
      FOG_U.uFogWisp.value.set(...wisp);
      const fu = FOG_U as Record<string, { value: unknown }>;
      for (const k in rush) fu[k].value = rush[k];
      // Rolling left lifts our aileron and spoilers; a steady bank holds them still.
      // About 7 degrees of aileron hold a 3 degree-a-second roll.
      // Past 11.5 degrees its nose would touch the lip above it.
      const ail = Math.max(-0.2, Math.min(0.2, -mo.rate * 2.5));
      // More bank asks for more lift, so the flaps trim down a little.
      const trim = Math.max(-0.035, Math.min(0.035, (bank - 6 * Math.PI / 180) * 0.15));
      hinged.forEach(h => {
        const n = turb * (Math.sin(t * 1.7 + h.ph) + 0.6 * Math.sin(t * 4.3 + h.ph * 2));
        const a = h.role === 'aileron' ? ail + n * 0.006
          : h.role === 'flaperon' ? ail * 0.35 + trim + n * 0.003
          // Spoilers rise only on the wing that drops, and only past a small roll.
          : h.role === 'spoiler' ? Math.min(0, (ail + 0.03) * 1.3) - Math.abs(n) * 0.002
          : trim + n * 0.002;
        h.piv.quaternion.setFromAxisAngle(h.axis, a);
      });
      // The camera sits at the eye with the outside pass's axes and focal length.
      // The shader's axes are left-handed: R cross U gives F.
      const R = V(...basis.R), U = V(...basis.U), F = V(...basis.F);
      cam.matrixWorld.makeBasis(R, U, F.clone().negate());
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.fov = 2 * Math.atan(H / 2 / basis.focal) * 180 / Math.PI; cam.aspect = W / H;
      // Each frame samples the edges at new points; the resolve pass averages them.
      if (jitter) cam.setViewOffset(jitter[2], jitter[3], jitter[0], jitter[1], jitter[2], jitter[3]); else cam.clearViewOffset();
      cam.updateProjectionMatrix();
      // The sun's irradiance is sunL over 1.5, in the bake's own units.
      // So the paint takes sun and sky in their true ratio.
      const s = V(...sky.sun).normalize(), sl = sky.sunL, m = Math.max(...sl, 1e-6);
      sun.color.setRGB(sl[0] / m, sl[1] / m, sl[2] / m);
      // Towers, storm murk and fog veil the sun, so its glint and shadows fade.
      // A bank scatters the beam: hard sun goes long before the wing does.
      const fa = THREE.MathUtils.smoothstep(fogLevel, 0.05, 0.6);
      sun.intensity = m / 1.5 * veil * (1 - 0.75 * fa);
      // Storm murk also dulls the sky the paint mirrors.
      // In a bank the paint cannot see the clear sky at all.
      scene.environmentIntensity = (1 - 0.6 * storm) * (1 - 0.85 * fa);
      // Land returns a third of the sun, a closed deck two thirds.
      bounce.color.setRGB(0, 0, 0); bounce.groundColor.copy(sun.color);
      bounce.intensity = (0.33 + 0.34 * cover) * m / 1.5 * Math.max(s.y, 0) * veil * (1 - fa);
      // The probe sees the clouds and land, so the flat bounce stops.
      const pk = probe ? probe.k : 0, pf = 1 - 0.85 * fa;
      bounce.intensity *= 1 - pk;
      FOG_U.uProbeK.value = pk;
      if (probe && pk) FOG_U.uSH.value.forEach((v, i) => v.copy(probe.sh[i]).multiplyScalar(pf));
      // What the wing's top and the winglet's inner face send back.
      const face = (o: THREE.Vector3, n: THREE.Vector3) => {
        const e = share && probe && pk ? shIrradiance(FOG_U.uSH.value, n) : null, d = Math.max(s.dot(n), 0) * sun.intensity;
        o.set(...([sun.color.r, sun.color.g, sun.color.b].map((c, i) => e ? 0.35 * (e[i] + c * d) : 0) as Vec3));
      };
      face(FOG_U.uTopB.value, FOG_U.uUpW.value);
      face(FOG_U.uLetB.value, FOG_U.uSpanW.value.clone().negate());
      const c = V(3 + seatDx, -3, 13).applyQuaternion(air.quaternion);
      sun.target.position.copy(c); sun.position.copy(c).addScaledVector(s, 60);
      sun.target.updateMatrixWorld();
      // The shadow maps redraw when the pose moves, and five times a second at rest.
      // A stale map lags a banking wing and flashes.
      const pose = [bank, pitch, mo.f[0], mo.f[1], ail, seatDx, s.x, s.y, s.z];
      // The shadow's 3 cm bias hides a flex under 1 cm.
      const moved = pose.some((v, i) => Math.abs(v - (mo.pose[i] ?? 9)) > (i === 2 || i === 3 ? 0.01 : 2e-4));
      if (moved || t - mo.shadowT > 0.2 || t < mo.shadowT) { renderer.shadowMap.needsUpdate = true; mo.shadowT = t; mo.pose = pose; }
      flashL.intensity = flash * 0.06;
      // The light swells in about 40 ms and fades over about 200 ms.
      // So a stroke blooms on the skin instead of a hard pop.
      const want = bolt ? Math.min(bolt.level, 2.5) : 0;
      mo.bolt += (want - mo.bolt) * (1 - Math.exp(-dtw / (want > mo.bolt ? 0.04 : 0.2)));
      boltL.intensity = mo.bolt * 0.06;
      boltH.intensity = mo.bolt * 0.3;
      if (bolt) { boltL.position.copy(bolt.dir).multiplyScalar(50); boltH.position.copy(bolt.dir); }
      // The bank's sight range, as the shader's fogAt sets it.
      const vis = 120000 * Math.exp(-11 * Math.pow(fogLevel, 1.3));
      (scene.fog as THREE.FogExp2).density = fogLevel > 0.05 ? 1.2 / vis : 0;
      // The fog takes the outside pass's murk colour, so the wing sinks into the same grey.
      const hz = lookup(sky.b.L, HOR + 0.03, Math.acos(Math.max(-1, Math.min(1, sky.sunAz[1]))), HOR), zc = lookup(sky.b.L, Math.PI / 2, 0, HOR);
      const hc = hz.map((v, i) => 0.5 * (v + zc[i]) + sky.h.floor[i]), gy = 0.3 * hc[0] + 0.5 * hc[1] + 0.2 * hc[2];
      const k = (0.55 - 0.25 * storm) * 1.3;
      // By day the sun lights the bank from inside, as the outside pass has it.
      (scene.fog as THREE.FogExp2).color.setRGB(...([0.9, 0.96, 1.06].map((m, i) => (gy + (hc[i] - gy) * 0.3) * m * k + fogSun[i] * 1.3 + [0.75, 0.77, 1][i] * flash * 0.004) as Vec3));
      // A surface inside even light L takes pi times L.
      fogL.color.copy((scene.fog as THREE.FogExp2).color); fogL.intensity = Math.PI * fa;
      // The tip lights ride the bent tip.
      const sT = Math.min(1.1, (V(...tip).dot(FOG_U.uSpanW.value) - 1.2) / 24);
      const bend = FOG_U.uUpW.value.clone().multiplyScalar(mo.f[0] * sT * sT + mo.f[1] * sT * sT * (1 - sT) * 4);
      const tw = V(...tip).add(bend);
      // By day, lamp dims the tip lights' glow.
      FOG_U.uTipP.value.copy(tw); FOG_U.uStrobeL.value = strobe; FOG_U.uNavL.value.set(...nav).multiplyScalar(lamp);
      // The lens sits in the leading edge; its light spills up and inboard.
      // So it reaches the winglet's inner face and the outer skin.
      strobeL.position.copy(tw).add(V(0.3, 0.35, -0.3)); strobeL.intensity = strobe * 40;
      navL.position.copy(tw).add(V(0.35, 0.3, -0.25)); navL.intensity = 0.4 * lamp;
      wingL.intensity = beam * WING_LIGHT.k;
      // The brushes ride the wick tips, bent with the wing as the shader bends it.
      brushes.visible = elmo > 0.001;
      if (brushes.visible) {
        air.updateMatrixWorld(true);
        const up = FOG_U.uUpW.value, sw = FOG_U.uSpanW.value, p = V(0, 0, 0);
        wickTips.forEach((m, i) => {
          m.getWorldPosition(p);
          const s = Math.min(1.1, Math.max(0, (p.dot(sw) - 1.2) / 24));
          p.addScaledVector(up, mo.f[0] * s * s + mo.f[1] * s * s * (1 - s) * 4);
          brushPos.set([p.x, p.y, p.z], i * 3);
          p.copy(m.userData.dir).transformDirection(m.matrixWorld);
          brushDir.set([p.x, p.y, p.z], i * 3);
        });
        brushGeo.attributes.position.needsUpdate = brushGeo.attributes.aDir.needsUpdate = true;
        // The sprite's size follows the target the wing draws into.
        const rt = renderer.getRenderTarget();
        BRUSH.uPx.value = cam.projectionMatrix.elements[5] * (rt ? rt.height : H) / 2;
        BRUSH.uElmo.value = elmo; BRUSH.uT.value = shake ? t : 0;
      }
      return [bend.x, bend.y, bend.z];
    },
  };
}
