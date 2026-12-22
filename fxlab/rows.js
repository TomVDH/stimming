// @ts-check
// The few panel rows that are more than knobs: Daytime's eased hours, Clouds' phase plot, the sea's versions.
import { HOURS, dayAt, dayClock, localHour } from '../shared/daytime.js';
import { clShaftGate } from '../shared/clouds.js';
import { SEA_VERSION } from '../shared/waterscape.js';

/** @typedef {Record<string, any>} Values */
/** @typedef {{ v: Values, follow: (p: Values) => void, change: () => void }} RowApi */

/** @param {string} label @param {string} html */
function row(label, html) {
  const el = document.createElement('div');
  el.className = 'r';
  el.innerHTML = `<span class="lab">${label}</span><div>${html}</div>`;
  const at = (/** @type {string} */ q) => /** @type {any} */ (el.querySelector(q));
  return { el, at };
}
/** @param {[string, string][]} list */
const cells = list => list.map(([n, x]) => `<span>${n} <b>${x}</b></span>`).join('');

/* ---------- Daytime: dayClock() eases the hour; the loop runs only while it moves ---------- */
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let clock = dayClock({ hour: 23, tau: 0.6 }), tau = 0.6, easing = false, last = 0;
/** The open Daytime row. @type {RowApi | null} */
let day = null;
/** @param {number} to */
function ease(to) {
  if (!day) return;
  const v = day.v;
  if (tau !== v.tau) { tau = v.tau; clock = dayClock({ hour: v.hour, tau }); }
  if (!easing) { clock.to(v.hour); clock.snap(); }
  clock.to(to);
  if (reduced.matches) clock.snap();
  if (!easing) { easing = true; last = performance.now(); requestAnimationFrame(tick); }
}
/** @param {number} now */
function tick(now) {
  if (!day) { easing = false; return; }
  const moving = clock.step(Math.min(0.1, (now - last) / 1000)) && !document.hidden;
  last = now;
  day.follow({ hour: clock.hour });
  day.change();
  if (moving) requestAnimationFrame(tick); else easing = false;
}
/** @param {RowApi} api */
function daytime(api) {
  const el = document.createElement('div'), seg = document.createElement('div');
  el.className = 'sg-dev-row';
  el.innerHTML = '<span class="sg-dev-lb">Ease to</span>';
  el.title = 'dayClock() takes the hour there, by the time constant.';
  seg.className = 'sg-seg sg-dev-wide wrap';
  seg.setAttribute('role', 'group');
  el.append(seg);
  day = api;
  seg.append(...[...Object.keys(HOURS), 'now'].map(n => {
    const h = /** @type {Record<string, number>} */ (HOURS)[n], b = document.createElement('button');
    b.type = 'button';
    b.className = 'sg-btn';
    b.innerHTML = `<span>${n[0].toUpperCase()}${n.slice(1)}</span>`;
    b.title = n === 'now' ? 'The device clock: localHour()' : `HOURS.${n} = ${h}`;
    b.addEventListener('click', () => ease(n === 'now' ? localHour() : h));
    return b;
  }));
  return { el, update() {} };
}

/* ---------- Clouds: the lab's phase lobes against the shipped curve ---------- */
const hg = (/** @type {number} */ mu, /** @type {number} */ g) => (1 - g * g) / Math.pow(1 + g * g - 2 * g * mu, 1.5);
/** @param {RowApi} api */
function clouds({ v }) {
  // The Cloud deck model has its phase in its own shader.
  if (v.call === 'deck') return { el: document.createElement('div'), update() {} };
  const { el, at } = row('Phase', '<canvas class="plot" width="600" height="160"></canvas><p class="note"><span class="acc">Lab</span> · Shipped</p><div class="read"></div>');
  return {
    el,
    update() {
      const d = dayAt(v.cHour), gate = clShaftGate(d.sun[1], 1 - d.day);
      const ship = (/** @type {number} */ mu) => hg(mu, 0.72) * 0.65 + hg(mu, -0.2) * 0.35;
      const lab = (/** @type {number} */ mu) => hg(mu, v.gF) * (1 - v.lobe) + hg(mu, v.gB) * v.lobe;
      at('.read').innerHTML = cells([['sun y', d.sun[1].toFixed(2)], ['gate', gate.toFixed(2)], ['k', (gate * v.gain).toFixed(2)], ['clPhase(1)', ship(1).toFixed(1)], ['lab (1)', lab(1).toFixed(1)]]);
      const c = at('.plot'), x = c.getContext('2d'), W = c.width, H = c.height;
      x.clearRect(0, 0, W, H);
      // A log scale from 0.1 to 100 fits both lobes.
      const y = (/** @type {number} */ q) => H - (Math.log10(Math.max(q, 0.1)) + 1) / 3 * H;
      x.strokeStyle = 'oklch(0.29 0.016 275)'; x.lineWidth = 1;
      for (const q of [0.1, 1, 10, 100]) { x.beginPath(); x.moveTo(0, y(q)); x.lineTo(W, y(q)); x.stroke(); }
      for (const [f, col] of /** @type {[(mu: number) => number, string][]} */ ([[ship, 'oklch(0.64 0.02 275)'], [lab, 'oklch(0.8 0.12 75)']])) {
        x.strokeStyle = col; x.lineWidth = 3; x.beginPath();
        for (let i = 0; i <= 180; i++) { const q = y(f(Math.cos(i * Math.PI / 180))), px = i / 180 * W; if (i) x.lineTo(px, q); else x.moveTo(px, q); }
        x.stroke();
      }
    },
  };
}

/* ---------- Water: the sea's version, and old seas built by tools/seasnap.mjs (local only) ---------- */
/** @type {Promise<number[]> | null} */
let seas = null;
/** @param {RowApi} api */
function water({ v }) {
  const el = document.createElement('div');
  if (v.call !== 'sea') return { el, update() {} };
  el.className = 'sg-dev-row';
  el.innerHTML = `<span class="sg-dev-lb">Sea version</span><span class="sg-dev-wide">v${SEA_VERSION}</span>`;
  // The old seas stand on the dev server alone.
  seas ??= location.hostname === 'localhost' ? fetch('/_seas/index.json').then(r => (r.ok ? r.json() : [])).catch(() => []) : Promise.resolve([]);
  seas.then(list => {
    for (const n of list.map(Number)) el.lastElementChild?.insertAdjacentHTML('beforeend', ` <a href="/_seas/v${n}/fxlab/?m=ocean" title="Open the sea as it was at v${n}.">v${n}</a>`);
  });
  return { el, update() {} };
}

/** The cards with a row of their own. @type {Record<string, (api: RowApi) => { el: HTMLElement, update: () => void }>} */
export const ROWS = { daytime, clouds, water };
/** Stops Daytime's clock when its card closes. */
export const closeRows = () => { day = null; };
