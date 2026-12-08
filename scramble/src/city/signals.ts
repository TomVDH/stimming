// Signal heads: a walk light at each end of each side crossing, a car light over each approach.
// A car light hangs from the kerb on the drivers' kept side.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry } from 'three';
import type { Crossing, Layout } from '../crowd/junction.ts';
import type { Lights } from '../crowd/cycle.ts';
import { ZEBRA_W } from './build.ts';

// Lamp colours, on and off. sRGB.
const LAMPS = { red: [0xff2a1a, 0x3a1412], green: [0x19e3b0, 0x0f2a25], amber: [0xffa31a, 0x3a2a10] } as const;
type Lamp = keyof typeof LAMPS;

const POLE = 0x4a4c50, HEAD = 0x2a2c2f;
// Heights in metres.
const WALK_H = 2.6, CAR_H = 5.4;
// The longest car arm.
const ARM = 6;

export class Signals {
  readonly group = new Group();
  private walk: { red: Mesh; green: Mesh }[] = [];
  private cars: { group: 0 | 1; red: Mesh; amber: Mesh; green: Mesh }[] = [];
  private mats: Record<Lamp, [MeshBasicMaterial, MeshBasicMaterial]>;
  private geos: (BoxGeometry | CylinderGeometry | SphereGeometry)[] = [];
  private metal = new MeshStandardMaterial({ color: POLE, roughness: 0.6, metalness: 0.4 });
  private box = new MeshStandardMaterial({ color: HEAD, roughness: 0.7, metalness: 0.1 });

  // side: 1 where traffic keeps left, -1 where it keeps right.
  constructor(cs: Crossing[], plan: Layout, side = 1) {
    const mat = (hex: number) => new MeshBasicMaterial({ color: hex, toneMapped: false });
    this.mats = {
      red: [mat(LAMPS.red[0]), mat(LAMPS.red[1])],
      green: [mat(LAMPS.green[0]), mat(LAMPS.green[1])],
      amber: [mat(LAMPS.amber[0]), mat(LAMPS.amber[1])],
    };
    const lamp = new SphereGeometry(0.15, 12, 8);
    this.geos.push(lamp);
    const make = (geo: BoxGeometry | CylinderGeometry, m: MeshStandardMaterial, x: number, y: number, z: number, yaw = 0) => {
      const mesh = new Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.rotation.y = yaw;
      mesh.castShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    const bulb = (kind: Lamp, x: number, y: number, z: number) => {
      const mesh = new Mesh(lamp, this.mats[kind][1]);
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      return mesh;
    };
    const pole = (h: number) => { const g = new CylinderGeometry(0.07, 0.09, h, 8); g.translate(0, h / 2, 0); this.geos.push(g); return g; };
    const walkPole = pole(WALK_H + 0.5), carPole = pole(CAR_H + 0.4);
    const walkHead = new BoxGeometry(0.85, 0.42, 0.28);
    const carHead = new BoxGeometry(1.3, 0.42, 0.32);
    this.geos.push(walkHead, carHead);

    for (const s of plan.sides) {
      const c = cs[s.i];
      const nx = -c.dz, nz = c.dx;
      // The outer side of the zebra, away from the centre.
      const out = nx * s.ox + nz * s.oz > 0 ? 1 : -1;
      for (const way of [1, -1] as const) {
        const [ex, ez] = way > 0 ? c.a : c.b;
        // d points across the road from this end; the head faces walkers at the far end.
        const dx = c.dx * way, dz = c.dz * way;
        const px = ex - dx * 0.8 + nx * out * (ZEBRA_W / 2 + 0.5), pz = ez - dz * 0.8 + nz * out * (ZEBRA_W / 2 + 0.5);
        make(walkPole, this.metal, px, 0, pz);
        const yaw = Math.atan2(dx, dz);
        make(walkHead, this.box, px + dx * 0.2, WALK_H, pz + dz * 0.2, yaw);
        // The lamps sit side by side, so a view from above sees both.
        const fx = px + dx * 0.4, fz = pz + dz * 0.4, sx = nx * 0.2, sz = nz * 0.2;
        this.walk.push({ red: bulb('red', fx - sx, WALK_H, fz - sz), green: bulb('green', fx + sx, WALK_H, fz + sz) });
      }
      // Drivers come in along -o; the kerb on their kept side holds the pole.
      const lx = -s.oz, lz = s.ox;
      const left = ((c.a[0] - c.b[0]) * lx + (c.a[1] - c.b[1]) * lz) * side > 0;
      const [kx, kz] = left ? c.a : c.b;
      const ax = left ? c.dx : -c.dx, az = left ? c.dz : -c.dz;
      const reach = Math.min(ARM, c.len * 0.45);
      const back = ZEBRA_W / 2 + 1.6;
      const px = kx - ax * 0.8 + s.ox * back, pz = kz - az * 0.8 + s.oz * back;
      make(carPole, this.metal, px, 0, pz);
      const armGeo = new BoxGeometry(0.1, 0.1, reach + 0.8);
      armGeo.translate(0, 0, (reach + 0.8) / 2);
      this.geos.push(armGeo);
      make(armGeo, this.metal, px, CAR_H + 0.3, pz, Math.atan2(ax, az));
      const hx = px + ax * (reach + 0.8), hz = pz + az * (reach + 0.8);
      make(carHead, this.box, hx, CAR_H, hz, Math.atan2(ax, az) + Math.PI / 2);
      // Lamps face the drivers: green on their left, red on their right.
      const fx = hx + s.ox * 0.2, fz = hz + s.oz * 0.2;
      const at = (k: number): [number, number, number] => [fx - lx * k * 0.42, CAR_H, fz - lz * k * 0.42];
      this.cars.push({ group: s.group, green: bulb('green', ...at(-1)), amber: bulb('amber', ...at(0)), red: bulb('red', ...at(1)) });
    }
  }

  // Lights the lamps for one moment of the cycle.
  set(l: Lights) {
    const on = (m: Mesh, kind: Lamp, lit: boolean) => { m.material = this.mats[kind][lit ? 0 : 1]; };
    for (const w of this.walk) {
      on(w.red, 'red', l.walk === 'red');
      on(w.green, 'green', l.walk !== 'red' && l.lit);
    }
    for (const c of this.cars) {
      const s = l.cars[c.group];
      on(c.green, 'green', s === 'green');
      on(c.amber, 'amber', s === 'amber');
      on(c.red, 'red', s === 'red');
    }
  }

  dispose() {
    for (const g of this.geos) g.dispose();
    for (const [a, b] of Object.values(this.mats)) { a.dispose(); b.dispose(); }
    this.metal.dispose();
    this.box.dispose();
  }
}
