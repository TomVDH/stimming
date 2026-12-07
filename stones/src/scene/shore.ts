// The near shore: wet gravel that runs down under clear shallows.
import {
  BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshStandardMaterial,
  Object3D, PlaneGeometry, RepeatWrapping, SphereGeometry, SRGBColorSpace,
} from 'three';
import { scene } from './world.ts';

// The water's edge wanders left to right.
// The water shader uses the same line, so both agree.
const edge = (x: number) => -2.08 - 0.2 * Math.sin(x * 1.3 + 0.8) - 0.09 * Math.sin(x * 3.7);
export const EDGE_GLSL = /* glsl */`float shoreEdge(float x) { return -2.08 - 0.2 * sin(x * 1.3 + 0.8) - 0.09 * sin(x * 3.7); }`;
// The bed is clear to see this far out from the edge.
export const SHALLOW = 0.8;

// Height at s metres inland of the edge; negative s lies under water.
const height = (s: number) => s > 0 ? 0.085 * Math.sqrt(s) : 0.17 * s;

// A fixed seed gives the same beach on every visit.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Stones near the water line turn dark and glossy.
function wetted(material: MeshStandardMaterial, gloss = 0.38) {
  // The gloss is in the shader text, so each needs its own program.
  material.customProgramCacheKey = () => `wet-${gloss}`;
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float vHeight;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 lifted = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lifted = instanceMatrix * lifted;
      #endif
      vHeight = (modelMatrix * lifted).y;`);
    shader.fragmentShader = 'varying float vHeight;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wet = 1.0 - smoothstep(0.008, 0.045, vHeight);
        diffuseColor.rgb *= mix(1.0, 0.68, wet);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, ${gloss.toFixed(2)}, wet);`);
  };
  return material;
}

// Fine grit, drawn once; it tiles every GRIT metres.
const GRIT = 0.5;
function grit() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = 'hsl(28 18% 17%)';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * size, y = rnd() * size, r = 1.5 + rnd() * rnd() * 9, turn = rnd() * 3.2;
    const hue = 18 + rnd() * 30, light = 12 + rnd() * rnd() * 38;
    // A grain on an edge repeats on the far side.
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      if (x + dx < -12 || x + dx > size + 12 || y + dy < -12 || y + dy > size + 12) continue;
      const blot = (shift: number, scale: number, l: number) => {
        g.fillStyle = `hsl(${hue} 14% ${l}%)`;
        g.beginPath();
        g.ellipse(x + dx, y + dy - shift, r * scale, r * 0.7 * scale, turn, 0, Math.PI * 2);
        g.fill();
      };
      blot(-r * 0.3, 1.1, 6);
      blot(0, 1, light);
      blot(r * 0.2, 0.55, light + 7);
    }
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const map = grit();
map.colorSpace = SRGBColorSpace;
const relief = map.clone();
relief.colorSpace = '';

// The bed runs from past the shallows to behind the player.
const OUT = -SHALLOW - 0.4, IN = 4.5;
const bed = new PlaneGeometry(14, 1, 200, 90);
bed.rotateX(-Math.PI / 2);
const pos = bed.attributes.position, uv = bed.attributes.uv;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), s = OUT + (pos.getZ(i) + 0.5) * (IN - OUT), z = edge(x) + s;
  const lump = 0.006 * Math.sin(x * 11 + Math.sin(z * 7)) * Math.sin(z * 13 + x * 3);
  pos.setXYZ(i, x, height(s) + lump - 0.006, z);
  uv.setXY(i, x / GRIT, z / GRIT);
}
bed.computeVertexNormals();
scene.add(new Mesh(bed, wetted(new MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 1.1, roughness: 0.9 }))));

// A worn pebble: a ball pushed out of true, darker underneath.
function pebble(): BufferGeometry {
  const g = new SphereGeometry(1, 12, 8);
  const p = g.attributes.position;
  const a = rnd() * 6, b = rnd() * 6, c = rnd() * 6;
  const shade: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.2 * Math.sin(x * 2.1 + a) * Math.sin(z * 1.9 + b) + 0.12 * Math.sin(y * 3.3 + c + x * 2) + 0.05 * Math.sin(x * 6 + y * 5 + z * 7);
    p.setXYZ(i, x * k, y * k, z * k);
    const v = 0.35 + 0.65 * Math.min(1, Math.max(0, y + 0.8));
    shade.push(v, v, v);
  }
  g.setAttribute('color', new Float32BufferAttribute(shade, 3));
  g.computeVertexNormals();
  return g;
}

const stoneSkin = wetted(new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.68 }));
// Big rocks are rough and pitted, so they do not read as polished.
const rockSkin = wetted(new MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 5, vertexColors: true, roughness: 0.95 }), 0.62);
const o = new Object3D();
const tint = new Color();
// Hue, saturation, lightness: slate, buff, rust, brown and a rare quartz.
const ROCK = [[0.6, 0.07, 0.56], [0.09, 0.18, 0.68], [0.04, 0.28, 0.55], [0.07, 0.18, 0.48], [0.09, 0.08, 0.88]];
function scatter(count: number, place: () => [number, number, number], material = stoneSkin) {
  const mesh = new InstancedMesh(pebble(), material, count);
  for (let i = 0; i < count; i++) {
    const [x, s, r] = place();
    const flat = 0.38 + rnd() * 0.25;
    o.position.set(x, height(s) + r * flat * 0.35 - 0.006, edge(x) + s);
    o.rotation.set((rnd() - 0.5) * 0.5, rnd() * 6.3, (rnd() - 0.5) * 0.5);
    o.scale.set(r * (1 + rnd() * 0.5), r * flat, r);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const rare = rnd() < 0.04;
    const [h, sat, l] = ROCK[rare ? 4 : Math.floor(rnd() * 4)];
    mesh.setColorAt(i, tint.setHSL(h, sat, l * (0.75 + rnd() * 0.6), SRGBColorSpace));
  }
  scene.add(mesh);
}
// Small gravel everywhere, then a few cobbles and rocks by the water.
for (let v = 0; v < 3; v++) scatter(900, () => [(rnd() - 0.5) * 6.4, -SHALLOW + rnd() * (SHALLOW + 1.5), 0.006 + rnd() * rnd() * 0.022]);
scatter(150, () => [(rnd() - 0.5) * 6.4, -0.6 + rnd() * 1.4, 0.028 + rnd() * rnd() * 0.035]);
scatter(9, () => {
  const side = rnd() < 0.5 ? -1 : 1;
  return [side * (0.75 + rnd() * 1.6), -0.35 + rnd() * 0.5, 0.06 + rnd() * 0.05];
}, rockSkin);
