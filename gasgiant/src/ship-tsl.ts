// The ship on WebGPU: lit by the shot's sun, with its own shadows, laid over the planet's picture before the grade.
import type { RenderTarget, WebGPURenderer } from 'three/webgpu';
import type { BriefShot } from './brief.js';
import { LENGTH, buildShip } from './ship.js';

// One g at the rim, in units a second squared.
const GRAVITY = 9.81 / 2;
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0) / Math.hypot(...b);

export function makeShip(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { attribute, float, texture, uv, vec2 } = T;
  const built = buildShip();
  const material = new G.MeshStandardNodeMaterial({ side: G.DoubleSide, roughness: 0.62, metalness: 0.15 });
  const tint = attribute('tint', 'vec4') as any;
  material.colorNode = tint.rgb.mul(float(1).sub(tint.a.min(1)));
  material.emissiveNode = tint.rgb.mul(tint.a).mul(1.6);
  const mesh = ({ place, tint }: { place: number[]; tint: number[] }) => {
    const g = new G.BufferGeometry();
    g.setAttribute('position', new G.BufferAttribute(new Float32Array(place), 3));
    g.setAttribute('tint', new G.BufferAttribute(new Float32Array(tint), 4));
    // Unshared corners keep each face flat.
    g.computeVertexNormals();
    const m = new G.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  };
  const scene = new G.Scene(), hull = new G.Group(), rings = built.rings.map(({ kit, radius }) => ({ mesh: mesh(kit), rate: Math.sqrt(GRAVITY / radius) }));
  hull.add(mesh(built.hull), ...rings.map(r => r.mesh));
  scene.add(hull);
  const sun = new G.DirectionalLight(0xfff0dc, 5.2), fill = new G.HemisphereLight(0x9fb4c4, 0x2c3a40, 0.28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.normalBias = 4;
  sun.shadow.bias = -0.0004;
  const box = sun.shadow.camera, half = LENGTH * 0.54;
  box.left = box.bottom = -half;
  box.right = box.top = half;
  box.near = 100;
  box.far = 6 * LENGTH;
  scene.add(sun, sun.target, fill);
  const camera = new G.PerspectiveCamera();
  let plate: RenderTarget | undefined;
  // The planet's picture keeps its first row at the bottom.
  const over = texture(new G.Texture(), vec2(uv().x, uv().y.oneMinus()));
  const lay = new G.NodeMaterial();
  lay.depthTest = lay.depthWrite = false;
  lay.transparent = true;
  lay.blending = G.CustomBlending;
  lay.blendSrc = G.OneFactor;
  lay.blendDst = G.OneMinusSrcAlphaFactor;
  lay.fragmentNode = over;
  const quad = new G.QuadMesh(lay);
  return {
    draw(out: RenderTarget, { ship, eye, sun: ray }: BriefShot) {
      if (!ship) return;
      if (plate?.width !== out.width || plate?.height !== out.height) {
        plate?.dispose();
        plate = new G.RenderTarget(out.width, out.height, { samples: 4, type: G.HalfFloatType });
        over.value = plate.texture;
      }
      const asp = out.width / out.height, far = ship.far, tan = LENGTH / (ship.size * far * Math.min(asp, 1.6));
      camera.fov = 2 * Math.atan(tan) * 180 / Math.PI;
      camera.aspect = asp;
      camera.near = Math.max(20, far - LENGTH);
      camera.far = far + LENGTH;
      camera.updateProjectionMatrix();
      hull.position.set(ship.x * tan * asp * far, ship.y * tan * far, -far);
      hull.rotation.set(...ship.turn, 'ZYX');
      rings.forEach(({ mesh, rate }, i) => { mesh.rotation.x = (i % 2 ? -1 : 1) * rate * ship.spin + i; });
      // The sun in the camera's axes.
      sun.target.position.copy(hull.position);
      sun.position.set(dot(ray, eye.uRight), dot(ray, eye.uUp), -dot(ray, eye.uFwd)).multiplyScalar(3 * LENGTH).add(hull.position);
      renderer.setRenderTarget(plate!);
      renderer.shadowMap.enabled = true;
      renderer.render(scene, camera);
      renderer.setRenderTarget(out);
      renderer.autoClear = false;
      quad.render(renderer);
      renderer.autoClear = true;
    },
    dispose() {
      plate?.dispose();
      hull.traverse(o => (o as InstanceType<typeof G.Mesh>).geometry?.dispose());
      sun.dispose();
      material.dispose();
      lay.dispose();
    },
  };
}
