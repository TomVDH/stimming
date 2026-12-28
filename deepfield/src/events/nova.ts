import type { Disc, Ell, Obj } from '../objects.ts';
import { clamp, FULL } from '../view/zoom.ts';

export const LIFE = 20;
export const LIMIT = 8;
export type Point = { x: number; y: number; z: number };
export type Site = Point & { spin: number };

// Find the densest point along the ray through a flattened body.
function body(o: Point, d: Point, radius: number, height: number) {
  const k = (radius / height) ** 2;
  const t = -(o.x * d.x + k * o.y * d.y + o.z * d.z) /
    (d.x ** 2 + k * d.y ** 2 + d.z ** 2);
  if (t <= 0) return null;
  const x = o.x + t * d.x, y = o.y + t * d.y, z = o.z + t * d.z;
  return x * x + k * y * y + z * z <= radius * radius ? { x, y, z } : null;
}

export function spinAt(g: Disc | Ell, r: number) {
  return g.rhl / -Math.expm1(-g.rhl / g.rt) * -Math.expm1(-r / g.rt) / Math.max(0.05, r);
}

export function site(g: Obj['spec'], zoom: number, o: Point, d: Point): Site | null {
  if (g.kind === 'web' || zoom > FULL + 0.001) return null;
  if (g.kind === 'disc') {
    const p = body(o, d, g.R * g.dust.edge, 2.5 * g.hz)
      ?? body(o, d, g.bulge.a * 4, g.bulge.a * g.bulge.q * 4);
    return p && { ...p, spin: spinAt(g, Math.hypot(p.x, p.z)) };
  }
  const ring = g.ring;
  if (ring && d.y !== 0) {
    const t = -o.y / d.y, x = o.x + t * d.x, z = o.z + t * d.z;
    const [ox, oz] = ring.off ?? [0, 0], r = Math.hypot(x - ox, z - oz);
    const [weight, angle] = ring.lop ?? [0, 0];
    const width = (ring.r1 - ring.r0) * (1 + weight * Math.cos(Math.atan2(z - oz, x - ox) - angle * Math.PI / 180));
    const inner = ring.inner && Math.abs(Math.hypot(x, z) - ring.inner.r) <= 2 * ring.inner.w;
    if (t > 0 && (inner || (r >= ring.r0 && r <= ring.r0 + width))) {
      return { x, y: 0, z, spin: spinAt(g, Math.hypot(x, z)) };
    }
  }
  // The faint outer halo extends well beyond the visible galaxy.
  const a = Math.min(g.a * 4, g.stops.full.hw * 0.85);
  const p = body(o, d, a, a * g.q);
  return p && { ...p, spin: 0 };
}

export function lightAt(age: number, soft: boolean) {
  const rise = clamp(age / 0.65), tail = clamp((LIFE - age) / 5);
  const gain = (soft ? 0.7 : 1) * tail * tail;
  const star = gain * rise * rise * (3 - 2 * rise) * Math.exp(-Math.max(0, age - 1.4) / 3.6);
  const echo = gain * clamp((age - 0.45) / 1.8) * Math.exp(-age / 10);
  return { star, echo, radius: Math.sqrt(clamp(age / LIFE)) };
}

// Keep the rolling flash limit even across object changes.
export function flashGuard() {
  const starts: number[] = [];
  return (now: number, count: number) => {
    while (starts.length && starts[0] <= now - 1000) starts.shift();
    if (starts.length >= 3 || count >= LIMIT) return false;
    starts.push(now);
    return true;
  };
}
