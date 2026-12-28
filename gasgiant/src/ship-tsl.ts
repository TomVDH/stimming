// The ship on WebGPU: lit by the shot's sun, with its own shadows, laid over the planet's picture before the grade.
import type { RenderTarget, WebGPURenderer } from 'three/webgpu';
import type { BriefShip, BriefShot } from './brief.js';
import { h13 } from '../../shared/star/noise.js';
import { LENGTH, buildShip } from './ship.js';
import { makePods } from './pods-tsl.js';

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
  // The drive's exhaust: thin gas that shines by itself, in a wide cone and a narrow one. A long ray through it is brighter.
  const burn = T.uniform(0), clock = T.uniform(0), stern = 30 - LENGTH / 2, plume = new G.Group();
  for (const [r0, r1, long, light] of [[70, 150, 3600, 2.6], [190, 620, 6400, 0.5]]) {
    const n = 48, m = 72, at: number[] = [], out: number[] = [], where: number[] = [], index: number[] = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const k = i / n, a = j / m * 2 * Math.PI, r = r0 + (r1 - r0) * k ** 0.75;
      at.push(stern - long * k, r * Math.cos(a), r * Math.sin(a)); out.push(0, Math.cos(a), Math.sin(a)); where.push(j / m, k);
      if (i < n && j < m) { const p = i * (m + 1) + j; index.push(p, p + 1, p + m + 1, p + 1, p + m + 2, p + m + 1); }
    }
    const g = new G.BufferGeometry();
    g.setAttribute('position', new G.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new G.Float32BufferAttribute(out, 3)); g.setAttribute('uv', new G.Float32BufferAttribute(where, 2));
    g.setIndex(index);
    const gas = new G.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: G.FrontSide }), k = uv().y;
    gas.blending = G.CustomBlending; gas.blendSrc = gas.blendDst = G.OneFactor; gas.blendSrcAlpha = G.ZeroFactor; gas.blendDstAlpha = G.OneFactor;
    const deep = T.normalView.normalize().dot(T.positionViewDirection).abs().pow(2.4), flow = T.mx_noise_float(T.vec3(uv().x.mul(9), k.mul(5).sub(clock.mul(1.4)), light)).mul(0.22).add(0.9);
    gas.colorNode = T.vec3(0.62, 0.8, 1).mul(deep).mul(flow).mul(T.exp(k.mul(-3.6))).mul(k.oneMinus().smoothstep(0, 0.4)).mul(light).mul(burn);
    const cone = new G.Mesh(g, gas); cone.frustumCulled = false; plume.add(cone);
  }
  hull.add(plume);
  scene.add(hull);
  const sun = new G.DirectionalLight(0xfff6ea, 10), fill = new G.HemisphereLight(0x9fb4c4, 0x2c3a40, 0.28);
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
  const place = vec2(uv().x, uv().y.oneMinus()), over: any = texture(new G.Texture(), place), reach = T.uniform(new G.Vector2());
  // The lens is focused on the planet, so the near ship is soft: 48 taps on a disc.
  const lens = T.Fn(() => {
    const turn = h13(T.vec3(T.screenCoordinate.xy, 3)).mul(6.283), sum = T.vec4(0).toVar();
    for (let i = 0; i < 48; i++) { const a = T.float(i * 2.39996).add(turn), r = Math.sqrt((i + 0.5) / 48); sum.addAssign(over.sample(place.add(vec2(T.cos(a), T.sin(a)).mul(r).mul(reach)))); }
    return sum.div(48);
  });
  const lay = new G.NodeMaterial();
  lay.depthTest = lay.depthWrite = false;
  lay.transparent = true;
  lay.blending = G.CustomBlending;
  lay.blendSrc = G.OneFactor;
  lay.blendDst = G.OneMinusSrcAlphaFactor;
  // The share of the ship's colour, then of its cover. A shadow has no colour.
  const show = T.uniform(new G.Vector2(1, 1)), seen = lens();
  lay.fragmentNode = T.vec4(seen.rgb.mul(show.x), seen.a.mul(show.y));
  const quad = new G.QuadMesh(lay);
  // The pods build at their first use. With no ship they have the picture to themselves.
  let pods: ReturnType<typeof makePods> | undefined;
  const air = new G.Scene(), berth = new G.Vector3(), white = new G.Color();
  function release(into: InstanceType<typeof G.Scene>) {
    pods ??= makePods(T, G);
    if (pods.group.parent !== into) into.add(pods.group);
    pods.group.visible = true;
    return pods;
  }
  return {
    draw(out: RenderTarget, { ship, eye, sun: ray, pods: six, look }: BriefShot) {
      if (!ship && !six) return;
      if (plate?.width !== out.width || plate?.height !== out.height) {
        plate?.dispose();
        plate = new G.RenderTarget(out.width, out.height, { samples: 4, type: G.HalfFloatType });
        over.value = plate.texture;
      }
      const asp = out.width / out.height;
      // The sun in the lens's axes, and its light on a white thing.
      const side = [dot(ray, eye.uRight), dot(ray, eye.uUp), -dot(ray, eye.uFwd)];
      if (pods) pods.group.visible = false;
      if (!ship) {
        const tan = Math.hypot(...eye.uUp), p = release(air);
        p.tracks.fall(six!, eye, look.rim, side, { tan, asp, px: 2 / out.height });
        p.set(side, white.copy(sun.color).multiplyScalar(10 / Math.PI), true);
        // In km.
        camera.fov = 2 * Math.atan(tan) * 180 / Math.PI;
        camera.aspect = asp;
        camera.near = 100;
        camera.far = 12000;
        camera.updateProjectionMatrix();
        show.value.set(1, 1);
        // The smoke is as soft as the clouds under it.
        reach.value.set(0.0012 / asp, 0.0012);
        lift(air);
        return;
      }
      // The clouds take the shadow first, then the hull covers it.
      if (ship.shade) { const { at, size, soft, dark } = ship.shade; pass({ ...ship, x: at[0], y: at[1], size, soft, far: 40 * LENGTH, burn: 0 }, 0, dark); }
      pass(ship, 1, 1);
      function pass(ship: BriefShip, colour: number, cover: number) {
        const far = ship.far, tan = LENGTH / (ship.size * far * Math.min(asp, 1.6));
        show.value.set(colour, cover);
        camera.fov = 2 * Math.atan(tan) * 180 / Math.PI;
        camera.aspect = asp;
        camera.near = Math.max(20, far - LENGTH);
        // The pods go on toward the planet.
        camera.far = six ? 60 * far : far + LENGTH;
        camera.updateProjectionMatrix();
        hull.position.set(ship.x * tan * asp * far, ship.y * tan * far, -far);
        hull.rotation.set(...ship.turn, 'ZYX');
        rings.forEach(({ mesh, rate }, i) => { mesh.rotation.x = (i % 2 ? -1 : 1) * rate * ship.spin + i; });
        sun.intensity = 10 * ship.day; fill.intensity = 0.28 * ship.day;
        // The sun in the camera's axes.
        sun.target.position.copy(hull.position);
        sun.position.set(...side as [number, number, number]).multiplyScalar(3 * LENGTH).add(hull.position);
        plume.visible = ship.burn > 0; burn.value = ship.burn; clock.value = ship.spin;
        reach.value.set(ship.soft / asp, ship.soft);
        // A shadow on the clouds has no pods.
        if (six && colour) {
          const p = release(scene);
          hull.updateMatrixWorld();
          p.tracks.cast(six, at => berth.fromArray(at).applyMatrix4(hull.matrixWorld).toArray(), far, look.rim, side, { tan, asp, px: 2 / out.height });
          p.set(side, white.copy(sun.color).multiplyScalar(sun.intensity / Math.PI), false);
        }
        lift(scene);
      }
      // One scene goes to the plate, then the plate goes over the planet's picture.
      function lift(scene: InstanceType<typeof G.Scene>) {
        renderer.setRenderTarget(plate!);
        renderer.shadowMap.enabled = true;
        renderer.render(scene, camera);
        renderer.setRenderTarget(out);
        renderer.autoClear = false;
        quad.render(renderer);
        renderer.autoClear = true;
      }
    },
    dispose() {
      plate?.dispose();
      pods?.dispose();
      hull.traverse(o => (o as InstanceType<typeof G.Mesh>).geometry?.dispose());
      sun.dispose();
      material.dispose();
      lay.dispose();
    },
  };
}
