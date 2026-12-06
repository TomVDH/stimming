// The spindle gouge: a fluted round steel bar with a fingernail grind,
// a brass ferrule and a turned, oiled ash handle.
// Local frame: the cutting edge sits at the origin; the tool runs back along +z.
import {
  CanvasTexture, Color, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial,
  SRGBColorSpace, Vector2,
} from 'three';
import { room } from './env.ts';

// Bar radius, the steel showing past the ferrule, the flute depth and width.
export const BAR = 0.034;
const BLADE = 0.72;
const FLUTE = 0.022, FLUTE_W = 0.024;
// The bevel angle from the bar axis, and how far the wings sweep back.
const BEVEL = 38 * Math.PI / 180, SWEEP = 28;

const steel = new MeshPhysicalMaterial({
  color: 0xc9ccd0, metalness: 1, roughness: 0.22, envMap: room, envMapIntensity: 1.1,
});
const brass = new MeshPhysicalMaterial({
  color: 0xd2a650, metalness: 1, roughness: 0.32, envMap: room, envMapIntensity: 1,
});

// The bar: a cylinder along +z, then the flute pressed into the top,
// then every point in front of the grind moved back onto it.
function bladeGeometry() {
  const g = new CylinderGeometry(BAR, BAR, BLADE, 32, 48, false);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, BLADE / 2);
  const p = g.attributes.position;
  const cot = 1 / Math.tan(BEVEL);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    let y = p.getY(i), z = p.getZ(i);
    // The flute: a U channel along the top of the bar.
    if (y > 0) {
      const u = Math.max(0, 1 - (x / FLUTE_W) ** 2);
      y -= FLUTE * Math.sqrt(u) * Math.min(1, y / (BAR * 0.5));
    }
    // The grind: the edge leads at the top; the heel sits back below.
    const back = (BAR - y) * cot * 0.5 + SWEEP * x * x;
    if (z < back) z = back;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// Long grain streaks for the handle, drawn once into a small canvas.
function ashTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#8a5a33';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * c.width, w = 0.5 + Math.random() * 2.5;
    g.fillStyle = Math.random() < 0.6 ? `rgba(60,34,16,${0.15 + Math.random() * 0.3})` : `rgba(190,140,90,${0.1 + Math.random() * 0.2})`;
    g.fillRect(x, 0, w, c.height);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// The handle profile: radius against length, from the ferrule to the butt.
function handleGeometry() {
  const pts = [
    [0.043, 0], [0.046, 0.08], [0.055, 0.3], [0.058, 0.42], [0.05, 0.62],
    [0.054, 0.85], [0.052, 0.98], [0.04, 1.04], [0.0, 1.06],
  ].map(([r, y]) => new Vector2(r, y));
  const g = new LatheGeometry(pts, 40);
  g.rotateX(Math.PI / 2);
  return g;
}

export function makeChisel() {
  const tool = new Group();
  const bar = new Mesh(bladeGeometry(), steel);
  const ferrule = new Mesh(new CylinderGeometry(0.047, 0.047, 0.09, 40), brass);
  ferrule.rotation.x = Math.PI / 2;
  ferrule.position.z = BLADE + 0.035;
  const ash = new MeshPhysicalMaterial({
    color: new Color(0xffffff), map: ashTexture(), roughness: 0.5, clearcoat: 0.45,
    clearcoatRoughness: 0.35, envMap: room, envMapIntensity: 0.6,
  });
  const handle = new Mesh(handleGeometry(), ash);
  handle.position.z = BLADE + 0.075;
  tool.add(bar, ferrule, handle);
  return tool;
}
