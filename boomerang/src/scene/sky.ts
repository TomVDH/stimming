// The shared sky with cloud, and the far tree line in the haze.
import { BackSide, CanvasTexture, Color, CylinderGeometry, Mesh, MeshBasicMaterial, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace } from 'three';
import { SKY, skyAt } from '../../../shared/sky.js';
import { LIGHT, onLight, scene, SKYV, SUN } from './world.ts';
import { rnd } from './rand.ts';

// The palette at the scene's hour.
const pal = skyAt(LIGHT.hour);
const rgb = (c: number[]) => new Color().setRGB(c[0], c[1], c[2]);

const sky = new Mesh(
  new SphereGeometry(300, 32, 16),
  new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: {
      uSun: { value: SUN }, uCover: { value: SKYV.skCover },
      uZen: { value: rgb(pal.zen) }, uMid: { value: rgb(pal.mid) }, uBand: { value: rgb(pal.band) }, uAnti: { value: rgb(pal.anti) },
      uCloudLit: { value: rgb(pal.cloudLit) }, uCloudShade: { value: rgb(pal.cloudShade) },
    },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uSun, uZen, uMid, uBand, uAnti, uCloudLit, uCloudShade; uniform float uCover; varying vec3 vDir;
      ${SKY}
      void main() {
        vec3 d = normalize(vDir);
        float s = max(dot(d, uSun), 0.0);
        // The clock stands still, so an idle page draws nothing.
        vec3 c = skSky(d, uSun, uZen, uMid, uBand, uAnti, 0.0, 0.0);
        vec4 cl = skClouds(d, uSun, 0.0, uCover, uCloudLit, uCloudShade);
        c = mix(c, cl.rgb, cl.a);
        // The sun's disc and glow are the toy's own; sky.js draws no disc.
        c += vec3(1.0, 0.6, 0.26) * (pow(s, 5.0) * 0.3 + pow(s, 40.0) * 0.35 + pow(s, 900.0) * 3.0);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }),
);
sky.userData.noShadow = true;
// A new hour or cover from the Dev sheet sets the uniforms again.
onLight(p => {
  const u = sky.material.uniforms;
  for (const [name, c] of [['uZen', p.zen], ['uMid', p.mid], ['uBand', p.band], ['uAnti', p.anti], ['uCloudLit', p.cloudLit], ['uCloudShade', p.cloudShade]] as const) u[name].value.setRGB(c[0], c[1], c[2]);
  u.uCover.value = SKYV.skCover;
});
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
