// Signal Atlas (stimming-ly3t).
import * as kit from './kit.js';

const { toys, series, esc, hex, w } = kit;
const state = { side: 'toys', toys: 'kaleido', vistas: 'window' };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// Each row starts at a distance from the clearing.
// The signed bank, latitude and hex index precede the rows.
const coast = {
  light:  [-1, -3.7, 3, [1.4, 2], [.8, 3], [1.25, 4], [1.85, 2]],
  poke:   [-1,  1.1, 5, [1.6, 3], [.75, 5], [1.1, 5], [.8, 3]],
  wild:   [-1, -7.4, 2, [2.6, 1], [1.15, 3], [1.7, 2]],
  maths:  [-1,  6.1, 1, [1.1, 3], [2.65, 1]],
  eastvan:[-1, -5.2, 1, [6.4, 2], [5.9, 1]],
  belgian:[-1, -1.5, 2, [6.8, 1], [6.2, 3], [7.6, 1]],
  science:[ 1, -4.0, 6, [2.2, 3], [.8, 4], [1.2, 5], [.8, 3]],
  goo:    [ 1,   .9, 4, [1.2, 3], [.8, 4], [2.3, 2]],
  dark:   [ 1,  4.8, 3, [3.1, 2], [1.6, 3], [.9, 4]],
  odd:    [ 1, -7.2, 1, [1.4, 3], [2.9, 3]],
  infrastructure: [1, .15, 0, [6.5, 1], [7.1, 1]],
  vistas: [-1, -1.6, 5, [1.7, 3], [.8, 4], [1.2, 3], [1.8, 2]],
  outthere: [1, -.9, 1, [1.35, 1], [.85, 2], [2.4, 1]],
};

// Bring the outer islands along the shore on narrow screens.
const narrow = {
  eastvan: [-1, -10.5, 1, [1, 2], [1.6, 1]],
  belgian: [-1, 9, 2, [1.1, 1], [.8, 3], [2.2, 1]],
  infrastructure: [1, 8.8, 0, [1.5, 1], [2.1, 1]],
};

function islands(side, phone = false) {
  return kit.seriesOf(side).map((key, index) => {
    const ids = kit.rollIds(side, key);
    const [bank, start, hub, ...rows] = (phone && narrow[key]) || coast[key]
      || [1, 13 + index * 5, 0, [1, 3]];
    const cells = [...ids];
    cells.splice(hub, 0, null);
    let n = 0;
    const points = [];
    for (let i = 0; n < cells.length; i++) {
      const [offset, count] = rows[i] ?? [1, 4];
      for (let j = 0; j < count && n < cells.length; j++) {
        const u = bank * (offset + j), v = start + i;
        points.push({ id: cells[n++], key, u, v });
      }
    }
    return { key, bank, points, ids };
  });
}

// The same field of ink dots marks islands and reading destinations.
function shoal(points, color) {
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const left = Math.min(...xs) - 1, top = Math.min(...ys) - 1;
  const width = Math.max(...xs) + 1 - left, height = Math.max(...ys) + 1 - top;
  let dots = '';
  for (let y = .05; y < height; y += .11) {
    for (let x = .05; x < width; x += .11) {
      let d = 1;
      for (const p of points) d = Math.min(d, Math.hypot(x + left - p.x, y + top - p.y));
      const r = Math.round(3.4 * (1 - d * d));
      if (r > 0) dots += 'M' + Math.round(x * 100) + ' ' + Math.round(y * 100) + 'h' + r + 'v' + r + 'h-' + r + 'Z';
    }
  }
  return `<svg class="x04-shoal" aria-hidden="true" viewBox="0 0 ${width * 100} ${height * 100}"
    style="left:${left}em;top:${top}em;width:${width}em;height:${height}em;color:${color}"><path fill="currentColor" d="${dots}"/></svg>`;
}

const position = p => `left:${p.x}em;top:${p.y}em`;
const label = id => esc(toys[id].name);
const shortcut = key => w(`data-key="${key}" title="${esc(series[key].name)}" aria-label="${esc(series[key].name)}"`, false, hex(key));

function menu(root, signal) {
  const phone = kit.phone();
  root.innerHTML = `<header class="x04-head">
    ${kit.mark()}
    <div class="bar x04-switch">${['toys', 'vistas'].map(s => w(`data-side="${s}"`, s === state.side, s)).join('<span class="sl">/</span>')}</div>
    <nav class="bar x04-keys" aria-label="Series"></nav>
    <div class="bar x04-zoom">${w('data-zoom="-1" aria-label="Zoom out"', false, '−')}${w('data-zoom="1" aria-label="Zoom in"', false, '+')}</div>
    <span class="ly-series x04-region"></span>
  </header>
  <div class="x04-water">
    <div class="x04-plane"></div>
    <a class="x04-clearing" draggable="false"><img draggable="false" alt=""><h1 class="ly-title"></h1></a>
  </div>`;
  const get = sel => root.querySelector(sel);
  const water = get('.x04-water'), plane = get('.x04-plane'), photo = get('.x04-clearing');
  const [img, name] = photo.children, keys = get('.x04-keys'), region = get('.x04-region');
  let across, along, size, pitch;
  function measure() {
    const W = water.clientWidth, H = water.clientHeight;
    across = phone ? H : W;
    along = phone ? W : H;
    size = Math.floor(phone ? Math.min(348, W - 26, H * .59) : Math.min(root.clientHeight * .78, H - 82, W * .54));
    pitch = phone ? 52 : clamp(Math.min(H / 9, (W - size) / 8.9), 74, 108);
    photo.style.width = `${size}px`;
    plane.style.fontSize = `${pitch}px`;
  }
  let groups, spots, links, current, grab, moved, limits;
  let camera = { a: 0, b: 0, z: 1 }, trip = 0, reveal = 0, destination;
  const xy = (a, b) => phone ? [b, a] : [a, b];
  const place = p => {
    const [x, y] = xy(p.u + Math.sign(p.u) * size / (2 * pitch), p.v);
    return Object.assign(p, { x, y });
  };
  const currentSpot = () => spots.find(p => p.id === current);
  function paint(next) {
    camera = next;
    const { a, b, z } = next, [x, y] = xy(a, b);
    plane.style.transform = `translate(${x}px,${y}px) scale(${z})`;
    // The clearing travels across the channel only.
    const [cx, cy] = xy(a, 0);
    photo.style.transform = `translate(${cx}px,${cy}px) scale(${z})`;
  }
  function travel(to) {
    if (destination && to.a === destination.a && to.b === destination.b && to.z === destination.z) return;
    destination = to;
    const from = camera, run = ++trip;
    kit.play(300, k => {
      if (run !== trip) return;
      const mix = key => from[key] + k * (to[key] - from[key]);
      paint({ a: mix('a'), b: mix('b'), z: mix('z') });
    }, signal);
  }
  function bounded(a, b, z) {
    const x = Math.max(0, limits.a * z - across / 2);
    const y = Math.max(0, limits.b * z - along / 2);
    return { a: clamp(a, -x, x), b: clamp(b, -y, y), z };
  }
  function frame(p) {
    const group = groups.find(g => g.key === p.key);
    const depth = Math.max(...group.points.map(q => Math.abs(q.u))) + .62;
    const vs = group.points.map(q => q.v);
    const reach = depth * pitch;
    // Keep the photograph beside the island whenever both fit.
    const z = clamp((across - 18) / (size + reach), phone ? .9 : .62, 1);
    const a = -group.bank * Math.max(0, (size / 2 + reach) * z - across / 2 + 6);
    const center = (Math.min(...vs) + Math.max(...vs)) / 2;
    const padding = Math.max(0, along / 2 - pitch * z * .65);
    const b = clamp(-center * pitch * z, -p.v * pitch * z - padding, -p.v * pitch * z + padding);
    return bounded(a, b, z);
  }
  function show(p, jump = false) {
    if (jump) travel(frame(p));
    if (current === p.id) return;
    current = state[state.side] = p.id;
    for (const link of links) link.classList.toggle('x04-picked', link.dataset.id === current);
    for (const b of root.querySelectorAll('[data-key]')) b.setAttribute('aria-pressed', b.dataset.key === p.key);
    region.textContent = series[p.key].name;
    region.style.color = series[p.key].color;
    photo.href = kit.page(current);
    name.textContent = toys[current].name;
    kit.fitLine(name, size - 8, Math.min(size * .165, 124));
    img.src = kit.stillOf(current);
    const run = ++reveal;
    const [x, y] = xy(0, camera.b / camera.z);
    img.style.transformOrigin = `${size / 2 + p.x * pitch + x}px ${size / 2 + p.y * pitch + y}px`;
    img.style.transform = 'scale(0)';
    kit.play(166, k => {
      if (run === reveal) img.style.transform = `scale(${k})`;
    }, signal);
  }
  function deal() {
    const side = state.side;
    ++trip;
    destination = null;
    current = null;
    groups = islands(side, phone);
    keys.innerHTML = groups.map(g => shortcut(g.key)).join('');
    root.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === side));
    measure();
    const all = groups.flatMap(g => g.points).map(place);
    spots = kit.rollIds(side).map(id => all.find(p => p.id === id));
    const extent = coord => Math.max(...all.map(p => Math.abs(p[coord]))) + .7;
    limits = { a: extent(phone ? 'y' : 'x') * pitch, b: extent(phone ? 'x' : 'y') * pitch };
    plane.innerHTML = groups.map(g => shoal(g.points, series[g.key].color)).join('')
      + all.filter(p => !p.id).map(p => `<div class="bar x04-hub" style="${position(p)}">${shortcut(p.key)}</div>`).join('')
      + spots.map(p => `<a class="x04-spot" data-id="${p.id}" style="${position(p)}" href="${kit.page(p.id)}" aria-label="${label(p.id)}" draggable="false"><img src="${kit.iconOf(p.id)}" alt="" draggable="false"></a>`).join('');
    links = [...plane.querySelectorAll('.x04-spot')];
    plane.querySelectorAll('button').forEach(b => b.tabIndex = -1);
    const p = spots.find(s => s.id === state[side]) ?? spots[0];
    const opening = phone && p.id === 'kaleido';
    paint(opening ? bounded(30, pitch * 1.5, 1) : { a: 0, b: 0, z: 1 });
    show(p, !opening && (Math.abs(p.v) > along / (2 * pitch) || Math.abs(p.u) * pitch > (across - size) / 2));
  }
  deal();

  function zoom(direction) {
    const fit = Math.min(across / (2 * limits.a), along / (2 * limits.b));
    const z = phone ? .9 : clamp(fit, .5, .8);
    travel(direction < 0 ? { a: 0, b: 0, z } : frame(currentSpot()));
  }
  root.addEventListener('click', e => {
    if (moved && (e.detail || e.pointerType) && water.contains(e.target)) { e.preventDefault(); return; }
    const button = e.target.closest('button');
    if (!button) return;
    const { side, key, zoom: step } = button.dataset;
    if (side && side !== state.side) {
      state.side = side;
      deal();
    }
    if (key) show(spots.find(p => p.key === key), true);
    if (step) zoom(+step);
  }, { signal });

  root.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || grab) return;
    e.preventDefault();
    if (e.deltaY) zoom(-Math.sign(e.deltaY));
  }, { signal, passive: false });

  plane.addEventListener('focusin', e => {
    const i = links.indexOf(e.target);
    if (i >= 0 && e.target.matches(':focus-visible') && !grab) show(spots[i], true);
  }, { signal });
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || grab || (!root.contains(e.target) && e.target !== document.body)) return;
    if (e.key === 'Enter' && e.target === document.body) { photo.click(); return; }
    const dir = directions[e.key];
    if (!dir) return;
    e.preventDefault();
    const [dx, dy] = dir, start = currentSpot();
    let best = Infinity, index = -1;
    spots.forEach((p, i) => {
      const x = p.x - start.x, y = p.y - start.y;
      const forward = x * dx + y * dy, lateral = Math.abs(x * dy - y * dx);
      if (forward < .5) return;
      const cost = forward + 2 * lateral + lateral * lateral / forward;
      if (cost < best) { best = cost; index = i; }
    });
    if (index >= 0) {
      links[index].focus({ preventScroll: true });
      show(spots[index], true);
    }
  }, { signal });

  water.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    moved = false;
    const target = e.target.closest('a,button') ?? water;
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, start: camera, last: -Infinity };
    target.setPointerCapture(e.pointerId);
  }, { signal });
  function drag(e) {
    const [da, db] = xy(e.clientX - grab.x, e.clientY - grab.y);
    if (!moved && Math.hypot(da, db) < 8) return;
    if (!moved) {
      moved = true;
      ++trip;
      destination = null;
      water.classList.add('x04-drag');
    }
    if (e.type === 'pointermove' && e.timeStamp - grab.last < 33.3) return;
    grab.last = e.timeStamp;
    const { a, b, z } = grab.start;
    paint(bounded(a + da, b + db, z));
  }
  water.addEventListener('pointermove', e => {
    if (grab) {
      if (grab.id === e.pointerId) drag(e);
      return;
    }
    if (e.pointerType === 'touch' || !e.isPrimary || !(e.movementX || e.movementY)) return;
    const link = e.target.closest('.x04-spot');
    if (link) show(spots[links.indexOf(link)]);
  }, { signal });
  // A drag previews the nearest visible toy under the departing finger.
  function preview(e) {
    const box = water.getBoundingClientRect();
    const [a, b] = xy(camera.a, camera.b);
    let best = Infinity, pick;
    for (const p of spots) {
      const x = a + p.x * pitch * camera.z, y = b + p.y * pitch * camera.z;
      if (Math.abs(x) > box.width / 2 - 12 || Math.abs(y) > box.height / 2 - 12) continue;
      const distance = Math.hypot(x + box.left + box.width / 2 - e.clientX, y + box.top + box.height / 2 - e.clientY);
      if (distance < best) { best = distance; pick = p; }
    }
    if (pick) show(pick);
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    water.addEventListener(event, e => {
      if (grab?.id !== e.pointerId) return;
      if (event === 'pointerup') {
        drag(e);
        if (moved && e.pointerType !== 'mouse') preview(e);
      }
      water.classList.remove('x04-drag');
      grab = null;
    }, { signal });
  }
}

function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  const destinations = parts.map((p, i) => `<button class="w" type="button" data-go="${i}">${esc(p.head)}</button>`).join('');
  root.innerHTML = `<article class="x04-article${parts.length ? '' : ' x04-bare'}">
    <header>${kit.back(toy)}${parts.length ? `<nav class="bar x04-route">${destinations}</nav>` : ''}</header>
    <div class="x04-place">
      <h1 class="ly-title">${label(toy)}</h1>
      <div class="ly-sub">${kit.nameParts(toy)}</div>
    </div>
    ${parts.length ? `<img class="x04-wide" src="${kit.wideOf(toy)}" alt="${label(toy)}">
      ${parts.map(kit.partHtml).join('')}` : `<p class="ly-one">${esc(kit.NO_WORDS)}</p>`}
    ${kit.foot()}
  </article>`;
  if (!parts.length) return;
  const sections = [...root.querySelectorAll('.ly-part')];
  sections.forEach((section, i) => {
    section.id = 'x04-part-' + i;
    section.tabIndex = -1;
    const cells = [{ x: 0, y: .1 }, { x: .78, y: -.28 }, { x: 1.4, y: .28 }];
    if (i % 2) cells.push({ x: 2.1, y: -.14 });
    section.querySelector('h2').insertAdjacentHTML('afterbegin', `<span class="x04-latitude">${shoal(cells, 'var(--ink)')}</span>`);
  });
  root.querySelector('.x04-route').addEventListener('click', e => {
    const section = sections[e.target.dataset.go];
    if (!section) return;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, { signal });
  const cluster = root.querySelector('.ly-also');
  cluster.insertAdjacentHTML('beforeend', hex(kit.homeOf(toy)));
}

// Both Vista islands fit in the miniature's empty channel.
function miniature() {
  return [...islands('toys'), ...islands('vistas')].map(g => {
    const points = g.points.map(p => ({
      ...p, x: p.u + (kit.isVista(g.ids[0]) ? 0 : 5.15 * g.bank), y: p.v,
    }));
    const cells = points.map(p => p.id
      ? `<img data-for="${p.id}" style="${position(p)}" src="${kit.iconOf(p.id)}" alt="" title="${label(p.id)}">`
      : `<span style="${position(p)}">${hex(p.key)}</span>`).join('');
    return `<div class="x04-island">${shoal(points, series[g.key].color)}${cells}</div>`;
  }).join('');
}

function credits(root, signal) {
  root.innerHTML = `<div class="x04-reading">
    ${kit.mark()}
    <h1>Attributions</h1>
    <div class="rd x04-statement">${kit.statement}</div>
    <div class="x04-index">
      <aside class="x04-chart">
        <div class="x04-small" aria-hidden="true">${miniature()}</div>
        <div class="x04-caption" aria-live="polite"></div>
      </aside>
      <div class="x04-sources">${kit.kinds.map(kit.sourceList).join('')}</div>
    </div>
    ${kit.foot()}
  </div>`;
  const chart = root.querySelector('.x04-chart'), caption = root.querySelector('.x04-caption');
  const groups = [...chart.querySelectorAll('.x04-island')].map(el => ({ el, icons: [...el.querySelectorAll('img')] }));
  let previous;
  kit.pointAtSources(root, signal, row => {
    if (row === previous) return;
    previous = row;
    chart.classList.toggle('x04-tracing', !!row);
    for (const { el, icons } of groups) {
      let reached = false;
      for (const icon of icons) {
        const lit = !!row?.ids.has(icon.dataset.for);
        icon.classList.toggle('x04-lit', lit);
        reached ||= lit;
      }
      el.classList.toggle('x04-reached', reached);
    }
    caption.textContent = row ? row.used.join(', ') : '';
  });
}

export default {
  key: 'x04', name: 'Signal Atlas', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
