// The throwing stone: flat, water-worn slate with a quartz vein.
import { Mesh, MeshStandardMaterial, SphereGeometry } from 'three';

// Half width, half thickness and half depth.
const SIZE = { x: 0.06, y: 0.0175, z: 0.05 };

const geo = new SphereGeometry(1, 96, 64);
const p = geo.attributes.position;
for (let i = 0; i < p.count; i++) {
  const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
  const a = Math.atan2(z, x);
  // A lopsided outline, so the spin shows.
  const rim = 1 + 0.07 * Math.sin(a * 2 + 0.6) + 0.04 * Math.sin(a * 3 + 2.1) + 0.015 * Math.sin(a * 7);
  // Flat faces with a round rim; one face is a little fuller.
  const face = Math.sign(y) * Math.abs(y) ** 0.75 * (y > 0 ? 1 : 0.85);
  const lump = 1 + 0.06 * Math.sin(x * 4 + 1) * Math.sin(z * 3 + 2);
  p.setXYZ(i, x * rim * SIZE.x, face * lump * SIZE.y, z * rim * SIZE.z);
}
geo.computeVertexNormals();

const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
// The grain comes from 3D noise, so no seam or pinch shows.
material.onBeforeCompile = shader => {
  shader.vertexShader = 'varying vec3 vStone;\n' + shader.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vStone = position;');
  shader.fragmentShader = `varying vec3 vStone;
    float stoneHash(vec3 c) { return fract(sin(dot(c, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float stoneNoise(vec3 q) {
      vec3 i = floor(q), f = fract(q);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(stoneHash(i), stoneHash(i + vec3(1, 0, 0)), f.x), mix(stoneHash(i + vec3(0, 1, 0)), stoneHash(i + vec3(1, 1, 0)), f.x), f.y),
        mix(mix(stoneHash(i + vec3(0, 0, 1)), stoneHash(i + vec3(1, 0, 1)), f.x), mix(stoneHash(i + vec3(0, 1, 1)), stoneHash(i + vec3(1, 1, 1)), f.x), f.y),
        f.z);
    }
    float stoneGrain(vec3 q) { return stoneNoise(q) * 0.55 + stoneNoise(q * 2.7) * 0.3 + stoneNoise(q * 7.1) * 0.15; }
  ` + shader.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float cloud = stoneGrain(vStone * 55.0);
      vec3 rock = mix(vec3(0.055, 0.065, 0.08), vec3(0.17, 0.16, 0.15), smoothstep(0.3, 0.72, cloud));
      rock = mix(rock, vec3(0.19, 0.12, 0.08), smoothstep(0.56, 0.8, stoneGrain(vStone * 34.0 + 9.0)) * 0.7);
      // Pale flecks and dark pits.
      float fleck = stoneNoise(vStone * 620.0);
      rock = mix(rock, vec3(0.45, 0.43, 0.4), smoothstep(0.76, 0.86, fleck));
      rock *= 1.0 - 0.5 * smoothstep(0.26, 0.14, fleck);
      // The quartz vein wanders across both faces.
      float seam = vStone.x * 0.8 + vStone.z * 0.6 - 0.012 + (stoneGrain(vStone * 90.0) - 0.5) * 0.016;
      float vein = 1.0 - smoothstep(0.0007, 0.0022, abs(seam));
      rock = mix(rock, vec3(0.6, 0.57, 0.52), vein * (0.6 + 0.4 * cloud));
      diffuseColor.rgb = rock;`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (stoneGrain(vStone * 120.0) - 0.5) * 0.35 - vein * 0.15, 0.25, 0.9);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      // Fine relief from the grain's screen slope.
      float bump = (stoneGrain(vStone * 260.0) - 0.5) * 0.0007;
      vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
      vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
      float area = dot(sx, r1);
      normal = normalize(abs(area) * normal - sign(area) * (dFdx(bump) * r1 + dFdy(bump) * r2));`);
};

export const stone = new Mesh(geo, material);
