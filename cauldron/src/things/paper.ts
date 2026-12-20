import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three/webgpu';

// A torn strip follows the bulb from root to neck. Its free end lifts first.
export function bulbPaper(parent: Group, garlic: boolean) {
  const material = new MeshStandardMaterial({
    color: garlic ? 0xe2c5ba : 0xad5923, side: DoubleSide, roughness: 0.48,
    transparent: true, opacity: 0.84, depthWrite: false,
  });
  const strips = [-0.85, 0.13, 1.07].map((angle, i) => {
    const geo = new PlaneGeometry(1, 1, 6, 24);
    const pos = geo.attributes.position, lifted = pos.clone();
    const size = garlic ? 0.105 : 0.143;
    for (let j = 0; j < pos.count; j++) {
      const u = pos.getY(j) + 0.5, v = pos.getX(j) * 2;
      const phi = -0.74 + u * (1.68 + 0.15 * Math.sin(v * 6 + i));
      const a = angle + v * (0.25 + 0.04 * Math.sin(u * 21 + i)) + u * 0.12;
      const x = size * Math.sin(phi) * (garlic ? 0.84 : 1.11);
      const r = size * Math.cos(phi) * (1 + 0.02 * Math.sin(15 * v + u * 4));
      pos.setXYZ(j, x, r * Math.cos(a), r * Math.sin(a));
      const radius = r + size * u * u * (0.94 + 0.17 * v);
      lifted.setXYZ(j, x - size * u ** 4 * (0.64 + 0.18 * i),
        radius * Math.cos(a + u * u * 0.45), radius * Math.sin(a + u * u * 0.45));
    }
    geo.morphAttributes.position = [lifted];
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, material);
    parent.add(mesh);
    return mesh;
  });
  return {
    cook(t: number) {
      strips.forEach((mesh, i) => {
        const f = Math.max(0, Math.min(1, (t - 0.18 - i * 0.105) * 2.4));
        mesh.morphTargetInfluences![0] = f * f * (3 - 2 * f);
        mesh.visible = f > 0;
      });
      material.opacity = Math.max(0, Math.min(0.84, (t - 0.18) * 5, (1 - t) * 4));
    },
    dispose() {
      strips.forEach(mesh => mesh.geometry.dispose());
      material.dispose();
    },
  };
}
