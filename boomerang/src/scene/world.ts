// The scene, the camera, the sky and the late sun.
import { BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

const HAZE = new Color(0xd9b98f);
export const scene = new Scene();
scene.fog = new Fog(HAZE.getHex(), 45, 190);
export const camera = new PerspectiveCamera(58, 16 / 9, 0.05, 400);
camera.rotation.order = 'YXZ';
// The camera is in the scene, so the held boomerang draws.
scene.add(camera);

// The sun stands low, to the front left.
const SUN = new Vector3(-0.78, 0.34, -0.52).normalize();

const sky = new Mesh(
  new SphereGeometry(300, 32, 16),
  new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN }, uHaze: { value: HAZE }, uTop: { value: new Color(0x5c83ad) } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uSun, uHaze, uTop; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float s = max(dot(d, uSun), 0.0);
        vec3 c = mix(uHaze, uTop, pow(clamp(d.y * 1.8, 0.0, 1.0), 0.7));
        c += vec3(1.0, 0.62, 0.3) * (pow(s, 8.0) * 0.28 + pow(s, 600.0) * 1.4);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }),
);
sky.userData.noShadow = true;
scene.add(sky);

scene.add(new HemisphereLight(0xbfd2ee, 0x5a4a28, 1.1));
const sun = new DirectionalLight(0xffd09a, 3.2);
sun.position.copy(SUN).multiplyScalar(80);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 3;
// The shadow box covers the whole loop around the thrower.
const box = sun.shadow.camera;
box.left = box.bottom = -42;
box.right = box.top = 42;
box.near = 10;
box.far = 160;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
scene.add(sun);
