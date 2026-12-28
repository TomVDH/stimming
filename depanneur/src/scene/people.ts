// Frietkot's figures, baked once for both renderers.
import { DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, type Group, type Vector3 } from 'three/webgpu';
import { visitsAt, type Pose } from '../night/visits.ts';
import { walksAt, type Walker } from '../night/walks.ts';
import { CASTS, LEVEL, TUBES } from '../light.ts';
import { CUT, SNOW, STEPS } from '../measures.ts';
import { firstSnow, groundAt, heightAt, stamp, type Snow } from '../snow/grid.ts';

function underfoot(snow: Snow, x: number, z: number) {
  const step = (x + z + CUT) * Math.SQRT1_2;
  if (step >= 0 && step < STEPS.out && Math.abs(x - z) * Math.SQRT1_2 < STEPS.half) return step < .45 ? .3 : .15;
  const depth = x < SNOW.x0 || z < SNOW.z0 || x >= SNOW.x0 + SNOW.nx * SNOW.cell || z >= SNOW.z0 + SNOW.nz * SNOW.cell
    ? firstSnow(x, z) : heightAt(snow, x, z);
  return groundAt(x, z) + Math.min(.09, depth * .35);
}

export function shiftPeople(group: Group, snow: Snow, wake: () => void) {
  const map = new TextureLoader().load('./people.webp', wake);
  map.colorSpace = SRGBColorSpace;
  const figure = (name: string, outside = false) => {
    const material = new MeshStandardMaterial({ map, color: 0x898583, emissive: 0xffffff, emissiveMap: map,
      roughness: .93, alphaTest: .1, transparent: true });
    const mesh = new Mesh(new PlaneGeometry(1.3125, 2.1), material);
    mesh.name = name;
    // Draw both silhouettes behind the merged transparent panes.
    mesh.renderOrder = outside ? 1 : -1;
    // The fog depth pass must not see the transparent rectangle.
    mesh.layers.set(2);
    if (outside) {
      mesh.layers.enable(CASTS);
      mesh.castShadow = true;
      material.shadowSide = DoubleSide;
    }
    group.add(mesh);
    const uv = mesh.geometry.getAttribute('uv');
    let last = -1;
    return (pose: Pose | null, eye: Vector3) => {
      mesh.visible = !!pose;
      if (!pose) return;
      const { row, frame, x, z, dx, dz, opacity } = pose;
      const angle = Math.atan2(eye.x - x, eye.z - z);
      mesh.rotation.y = angle;
      const y = outside ? underfoot(snow, x, z) : .28;
      mesh.position.set(x, y + 2.1 * (.5 - .055), z);
      // A customer who walks past an eye in the shop fades: a card has no back.
      material.opacity = outside ? opacity : opacity * Math.min(1, Math.max(0, (Math.hypot(eye.x - x, eye.z - z) - .7) / .6));
      material.emissiveIntensity = outside ? .25 * LEVEL.street.value : .65 * LEVEL.shop.value * TUBES.value;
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
  const walker = (name: string) => {
    const draw = figure(name, true);
    let previous: Walker | null = null;
    return (pose: Walker | null, eye: Vector3, playing: boolean) => {
      if (playing && pose && previous && pose.step === previous.step + 1) {
        const { x, z, dx, dz, step } = pose, side = step % 2 ? .106 : -.106;
        stamp(snow, x + dz * side, z - dx * side, Math.atan2(dx, dz) + side);
      }
      previous = pose;
      draw(pose, eye);
    };
  };
  const clerk = figure('Clerk'), customer = figure('Customer');
  const arriving = walker('Arriving'), leaving = walker('Leaving'), passing = walker('Passing');
  let lastHour = -1;
  return (hour: number, eye: Vector3) => {
    const pair = visitsAt(hour);
    clerk(pair.clerk, eye);
    customer(pair.customer, eye);
    // Scrubbing the clock must not stamp a trail across the snow.
    const playing = hour > lastHour && hour - lastHour < .1 / 60;
    lastHour = hour;
    const street = walksAt(hour);
    arriving(street.arriving, eye, playing);
    leaving(street.leaving, eye, playing);
    passing(street.passing, eye, playing);
    return !!(street.arriving || street.leaving || street.passing);
  };
}
