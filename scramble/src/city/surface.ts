// The road surface: segments with a half width, in a grid for quick lookups.
const CELL = 24;
export class Surface {
  private cells = new Map<string, number[]>();
  private segs: number[] = [];
  add(pts: [number, number][], half: number) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const id = this.segs.length;
      this.segs.push(ax, az, bx, bz, half);
      const x0 = Math.floor((Math.min(ax, bx) - half) / CELL), x1 = Math.floor((Math.max(ax, bx) + half) / CELL);
      const z0 = Math.floor((Math.min(az, bz) - half) / CELL), z1 = Math.floor((Math.max(az, bz) + half) / CELL);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = `${x},${z}`;
        const list = this.cells.get(k);
        if (list) list.push(id); else this.cells.set(k, [id]);
      }
    }
  }
  // True when the point lies on a road, inside its kerbs.
  has(x: number, z: number) {
    const list = this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
    if (!list) return false;
    for (const id of list) {
      const [ax, az, bx, bz, h] = this.segs.slice(id, id + 5);
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= h) return true;
    }
    return false;
  }
}

// Stretches a crossing line at both ends to the edge of the road surface.
// OSM ends a crossing at its kerb; the drawn road can run a few metres past it.
export function toKerbs(pts: [number, number][], surface: Surface, max = 8): [number, number][] {
  if (pts.length < 2) return pts;
  const out = pts.map(p => [p[0], p[1]] as [number, number]);
  const grow = (end: [number, number], from: [number, number]) => {
    const L = Math.hypot(end[0] - from[0], end[1] - from[1]) || 1;
    const dx = (end[0] - from[0]) / L, dz = (end[1] - from[1]) / L;
    let k = 0;
    while (k < max && surface.has(end[0] + dx * (k + 0.25), end[1] + dz * (k + 0.25))) k += 0.25;
    end[0] += dx * k; end[1] += dz * k;
  };
  grow(out[0], out[1]);
  grow(out[out.length - 1], out[out.length - 2]);
  return out;
}
