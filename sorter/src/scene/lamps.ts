// Work lamps on posts: warm pools, with haze in each beam.
import {
  AdditiveBlending, Color, ConeGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, ShaderMaterial,
  SphereGeometry, SpotLight, Vector2, Vector3,
} from 'three';
import { block, mat, rod, scene } from './world.ts';
import { bake } from './merge.ts';

export const LAMPS: SpotLight[] = [];
export const LAMP = { power: 1, haze: 0.11 };
const iron = mat(0x30353d, 0.42, 0.8);
const enamel = mat(0x35544a, 0.3, 0.45);
enamel.side = DoubleSide;
const glow = new MeshBasicMaterial({ color: 0xfff0d2 });

// The beam is brightest at the bulb and soft at its edge.
export const hazeAmount = { value: LAMP.haze };
const haze = new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending,
  uniforms: { uColor: { value: new Color(0xffc98a) }, uAmount: hazeAmount },
  vertexShader: `varying float vH; varying vec3 vN, vV;
    void main() {
      vH = uv.y; vN = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `uniform vec3 uColor; uniform float uAmount; varying float vH; varying vec3 vN, vV;
    void main() {
      float facing = abs(dot(normalize(vN), normalize(vV)));
      gl_FragColor = vec4(uColor * facing * facing * facing * vH * vH * uAmount, 1.0);
    }`,
});

const shadeShape = [[0.07, 0.17], [0.12, 0.14], [0.25, 0.03], [0.34, -0.1], [0.355, -0.11]].map(([r, y]) => new Vector2(r, y));
const still = new Group();

// foot: where the post stands. aim: what the lamp lights.
function lamp(foot: [number, number], aim: [number, number], power: number, shadows: boolean) {
  const [x, z] = foot;
  const hx = x + (aim[0] - x) * 0.3, hz = z + (aim[1] - z) * 0.3, y = 2.7;
  still.add(
    block(0.42, 0.06, 0.42, iron, x, 0.03, z),
    rod([x, 0, z], [x, y + 0.1, z], 0.055, iron),
    rod([x, y + 0.1, z], [(x + hx) / 2, y + 0.36, (z + hz) / 2], 0.038, iron),
    rod([(x + hx) / 2, y + 0.36, (z + hz) / 2], [hx, y + 0.2, hz], 0.034, iron),
  );
  const head = new Group();
  head.position.set(hx, y, hz);
  const shade = new Mesh(new LatheGeometry(shadeShape, 32), enamel);
  const bulb = new Mesh(new SphereGeometry(0.1, 16, 12), glow);
  bulb.position.y = -0.04;
  const lining = new Mesh(new ConeGeometry(0.3, 0.1, 32, 1, true), glow);
  lining.position.y = -0.06;
  head.add(shade, bulb, lining);
  scene.add(head);

  const light = new SpotLight(0xffc184, power, 0, 0.8, 0.75, 2);
  light.userData.power = power;
  light.position.set(hx, y - 0.14, hz);
  light.target.position.set(aim[0], 0, aim[1]);
  if (shadows) {
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.camera.near = 0.3;
    light.shadow.camera.far = 8;
    light.shadow.bias = -0.0005;
    light.shadow.radius = 5;
  }
  scene.add(light, light.target);
  LAMPS.push(light);

  // The haze cone runs from the bulb to the floor.
  const down = new Vector3(aim[0] - hx, -(y - 0.14), aim[1] - hz);
  const len = down.length();
  const beam = new Mesh(new ConeGeometry(len * 0.55, len, 40, 1, true).translate(0, -len / 2, 0), haze);
  beam.position.copy(light.position);
  beam.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), down.normalize());
  scene.add(beam);
}
lamp([1.9, -3.0], [0, -1.4], 60, true);
lamp([2.5, -0.3], [0, 1.7], 60, true);
lamp([-2.3, -6.4], [-0.1, -4.6], 40, false);
bake(still, scene);

export function setLampPower(v: number) {
  LAMP.power = v;
  for (const l of LAMPS) l.intensity = (l.userData.power as number) * v;
}
