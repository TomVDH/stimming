// The sky with thin cloud, and the far tree line in the haze.
import { BackSide, CanvasTexture, Color, CylinderGeometry, Mesh, MeshBasicMaterial, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace } from 'three';
import { HAZE, scene, SUN } from './world.ts';
import { rnd } from './rand.ts';

const sky = new Mesh(
  new SphereGeometry(300, 32, 16),
  new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN }, uHaze: { value: HAZE }, uMid: { value: new Color(0x9fb3c4) }, uTop: { value: new Color(0x3f6ca4) } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uSun, uHaze, uMid, uTop; varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        float s = max(dot(d, uSun), 0.0);
        vec3 c = mix(uHaze, uMid, smoothstep(0.0, 0.2, h));
        c = mix(c, uTop, smoothstep(0.12, 0.75, h));
        // Clouds lie on a flat layer, drawn out along one way.
        vec2 p = d.xz / (h + 0.12);
        float n = fbm(vec2(p.x * 0.8, p.y * 2.1) + fbm(p * 1.3) * 1.4);
        float cloud = smoothstep(0.46, 0.8, n) * smoothstep(0.03, 0.2, h) * (1.0 - smoothstep(0.55, 0.95, h));
        vec3 lit = mix(vec3(0.62, 0.52, 0.56), vec3(1.0, 0.78, 0.52), pow(s, 2.0) * 0.8 + 0.2);
        c = mix(c, lit, cloud * 0.75);
        c += vec3(1.0, 0.6, 0.26) * (pow(s, 5.0) * 0.3 + pow(s, 40.0) * 0.35 + pow(s, 900.0) * 3.0);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }),
);
sky.userData.noShadow = true;
scene.add(sky);

// Two rows of far woods; the haze parts them.
function woodsTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 96, 1024, 32);
  for (let x = 0; x < 1024; x += 5) {
    const r = 7 + rnd() * 17, y = 92 - Math.sin(x / 1024 * Math.PI * 14) * 14 - rnd() * 16;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillRect(x - r, y, r * 2, 128 - y);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}
const woods = woodsTexture();
for (const [radius, height, colour, shift] of [[150, 15, 0x4a5540, 0], [200, 30, 0x5d6670, 0.37]]) {
  const map = woods.clone();
  map.offset.x = shift;
  const ring = new Mesh(
    new CylinderGeometry(radius, radius, height, 96, 1, true),
    new MeshBasicMaterial({ color: colour, alphaMap: map, alphaTest: 0.5, side: BackSide }),
  );
  ring.position.y = height / 2 - 1;
  ring.userData.noShadow = true;
  scene.add(ring);
}
