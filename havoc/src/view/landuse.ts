// Land-use texture on the FINE grid: crop class, field id, edge distance, row direction.
import * as THREE from 'three/webgpu';
import { FINE } from '../sim/grid.ts';
import { CROPS, pointInPoly, distToSegment } from '../sim/layout.ts';
import type { Layout } from '../sim/layout.ts';

const N = FINE.n;

export function landuseData(layout: Layout) {
  const data = new Uint8Array(N * N * 4);
  for (const f of layout.fields) {
    const xs = f.poly.map((p) => p.x), zs = f.poly.map((p) => p.z);
    for (let iz = FINE.toIz(Math.min(...zs)); iz <= FINE.toIz(Math.max(...zs)); iz++) {
      for (let ix = FINE.toIx(Math.min(...xs)); ix <= FINE.toIx(Math.max(...xs)); ix++) {
        const x = FINE.cx(ix), z = FINE.cz(iz);
        if (!pointInPoly(f.poly, x, z)) continue;
        let edge = Infinity;
        for (let k = 0; k < 4; k++) {
          const a = f.poly[k], b = f.poly[(k + 1) % 4];
          edge = Math.min(edge, distToSegment(a.x, a.z, b.x, b.z, x, z));
        }
        const o = (iz * N + ix) * 4;
        data[o] = CROPS.indexOf(f.crop) + 1;
        data[o + 1] = f.id;
        // Edge distance in eighths of a metre, capped at 31 m.
        data[o + 2] = Math.min(255, Math.round(edge * 8));
        data[o + 3] = Math.round((f.rowDir / Math.PI) * 255);
      }
    }
  }
  return data;
}

export function landuseTexture(layout: Layout) {
  const tex = new THREE.DataTexture(landuseData(layout), N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  // Class and id are labels, so they must not blend.
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
