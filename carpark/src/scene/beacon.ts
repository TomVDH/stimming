// The warning beacon: an amber lamp on the exit door's drum box.
// A mirror turns round the bulb and throws a tall, narrow beam.
import { type BufferGeometry, Color, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { reduced } from '../../../shared/stim.js';
import { type N, T } from '../gpu.ts';
import { rowZ, X0 } from './dims.ts';
import { DRUM_TOP } from './door.ts';
import { fall, shine } from './glow.ts';
import { painted, weld } from './steel.ts';
import { camera, scene } from './world.ts';

/** The beam's strength, and the time of one turn in seconds. */
export const BEACON = { light: 13, turn: 2 };
const AMBER = new Color(0xffa436);

const X = X0 - 0.51, Z = rowZ(0) + 1.05, R = 0.14, BULB = DRUM_TOP + 0.17;

/** The beam: the bulb's place, the way it points, and its light. */
export const beam = { at: new Vector3(X, BULB, Z), way: new Vector3(1, 0, 0), color: new Color(0) };
const uAt = T.uniform(beam.at), uWay = T.uniform(beam.way), uColor = T.uniform(beam.color);
/** 1 on the street side of the left wall. The wall keeps street light out of the tower. */
export const outside = (p: N) => T.smoothstep(X0 - 0.19, X0 - 0.14, p.x).oneMinus();
shine((p, add) => {
  const out = outside(p).toVar();
  T.If(out.greaterThan(0).and(uColor.r.greaterThan(0)), () => {
    const q = uAt.sub(p).toVar(), d = q.length().toVar(), to = q.div(d).toVar();
    // The beam is narrow in plan and tall in height.
    const fan = T.smoothstep(Math.cos(0.55), Math.cos(0.11), T.dot(q.xz.add(1e-5).normalize(), uWay.xz.negate()));
    // The dome itself gives a weak light all round.
    add(to, uColor.mul(out).mul(fan.add(0.06)).mul(fall(d.max(0.9), 16, 1.2)).toVar());
  });
});

// The base and its collar.
const base: BufferGeometry[] = [
  new CylinderGeometry(R + 0.04, R + 0.05, 0.05, 24).translate(X, DRUM_TOP + 0.025, Z),
  new CylinderGeometry(R + 0.015, R + 0.015, 0.04, 24).translate(X, DRUM_TOP + 0.07, Z),
];
weld(base, painted);

// The mirror and the bulb, inside a clear amber dome.
const mirror = new Mesh(new CylinderGeometry(0.075, 0.075, 0.15, 12, 1, true, Math.PI, Math.PI),
  new MeshStandardNodeMaterial({ color: 0x9a9488, metalness: 0.6, roughness: 0.35, side: DoubleSide }));
const hot = new MeshBasicMaterial();
const bulb = new Mesh(new SphereGeometry(0.035, 12, 8), hot);
mirror.position.set(X, BULB, Z);
bulb.position.copy(mirror.position);
const plastic = new MeshStandardNodeMaterial({ color: 0xa8500c, emissive: AMBER, emissiveIntensity: 0, roughness: 0.22, transparent: true, opacity: 0.72 });
const dome: BufferGeometry[] = [
  new CylinderGeometry(R, R, 0.14, 28, 1, true).translate(X, DRUM_TOP + 0.16, Z),
  new SphereGeometry(R, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(X, DRUM_TOP + 0.23, Z),
];
weld(dome, plastic);
scene.add(mirror, bulb);

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const eye = new Vector3();
// The rest angle points at the street in front of the door.
const REST = -2.5;
let level = 0, angle = REST;

function show() {
  const x = Math.cos(angle), z = -Math.sin(angle);
  beam.way.set(x, 0, z);
  beam.color.copy(AMBER).multiplyScalar(BEACON.light * level);
  mirror.rotation.y = angle;
  // The dome flares as the beam passes the lens.
  eye.copy(camera.position).sub(mirror.position);
  const at = smooth(0.8, 1, (x * eye.x + z * eye.z) / Math.hypot(eye.x, eye.z));
  plastic.emissiveIntensity = level * (0.35 + 3.2 * at);
  hot.color.copy(AMBER).multiplyScalar(0.06 + 6 * level);
}
show();

/** Turns the beacon by dt seconds. Returns true while it gives light. */
export function stepBeacon(dt: number, on: boolean): boolean {
  if (!on && level === 0) return false;
  level = Math.min(1, Math.max(0, level + (on ? dt / 0.3 : -dt / 0.7)));
  // Reduced motion holds the beam still.
  angle = reduced() ? REST : (angle - dt * Math.PI * 2 / BEACON.turn) % (Math.PI * 2);
  show();
  return level > 0;
}
