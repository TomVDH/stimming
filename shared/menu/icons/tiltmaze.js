// Menu icon: Tilt maze, a wooden labyrinth box with one steel ball.
// The pointer tilts the board, and the ball rolls to the low side.
// A hole swallows the ball; a new one drops in at the start.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '10 17 108 94' };

const f = n => +n.toFixed(2);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v, goal, rate, dt) => v + (goal - v) * (1 - Math.exp(-rate * dt));

// The view: turn, camera height, board thickness and screen centre.
const VIEW = { yaw: 0, el: 52, th: 13, cx: 64, cy: 60, far: 420 };
// Board sizes: outer half, inner half, wall height and ball radius.
const OUT = 51, IN = 41, UP = 8, R = 9;
const TILT = 0.25, PULL = 330;
// The inner walls, as x0, x1, z0 and z1.
const WALLS = [[-IN, 12, -19, -12], [-12, IN, 9, 16]];
// Each hole hugs one side, so the low side passes it.
const HOLES = [[24, -34], [2, -6], [-8, 23]], HOLE = 8;
const GOAL = [25, 27], START = [-28, -30];

const lg = (id, stops, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${stops.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('')}</linearGradient>`;
const rg = (id, stops, a) => `<radialGradient id="${id}" ${a}>${stops.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('')}</radialGradient>`;
const defs = u => lg(`${u}rim`, [[0, '#fff', 0.62], [0.55, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"')
  + rg(`${u}lit`, [[0, '#fff', 0.34], [1, '#fff', 0]], 'cx="0.3" cy="0.22" r="0.75"')
  + lg(`${u}frame`, [[0, 'oklch(0.68 0.11 58)'], [1, 'oklch(0.49 0.095 46)']])
  + lg(`${u}floor`, [[0, 'oklch(0.8 0.085 74)'], [1, 'oklch(0.9 0.065 82)']])
  + rg(`${u}steel`, [[0, 'oklch(0.99 0.004 250)'], [0.4, 'oklch(0.8 0.015 250)'], [0.82, 'oklch(0.46 0.022 258)'], [1, 'oklch(0.34 0.025 260)']], 'cx="0.36" cy="0.3" r="0.72"')
  + `<filter id="${u}b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter>`;

// The projector for one view and one tilt.
const lens = (v, ax, az) => {
  const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), se = Math.sin(v.el * Math.PI / 180), ce = Math.cos(v.el * Math.PI / 180);
  const turn = (x, y, z) => {
    const x1 = x * Math.cos(ax) + y * Math.sin(ax), y1 = y * Math.cos(ax) - x * Math.sin(ax);
    const z2 = z * Math.cos(az) + y1 * Math.sin(az), y2 = y1 * Math.cos(az) - z * Math.sin(az);
    return [x1 * cy - z2 * sy, y2, x1 * sy + z2 * cy];
  };
  const at = (x, y, z) => {
    const [X, Y, Z] = turn(x, y, z), near = Y * se + Z * ce, s = v.far / (v.far - near);
    return [v.cx + X * s, v.cy - (Y * ce - Z * se) * s, s, near];
  };
  const faces = (x, y, z) => { const n = turn(x, y, z); return n[1] * se + n[2] * ce > 0.02; };
  return { at, faces };
};
const line = pts => 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
const flat = (L, x0, x1, z0, z1, y) => [L.at(x0, y, z0), L.at(x1, y, z0), L.at(x1, y, z1), L.at(x0, y, z1)];
const disc = (L, x, z, r, y = 0) => line(Array.from({ length: 24 }, (_, i) => L.at(x + r * Math.cos(i * Math.PI / 12), y, z + r * Math.sin(i * Math.PI / 12))));
// The four side faces of a box that the camera sees.
const sides = (L, x0, x1, z0, z1, y0, y1, inward = false) => [
  [[0, 0, 1], [x0, z1], [x1, z1]], [[0, 0, -1], [x1, z0], [x0, z0]],
  [[1, 0, 0], [x1, z1], [x1, z0]], [[-1, 0, 0], [x0, z0], [x0, z1]],
].filter(([n]) => L.faces(...(inward ? n.map(c => -c) : n))).map(([n, a, b]) => ({
  d: line([L.at(a[0], y1, a[1]), L.at(b[0], y1, b[1]), L.at(b[0], y0, b[1]), L.at(a[0], y0, a[1])]),
  // The light comes from the left, so right faces are darker.
  tone: n[0] ? (inward ? n[0] < 0 : n[0] > 0) ? 0 : 1 : 2,
}));
const TONE = ['oklch(0.27 0.055 40)', 'oklch(0.43 0.085 46)', 'oklch(0.37 0.075 44)'];
const side = list => list.map(s => `<path d="${s.d}" fill="${TONE[s.tone]}" stroke="${TONE[s.tone]}" stroke-width="0.6" stroke-linejoin="round"/>`).join('');

const ball = (L, u, b) => {
  const [sx, sy, s] = L.at(b.x, R + b.y, b.z), r = R * s * b.k;
  if (r < 0.5) return '';
  const shade = b.y > -2 ? `<path d="${disc(L, b.x + 3, b.z + 3, R * 0.85 * b.k)}" fill="oklch(0.2 0.04 40)" opacity="0.42" filter="url(#${u}b)"/>` : '';
  return `${shade}<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(r)}" fill="url(#${u}steel)"/><ellipse cx="${f(sx - r * 0.34)}" cy="${f(sy - r * 0.4)}" rx="${f(r * 0.26)}" ry="${f(r * 0.18)}" fill="#fff" opacity="0.9"/>`;
};

// The whole box for one state, back to front.
const scene = (v, u, st) => {
  const L = lens(v, st.ax * TILT, st.az * TILT);
  const top = flat(L, -OUT, OUT, -OUT, OUT, UP), mouth = flat(L, -IN, IN, -IN, IN, UP), floor = flat(L, -IN, IN, -IN, IN, 0);
  const rim = line(top) + line(mouth);
  const bar = ([x0, x1, z0, z1]) => {
    const t = line(flat(L, x0, x1, z0, z1, UP));
    return `${side(sides(L, x0, x1, z0, z1, 0, UP))}<path d="${t}" fill="url(#${u}frame)"/><path d="${t}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;
  };
  const b = st.ball;
  const parts = [...WALLS.map(w => [(w[2] + w[3]) / 2, bar(w)]), [b.z, ball(L, u, b)]].sort((p, q) => p[0] - q[0]);
  const gr = HOLE + 1.5;
  return `<path d="${line(flat(L, -OUT + 4, OUT + 6, -OUT + 8, OUT + 8, -v.th - 3))}" fill="oklch(0.05 0.01 240)" opacity="0.5" filter="url(#${u}b)"/>
    ${side(sides(L, -OUT, OUT, -OUT, OUT, -v.th, UP))}
    <clipPath id="${u}c"><path d="${line(mouth)}"/></clipPath>
    <path d="${line(mouth)}" fill="${TONE[2]}"/>
    <g clip-path="url(#${u}c)">
      <path d="${line(floor)}" fill="url(#${u}floor)"/>
      ${side(sides(L, -IN, IN, -IN, IN, 0, UP, true))}
      ${HOLES.map(h => `<path d="${disc(L, h[0], h[1], HOLE)}" fill="oklch(0.17 0.025 45)"/>`).join('')}
      <path d="${disc(L, GOAL[0], GOAL[1], gr)}" fill="oklch(0.17 0.025 45)" stroke="oklch(0.78 0.14 82)" stroke-width="4.5"/>
      <path d="${disc(L, GOAL[0], GOAL[1], gr)}" fill="none" stroke="oklch(0.93 0.13 92)" stroke-width="7" opacity="${f(st.glow * 0.8)}" filter="url(#${u}b)"/>
    </g>
    ${parts.map(p => p[1]).join('')}
    <path d="${rim}" fill="url(#${u}frame)" fill-rule="evenodd"/>
    <path d="${rim}" fill="url(#${u}lit)" fill-rule="evenodd"/>
    <path d="${line(top)}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;
};

const fresh = () => ({ ax: 0, az: 0, glow: 0, ball: { x: START[0], z: START[1], y: 0, k: 1, vx: 0, vz: 0 } });

// The pointer tilts the board; the ball obeys the tilt.
const play = (v, u, g, gsap, reduce) => {
  const st = fresh(), b = st.ball;
  let wx = 0, wz = 0, live = false, on = false, last = 0, fall = null, drop = 0;
  const paint = () => { g.innerHTML = scene(v, u, st); };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const home = () => { Object.assign(b, { x: START[0], z: START[1], y: 26, k: 1, vx: 0, vz: 0 }); fall = null; drop = 1; };
  const roll = dt => {
    b.vx = (b.vx + PULL * Math.sin(st.ax * TILT) * dt) * Math.exp(-0.9 * dt);
    b.vz = (b.vz + PULL * Math.sin(st.az * TILT) * dt) * Math.exp(-0.9 * dt);
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    const lim = IN - R;
    if (Math.abs(b.x) > lim) { b.x = Math.sign(b.x) * lim; b.vx *= -0.35; }
    if (Math.abs(b.z) > lim) { b.z = Math.sign(b.z) * lim; b.vz *= -0.35; }
    // The ball bounces off the nearest point of each wall.
    for (const [x0, x1, z0, z1] of WALLS) {
      const dx = b.x - clamp(b.x, x0, x1), dz = b.z - clamp(b.z, z0, z1), d = Math.hypot(dx, dz);
      if (d >= R || !d) continue;
      const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
      b.x += nx * (R - d);
      b.z += nz * (R - d);
      if (vn < 0) { b.vx -= 1.35 * vn * nx; b.vz -= 1.35 * vn * nz; }
    }
    const hole = HOLES.find(h => Math.hypot(b.x - h[0], b.z - h[1]) < HOLE * 0.7);
    if (hole) fall = { x: hole[0], z: hole[1], t: 0 };
    // The goal holds the ball and lights up.
    const won = Math.hypot(b.x - GOAL[0], b.z - GOAL[1]) < HOLE;
    if (won) { b.x = ease(b.x, GOAL[0], 9, dt); b.z = ease(b.z, GOAL[1], 9, dt); b.vx *= 0.8; b.vz *= 0.8; }
    b.y = ease(b.y, won ? -4 : 0, 10, dt);
    st.glow = ease(st.glow, won ? 1 : 0, 6, dt);
  };
  const tick = () => {
    const now = gsap.ticker.time, dt = last ? Math.min(0.05, now - last) : 0;
    last = now;
    st.ax = ease(st.ax, wx, 9, dt);
    st.az = ease(st.az, wz, 9, dt);
    if (fall) {
      fall.t += dt;
      b.x = ease(b.x, fall.x, 20, dt);
      b.z = ease(b.z, fall.z, 20, dt);
      b.k = clamp(1 - fall.t * 3.2);
      b.y = -fall.t * 24;
      if (fall.t > 0.6) home();
    } else if (drop) {
      b.y = Math.max(0, b.y - dt * 130);
      if (!b.y) drop = 0;
    } else if (live) roll(dt);
    else {
      // The ball goes back to the start at rest.
      b.x = ease(b.x, START[0], 5, dt);
      b.z = ease(b.z, START[1], 5, dt);
      b.y = ease(b.y, 0, 8, dt);
      b.vx = b.vz = 0;
      st.glow = ease(st.glow, 0, 6, dt);
    }
    paint();
    const still = !live && !fall && !drop && Math.hypot(st.ax, st.az) < 0.005 && Math.hypot(b.x - START[0], b.z - START[1]) < 0.2 && st.glow < 0.01;
    if (!still) return;
    Object.assign(st, fresh(), { ball: Object.assign(b, fresh().ball) });
    paint();
    gsap.ticker.remove(tick);
    on = false;
  };
  const run = () => {
    if (on) return;
    on = true;
    last = 0;
    gsap.ticker.add(tick);
  };
  const aim = p => {
    // Keyboard focus tips the board to the right.
    const sx = p ? clamp((p[0] - v.cx) / 36, -1, 1) : 0.8, sz = p ? clamp((p[1] - v.cy) / 32, -1, 1) : 0;
    wx = sx * Math.cos(v.yaw) + sz * Math.sin(v.yaw);
    wz = sz * Math.cos(v.yaw) - sx * Math.sin(v.yaw);
  };
  return {
    enter(p) { live = true; aim(p); run(); },
    move: aim,
    leave() { live = false; wx = wz = 0; run(); },
  };
};

export const markup = `<defs>${defs('tiltmaze-')}</defs><g class="scene">${scene(VIEW, 'tiltmaze-', fresh())}</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'tiltmaze');
  return play(VIEW, 'tiltmaze-', svg.querySelector('.scene'), gsap, reduce);
}
