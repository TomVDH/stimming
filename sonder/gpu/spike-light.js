// @ts-check
import { Color } from 'three';

/**
 * Bake one diffuse bounce in room coordinates before batching.
 * @param {any} room
 * @param {any} layout
 * @param {Color} lamp
 * @param {number} paint
 * @param {number} wood
 * @param {number[][]} solids
 */
export function roomLight(room, layout, lamp, paint, wood, solids) {
  const { width, depth } = room, [, lx, ly, lz] = layout.lamp;
  const [sx, sz, power] = layout.spot ?? [0, 0, 0];
  const warm = new Color(0xffd7a2).multiplyScalar(power * Math.max(lamp.r, lamp.b));
  const sky = new Color(0x95bdff);
  const bounce = [];
  const ceiling = 2.76;
  // A patch receives the fixture and returns its painted colour.
  function patch(x, y, z, nx, ny, nz, area, finish) {
    const dx = lx - x, dy = ly - y, dz = lz - z;
    const r2 = dx * dx + dy * dy + dz * dz;
    const cosine = Math.max(0, (dx * nx + dy * ny + dz * nz) / Math.sqrt(0.1 + r2));
    const incident = lamp.clone().multiplyScalar((0.9 + 3.8 * cosine) / (1 + r2));
    if (power) incident.add(warm.clone().multiplyScalar(2.5 / (1 + (sx - x) ** 2 + (2.65 - y) ** 2 + (sz - z) ** 2)));
    bounce.push({ x, y, z, nx, ny, nz, area, colour: incident.multiply(new Color(finish)) });
  }
  const bays = Math.ceil(width / 2.6), span = width / bays;
  for (let i = 0; i < bays; i++) {
    const x = span * (i + 0.5);
    patch(x, ceiling, -depth / 2, 0, -1, 0, span * depth, 0xeae4d7);
    patch(x, 0, -depth / 2, 0, 1, 0, span * depth, wood);
    patch(x, 1.38, -depth, 0, 0, 1, span * ceiling, paint);
  }
  if (!room.gL[1]) patch(0, 1.38, -depth / 2, 1, 0, 0, depth * ceiling, paint);
  if (!room.gR[1]) patch(width, 1.38, -depth / 2, -1, 0, 0, depth * ceiling, paint);

  // Shadow rays sample opposite edges of the bulb.
  function clear(x, y, z, dx, dy, dz) {
    const ix = 1 / (dx || 1e-6), iy = 1 / (dy || 1e-6), iz = 1 / (dz || 1e-6);
    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      const l = (b[0] - x) * ix, r = (b[1] - x) * ix;
      const a = (b[2] - y) * iy, t = (b[3] - y) * iy;
      const f = (b[4] - z) * iz, g = (b[5] - z) * iz;
      const hit = Math.max(Math.min(l, r), Math.min(a, t), Math.min(f, g));
      if (hit > 0.002 && hit < Math.min(0.94, Math.max(l, r), Math.max(a, t), Math.max(f, g))) return 0;
    }
    return 1;
  }
  function contact(x, y, z, nx, ny, nz) {
    const wall = nx ? 1 : Math.min(x, width - x);
    const edge = Math.max(0, Math.min(wall, ny ? 1 : Math.min(y, ceiling - y), nz ? 1 : z + depth));
    let near = 1;
    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      const dx = Math.max(0, b[0] - x, x - b[1]);
      const dy = Math.max(0, b[2] - y, y - b[3]);
      const dz = Math.max(0, b[4] - z, z - b[5]);
      near = Math.min(near, dx * dx + dy * dy + dz * dz);
    }
    return (1 - 0.47 / (1 + edge * 9)) * (1 - 0.72 / (1 + near * 28));
  }
  return function sample(p, hex, gain = 1, nx = 0, ny = 0, nz = 0, shell = false) {
    const { x, y, z } = p, dx = lx - x, dy = ly - y, dz = lz - z;
    const r2 = dx * dx + dy * dy + dz * dz, oriented = nx || ny || nz;
    const cosine = oriented ? Math.max(0, (dx * nx + dy * ny + dz * nz) / Math.sqrt(0.08 + r2)) : 0.58;
    const visible = shell && cosine > 0 && lamp.r
      ? (clear(x, y, z, dx - 0.22, dy, dz) + clear(x, y, z, dx + 0.22, dy, dz)
        + clear(x, y, z, dx, dy + 0.1, dz + 0.22) + clear(x, y, z, dx, dy - 0.1, dz - 0.22)) / 4 : 1;
    const ao = shell ? contact(x, y, z, nx, ny, nz) : 1;
    const direct = (0.42 + 5.6 * cosine * visible) / (0.9 + r2);
    let red = 0, green = 0, blue = 0;
    for (let i = 0; i < bounce.length; i++) {
      const b = bounce[i], u = b.x - x, v = b.y - y, w = b.z - z;
      const dist2 = u * u + v * v + w * w;
      const out = Math.max(0, -u * b.nx - v * b.ny - w * b.nz);
      const facing = oriented ? Math.max(0, u * nx + v * ny + w * nz) : Math.sqrt(dist2) * 0.55;
      // The patch area bounds the form factor at contact.
      const weight = out * facing * b.area / ((dist2 + 0.1) * (Math.PI * dist2 + b.area));
      red += b.colour.r * weight;
      green += b.colour.g * weight;
      blue += b.colour.b * weight;
    }
    const light = new Color().setRGB(red, green, blue).multiplyScalar(0.76);
    light.add(lamp.clone().multiplyScalar(0.075 + direct));
    if (power) {
      const u = sx - x, v = 2.65 - y, w = sz - z, r = 1 + u * u + v * v + w * w;
      const facing = oriented ? Math.max(0, u * nx + v * ny + w * nz) / Math.sqrt(r) : 0.6;
      light.add(warm.clone().multiplyScalar((0.2 + 3.6 * facing) / r));
    }
    light.multiplyScalar(gain).add(sky.clone().multiplyScalar(0.006 + 0.042 / (1 + z * z)));
    return light.multiplyScalar(ao).multiply(new Color(hex));
  };
}
