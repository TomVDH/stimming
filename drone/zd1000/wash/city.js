// The city round the wall: towers across the street and beside the wall.
// They have no top and no foot, as the wall.
// Two kinds, each one shader: a curtain wall of tinted mirror glass, and a stone tower with punched windows.
// A tower's look comes from its own numbers (vertex attribute `tw`), so a dozen towers share two programs.
import { Group, Mesh, BoxGeometry, MeshBasicMaterial, MeshStandardNodeMaterial, BufferAttribute } from 'three/webgpu';
import {
  attribute, uv, vec3, float, floor, fract, mix, step, normalize, cross, normalLocal, transformNormalToView, hash as thash
} from 'three/tsl';

// The capture point in world metres; content is placed relative to it.
export const CAPTURE = [15, 0, 10];

// So tall that no top shows from a pane.
const H = 600;

/**
 * One kind's surface from a tower's numbers: tw is (id, bay, floor, spandrel) in metres, uv runs in metres.
 * @param {'glass' | 'stone'} kind
 */
function surface(kind) {
  const tw = attribute('tw', 'vec4');
  const q = uv();
  const cx = q.x.div(tw.y), cy = q.y.div(tw.z);
  const fx = fract(cx), fy = fract(cy), ym = fy.mul(tw.z);
  const pane = thash(floor(cx).mul(17.0).add(floor(cy).mul(131.0)).add(tw.x.mul(997.0)));
  const tint = thash(tw.x.mul(331.0)), pale = step(0.6, thash(tw.x.mul(57.0)));
  // Each pane tilts a little, so a tower's reflection breaks pane by pane.
  const t = normalize(cross(vec3(0, 1, 0), normalLocal)), b = cross(normalLocal, t);
  const o = vec3(thash(floor(cx).add(floor(cy).mul(7.0)).add(tw.x.mul(13.0))), thash(floor(cy).add(floor(cx).mul(5.0)).add(tw.x.mul(29.0))), 0).sub(0.5);
  const n = normalize(normalLocal.add(t.mul(o.x).mul(0.03)).add(b.mul(o.y).mul(0.03)));
  const normalNode = transformNormalToView(n);
  // The glass picks one of four tints; each pane is a little lighter or darker.
  const g0 = vec3(0.20, 0.34, 0.38), g1 = vec3(0.36, 0.28, 0.20), g2 = vec3(0.26, 0.29, 0.32), g3 = vec3(0.15, 0.24, 0.40);
  const tinted = mix(mix(mix(g0, g1, step(0.25, tint)), g2, step(0.5, tint)), g3, step(0.75, tint)).mul(pane.mul(0.3).add(0.85));
  // An office lit behind one pane in ten.
  const lit = step(0.9, pane);
  const warm = vec3(1.0, 0.82, 0.55);

  if (kind === 'glass') {
    const mw = float(0.045).div(tw.y);
    const frame = step(fx, mw).max(step(float(1).sub(mw), fx)).max(step(ym, 0.06)), span = step(ym, tw.w).mul(float(1).sub(frame));
    const glass = float(1).sub(frame).sub(span).max(0);
    const spanC = mix(tinted.mul(0.4), vec3(0.64, 0.64, 0.62), pale);
    const color = mix(mix(tinted, spanC, span), vec3(0.56, 0.58, 0.61), frame);
    return {
      color,
      roughness: mix(mix(float(0.05).add(pane.mul(0.03)), mix(float(0.12), float(0.55), pale), span), 0.35, frame),
      metalness: mix(mix(float(0.74), mix(float(0.55), float(0), pale), span), 1, frame),
      emissive: warm.mul(lit.mul(glass).mul(0.22)),
      normalNode
    };
  }
  // Stone: a window in each bay, set in a pier and a lintel; the reveal is darker.
  const inside = (a, c, d, e, m) => step(a.sub(m), fx).mul(step(fx, c.add(m))).mul(step(d.sub(m), fy)).mul(step(fy, e.add(m)));
  const win = inside(float(0.2), float(0.8), float(0.28), float(0.8), float(0)), reveal = inside(float(0.2), float(0.8), float(0.28), float(0.8), float(0.035)).sub(win);
  const stone = vec3(0.60, 0.58, 0.53).mul(thash(floor(cx).add(floor(cy).mul(3.0))).mul(0.12).add(0.94)).mul(mix(1, 0.86, step(0.7, tint)));
  const color = mix(mix(stone, stone.mul(0.55), reveal), tinted.mul(0.8), win);
  return {
    color,
    roughness: mix(float(0.82), float(0.07), win),
    metalness: mix(float(0), float(0.7), win),
    emissive: warm.mul(lit.mul(win).mul(0.22)),
    normalNode: mix(transformNormalToView(normalLocal), normalNode, win)
  };
}

/**
 * The towers round the street: across it and on each side of the wall.
 * They run 600 m tall about their group's centre; move the group with the camera, a floor at a time.
 * @param {boolean} lit lit PBR for the scene; else flat colours for PMREM
 * @returns {Group}
 */
export function canyon(lit) {
  const g = new Group();
  const mats = {};
  const material = kind => {
    if (!mats[kind]) {
      if (lit) {
        const m = new MeshStandardNodeMaterial(), s = surface(kind);
        m.colorNode = s.color; m.roughnessNode = s.roughness; m.metalnessNode = s.metalness; m.emissiveNode = s.emissive; m.normalNode = s.normalNode;
        mats[kind] = m;
      } else {
        mats[kind] = new MeshBasicMaterial({ color: kind === 'glass' ? 0x6f8590 : 0x9b978b });
      }
    }
    return mats[kind];
  };
  // A seeded row so the street is the same on every load.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** @param {'glass' | 'stone' | null} [force] */
  const block = (x0, x1, z0, z1, force = null) => {
    const w = x1 - x0, d = z1 - z0;
    const geo = new BoxGeometry(w, H, d);
    const kind = force ?? (rnd() < 0.84 ? 'glass' : 'stone');
    const id = rnd(), bay = kind === 'glass' ? [1.5, 3, 3, 4.5][Math.floor(rnd() * 4)] : 3.6;
    const floorH = 3.8 + rnd() * 0.9, span = 1 + rnd() * 0.7;
    // The uv runs in metres along each side; a random shift keeps neighbours from lining up.
    const uvA = geo.attributes.uv, side = [d, d, 0, 0, w, w], shift = rnd() * 40;
    const tw = new Float32Array(uvA.count * 4);
    for (let i = 0; i < uvA.count; i++) {
      uvA.setXY(i, uvA.getX(i) * side[Math.floor(i / 4)] + shift, uvA.getY(i) * H);
      tw.set([id, bay, floorH, span], i * 4);
    }
    geo.setAttribute('tw', new BufferAttribute(tw, 4));
    const m = new Mesh(geo, material(kind));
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
  block(-44, -4, -22, -2, 'glass');
  block(34, 74, -22, -1.5, 'stone');
  return g;
}

/** @returns {Group} pre-lit, for PMREM only; capture at its origin's height */
export function envCity() {
  const g = canyon(false);
  g.position.set(-CAPTURE[0], 0, -CAPTURE[2]);
  return g;
}
