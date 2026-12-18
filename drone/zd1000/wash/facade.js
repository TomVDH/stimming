// The office facade: one plane with baked maps, and the block behind it.
// The material reads a dirt map: R is film, 0 clean and 1 dirty.
import {
  Group, Mesh, PlaneGeometry, BoxGeometry, MeshPhysicalMaterial, MeshStandardMaterial,
  CanvasTexture, DataTexture, SRGBColorSpace, NoColorSpace, Vector4, BufferGeometry, Float32BufferAttribute
} from 'three';
import { WALL, partAt, frameBoxes } from './layout.js';

const N = 2048;

// A cheap hash for per-pixel and per-pane noise.
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

// Base colours in sRGB, 0 to 255.
const COL = {
  glass: [22, 30, 38], mullion: [150, 156, 164], spandrel: [168, 158, 142], blank: [176, 166, 150]
};
// Roughness and metalness per part.
// Float glass is a smooth dielectric; its reflectance comes from F0 in the shader.
const SURF = {
  glass: [0.02, 0], mullion: [0.38, 1], spandrel: [0.88, 0], blank: [0.88, 0]
};

// Albedo in one canvas; roughness (G), metalness (B) and a glass flag (R) in another.
function bake() {
  const ca = document.createElement('canvas'), co = document.createElement('canvas');
  ca.width = ca.height = co.width = co.height = N;
  const xa = ca.getContext('2d'), xo = co.getContext('2d');
  const A = xa.createImageData(N, N), O = xo.createImageData(N, N);
  for (let j = 0; j < N; j++) {
    // Canvas rows run top down; v runs bottom up.
    const y = (1 - (j + 0.5) / N) * WALL.h;
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * WALL.w, part = partAt(x, y), k = (j * N + i) * 4;
      const c = COL[part];
      let n = 1;
      if (part === 'glass') {
        // Each pane has its own slight tint.
        const pane = hash(Math.floor(x / WALL.bay), Math.floor(y / WALL.floor));
        n = 0.85 + 0.3 * pane;
      } else if (part !== 'mullion') {
        n = 0.92 + 0.1 * hash(i, j) + 0.06 * hash(i >> 4, j >> 4);
        // The blank bay is precast panels: 3 m by one floor, with sealed joints.
        if (part === 'blank') {
          const jx = (x - WALL.blank) % 3, jy = y % WALL.floor;
          if (Math.min(jx, 3 - jx) < 0.012 || Math.min(jy, WALL.floor - jy) < 0.012) n *= 0.55;
        }
      }
      A.data[k] = Math.min(255, c[0] * n);
      A.data[k + 1] = Math.min(255, c[1] * n);
      A.data[k + 2] = Math.min(255, c[2] * n);
      A.data[k + 3] = 255;
      const s = SURF[part];
      O.data[k] = part === 'glass' ? 255 : 0;
      O.data[k + 1] = s[0] * 255;
      O.data[k + 2] = s[1] * 255;
      O.data[k + 3] = 255;
    }
  }
  xa.putImageData(A, 0, 0);
  xo.putImageData(O, 0, 0);
  return { ca, co };
}

/**
 * @param {import('three').WebGLRenderer} renderer
 * @returns {{ mesh: import('three').Group, material: MeshPhysicalMaterial, dispose: () => void }}
 */
export function createFacade(renderer) {
  const { ca, co } = bake();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const map = new CanvasTexture(ca);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = aniso;
  const orm = new CanvasTexture(co);
  orm.colorSpace = NoColorSpace;
  orm.anisotropy = aniso;

  // Clean and dry until grime.js and water.js give their maps.
  const none = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  none.needsUpdate = true;

  // One set of uniforms for the face and the frame.
  const U = {};
  U.uDirt = { value: none };
  U.uWater = { value: none };
  U.uDirtHi = { value: none };
  U.uWaterHi = { value: none };
  // The detail patch in wall UV; empty until main points it.
  U.uPatch = { value: new Vector4(2, 2, 3, 3) };
  U.uPatchM = { value: 10 };
  U.uTime = { value: 0 };
  U.uStill = { value: 0 };
  // The jet's line on the wall, in metres: a, b; and how strong it is.
  U.uJ = { value: new Vector4() };
  U.uJetOn = { value: 0 };
  // The face, or with FRAME the aluminium caps: the same dirt, water and jet.
  const makeMat = frame => {
  // The clear coat is the water film: the shader sets it per pixel.
  const material = new MeshPhysicalMaterial({
    map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.06
  });
  material.userData = U;
  if (frame) material.defines = { FRAME: '' };
  material.onBeforeCompile = sh => {
    for (const k of ['uDirt', 'uWater', 'uDirtHi', 'uWaterHi', 'uPatch', 'uPatchM', 'uTime', 'uStill', 'uJ', 'uJetOn']) sh.uniforms[k] = U[k];
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uDirt, uWater, uDirtHi, uWaterHi;
        uniform vec4 uPatch, uJ;
        uniform float uPatchM, uTime, uStill, uJetOn;
        const vec2 WALLM = vec2(${WALL.w.toFixed(2)}, ${WALL.h.toFixed(2)});
        const vec3 MUD = vec3(0.10, 0.072, 0.040);
        float film, wfilm, wwet, wfoam, wmudA, onGlass;
        vec2 wOff;
        vec3 wN;
        float wh(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float wn(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(wh(i), wh(i + vec2(1, 0)), u.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), u.x), u.y);
        }
        // No pane is optically flat: each pillows, tilts, and carries roller wave from tempering.
        vec2 paneTilt(vec2 p) {
          float bx = floor(p.x / ${WALL.bay.toFixed(3)}), lx = fract(p.x / ${WALL.bay.toFixed(3)});
          float fk = floor(p.y / ${WALL.floor.toFixed(3)}), fy = p.y - fk * ${WALL.floor.toFixed(3)};
          float ly = (fy - ${WALL.sill.toFixed(3)}) / ${(WALL.floor - WALL.sill).toFixed(3)};
          float h1 = wh(vec2(bx, fk)), h2 = wh(vec2(bx + 31.0, fk)), h3 = wh(vec2(bx, fk + 57.0));
          vec2 o = (h1 - 0.5) * 0.016 * (vec2(lx, ly) - 0.5) * 2.0;
          o += (vec2(h2, h3) - 0.5) * 0.006;
          o.y += 0.0012 * sin(6.2832 * fy / 0.32 + h1 * 20.0);
          return o;
        }
        // Precast concrete: fine aggregate in the surface.
        vec2 concreteBump(vec2 p) {
          return (vec2(wn(p * 45.0), wn(p * 45.0 + 17.3)) - 0.5) * 0.12 + (vec2(wn(p * 160.0), wn(p * 160.0 + 5.1)) - 0.5) * 0.06;
        }
        // Inside the patch, the fine maps; they fade to the full maps over the last 0.5 m.
        float hiW(vec2 uv, out vec2 h) {
          h = (uv - uPatch.xy) / (uPatch.zw - uPatch.xy);
          vec2 e = min(h, 1.0 - h) * uPatchM;
          return smoothstep(0.0, 0.5, min(e.x, e.y));
        }
        vec4 wat(vec2 uv) {
          vec2 h; float k = hiW(uv, h);
          vec4 lo = texture2D(uWater, uv);
          return k > 0.0 ? mix(lo, texture2D(uWaterHi, h), k) : lo;
        }
        vec4 drt(vec2 uv) {
          vec2 h; float k = hiW(uv, h);
          vec4 lo = texture2D(uDirt, uv);
          return k > 0.0 ? mix(lo, texture2D(uDirtHi, h), k) : lo;
        }`)
      .replace('#include <map_fragment>', `
        float ztt = uTime * (1.0 - uStill);
        vec2 zuv = vMapUv, zp = zuv * WALLM;
        // The slope step is 1 cm at every quality, as the washer's texel.
        vec2 zox = vec2(0.01 / WALLM.x, 0.0), zoy = vec2(0.0, 0.01 / WALLM.y);
        vec4 zw = wat(zuv);
        float zwx = wat(zuv + zox).r - wat(zuv - zox).r, zwy = wat(zuv + zoy).r - wat(zuv - zoy).r;
        wfilm = smoothstep(0.03, 0.25, zw.r);
        // Flowing water bends the wall seen through it.
        vec2 zruv = zuv - vec2(zwx, zwy) * 0.025 * wfilm / WALLM;
        #ifdef FRAME
          // Clear anodised aluminium.
          vec4 sampledDiffuseColor = vec4(0.80, 0.81, 0.83, 1.0);
          onGlass = 0.0;
          wOff = vec2(0.0);
        #else
          vec4 sampledDiffuseColor = texture2D(map, zruv);
          onGlass = texture2D(roughnessMap, vRoughnessMapUv).r;
          wOff = onGlass > 0.5 ? paneTilt(zp) : concreteBump(zp);
        #endif
        diffuseColor *= sampledDiffuseColor;
        vec4 zdt = drt(zruv);
        // Grime: a dark film, mottled at two scales, darker where thick.
        float zaf = 1.0 - exp(-5.0 * zdt.r);
        film = zaf;
        vec3 zfc = mix(vec3(0.20, 0.17, 0.13), vec3(0.12, 0.105, 0.085), onGlass);
        zfc *= (0.8 + 0.4 * wn(zp * 120.0)) * (0.85 + 0.3 * wn(zp * 21.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, zfc, zaf * 0.95);
        // Wet surfaces darken and deepen in colour; glass is not porous.
        wwet = max(zw.b, wfilm);
        float zpor = mix(mix(0.6, 0.1, onGlass), 0.6, zaf);
        vec3 zwalb = diffuseColor.rgb * mix(1.0, 0.42 + 0.3 * diffuseColor.g, zpor);
        float zwl = dot(zwalb, vec3(0.2126, 0.7152, 0.0722));
        zwalb = max(mix(vec3(zwl), zwalb, 1.2), 0.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, zwalb, wwet);
        // The water skin takes its slope from the depth; small ripples run down it.
        vec2 zrp = vec2(wn(zp * 70.0 + vec2(0.0, ztt * 0.9)), wn(zp * 70.0 + vec2(5.2, 1.3 + ztt * 0.9))) - 0.5;
        wN = normalize(vec3(-vec2(zwx, zwy) * 0.9 + zrp * 0.35, 1.0));
        // Mud per unit of depth sets how murky the water is.
        float zconc = clamp(zw.g / max(zw.r, 0.03), 0.0, 1.5);
        // Silt streaks stretch along the flow; still water flows down the wall.
        vec2 zfd = vec2(zwx, zwy);
        float zfl2 = dot(zfd, zfd);
        vec2 zax = zfl2 > 1e-8 ? zfd * inversesqrt(zfl2) : vec2(1.0, 0.0);
        // The slope flips across a rivulet; one sign keeps the silt moving down.
        if (zax.x < 0.0) zax = -zax;
        vec2 zsq = vec2(dot(zp, zax), dot(zp, vec2(-zax.y, zax.x)));
        float zsilt = wn(vec2(zsq.x * 90.0, zsq.y * 14.0) + ztt * vec2(0.0, 0.6));
        float zswirl = 0.75 + 0.5 * mix(wn(zp * 30.0 + ztt * 0.3), zsilt, smoothstep(0.0, 0.002, sqrt(zfl2)));
        vec3 zmudC = MUD * zswirl;
        // Thin muddy water tints the wall under it; thick mud hides it.
        diffuseColor.rgb *= mix(vec3(1.0), clamp(MUD * 2.4, 0.0, 1.0), clamp(zconc * 0.7, 0.0, 0.8) * wfilm);
        wmudA = (1.0 - exp(-2.6 * zw.g * zswirl)) * 0.94 * smoothstep(0.0, 0.12, zw.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, zmudC, wmudA);
        // Silt settles where the water runs thin: a dark tide line.
        float zrim = smoothstep(0.01, 0.05, zw.r) * (1.0 - smoothstep(0.05, 0.18, zw.r));
        diffuseColor.rgb = mix(diffuseColor.rgb, zmudC * 0.7, zrim * clamp(zconc, 0.0, 1.0) * 0.45);
        // Foam: soft clumps of bubbles that shrink as it thins; mud turns it tan.
        float zfb = 0.6 * wn(zp * 55.0 + vec2(ztt * 0.7, 0.0)) + 0.4 * wn(zp * 130.0 - vec2(0.0, ztt * 0.9));
        wfoam = smoothstep(1.0 - 0.6 * clamp(zw.a, 0.0, 1.0), 1.05 - 0.45 * clamp(zw.a, 0.0, 1.0), zfb + 0.25) * clamp(zw.a * 1.5, 0.0, 1.0);
        vec3 zfoamC = mix(vec3(0.85), zmudC * 1.6, clamp(zw.g / max(zw.r, 0.05), 0.0, 0.75));
        diffuseColor.rgb = mix(diffuseColor.rgb, zfoamC, wfoam * 0.7);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        #ifdef FRAME
          roughnessFactor = 0.38;
        #endif
        float zbareR = 1.0 - film;
        roughnessFactor = mix(0.9, roughnessFactor, zbareR);
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.24), wwet);
        roughnessFactor = mix(roughnessFactor, 0.85, wfoam * 0.7);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        #ifdef FRAME
          metalnessFactor = 1.0;
        #endif
        metalnessFactor *= 1.0 - film;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // The face's normal is +z; the pane and concrete offsets lie in the wall.
        normal = normalize(normal + mat3(viewMatrix) * vec3(wOff, 0.0));`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        // The wall faces +z, so its tangent frame is the world frame.
        clearcoatNormal = normalize(mat3(viewMatrix) * wN);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // The jet's line on the wall: white water, flickering.
        if (uJetOn > 0.001) {
          vec2 zja = uJ.xy, zjb = uJ.zw - zja;
          float zjt = clamp(dot(zp - zja, zjb) / max(dot(zjb, zjb), 1e-8), 0.0, 1.0);
          float zjd = length(zp - zja - zjb * zjt);
          float zal = 1.0 - smoothstep(0.7, 1.0, abs(zjt * 2.0 - 1.0));
          float zfl = 0.5 + wn(vec2(zjt * 70.0, ztt * 50.0));
          totalEmissiveRadiance += vec3(1.0, 0.99, 0.97) * 1.4 * (exp(-zjd * zjd / 3.0e-5) * zal * 2.2 + exp(-zjd / 0.025) * (0.3 + 0.7 * zal) * 0.3) * zfl * uJetOn;
        }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        // The coat is the water: a film shines fully, a wet wall a little.
        float zshine = max(wfilm, wwet * 0.55 * (1.0 - roughnessFactor));
        material.clearcoat = clamp(zshine, 0.0, 1.0) * (1.0 - wfoam * 0.7) * (1.0 - 0.75 * wmudA);
        material.clearcoatRoughness = mix(0.24, 0.06, wfilm);
        // F0: coated glass reflects about 14%, cool grey-blue; concrete 4%; metal its colour.
        vec3 zF0 = mix(vec3(0.04), vec3(0.125, 0.14, 0.155), onGlass);
        material.specularColor = mix(zF0, diffuseColor.rgb, metalnessFactor);
        material.specularF90 = 1.0;`);
  };
  material.customProgramCacheKey = () => frame ? 'zd1000-frame-4' : 'zd1000-facade-4';
  return material;
  };
  const material = makeMat(false), frameMat = makeMat(true);

  const face = new Mesh(new PlaneGeometry(WALL.w, WALL.h), material);
  face.position.set(WALL.w / 2, WALL.h / 2, 0);
  face.receiveShadow = true;

  // The frame: caps with planar UVs, so dirt and water run across them.
  const fp = [], fn = [], fu = [];
  const quad = (a, b, c, d, n) => {
    for (const v of [a, b, c, a, c, d]) { fp.push(...v); fn.push(...n); fu.push(v[0] / WALL.w, v[1] / WALL.h); }
  };
  for (const { x0, y0, x1, y1, d } of frameBoxes()) {
    quad([x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d], [0, 0, 1]);
    quad([x0, y1, 0], [x0, y1, d], [x1, y1, d], [x1, y1, 0], [0, 1, 0]);
    quad([x0, y0, 0], [x1, y0, 0], [x1, y0, d], [x0, y0, d], [0, -1, 0]);
    quad([x0, y0, 0], [x0, y0, d], [x0, y1, d], [x0, y1, 0], [-1, 0, 0]);
    quad([x1, y0, 0], [x1, y1, 0], [x1, y1, d], [x1, y0, d], [1, 0, 0]);
  }
  const frameGeo = new BufferGeometry();
  frameGeo.setAttribute('position', new Float32BufferAttribute(fp, 3));
  frameGeo.setAttribute('normal', new Float32BufferAttribute(fn, 3));
  frameGeo.setAttribute('uv', new Float32BufferAttribute(fu, 2));
  const frameMesh = new Mesh(frameGeo, frameMat);
  frameMesh.castShadow = frameMesh.receiveShadow = true;

  // The block behind the face: plain concrete sides and roof.
  const blockM = new MeshStandardMaterial({ color: 0x9c958a, roughness: 0.9 });
  const block = new Mesh(new BoxGeometry(WALL.w + 0.2, WALL.h + 0.4, 18), blockM);
  block.position.set(WALL.w / 2, (WALL.h + 0.4) / 2, -9.05);
  block.castShadow = block.receiveShadow = true;

  const mesh = new Group();
  mesh.add(face, frameMesh, block);
  return {
    mesh, material,
    dispose() {
      map.dispose(); orm.dispose(); none.dispose();
      face.geometry.dispose(); block.geometry.dispose();
      material.dispose(); frameMat.dispose(); frameGeo.dispose(); blockM.dispose();
    }
  };
}
