// The street the glass reflects: pavement, road and the buildings across it.
// It lives only in the reflection capture, which sits at the street's middle.
import { Group, Mesh, BoxGeometry, PlaneGeometry, MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, Color } from 'three';

// The capture point in world metres; content is placed relative to it.
export const CAPTURE = [15, 12, 10];

/** A window grid: light frame, dark panes with a little sky in them. */
function windows() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#b9b4aa';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#2c3640';
  x.fillRect(6, 14, 52, 40);
  x.fillStyle = 'rgba(160,185,210,0.25)';
  x.fillRect(6, 14, 52, 14);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** @returns {Group} pre-lit, for PMREM only */
export function envCity() {
  const g = new Group();
  const [cx, cy, cz] = CAPTURE;
  const plane = (w, d, col, x, z) => {
    const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ color: col }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x - cx, -cy + 0.01, z - cz);
    g.add(m);
  };
  plane(600, 600, 0x6b6964, 15, 0);
  // The road between the pavements.
  plane(600, 12, 0x34363a, 15, 16);
  const tex = windows();
  // A seeded row so the street is the same on every load.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tones = [0xc7c0b4, 0xa9a59d, 0x8e939a, 0xd2cbbf, 0x7f8790];
  const block = (x0, x1, z0, z1, h) => {
    const w = x1 - x0, d = z1 - z0;
    const t = tex.clone();
    t.repeat.set(Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 3.6)));
    t.needsUpdate = true;
    const tint = new Color(tones[Math.floor(rnd() * tones.length)]);
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ map: t, color: tint }));
    m.position.set((x0 + x1) / 2 - cx, h / 2 - cy, (z0 + z1) / 2 - cz);
    g.add(m);
  };
  // Across the street: a broken row of offices and flats.
  for (let x = -80; x < 110;) {
    const w = 10 + rnd() * 18;
    block(x, x + w - 1.5, 24, 40, 12 + rnd() * 40);
    x += w;
  }
  // Neighbours on the wall's own side, seen at a glancing angle.
  block(-40, -1, -20, -1, 26);
  block(31, 70, -20, -1, 38);
  return g;
}
