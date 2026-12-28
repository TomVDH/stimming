// @ts-check
// The few panel rows that are more than knobs: Daytime's eased hours, Clouds' phase plot, the sea's versions.
import { HOURS, dayAt, dayClock, localHour } from '../shared/daytime.js';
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

/* ---------- Water: the sea's version, and old seas built by tools/seasnap.mjs (local only) ---------- */
/** @type {Promise<number[]> | null} */
let seas = null;
/** @param {RowApi} api */
function water({ v }) {
  const el = document.createElement('div');
  if (v.call !== 'sea') return { el, update() {} };
  el.className = 'sg-dev-row';
  el.innerHTML = '<span class="sg-dev-lb">Sea version</span><span class="sg-dev-wide"></span>';
  const version = document.createTextNode('');
  el.lastElementChild?.append(version);
  function update() {
    version.data = v.engine ? 'Storm Passage' : v.windWaves ? `v${SEA_VERSION}` : 'v34';
  }
  update();
  // The old seas stand on the dev server alone.
  seas ??= location.hostname === 'localhost' ? fetch('/_seas/index.json').then(r => (r.ok ? r.json() : [])).catch(() => []) : Promise.resolve([]);
  seas.then(list => {
    for (const n of list.map(Number)) el.lastElementChild?.insertAdjacentHTML('beforeend', ` <a href="/_seas/v${n}/fxlab/?m=ocean" title="Open the sea as it was at v${n}.">v${n}</a>`);
  });
  return { el, update };
}

/** The cards with a row of their own. @type {Record<string, (api: RowApi) => { el: HTMLElement, update: () => void }>} */
export const ROWS = { daytime, water };
/** Stops Daytime's clock when its card closes. */
export const closeRows = () => { day = null; };
