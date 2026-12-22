// Frietkot's figures, baked once for both renderers.
import { Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, type Group, type Vector3 } from 'three/webgpu';
import { visitsAt, type Pose } from '../night/visits.ts';
import { LEVEL, TUBES } from '../light.ts';

export function shopPeople(group: Group, wake: () => void) {
  const map = new TextureLoader().load('./people.webp', wake);
  map.colorSpace = SRGBColorSpace;
  const figure = (name: string) => {
    const material = new MeshStandardMaterial({ map, color: 0x898583, emissive: 0xffffff, emissiveMap: map,
      roughness: .93, alphaTest: .1, transparent: true });
    const mesh = new Mesh(new PlaneGeometry(1.3125, 2.1), material);
    mesh.name = name;
    // Draw both silhouettes behind the merged transparent panes.
    mesh.renderOrder = -1;
    // The fog depth pass must not see the transparent rectangle.
    mesh.layers.set(2);
    group.add(mesh);
    const uv = mesh.geometry.getAttribute('uv');
    let last = -1;
    return (pose: Pose | null, eye: Vector3) => {
      mesh.visible = !!pose;
      if (!pose) return;
      const { row, frame, x, z, dx, dz, opacity } = pose;
      const angle = Math.atan2(eye.x - x, eye.z - z);
      mesh.rotation.y = angle;
      mesh.position.set(x, .28 + 2.1 * (.5 - .055), z);
      material.opacity = opacity;
      material.emissiveIntensity = .65 * LEVEL.shop.value * TUBES.value;
      const flip = dx * Math.cos(angle) - dz * Math.sin(angle) < 0;
      const index = (row * 16 + frame) * 2 + Number(flip);
      if (index === last) return;
      last = index;
      for (let i = 0; i < 4; i++) {
        const right = Boolean(i % 2) !== flip;
        uv.setXY(i, (frame + Number(right)) / 16, 1 - (row + Math.floor(i / 2)) / 6);
      }
      uv.needsUpdate = true;
    };
  };
  const clerk = figure('Clerk'), customer = figure('Customer');
  return (hour: number, eye: Vector3) => {
    const pair = visitsAt(hour);
    clerk(pair.clerk, eye);
    customer(pair.customer, eye);
  };
}
