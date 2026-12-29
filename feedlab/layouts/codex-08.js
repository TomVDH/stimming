import * as kit from './kit.js';

const { toys, series, esc } = kit;
const memory = { side: 'toys', toys: 'kaleido', vistas: 'window' };
const wires = '<svg class="x08-lines" aria-hidden="true"></svg>';
const ink = key => series[key].color;
const mid = (a, b) => (a + b) / 2;

function link(id) {
  const name = esc(toys[id].name);
  return `<a class="x08-tip" data-id="${id}" href="${kit.page(id)}" aria-label="${name}" title="${name}" draggable="false"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;
}

// Place a dot at each bend, even on short runs.
function dots(points, pitch) {
  const out = [];
  let [x, y] = points[0];
  for (const [u, v] of points.slice(1)) {
    const n = Math.round(Math.hypot(u - x, v - y) / pitch);
    for (let i = 0; i < n; i++) {
      out.push(`M${Math.round(x + (u - x) * i / n)} ${Math.round(y + (v - y) * i / n)}h.01`);
    }
    x = u;
    y = v;
  }
  out.push(`M${Math.round(x)} ${Math.round(y)}h.01`);
  return out;
}

function circuit(svg, size) {
  const box = svg.getBoundingClientRect();
  const paths = [];
  const center = el => {
    const r = el.getBoundingClientRect();
    return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
  };
  function line(color, points, width = size, opacity = 1) {
    paths.push(`<path stroke="${color}" opacity="${opacity}" stroke-width="${width}" d="${dots(points, size * 2.25).join('')}"/>`);
  }
  function joint(color, x, y) {
    paths.push(`<circle fill="${color}" cx="${x}" cy="${y}" r="${size * 1.19}"/>`);
  }
  function paint() { svg.innerHTML = paths.join(''); }
  return { line, joint, paint, center, box };
}

// Each bank splits into smaller forks before the final run.
function fan(c, origin, nodes, selected, color, groupSize) {
  const [x, y] = origin;
  const span = Math.min(...nodes.map(n => n.x)) - x;
  const stem = x + span * 0.28, fork = x + span * 0.64;
  const groups = [];
  for (let i = 0; i < nodes.length; i += groupSize) {
    const items = nodes.slice(i, i + groupSize);
    groups.push({ items, at: mid(items[0].y, items.at(-1).y) });
  }
  const main = nodes.length === 1 ? mid(x, nodes[0].x) : stem;
  const levels = [y, ...groups.map(g => g.at)];
  c.line(color, [[x, y], [main, y]]);
  c.line(color, [[main, Math.min(...levels)], [main, Math.max(...levels)]], undefined, 0.72);
  let route;
  for (const { at, items } of groups) {
    const branch = items.length > 1 ? fork : main;
    const dye = items[0].color;
    if (groups.length > 1) c.joint(dye, main, at);
    if (items.length > 1) {
      c.line(dye, [[main, at], [fork, at]], undefined, 0.85);
      c.line(dye, [[fork, items[0].y], [fork, items.at(-1).y]], undefined, 0.8);
      c.joint(dye, fork, at);
    }
    for (const item of items) {
      c.line(item.color, [[branch, item.y], [item.x, item.y]]);
      if (item.el === selected) {
        route = [origin, [main, y], [main, at], [branch, at], [branch, item.y], [item.x, item.y]];
      }
    }
  }
  return route;
}

function desktop(c, side, forks, active, tips, tip, caption, color) {
  const [sx, sy] = c.center(side);
  const row = (el, dye, radius) => {
    const [x, y] = c.center(el);
    return { x: x - radius, y, el, color: dye };
  };
  const start = [sx + side.offsetWidth / 2, sy];
  const first = fan(c, start, forks.map(el => row(el, ink(el.dataset.roll), 20)), active, 'var(--fg)', 3);
  const [hx, hy] = c.center(active);
  const radius = tip.offsetWidth / 2;
  const second = fan(c, [hx + 21, hy], tips.map(el => row(el, color, radius)), tip, color, 2);
  const [tx, ty] = c.center(tip), [nx, ny] = c.center(caption);
  const end = nx - caption.offsetWidth / 2;
  const elbow = mid(end, Math.max(...tips.map(el => c.center(el)[0])) + radius);
  const last = [[tx + radius, ty], [elbow, ty], [elbow, ny], [end, ny]];
  c.line(color, last);
  c.joint(color, elbow, ty);
  c.joint(color, end, ny);
  return [first, second, last];
}

// The phone turns the same circuit down through the picture.
function vertical(c, side, forks, active, tips, tip, photo, parent, color) {
  const [sx, sy] = c.center(side);
  const rail = sy + side.offsetHeight / 2 + 3;
  const xs = forks.map(el => c.center(el)[0]);
  c.line('var(--fg)', [[Math.min(sx, ...xs), rail], [Math.max(sx, ...xs), rail]], 3, 0.7);
  for (const el of forks) {
    const [x, y] = c.center(el);
    c.line(ink(el.dataset.roll), [[x, rail], [x, y - 16]], 3);
  }
  const [hx, hy] = c.center(active), [px, py] = c.center(photo);
  const top = py - photo.offsetHeight / 2;
  const first = [[sx, rail], [hx, rail], [hx, hy - 16]];
  const second = [[hx, hy + 16], [hx, top - 9], [px, top - 9], [px, top]];
  c.line(color, second);
  c.joint(color, px, top - 9);
  const [ax, ay] = c.center(parent);
  const bottom = ay + parent.offsetHeight / 2 - 4;
  const rows = new Map();
  for (const el of tips) {
    const [x, y] = c.center(el);
    const level = y - el.offsetHeight / 2 - 6;
    if (!rows.has(level)) rows.set(level, []);
    rows.get(level).push(x);
  }
  const trunk = Math.min(...tips.map(el => c.center(el)[0])) - tip.offsetWidth / 2 - 7;
  const head = [ax, bottom], split = [ax, Math.min(...rows.keys())];
  c.line(color, [head, split]);
  if (rows.size > 1) c.line(color, [split, [trunk, split[1]], [trunk, Math.max(...rows.keys())]]);
  for (const [y, points] of rows) {
    const left = rows.size > 1 ? trunk : Math.min(ax, ...points);
    c.line(color, [[left, y], [Math.max(ax, ...points), y]], 3);
    for (const x of points) {
      c.line(color, [[x, y], [x, y + 9]], 3);
      c.joint(color, x, y);
    }
  }
  const [x, y] = c.center(tip);
  const level = y - tip.offsetHeight / 2 - 6;
  const last = [head, split];
  if (level !== split[1]) last.push([trunk, split[1]], [trunk, level]);
  last.push([x, level], [x, level + 10]);
  return [first, second, last];
}

function menu(root, signal) {
  const phone = kit.phone();
  root.innerHTML = `<div class="x08-stage">${wires}${kit.mark()}
    <nav class="bar x08-sides">${kit.w('data-side="toys"', false, 'Toys')}${kit.w('data-side="vistas"', false, 'Vistas')}</nav>
    <nav class="bar x08-forks" aria-label="Series"></nav>
    <a class="x08-photo is-held" data-movie data-no-deal draggable="false"><img alt="" draggable="false"></a>
    <div class="bar x08-up"><button class="w" type="button"></button></div>
    <nav class="x08-tips"></nav></div>`;
  const [stage] = root.children;
  const [svg, , sides, bank, photo, up, leaves] = stage.children;
  const picture = photo.querySelector('img');
  const parent = up.firstElementChild;
  let forks, tips, roll, chosen;
  const controls = [...sides.children];
  const side = () => controls.find(el => el.dataset.side === memory.side);
  const active = () => forks.find(el => el.dataset.roll === roll);
  const color = () => ink(roll);
  const press = (group, el) => group.forEach(b => b.setAttribute('aria-pressed', b === el));

  function illuminate(caption) {
    const size = phone ? 3.4 : Math.max(3.6, Math.min(6, stage.clientWidth / 295));
    const c = circuit(svg, size);
    const parts = phone
      ? vertical(c, side(), forks, active(), tips, chosen, photo, parent, color())
      : desktop(c, side(), forks, active(), tips, chosen, caption, color());
    c.paint();
    const track = parts.flatMap(points => dots(points, size * 2.25));
    const path = document.createElementNS(svg.namespaceURI, 'path');
    // Remove the old dots under the illuminated route.
    const clear = path.cloneNode();
    clear.setAttribute('stroke', 'var(--bg)');
    clear.setAttribute('stroke-width', size * 1.28);
    clear.setAttribute('d', parts.map(points => 'M' + points.join('L')).join(''));
    const base = path.cloneNode();
    base.setAttribute('stroke', color());
    base.setAttribute('stroke-width', size);
    base.setAttribute('d', track.join(''));
    path.setAttribute('stroke', 'var(--fg)');
    path.setAttribute('stroke-width', size * 1.35);
    svg.append(clear, base, path);
    kit.play(334, k => {
      if (!path.isConnected) return;
      const frame = Math.round(k * 10);
      const end = Math.ceil(track.length * Math.min(1, frame / 7));
      path.setAttribute('d', track.slice(0, end).join(''));
      chosen.classList.toggle('x08-flash', frame >= 7 && frame < 10);
    }, signal);
  }

  function select(el) {
    if (el === chosen) return;
    chosen?.classList.remove('x08-flash');
    chosen?.removeAttribute('aria-current');
    chosen = el;
    chosen.setAttribute('aria-current', 'true');
    const id = el.dataset.id;
    memory[memory.side] = id;
    photo.dataset.id = id;
    photo.href = kit.page(id);
    picture.src = kit.stillOf(id);
    const caption = document.createElement('h1');
    caption.className = 'ly-title';
    caption.textContent = toys[id].name;
    photo.querySelector('h1')?.remove();
    photo.append(caption);
    kit.fitLine(caption, photo.clientWidth * (phone ? 0.98 : 1.04), phone ? 52 : Math.min(124, photo.clientWidth * 0.16));
    illuminate(caption);
  }

  function open(key, id) {
    if (roll === key) return;
    roll = key;
    stage.style.setProperty('--ink', color());
    press(forks, active());
    parent.textContent = `↑ ${series[key].name}`;
    leaves.setAttribute('aria-label', series[key].name);
    const ids = kit.rollIds(memory.side, roll);
    leaves.innerHTML = ids.map(link).join('');
    tips = [...leaves.children];
    if (phone) {
      const rows = Math.ceil(ids.length / 5);
      const cols = Math.ceil(ids.length / rows);
      leaves.style.setProperty('--cols', cols);
      leaves.style.setProperty('--rows', rows);
    } else {
      const step = Math.min(stage.clientHeight * 0.18, (stage.clientHeight - 104) / Math.max(1, ids.length - 1));
      const stagger = step < 100;
      const limit = stage.clientWidth - photo.clientWidth;
      const size = Math.min(84, limit * 0.118, step * (stagger ? 1.68 : 0.83));
      leaves.style.setProperty('--tip', `${Math.floor(size)}px`);
      tips.forEach((el, i) => {
        el.style.left = `${stagger ? (i % 2 ? 80 : 66) : 76}%`;
        el.style.top = `calc(50% + ${step * (i - (ids.length - 1) / 2)}px)`;
      });
    }
    select(tips.find(el => el.dataset.id === id) ?? tips[0]);
  }

  function change(next) {
    if (forks && memory.side === next) return;
    memory.side = next;
    press(controls, side());
    const keys = kit.seriesOf(next);
    bank.innerHTML = keys.map(key => {
      const name = esc(series[key].name);
      return kit.w(`data-roll="${key}" title="${name}" aria-label="${name}"`, false, kit.hex(key));
    }).join('');
    forks = [...bank.children];
    if (phone) bank.style.setProperty('--cols', Math.min(6, keys.length));
    const id = memory[next];
    open(keys.includes(kit.homeOf(id)) ? kit.homeOf(id) : keys[0], id);
  }
  change(memory.side);

  function inspect(el) {
    const b = el?.closest('[data-roll], .x08-tip');
    if (b?.dataset.roll) open(b.dataset.roll);
    else if (b?.dataset.id) select(b);
  }
  stage.addEventListener('focusin', e => {
    if (e.target.matches(':focus-visible')) inspect(e.target);
  }, { signal });

  let drag, moved = false;
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    moved = false;
    const hit = e.target.closest('[data-roll], .x08-tip, .x08-tips, .x08-forks');
    if (!hit) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    hit.setPointerCapture(e.pointerId);
  }, { signal });
  stage.addEventListener('pointermove', e => {
    if (!drag) {
      if (e.pointerType !== 'touch') inspect(e.target);
      return;
    }
    if (drag.id !== e.pointerId) return;
    if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    moved = true;
    inspect(document.elementFromPoint(e.clientX, e.clientY));
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(type, e => { if (e.pointerId === drag?.id) drag = null; }, { signal });
  }
  stage.addEventListener('click', e => {
    if (moved && e.detail) { e.preventDefault(); return; }
    const b = e.target.closest('button');
    if (b?.dataset.side) change(b.dataset.side);
    else if (b === parent) {
      active().focus({ preventScroll: true });
      stage.scrollIntoView({ block: 'start' });
      const fork = active();
      kit.play(100, t => fork.classList.toggle('x08-return', t < 1), signal);
    } else inspect(e.target);
  }, { signal });

  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !e.key.startsWith('Arrow')) return;
    if (e.target !== document.body && !stage.contains(e.target)) return;
    e.preventDefault();
    const levels = [controls, forks, tips, [photo]];
    const current = [side(), active(), chosen, photo];
    let level = levels.findIndex(group => group.includes(e.target));
    if (level < 0) level = e.target === parent ? 1 : 2;
    let target;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const next = level + (e.key === 'ArrowLeft' ? -1 : 1);
      target = current[next] ?? current[level];
    } else {
      if (level === 3) level = 2;
      const group = levels[level];
      const i = group.indexOf(group.includes(e.target) ? e.target : current[level]);
      target = group[(i + (e.key === 'ArrowDown' ? 1 : -1) + group.length) % group.length];
      if (!level) change(target.dataset.side);
    }
    inspect(target);
    target.focus();
  }, { signal });
}

function annex(root, id) {
  const parts = kit.annexParts(id);
  const title = esc(toys[id].name);
  const body = parts.length
    ? `<div class="x08-wide is-held" data-id="${id}" data-movie><img src="${kit.stillOf(id)}" alt="${title}"></div>${parts.map(kit.partHtml).join('')}`
    : `<p class="ly-one">${esc(kit.NO_WORDS)}</p>`;
  root.innerHTML = `<main class="x08-read">
    ${kit.back(id)}
    <article class="x08-route">
      <div class="x08-name"><h1 class="ly-title">${title}</h1><div class="ly-sub">${kit.nameParts(id)}</div></div>
      ${body}
    </article>
    ${kit.foot()}
  </main>`;
  const also = root.querySelector('.ly-also');
  if (also) {
    for (const card of also.children) {
      const a = card.querySelector('a');
      a.querySelector('.obj').dataset.id = card.dataset.id;
      card.removeAttribute('data-id');
      a.append(card.querySelector('.sm-card-name'));
      card.replaceChildren(a);
    }
  }
}

function credits(root, signal) {
  const lists = kit.kinds.map(kit.sourceList).join('');
  root.innerHTML = `<main class="x08-book">
    <header>${kit.mark()}<h1>Attributions</h1></header>
    <div class="rd x08-statement">${kit.statement}</div>
    <div class="x08-index">
      <div class="x08-sources">${lists}</div>
      <div class="x08-rail">
        ${wires}
        <aside class="x08-output"><h2></h2><div class="x08-boughs"></div></aside>
      </div>
    </div>
    ${kit.foot()}
  </main>`;
  const sources = root.querySelector('.x08-sources');
  const rail = root.querySelector('.x08-rail');
  const [svg, output] = rail.children;
  const [label, links] = output.children;
  const phone = kit.phone();
  let current;
  for (const [i, section] of [...sources.children].entries()) {
    const first = kit.kinds[i].rows.flatMap(r => [...r.ids])[0];
    if (first) section.style.setProperty('--ink', ink(kit.homeOf(first)));
  }

  // Keep the route inside the column gutter as the page scrolls.
  function connect() {
    if (!current) return;
    const c = circuit(svg, 3.4);
    const r = current.getBoundingClientRect();
    const x = r.left - c.box.left - 12;
    const y = Math.min(r.top - c.box.top + 14, innerHeight - c.box.top - 52);
    const end = output.getBoundingClientRect().left - c.box.left;
    const lane = phone ? c.box.height - 15 : 21;
    const start = Math.max(lane, y);
    const path = [[x, start], [x, lane], [end, lane]];
    if (y >= c.box.height) path.unshift([x + 12, start]);
    if (phone) path.push([end, 24], [end + 12, 24]);
    c.line('var(--ink)', path);
    c.joint('var(--ink)', x, lane);
    c.joint('var(--ink)', end, lane);
    c.paint();
  }

  function show(row, el) {
    if (current === el) return;
    current = el;
    svg.replaceChildren();
    label.textContent = row?.what ?? '';
    links.replaceChildren();
    if (!row) return;
    rail.style.setProperty('--ink', getComputedStyle(el).getPropertyValue('--ink'));
    const ids = [...row.ids];
    if (ids.length) {
      links.innerHTML = ids.map(link).join('');
      links.style.setProperty('--unit', ids.length <= 4 ? '44%' : ids.length <= 12 ? '30%' : '52px');
    } else {
      links.textContent = row.used.join(', ');
    }
    output.scrollTop = 0;
    connect();
  }
  const first = sources.querySelector('.ly-src');
  if (first) show(kit.sourceAt(first.dataset.src), first);
  kit.pointAtSources(sources, signal, show);
  root.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowRight' && e.target.matches('.ly-src')) {
      show(kit.sourceAt(e.target.dataset.src), e.target);
      links.querySelector('a')?.focus();
    } else if (e.key === 'ArrowLeft' && links.contains(e.target)) {
      current?.focus();
    }
  }, { signal });
  window.addEventListener('scroll', connect, { signal, passive: true });
  document.fonts.ready.then(() => { if (!signal.aborted) connect(); });
}

export default {
  key: 'x08', name: 'Branch Lines', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
    if (page === 'menu') return;
    for (const type of ['focusin', 'focusout']) {
      root.addEventListener(type, e => {
        const icon = e.target.closest('.x08-tip') ?? e.target.querySelector('.obj');
        icon?.classList.toggle('is-held', type === 'focusin');
      }, { signal });
    }
  },
};
