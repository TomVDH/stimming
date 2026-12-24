// Menu icon: Robot car park, six lit bays in a yellow steel tower, with one bay empty.
// The empty bay walks to the pointer, and the car there slides.
// With no pointer on a car, the tower shuffles by itself.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '12 6 104 114' };

const f = n => +n.toFixed(2);
// Two bays a floor, three floors. Slot i is column i % 2 on floor i / 2 from the top.
const W = 43, H = 29, COL = [18, 67], ROW = [21, 54, 87];
const at = i => [COL[i % 2], ROW[i >> 1]];
// The far wall is this much smaller, towards the point that the eye looks at.
const FAR = 0.3, EYE = [64, 66];

// Cars look left. The origin is on the pallet, in the middle of the car.
const KINDS = {
  sedan: ['M-18.5 -4.2Q-18.6 -8.9 -13.4 -9.6L-9.4 -10.2Q-5.6 -16.4 -0.8 -16.4H4.6Q9.4 -16.4 12.4 -10.6L16.8 -9.9Q18.6 -9.4 18.6 -6.6V-4.4Q18.6 -3 17.2 -3H-17.2Q-18.5 -3 -18.5 -4.2Z',
    'M-6.4 -10.3Q-3.6 -14.4 -0.6 -14.4H1V-10.3ZM3.4 -10.3V-14.4H4.4Q7.7 -14.4 9.7 -10.3Z'],
  hatch: ['M-17.6 -4.2Q-17.8 -9 -13 -9.8L-9.2 -10.4Q-5.4 -17.2 -0.8 -17.2H9.6Q13.8 -17.2 15.6 -11.2Q17.4 -9 17.4 -6V-4.4Q17.4 -3 16 -3H-16.4Q-17.6 -3 -17.6 -4.2Z',
    'M-6.2 -10.6Q-3.4 -15.1 -0.6 -15.1H1.6V-10.6ZM4 -10.6V-15.1H9Q11.6 -15.1 12.8 -10.6Z'],
  van: ['M-18.4 -4.4Q-18.6 -9.8 -14.6 -10.8L-10.8 -18.4Q-10 -20 -8 -20H16Q18.4 -20 18.4 -17.6V-4.4Q18.4 -3 17 -3H-17Q-18.4 -3 -18.4 -4.4Z',
    'M-12 -11.2L-9 -17.6H-3.4V-11.2Z'],
};
// The cars at the start. One bay stays empty.
const CARS = [
  { kind: 'sedan', hue: ['oklch(0.7 0.19 28)', 'oklch(0.5 0.19 27)'] },
  { kind: 'van', hue: ['oklch(0.97 0.01 90)', 'oklch(0.78 0.02 90)'] },
  { kind: 'hatch', hue: ['oklch(0.74 0.12 232)', 'oklch(0.52 0.13 245)'] },
  { kind: 'sedan', hue: ['oklch(0.9 0.05 88)', 'oklch(0.7 0.06 78)'] },
  { kind: 'hatch', hue: ['oklch(0.66 0.12 160)', 'oklch(0.44 0.1 165)'] },
];
const START = [0, 1, 2, 5, 4];

const quad = pts => `M${pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
// The five faces of bay i, seen from the eye.
function room(i, eye) {
  const [x, y] = at(i), near = [[x, y], [x + W, y], [x + W, y + H], [x, y + H]];
  const [a, b, c, d] = near, [A, B, C, D] = near.map(([u, v]) => [u + (eye[0] - u) * FAR, v + (eye[1] - v) * FAR]);
  return { back: quad([A, B, C, D]), roof: quad([a, b, B, A]), floor: quad([d, c, C, D]), left: quad([a, A, D, d]), right: quad([b, B, C, c]) };
}
const FACES = ['roof', 'floor', 'left', 'right', 'back'];
const SHADE = { roof: ['oklch(0.24 0.018 255)', 'oklch(0.96 0.07 92)'], floor: ['oklch(0.26 0.016 255)', 'oklch(0.66 0.05 80)'], left: ['oklch(0.2 0.018 255)', 'oklch(0.72 0.075 82)'], right: ['oklch(0.2 0.018 255)', 'oklch(0.72 0.075 82)'], back: ['oklch(0.15 0.016 255)', 'url(#cpk-wall)'] };
const bay = i => {
  const r = room(i, EYE), set = k => FACES.map(n => `<path class="${n}" d="${r[n]}" fill="${SHADE[n][k]}"/>`).join('');
  return `<g class="bay" clip-path="url(#cpk-hole${i})"><g>${set(0)}</g><g class="lamp" opacity="${START.includes(i) ? 1 : 0}">${set(1)}</g></g>`;
};
const down = (id, a, b) => `<linearGradient id="cpk-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: ${a}"/><stop offset="1" style="stop-color: ${b}"/></linearGradient>`;
const place = i => { const [x, y] = at(i); return [x + W / 2, y + H - 3.4]; };
const car = ({ kind }, n) => {
  const [body, glass] = KINDS[kind], [x, y] = place(START[n]);
  return `<g class="car" transform="translate(${f(x)} ${f(y)})">
    <rect x="-20" y="0" width="40" height="3.4" rx="1" fill="oklch(0.74 0.012 240)"/><rect x="-20" y="0" width="40" height="1.3" rx="0.6" fill="oklch(0.94 0.008 240)"/>
    <path d="${body}" fill="url(#cpk-car${n})"/><path d="${body}" fill="url(#cpk-lit)"/>
    <path d="${glass}" fill="oklch(0.25 0.03 250)"/>
    <path d="${body}" fill="none" stroke="url(#cpk-rim)" stroke-width="1.4" stroke-linejoin="round"/>
    <rect x="-18.4" y="-8" width="3.2" height="2.4" rx="1.1" fill="oklch(0.98 0.06 95)"/>
    ${[-10.8, 10.8].map(w => `<circle cx="${w}" cy="-4" r="4" fill="oklch(0.17 0.01 260)"/><circle cx="${w}" cy="-4" r="1.8" fill="oklch(0.82 0.01 250)"/>`).join('')}
  </g>`;
};
// The steel: the whole front with six holes.
const HOLES = [0, 1, 2, 3, 4, 5].map(i => { const [x, y] = at(i); return `M${x} ${y}V${y + H}H${x + W}V${y}Z`; }).join('');
const STEEL = `M16 15H112Q116 15 116 19V116Q116 120 112 120H16Q12 120 12 116V19Q12 15 16 15Z${HOLES}`;

export const markup = `<defs>
  <linearGradient id="cpk-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.7"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="cpk-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="cpk-halo"><stop offset="0" style="stop-color: oklch(0.8 0.17 62); stop-opacity: 0.85"/><stop offset="1" style="stop-color: oklch(0.8 0.17 62); stop-opacity: 0"/></radialGradient>
  ${down('wall', 'oklch(0.95 0.07 92)', 'oklch(0.62 0.075 74)')}
  ${down('steel', 'oklch(0.86 0.155 92)', 'oklch(0.62 0.135 74)')}
  ${down('amber', 'oklch(0.88 0.15 78)', 'oklch(0.64 0.18 48)')}
  ${CARS.map((c, n) => down(`car${n}`, ...c.hue)).join('')}
  ${[0, 1, 2, 3, 4, 5].map(i => `<clipPath id="cpk-hole${i}"><rect x="${at(i)[0] - 1}" y="${at(i)[1] - 1}" width="${W + 2}" height="${H + 2}"/></clipPath>`).join('')}
</defs>
<circle class="halo" cx="64" cy="11" r="17" fill="url(#cpk-halo)" opacity="0"/>
<path d="M57 15.5V12Q57 6 64 6T71 12V15.5Z" fill="url(#cpk-amber)"/><path d="M57 15.5V12Q57 6 64 6T71 12V15.5Z" fill="url(#cpk-lit)"/>
${[0, 1, 2, 3, 4, 5].map(bay).join('')}
${CARS.map(car).join('')}
<path d="${STEEL}" fill="url(#cpk-steel)" fill-rule="evenodd"/><path d="${STEEL}" fill="url(#cpk-lit)" fill-rule="evenodd"/><path d="${STEEL}" fill="none" stroke="url(#cpk-rim)" stroke-width="2" stroke-linejoin="round"/>`;

export function draw(svg) {
  const { gsap, reduce, kit: { clamp } } = context(svg, 'carpark');
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const bays = [...svg.querySelectorAll('.bay')], lamps = [...svg.querySelectorAll('.lamp')], cars = [...svg.querySelectorAll('.car')], halo = svg.querySelector('.halo');
  // slot: the bay of each car. go: the car that slides, from its bay, and its time.
  const st = { slot: [...START], go: null, last: -1, wait: 0, eye: [...EYE], look: [...EYE], glow: START.reduce((g, i) => (g[i] = 1, g), Array(6).fill(0)), halo: 0, live: false, on: false, p: null, t: 0 };
  const TIME = 0.85, REST = 0.3;
  const hole = () => [0, 1, 2, 3, 4, 5].find(i => !st.slot.includes(i));
  const near = (a, b) => (a >> 1 === b >> 1) !== (a % 2 === b % 2) && Math.abs((a >> 1) - (b >> 1)) < 2;
  const under = p => (p ? [0, 1, 2, 3, 4, 5].find(i => { const [x, y] = at(i); return p[0] >= x - 3 && p[0] <= x + W + 3 && p[1] >= y - 2 && p[1] <= y + H + 2; }) : undefined);
  const slide = c => { st.go = { c, from: st.slot[c], to: hole(), t: 0 }; st.slot[c] = st.go.to; st.last = c; };
  // The empty bay walks to the car under the pointer, and then that car slides.
  const steps = (a, b) => Math.abs((a >> 1) - (b >> 1)) + Math.abs(a % 2 - b % 2);
  const next = () => {
    const to = hole(), can = st.slot.map((i, c) => c).filter(c => near(st.slot[c], to)), aim = st.slot.indexOf(under(st.p) ?? -1);
    if (can.includes(aim)) return aim;
    const of = can.filter(c => c !== st.last), pool = of.length ? of : can;
    if (aim >= 0) return pool.reduce((a, c) => (steps(st.slot[c], st.slot[aim]) < steps(st.slot[a], st.slot[aim]) ? c : a));
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const paint = () => {
    bays.forEach((g, i) => { const r = room(i, st.eye); for (const n of FACES) g.querySelectorAll(`.${n}`).forEach(e => e.setAttribute('d', r[n])); });
    lamps.forEach((l, i) => l.setAttribute('opacity', f(st.glow[i])));
    cars.forEach((g, c) => {
      let [x, y] = place(st.slot[c]);
      if (st.go?.c === c) { const u = clamp(st.go.t / TIME), k = u * u * (3 - 2 * u), a = place(st.go.from); x = a[0] + (x - a[0]) * k; y = a[1] + (y - a[1]) * k; }
      g.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
    });
    halo.setAttribute('opacity', f(st.halo));
  };
  const tick = () => {
    const now = gsap.ticker.time, dt = Math.min(0.05, now - (st.t || now)), ease = (v, to, rate) => v + (to - v) * (1 - Math.exp(-rate * dt));
    st.t = now;
    if (st.go && (st.go.t += dt) >= TIME) { st.go = null; st.wait = REST; }
    if (!st.go && st.live && (st.wait -= dt) <= 0) slide(next());
    // Work lights the car's own way, and the other bays go dim.
    let still = !st.go && !st.live;
    st.glow = st.glow.map((v, i) => {
      const to = st.live ? (st.go && (i === st.go.from || i === st.go.to) || i === under(st.p) ? 1 : 0.22) : +st.slot.includes(i), w = ease(v, to, 9);
      if (Math.abs(w - to) > 0.01) { still = false; return w; }
      return to;
    });
    st.halo = ease(st.halo, st.live ? 0.55 + 0.45 * Math.sin(now * 7) : 0, 10);
    st.look = st.live && st.p ? [EYE[0] + (st.p[0] - 64) * 0.9, EYE[1] + (st.p[1] - 64) * 0.9] : EYE;
    st.eye = st.eye.map((v, k) => ease(v, st.look[k], 8));
    if (Math.hypot(st.eye[0] - st.look[0], st.eye[1] - st.look[1]) > 0.1 || st.halo > 0.01) still = false;
    if (still) { st.halo = 0; st.eye = [...EYE]; gsap.ticker.remove(tick); st.on = false; }
    paint();
  };
  return {
    enter(p) {
      st.live = true;
      st.p = p ?? null;
      st.wait = 0.05;
      if (st.on) return;
      st.on = true;
      st.t = 0;
      gsap.ticker.add(tick);
    },
    move(p) { st.p = p ?? null; if (st.p) st.wait = Math.min(st.wait, 0.05); },
    leave() { st.live = false; st.p = null; },
  };
}
