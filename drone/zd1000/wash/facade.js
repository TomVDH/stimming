// The office facade: one plane with baked maps, and the block behind it.
// The material reads a dirt map: R is film, 0 clean and 1 dirty.
import {
  Group, Mesh, PlaneGeometry, BoxGeometry, MeshPhysicalMaterial, MeshStandardMaterial,
  CanvasTexture, DataTexture, SRGBColorSpace, NoColorSpace
} from 'three';
import { WALL, partAt } from './layout.js';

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
const SURF = {
  glass: [0.05, 0.5], mullion: [0.32, 1], spandrel: [0.85, 0], blank: [0.88, 0]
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

  // The clear coat is the water film: the shader sets it per pixel.
  const material = new MeshPhysicalMaterial({
    map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.06
  });
  const U = material.userData;
  U.uDirt = { value: none };
  U.uWater = { value: none };
  U.uTime = { value: 0 };
  U.uStill = { value: 0 };
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uDirt: U.uDirt, uWater: U.uWater, uTime: U.uTime, uStill: U.uStill });
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uDirt, uWater;
        uniform float uTime, uStill;
        float film, wfilm, wwet, wfoam;
        vec2 wslope;
        float wh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float wn(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(wh(i), wh(i + vec2(1, 0)), u.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), u.x), u.y);
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        film = clamp(texture2D(uDirt, vMapUv).r, 0.0, 1.0);
        float onGlass = texture2D(roughnessMap, vRoughnessMapUv).r;
        // Grime is warm grey-brown; it reads darker on glass.
        vec3 grime = mix(vec3(0.20, 0.17, 0.13), vec3(0.12, 0.105, 0.085), onGlass);
        diffuseColor.rgb = mix(diffuseColor.rgb, grime, film * 0.9);
        vec4 wt = texture2D(uWater, vMapUv);
        wfilm = smoothstep(0.03, 0.25, wt.r);
        wwet = max(wt.b, wfilm);
        wfoam = smoothstep(0.2, 0.8, wt.a);
        // Wet concrete darkens; glass does not.
        diffuseColor.rgb *= mix(1.0, 0.6, wwet * (1.0 - onGlass));
        // Muddy water tints what is under it; foam rides on top.
        float mudA = (1.0 - exp(-2.6 * wt.g)) * smoothstep(0.0, 0.12, wt.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.19, 0.13), mudA * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92), wfoam * 0.8);
        // Running water: streaky ripples that slide down the wall.
        vec2 wp = vMapUv * ${WALL.w.toFixed(1)} * vec2(6.0, 1.5) + vec2(0.0, uTime * 0.8 * 1.5 * (1.0 - uStill));
        float h0 = wn(wp), hx = wn(wp + vec2(0.1, 0.0)), hy = wn(wp + vec2(0.0, 0.1));
        wslope = vec2(hx - h0, hy - h0) * 0.6 * wfilm;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.9, film);
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, mix(0.3, 0.12, onGlass)), wwet);
        roughnessFactor = mix(roughnessFactor, 0.8, wfoam);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal - mat3(viewMatrix) * vec3(wslope, 0.0));`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        clearcoatNormal = normalize(clearcoatNormal - mat3(viewMatrix) * vec3(wslope, 0.0));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        // The coat is the water: it shows only where the wall is wet.
        material.clearcoat = clamp(wwet * 0.8 + wfilm * 0.2, 0.0, 1.0) * (1.0 - wfoam);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - 0.9 * film;`);
  };
  material.customProgramCacheKey = () => 'zd1000-facade-2';

  const face = new Mesh(new PlaneGeometry(WALL.w, WALL.h), material);
  face.position.set(WALL.w / 2, WALL.h / 2, 0);
  face.receiveShadow = true;

  // The block behind the face: plain concrete sides and roof.
  const blockM = new MeshStandardMaterial({ color: 0x9c958a, roughness: 0.9 });
  const block = new Mesh(new BoxGeometry(WALL.w + 0.2, WALL.h + 0.4, 18), blockM);
  block.position.set(WALL.w / 2, (WALL.h + 0.4) / 2, -9.05);
  block.castShadow = block.receiveShadow = true;

  const mesh = new Group();
  mesh.add(face, block);
  return {
    mesh, material,
    dispose() {
      map.dispose(); orm.dispose(); none.dispose();
      face.geometry.dispose(); block.geometry.dispose();
      material.dispose(); blockM.dispose();
    }
  };
}
