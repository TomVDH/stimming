// The briefing's probes on WebGPU: five craft fall toward the planet, seen from the one behind them.
import type { Object3D, RenderTarget, WebGPURenderer } from 'three/webgpu';
import type { BriefShot } from './brief.js';

// Every dish leans the same way, toward home.
// Per probe: metres right of the planet's line, metres up, metres ahead, roll and tilts in radians.
const CRAFT = [
  [10.5, -7.5, 250, 0.5, 0.42, -0.62],
  [27, 1, 520, 2.5, -0.2, -0.42],
  [1, -22, 640, 3.6, 0.3, -0.74],
  [54, 13, 1050, 5.4, 0.1, -0.5],
  [14, 7, 1500, 1.2, 0.3, -0.5],
];
// Share of its distance a probe gains in a second, and its roll in radians a second.
const FALL = 0.05, ROLL = 0.06;

export function makeSwarm(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const paint = (colour: number, roughness: number, metalness = 0) => new G.MeshStandardNodeMaterial({ color: colour, roughness, metalness, side: G.DoubleSide });
  const white = paint(0xdedbd2, 0.55), foil = paint(0x9a7434, 0.42, 0.35), dark = paint(0x2a2a2c, 0.6), grey = paint(0x77777a, 0.5);
  const craft = new G.Group();
  const add = (geometry: ConstructorParameters<typeof G.Mesh>[0], material: typeof white, at = [0, 0, 0]) => {
    const mesh = new G.Mesh(geometry, material);
    mesh.position.fromArray(at);
    craft.add(mesh);
    return mesh;
  };
  // A round bar between two points.
  const bar = (a: number[], b: number[], r: number, material: typeof white) => {
    const from = new G.Vector3().fromArray(a), way = new G.Vector3().fromArray(b).sub(from);
    const mesh = add(new G.CylinderGeometry(r, r, way.length(), 7), material);
    mesh.position.copy(from).addScaledVector(way, 0.5);
    mesh.quaternion.setFromUnitVectors(new G.Vector3(0, 1, 0), way.normalize());
  };
  // The nose faces -Z. The dish looks back at home, toward +Z.
  const bowl = Array.from({ length: 9 }, (_, i) => new G.Vector2(0.1 + 1.3 * i / 8, 0.46 * (i / 8) ** 2));
  add(new G.LatheGeometry(bowl, 40), white).rotation.x = Math.PI / 2;
  add(new G.CylinderGeometry(0.95, 0.95, 0.9, 10), foil, [0, 0, -0.6]).rotation.x = Math.PI / 2;
  add(new G.ConeGeometry(0.62, 0.7, 24), dark, [0, 0, -1.4]).rotation.x = -Math.PI / 2;
  add(new G.CylinderGeometry(0.24, 0.16, 0.12, 20), white, [0, 0, 1.32]).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.3;
    bar([Math.cos(a), Math.sin(a), 0.26], [0.2 * Math.cos(a), 0.2 * Math.sin(a), 1.3], 0.04, white);
  }
  bar([0.8, 0.2, -0.6], [7.6, 1.8, -0.9], 0.075, white);
  bar([-0.8, 0, -0.45], [-2.4, -0.5, -0.5], 0.08, white);
  bar([-2.3, -0.47, -0.5], [-4.6, -1.16, -0.58], 0.27, grey);
  bar([0, -0.8, -0.45], [0.5, -2.6, -0.6], 0.08, white);
  add(new G.BoxGeometry(0.75, 0.6, 0.85), foil, [0.5, -2.7, -0.6]);

  const scene = new G.Scene(), lens = new G.PerspectiveCamera(10, 1, 20, 6000);
  const sun = new G.DirectionalLight(0xfff6e6, 9.5), sky = new G.HemisphereLight(0x8fc7c2, 0x05070a, 0.35);
  const probes: Object3D[] = CRAFT.map(() => craft.clone());
  scene.add(sun, sun.target, sky, ...probes);
  const plate = new G.RenderTarget(1, 1, { type: G.HalfFloatType, samples: 4 });
  const over = new G.NodeMaterial();
  over.depthTest = over.depthWrite = false;
  over.transparent = over.premultipliedAlpha = true;
  // Row zero is the foot of the picture, as in the exposure pass.
  const p = T.uv();
  over.fragmentNode = T.texture(plate.texture, T.vec2(p.x, p.y.oneMinus()));
  const quad = new G.QuadMesh(over);
  const x = new G.Vector3(), y = new G.Vector3(), z = new G.Vector3(), basis = new G.Matrix4(), line = new G.Vector3();
  return {
    /** Draws the probes over the planet, in its light. */
    draw(out: RenderTarget, { eye, swarm }: BriefShot, toSun: number[]) {
      const { at, mark } = swarm ?? { at: 0, mark: [0, 0] }, asp = out.width / out.height;
      if (plate.width !== out.width || plate.height !== out.height) plate.setSize(out.width, out.height);
      x.fromArray(eye.uRight); y.fromArray(eye.uUp); z.fromArray(eye.uFwd);
      const tall = y.length();
      line.copy(z).addScaledVector(x, mark[0]).addScaledVector(y, mark[1]);
      lens.quaternion.setFromRotationMatrix(basis.makeBasis(x.normalize(), y.normalize(), z.normalize().negate()));
      lens.fov = 2 * Math.atan(tall) * 180 / Math.PI;
      lens.aspect = asp;
      lens.updateProjectionMatrix();
      sun.position.fromArray(toSun);
      sky.position.copy(z).negate();
      // A narrow picture brings the probes in toward the planet's line.
      const side = Math.min(1, asp);
      CRAFT.forEach(([right, up, ahead, roll, tip, turn], i) => {
        const probe = probes[i], far = ahead * (1 + FALL * at);
        probe.position.copy(line).multiplyScalar(far).addScaledVector(x, right * side).addScaledVector(y, up);
        probe.quaternion.copy(lens.quaternion);
        probe.rotateY(turn);
        probe.rotateX(tip);
        probe.rotateZ(roll + ROLL * at);
      });
      renderer.setRenderTarget(plate);
      renderer.render(scene, lens);
      renderer.setRenderTarget(out);
      renderer.autoClear = false;
      try { quad.render(renderer); } finally { renderer.autoClear = true; }
    },
    dispose() {
      craft.traverse(o => { (o as InstanceType<typeof G.Mesh>).geometry?.dispose(); });
      for (const m of [white, foil, dark, grey, over]) m.dispose();
      plate.dispose();
    },
  };
}
