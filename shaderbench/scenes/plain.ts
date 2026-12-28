// The plain scene: a ball, a box and a ground, to prove the contract.
import { BoxGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardNodeMaterial, PlaneGeometry, SphereGeometry } from 'three/webgpu';
import { color } from 'three/tsl';
import type { LabScene, MakeScene } from './types.js';

export const makePlain: MakeScene = () => {
  const group = new Group(), kept: { dispose(): void }[] = [];
  const put = (g: any, hex: number, at: [number, number, number], rough = 0.6) => {
    const m = new MeshStandardNodeMaterial({ color: new Color(hex), roughness: rough }), o = new Mesh(g, m);
    o.position.set(...at);
    o.castShadow = o.receiveShadow = true;
    group.add(o);
    kept.push(g, m);
    return o;
  };
  put(new PlaneGeometry(40, 40).rotateX(-Math.PI / 2), 0x9a9a9a, [0, 0, 0], 0.9);
  put(new SphereGeometry(0.6, 48, 32), 0xb3261e, [-0.8, 0.6, 0], 0.2);
  const box = put(new BoxGeometry(0.9, 0.9, 0.9), 0xe8e4dc, [0.9, 0.45, -0.4]);
  const sun = new DirectionalLight(0xfff1dc, 3);
  sun.position.set(4, 5, 3);
  group.add(sun, new HemisphereLight(0x9cc0e8, 0x55504a, 1));
  let spin = 0.2;
  const near = { yaw: 30, pitch: 15, zoom: [0.8, 3] } as const;
  const scene: LabScene = {
    id: 'plain', group, background: color(0x9cc0e8), environment: null, near: 0.1, far: 100,
    knobs: [['mover', 'Box turns', 0, 2, 0.01, spin, 'Turns a second.']],
    views: {
      wide: { eye: [0, 1.6, 5], target: [0, 0.6, 0], fov: 40, ...near },
      medium: { eye: [1.5, 1, 3], target: [0, 0.6, 0], fov: 35, ...near },
      close: { eye: [-0.8, 0.8, 1.8], target: [-0.6, 0.6, 0], fov: 35, ...near },
    },
    lights: () => ({ sun: { at: [4, 5, 3], far: true, colour: [1, 0.92, 0.8], level: 1, radius: 0.005 } }),
    set(v) { spin = v.mover ?? spin; },
    update(dt) { box.rotation.y += dt * spin * Math.PI * 2; },
    prepare() { /* nothing stands behind it */ },
    ready: Promise.resolve(),
    dispose() { kept.forEach(o => o.dispose()); },
  };
  return scene;
};
