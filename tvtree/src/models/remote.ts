import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { col3, linear } from '../colour.ts';
import { addGrain } from '../shaders/grain.ts';

/* ---------- the remote: a chunky 1980s TV remote lying in the grass ---------- */
// It lies flat, tip toward -z, face up. Length 0.34, width 0.11, thick 0.035.
export function buildRemote() {
  const g = new Group();
  type Lin = ReturnType<typeof linear>;
  // The case is moulded gloss plastic with a thin clear coat.
  const plastic = (c: Lin, r = 0.5) => addGrain(new MeshPhysicalMaterial({ color: col3(c), roughness: r, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.35 }), 0.08);
  // The face plate is brushed aluminium.
  const alu = (c: Lin) => addGrain(new MeshPhysicalMaterial({ color: col3(c), metalness: 0.85, roughness: 0.38, envMapIntensity: 0.6 }), 0.12);
  // Buttons are soft rubber with a dusty sheen.
  const rubber = (c: Lin) => new MeshPhysicalMaterial({ color: col3(c), roughness: 0.72, sheen: 0.6, sheenRoughness: 0.5, sheenColor: col3(c), envMapIntensity: 0.2 });
  // The IR window is dark glossy glass.
  const glass = (c: Lin) => new MeshPhysicalMaterial({ color: col3(c), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 });
  const box = (w: number, h: number, d: number, r: number, m: MeshPhysicalMaterial, x: number, y: number, z: number) => {
    const o = new Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  box(0.11, 0.035, 0.34, 0.012, plastic(linear(0.2, 0.012, 40), 0.55), 0, 0, 0);
  // The face plate sits just proud of the body.
  const top = 0.0182;
  box(0.092, 0.004, 0.3, 0.003, alu(linear(0.5, 0.008, 250)), 0, 0.0165, 0.005);
  const IR = box(0.06, 0.007, 0.022, 0.002, glass(linear(0.08, 0.04, 20)), 0, 0.016, -0.152);
  IR.name = 'ir';
  // Each button is a mesh of its own, so it can sink and glow alone.
  const btn = (geo: BufferGeometry, c: Lin, h: number, x: number, z: number, act: string, label: string) => {
    const m = new Mesh(geo, rubber(c));
    m.position.set(x, top + h / 2 - 0.002, z);
    m.userData = { act, label };
    g.add(m);
    return m;
  };
  const rbox = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, d) * 0.3);
  const grey = linear(0.6, 0.01, 260);
  const eye = btn(new CylinderGeometry(0.024, 0.024, 0.012, 24), linear(0.86, 0.05, 90), 0.012, 0, 0.015, 'eyes', 'Eyes');
  // The dark dot makes the round button read as an eye.
  const dot = new Mesh(new CylinderGeometry(0.0095, 0.0095, 0.002, 16), glass(linear(0.1, 0.01, 270)));
  dot.position.y = 0.0065;
  eye.add(dot);
  const buttons = [
    btn(new CylinderGeometry(0.017, 0.017, 0.012, 24), linear(0.55, 0.2, 28), 0.012, 0, -0.085, 'power', 'Power'),
    btn(rbox(0.036, 0.012, 0.026), grey, 0.012, -0.023, -0.04, 'shuffle', 'Next channels'),
    btn(rbox(0.036, 0.012, 0.026), grey, 0.012, 0.023, -0.04, 'shuffle', 'Next channels'),
    eye,
    btn(rbox(0.07, 0.012, 0.026), linear(0.78, 0.15, 75), 0.012, 0, 0.075, 'tune', 'One big picture'),
    btn(rbox(0.032, 0.01, 0.02), grey, 0.01, 0, 0.12, 'mute', 'Mute'),
  ];
  const led = new Mesh(new SphereGeometry(0.0055, 12, 8), new MeshBasicMaterial({ color: 0xffffff }));
  led.position.set(0, top + 0.001, -0.12);
  led.scale.y = 0.6;
  g.add(led);
  return { group: g, buttons, led };
}
