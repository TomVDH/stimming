// The ground: turf grain with broad dry and lush patches.
import { CanvasTexture, CircleGeometry, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { scene } from './world.ts';
import { rnd } from './rand.ts';

function turfTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6f7a33';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    g.fillStyle = `hsl(${46 + rnd() * 46} ${35 + rnd() * 28}% ${20 + rnd() * 30}% / 0.55)`;
    g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 2 + rnd() * 7);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(110, 110);
  t.anisotropy = 8;
  return t;
}

const material = new MeshStandardMaterial({ map: turfTexture(), roughness: 1 });
material.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xy;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec2 vGround;
      float gHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float gNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
      }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
      float broad = gNoise(vGround * 0.09) * 0.65 + gNoise(vGround * 0.37) * 0.35;
      diffuseColor.rgb *= mix(vec3(0.7, 0.86, 0.7), vec3(1.5, 1.18, 0.72), smoothstep(0.3, 0.72, broad));`);
};

const ground = new Mesh(new CircleGeometry(220, 64), material);
ground.rotation.x = -Math.PI / 2;
ground.userData.noCast = true;
scene.add(ground);
