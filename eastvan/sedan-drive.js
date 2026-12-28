import { BufferAttribute, BufferGeometry, Group, Mesh, Quaternion, Vector3 } from 'three/webgpu';
import { CAR } from '../shared/vehicles/sizes.js';
import { makeSway, stepSway } from '../shared/vehicles/springs.js';

const R = CAR.compact.r, STEP = 1 / 120, SAMPLE = 0.05;
const START = 7, STOP = 170, RIGHT = 0.55;
const SPEED = 4.5, START_TIME = 4, BRAKE_TIME = 4.5;

// Intersect both tyre tracks with the actual pavement triangles once.
export function tyreTracks(geometry, [fx, , fz], track) {
  const { position } = geometry.attributes, index = geometry.index;
  const n = Math.ceil((STOP + 2) / SAMPLE) + 1;
  const lines = [-1, 1].map(sign => {
    const side = RIGHT + sign * track / 2;
    const line = new Float64Array(n).fill(NaN);
    const point = i => {
      const x = position.getX(i), z = position.getZ(i);
      return [fx * x + fz * z, fx * z - fz * x - side, position.getY(i)];
    };
    for (let i = 0; i < index.count; i += 3) {
      const corners = [point(index.getX(i)), point(index.getX(i + 1)), point(index.getX(i + 2))];
      const hits = [];
      for (let j = 0; j < 3; j++) {
        const [a, x, y] = corners[j], [b, u, v] = corners[(j + 1) % 3];
        if ((x > 0) === (u > 0)) continue;
        const t = x / (x - u);
        hits.push([a + (b - a) * t, y + (v - y) * t]);
      }
      if (hits.length !== 2) continue;
      const [[a, y], [b, v]] = hits.sort((p, q) => p[0] - q[0]);
      if (b === a) continue;
      for (let j = Math.max(0, Math.ceil(a / SAMPLE)); j < n && j * SAMPLE <= b; j++) {
        line[j] = y + (v - y) * (j * SAMPLE - a) / (b - a);
      }
    }
    // Neighbouring packed tiles can disagree by a few millimetres.
    for (let j = 1; j < n - 1; j++) if (Number.isNaN(line[j])) line[j] = (line[j - 1] + line[j + 1]) / 2;
    if (line.some(Number.isNaN)) throw new Error('The downhill route leaves the asphalt.');
    return line;
  });
  return (wheel, distance) => {
    const a = lines[wheel % 2], s = distance / SAMPLE, i = Math.floor(s);
    return a[i] + (a[i + 1] - a[i]) * (s - i);
  };
}

// Integrate a half-cosine acceleration ramp from either end.
function distance(t, start, duration) {
  const ramp = (s, duration) => 0.5 * SPEED * (s - duration / Math.PI * Math.sin(Math.PI * s / duration));
  if (t < START_TIME) return start + ramp(t, START_TIME);
  if (t > duration - BRAKE_TIME) return STOP - ramp(Math.max(0, duration - t), BRAKE_TIME);
  return start + SPEED * (t - START_TIME / 2);
}

// Hub heights include the tyre radius measured normal to the slope.
function contacts(height, { wb, track }, d) {
  let half = wb / 2, pitch;
  const hubs = [];
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 4; i++) {
      const x = d + (i < 2 ? half : -half);
      const slope = (height(i, x + 0.1) - height(i, x - 0.1)) / 0.2;
      hubs[i] = height(i, x) + R * Math.hypot(1, slope);
    }
    pitch = Math.atan2(hubs[0] + hubs[1] - hubs[2] - hubs[3], 4 * half);
    half = wb / 2 * Math.cos(pitch);
  }
  const [a, b, c, e] = hubs;
  return { d, hubs, half, y: (a + b + c + e) / 4, pitch, roll: Math.atan2(b + e - a - c, 2 * track) };
}

/** Four contacts define the road plane. The shared springs carry the body. */
export function downhill(height, size, springs, ahead = 0) {
  const start = START + Math.min(18, Math.max(0, ahead || 0));
  const duration = (STOP - start) / SPEED + (START_TIME + BRAKE_TIME) / 2;
  const sway = makeSway();
  let pose = contacts(height, size, start), last = pose, time = 0, ticks = 0, travel = 0;
  return {
    get pose() { return pose; },
    get travel() { return travel; },
    sway,
    get done() { return time >= duration + 3; },
    step(dt) {
      time += dt;
      while ((ticks + 1) * STEP <= time + 1e-9) {
        const next = contacts(height, size, distance(++ticks * STEP, start, duration));
        // Transfer changes in road velocity to the springs, including crests.
        const change = key => (next[key] - 2 * pose[key] + last[key]) / STEP;
        sway.vp -= change('pitch');
        sway.vr -= change('roll');
        const ax = change('d') / STEP, ay = change('y') / STEP;
        const c = Math.cos(next.pitch), s = Math.sin(next.pitch);
        stepSway(sway, size, STEP, ax * c + ay * s, ay * c - ax * s, 0, null, springs);
        travel += Math.hypot(next.d - pose.d, next.y - pose.y);
        last = pose;
        pose = next;
      }
    },
  };
}

// The compact model packs each coat's wheels after its body.
// Share one wheel across four hubs and keep the parked mesh intact.
function separateWheels(group) {
  const wheels = Array.from({ length: 4 }, () => new Group());
  const ranges = [];
  for (const mesh of group.children) {
    const g = mesh.geometry, { hub, axle } = g.attributes;
    if (!hub) continue;
    g.deleteAttribute('hub');
    g.deleteAttribute('axle');
    let start = 0;
    while (start < hub.count && hub.getY(start) === 0) start += 3;
    if (start === hub.count) continue;
    ranges.push({ mesh, start });
    const wheel = new BufferGeometry(), end = start + (hub.count - start) / 4;
    for (const [name, a] of Object.entries(g.attributes)) {
      wheel.setAttribute(name, new BufferAttribute(a.array.slice(start * a.itemSize, end * a.itemSize), a.itemSize, a.normalized));
    }
    wheel.translate(-hub.getX(start), -hub.getY(start), -hub.getZ(start));
    wheel.rotateY(-Math.atan2(axle.getX(start), axle.getZ(start)));
    for (const parent of wheels) {
      const part = new Mesh(wheel, mesh.material);
      part.receiveShadow = true;
      parent.add(part);
    }
  }
  return { wheels, ranges };
}

/** The moving and the parked sedan share a body, wheels and a contact patch. */
export function sedanMotion(car, pavement, ahead, springs) {
  const { group, track } = car, root = new Group();
  const pad = group.children.find(m => m.material.isMeshBasicMaterial);
  const { wheels, ranges } = separateWheels(group);
  root.add(group, ...wheels, pad);
  const axis = new Vector3(...ahead).normalize();
  const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
  const origin = new Vector3(-axis.z * RIGHT, 0, axis.x * RIGHT);
  let height, ride;
  function place() {
    const { pose: p, sway, travel } = ride;
    root.position.copy(origin).addScaledVector(axis, p.d);
    root.rotation.y = Math.atan2(-axis.z, axis.x);
    group.rotation.set(-p.roll - sway.roll, 0, p.pitch + sway.pitch, 'ZXY');
    group.position.set(0, -R, 0).applyQuaternion(group.quaternion);
    group.position.y += p.y + sway.y;
    wheels.forEach((wheel, i) => {
      wheel.position.set(i < 2 ? p.half : -p.half, p.hubs[i], (i % 2 ? 1 : -1) * track / 2);
      wheel.rotation.set(0, i % 2 ? 0 : Math.PI, -travel / R, 'ZYX');
    });
    pad.rotation.set(-Math.PI / 2 - p.roll, 0, p.pitch, 'ZXY');
    pad.position.y = p.y - R + 0.015;
  }
  return {
    root,
    get ride() { return ride; },
    select(parked, aheadMetres) {
      const drive = !parked;
      for (const { mesh, start } of ranges) {
        mesh.visible = !drive || start > 0;
        mesh.geometry.setDrawRange(0, drive ? start : Infinity);
      }
      for (const mesh of group.children) {
        mesh.receiveShadow = true;
        mesh.castShadow = !drive && !mesh.material.transparent;
      }
      for (const wheel of wheels) wheel.visible = drive;
      if (drive) {
        height ??= tyreTracks(pavement, ahead, track);
        ride = downhill(height, car, springs, aheadMetres);
        place();
      } else {
        ride = null;
        root.position.set(0, 0, 0);
        root.rotation.set(0, 0, 0);
        parked(group);
        // The contact patch lies on the ground under the parked car.
        pad.quaternion.copy(group.quaternion).multiply(flat);
        pad.position.set(0, 0.02, 0).applyQuaternion(group.quaternion).add(group.position);
      }
    },
    run(dt) {
      if (!ride || ride.done || !root.visible) return;
      ride.step(dt);
      place();
    },
  };
}
