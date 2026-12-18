// The city round the wall: towers across the street and beside the wall.
// They have no top and no foot, as the wall.
import { WALL } from './layout.js';
import { Group, Mesh, BoxGeometry, MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, Color } from 'three';

// The capture point in world metres; content is placed relative to it.
export const CAPTURE = [15, 0, 10];
// Floor height of the windows texture, in metres.
const FLOOR = WALL.floor;

/** A window grid: light frame, dark panes with a little sky in them. */
function windows() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#a7abb1';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#1c2632';
  x.fillRect(4, 10, 56, 48);
  x.fillStyle = 'rgba(150,180,215,0.35)';
  x.fillRect(6, 14, 52, 14);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/**
 * The towers round the street: across it and on each side of the wall.
 * They run 600 m tall about their group's centre; move the group with the camera, a floor at a time.
 * @param {boolean} lit standard materials for the scene; else pre-lit for PMREM
 * @param {any} [Std] the scene's standard material class
 * @returns {Group}
 */
export function canyon(lit, Std) {
  const g = new Group();
  const tex = windows();
  // A seeded row so the street is the same on every load.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tones = [0xb8bcc2, 0x9aa3ad, 0x7d8894, 0xc9c4ba, 0x6b7785, 0x8e9aa6];
  // So tall that no top shows from a pane.
  const H = 600;
  const block = (x0, x1, z0, z1) => {
    const w = x1 - x0, d = z1 - z0;
    const geo = new BoxGeometry(w, H, d);
    // One window texture serves every block: each side's uv scales to its size.
    const uv = geo.attributes.uv, side = [d, d, 0, 0, w, w];
    for (let i = 0; i < uv.count; i++) {
      const f = Math.floor(i / 4);
      uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(side[f] / 3)), uv.getY(i) * Math.round(H / FLOOR));
    }
    const tint = new Color(tones[Math.floor(rnd() * tones.length)]);
    const m = new Mesh(geo, lit ? new Std({ map: tex, color: tint, roughness: 0.55, metalness: 0.1 }) : new MeshBasicMaterial({ map: tex, color: tint }));
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    g.add(m);
  };
  // Across the street: two rows with narrow alleys, so the glass finds a tower in every direction.
  for (let x = -420; x < 520;) {
    const w = 12 + rnd() * 20, z = 26 + rnd() * 10;
    block(x, x + w - 1.5 - rnd() * 2.5, z, z + 18);
    x += w;
  }
  for (let x = -460; x < 560;) {
    const w = 18 + rnd() * 24, z = 62 + rnd() * 14;
    block(x, x + w - 3 - rnd() * 5, z, z + 30);
    x += w;
  }
  // Neighbours on the wall's own side, set back a little.
  block(-44, -4, -22, -2);
  block(34, 74, -22, -1.5);
  return g;
}

/** @returns {Group} pre-lit, for PMREM only; capture at its origin's height */
export function envCity() {
  const g = canyon(false);
  g.position.set(-CAPTURE[0], 0, -CAPTURE[2]);
  return g;
}
