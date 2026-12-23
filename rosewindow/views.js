// The views of the nave: where the eye stands, and what it looks at.
// Metres, as in shaders.js: the rose is at z = 0, 11.2 m up; the arcades stand at x = +-6.5.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// tan: half the view's height, as a tangent. minX: the least half width, for a tall stage.
// tall: the eye and the aim on a tall stage.
// In the order that V takes. The first one opens the toy.
export const VIEWS = [
  // The west gallery, a little left of the axis: the floor patches open out and the rose stands level.
  { id: 'gallery', label: 'Gallery', pos: [-1, 9, 36], at: [0.5, 5, 0], tan: 0.4, minX: 0.3, tall: { pos: [0, 8.5, 30], at: [0, 6.2, 0] } },
  // Eye height on the nave floor: the rose stands high and the patches lie ahead.
  { id: 'nave', label: 'Nave floor', pos: [1.6, 1.65, 25], at: [-0.4, 7, 0], tan: 0.5, minX: 0.3, tall: { pos: [0, 1.65, 27], at: [0, 8, 0] } },
  // The side aisle, by a pier: the rose shows past its edge, and the shafts cross to the right.
  { id: 'aisle', label: 'Side aisle', pos: [-7.7, 1.65, 12.4], at: [-2.5, 5.35, 0], tan: 0.63, minX: 0.34, tall: { pos: [-7.5, 1.65, 12.4], at: [-0.8, 7.9, 0] } },
];
export const viewOf = id => VIEWS.find(v => v.id === id) || VIEWS[0];

// The Dev offsets: metres, degrees, and a factor on the width of the lens.
export const REST = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, width: 1 };

export function makeCam(view, aspect, off = REST) {
  const k = clamp((1.25 - aspect) / 0.8, 0, 1);
  const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
  const base = mix(view.pos, view.tall.pos), aim = mix(view.at, view.tall.at);
  const pos = [base[0] + off.x, base[1] + off.y, base[2] + off.z];
  // The offsets turn the aim; the eye's own move keeps its direction.
  const d = norm(aim.map((v, i) => v - base[i]));
  const yaw = Math.atan2(d[0], -d[2]) + off.yaw * Math.PI / 180;
  const pitch = clamp(Math.asin(d[1]) + off.pitch * Math.PI / 180, -1.5, 1.5);
  const F = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const R = norm(cross(F, [0, 1, 0]));
  const tanX = Math.max(view.tan * aspect, view.minX) * off.width;
  return { pos, F, R, U: cross(R, F), tanX, tanY: tanX / aspect };
}
