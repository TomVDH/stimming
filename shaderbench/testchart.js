// The Shader bench's test chart: a flat camera target at known sRGB values.
// Grid: distortion. Colour patches and grey scale: tone and colour response.
// Siemens stars: resolution and lateral colour. Lights: flare and halation. Rotor: shutter.
// Nothing here takes light or tone mapping, so a patch leaves the renderer at its own value.

/** The 24 patches of the standard colour chart, sRGB, row by row. */
export const PATCHES = [
  [115, 82, 68], [194, 150, 130], [98, 122, 157], [87, 108, 67], [133, 128, 177], [103, 189, 170],
  [214, 126, 44], [80, 91, 166], [193, 90, 99], [94, 60, 108], [157, 188, 64], [224, 163, 46],
  [56, 61, 150], [70, 148, 73], [175, 54, 60], [231, 199, 31], [187, 86, 149], [8, 133, 161],
  [243, 243, 242], [200, 200, 200], [160, 160, 160], [122, 122, 121], [85, 85, 85], [52, 52, 52],
];
/** The chart's distance, and the part of it that always fits the frame. */
const AWAY = 5, SEE = [8.29, 4.66];
// The target runs past the frame, so a moving camera never leaves it.
const W = 18, H = 10.125, PX = 3072 / W;
const ROTOR = [2.55, -0.1], LIGHTS = [[-2.3, 1.62, 0.05, '#fff'], [0.35, 1.72, 0.04, '#ffb45a'], [2.2, 1.62, 0.028, '#fff']];
/** The chart's distance from the camera, and half of its width and height. */
export const CHART = { away: AWAY, x: W / 2, y: H / 2 };
/** Where each light stands until a drag moves it. The last lamp rides on the rotor. */
export const LIGHT_AT = LIGHTS.map(([x, y]) => [x, y]);
const OUT = 'rgb(70,70,70)';

/** @param {CanvasRenderingContext2D} g */
function paint(g) {
  const box = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect((x + W / 2) * PX, (H / 2 - y - h) * PX, w * PX, h * PX); };
  const grey = v => `rgb(${v},${v},${v})`;
  box(-W / 2, -H / 2, W, H, grey(20));
  for (let i = Math.ceil(-W / 2 / 0.5); i * 0.5 < W / 2; i++) box(i * 0.5 - 0.008, -H / 2, 0.016, H, grey(i % 2 ? 46 : 74));
  for (let i = Math.ceil(-H / 2 / 0.5); i * 0.5 < H / 2; i++) box(-W / 2, i * 0.5 - 0.008, W, 0.016, grey(i % 2 ? 46 : 74));
  // Colour patches on black, as the printed chart has them.
  const S = 0.42, GAP = 0.06, left = -3.5, top = 1.05;
  box(left - GAP, top - 4 * (S + GAP), 6 * (S + GAP) + GAP, 4 * (S + GAP) + GAP, grey(8));
  PATCHES.forEach((c, i) => box(left + (i % 6) * (S + GAP), top - S - Math.floor(i / 6) * (S + GAP), S, S, `rgb(${c})`));
  // A ramp, then eleven steps from black to white.
  const ramp = g.createLinearGradient((W / 2 - 2.9) * PX, 0, (W / 2 + 2.9) * PX, 0);
  ramp.addColorStop(0, '#000');
  ramp.addColorStop(1, '#fff');
  box(-2.9, -1.62, 5.8, 0.2, ramp);
  for (let i = 0; i < 11; i++) box(-2.9 + i * 5.8 / 11, -2, 5.8 / 11 + 0.002, 0.36, grey(Math.round(i * 25.5)));
  const star = (x, y, r) => {
    const cx = (x + W / 2) * PX, cy = (H / 2 - y) * PX;
    g.fillStyle = grey(235);
    g.beginPath(); g.arc(cx, cy, r * PX, 0, 7); g.fill();
    g.fillStyle = grey(12);
    for (let i = 0; i < 36; i++) { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * PX, i * Math.PI / 18, (i + 0.5) * Math.PI / 18); g.fill(); }
  };
  star(0.42, -0.1, 0.72);
  for (const x of [-3.6, 3.6]) for (const y of [-1.85, 1.85]) star(x, y, 0.34);
}

/**
 * Builds the test chart.
 * @param {typeof import('three')} THREE
 */
export function buildChart(THREE) {
  const scene = new THREE.Scene(), cv = document.createElement('canvas');
  cv.width = 3072; cv.height = 1728;
  paint(/** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')));
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const flat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const put = (geo, mat, to, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const target = flat('#fff');
  target.map = map;
  put(new THREE.PlaneGeometry(W, H), target, scene, 0, 0, -AWAY);
  /** @param {number} r @param {string} c */
  const lamp = (r, c, to, x, y, z) => {
    const mesh = put(new THREE.CircleGeometry(r, 32), flat(c), to, x, y, z), lit = new THREE.Color(c);
    return { mesh, r, col: lit.toArray(), light: (/** @type {boolean} */ on) => { mesh.material.color.set(on ? lit : OUT); } };
  };
  // The lights stand in front of the rotor, so a drag can cross it.
  const lamps = LIGHTS.map(([x, y, r, c]) => lamp(r, c, scene, x, y, 0.03 - AWAY));
  // Eight spokes and a lamp on the rim: motion blur, readout skew and persistence.
  const rotor = new THREE.Group(), pale = flat('rgb(214,214,214)');
  rotor.position.set(ROTOR[0], ROTOR[1], 0.02 - AWAY);
  scene.add(rotor);
  put(new THREE.CircleGeometry(1, 64), flat('rgb(14,14,14)'), rotor, 0, 0, 0);
  put(new THREE.RingGeometry(0.9, 0.94, 96), pale, rotor, 0, 0, 0.002);
  const bar = new THREE.PlaneGeometry(0.035, 1.84);
  for (let i = 0; i < 4; i++) put(bar, pale, rotor, 0, 0, 0.002).rotation.z = i * Math.PI / 4;
  lamps.push(lamp(0.06, '#fff', rotor, 0, 0.92, 0.004));
  return {
    scene, rotor, lamps,
    view: { eye: new THREE.Vector3(0, 0, 0), target: new THREE.Vector3(0, 0, -AWAY), fov: 50 },
    /** The vertical field of view that shows the whole chart at this aspect. @param {number} asp */
    fov: asp => 2 * Math.atan(Math.max(SEE[1], SEE[0] / asp) / 2 / AWAY) * 180 / Math.PI,
  };
}
