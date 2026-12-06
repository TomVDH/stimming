// The shop round the lathe: a worn bench under it, a pegboard wall behind,
// spare gouges on pegs. All textures are drawn into canvases at start.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, Mesh, MeshPhysicalMaterial, PlaneGeometry,
  RepeatWrapping, SRGBColorSpace,
} from 'three';
import { makeChisel } from '../chisel.ts';
import { room } from '../env.ts';
import { scene } from './world.ts';

// The bench top under the lathe feet, and the wall behind the bench.
const BENCH_Y = -1.7;
const WALL_Z = -1.55;

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// Oak planks along the bench, dark with oil, with stains and old cuts.
const benchMap = canvas(1024, 512, g => {
  g.fillStyle = '#5a3c24';
  g.fillRect(0, 0, 1024, 512);
  const planks = 5, ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    g.fillStyle = `rgba(${rnd(70, 110)},${rnd(45, 70)},${rnd(25, 40)},0.55)`;
    g.fillRect(0, p * ph, 1024, ph);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = Math.random() < 0.6 ? `rgba(35,20,10,${rnd(0.08, 0.25)})` : `rgba(150,105,65,${rnd(0.06, 0.16)})`;
      g.fillRect(0, p * ph + rnd(0, ph), 1024, rnd(0.6, 2.4));
    }
    g.fillStyle = 'rgba(18,10,5,0.8)';
    g.fillRect(0, p * ph, 1024, 2);
  }
  // Rings from mugs and tins, and a few dark stains.
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = `rgba(30,18,8,${rnd(0.15, 0.3)})`;
    g.lineWidth = rnd(2, 4);
    g.beginPath();
    g.arc(rnd(0, 1024), rnd(0, 512), rnd(18, 34), 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(20,12,6,${rnd(0.08, 0.2)})`;
    g.beginPath();
    g.ellipse(rnd(0, 1024), rnd(0, 512), rnd(20, 90), rnd(10, 40), rnd(0, 3), 0, Math.PI * 2);
    g.fill();
  }
  // Knife and chisel nicks across the grain.
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(200,150,100,${rnd(0.08, 0.2)})`;
    g.lineWidth = 1;
    const x = rnd(0, 1024), y = rnd(0, 512);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-14, 14), y + rnd(-20, 20)); g.stroke();
  }
});
const bench = new Mesh(new BoxGeometry(8, 0.2, 2.6), new MeshPhysicalMaterial({
  map: benchMap, roughness: 0.68, clearcoat: 0.15, clearcoatRoughness: 0.6, envMap: room, envMapIntensity: 0.35,
}));
bench.position.set(0, BENCH_Y - 0.1, 0.1);
scene.add(bench);

// Pegboard: brown hardboard with a grid of holes.
const pegMap = canvas(128, 128, g => {
  g.fillStyle = '#6a4c33';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,25,15' : '130,95,65'},0.08)`;
    g.fillRect(rnd(0, 128), rnd(0, 128), rnd(1, 6), rnd(1, 3));
  }
  g.fillStyle = '#1c130c';
  for (const x of [32, 96]) for (const y of [32, 96]) {
    g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  }
});
pegMap.wrapS = pegMap.wrapT = RepeatWrapping;
// One tile holds two holes a side, about 2.5 cm apart.
pegMap.repeat.set(24, 12);
const wall = new Mesh(new PlaneGeometry(12, 6), new MeshPhysicalMaterial({
  color: 0xb0a090, map: pegMap, bumpMap: pegMap, bumpScale: 1.5, roughness: 0.85, envMap: room, envMapIntensity: 0.25,
}));
wall.position.set(0, BENCH_Y + 3, WALL_Z);
scene.add(wall);

// Spare gouges lie flat on pegs, edges to the left, above the tailstock end.
const oxide = new MeshPhysicalMaterial({ color: 0x2a2b2d, metalness: 0.85, roughness: 0.45 });
const sizes = [0.8, 0.9, 1, 0.85];
sizes.forEach((s, i) => {
  const x = 0.5 + i * 0.06, y = 0.75 + i * 0.2;
  const tool = makeChisel();
  tool.scale.setScalar(s);
  tool.rotation.set(0, Math.PI / 2, rnd(-0.3, 0.3));
  tool.position.set(x, y, WALL_Z + 0.08);
  // On the dark wall the steel mirrors the room less than the tool in hand.
  tool.traverse(o => {
    if (!(o instanceof Mesh)) return;
    const m = (o.material as MeshPhysicalMaterial).clone();
    m.envMapIntensity *= 0.35;
    o.material = m;
  });
  scene.add(tool);
  // Two pegs hold each tool: one under the steel, one under the handle.
  for (const dx of [0.4 * s, 1.3 * s]) {
    const peg = new Mesh(new CylinderGeometry(0.008, 0.008, 0.12, 8).rotateX(Math.PI / 2), oxide);
    peg.position.set(x + dx, y - 0.05, WALL_Z + 0.06);
    scene.add(peg);
  }
});
