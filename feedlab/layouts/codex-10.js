import * as kit from './kit.js';

const { esc, toys } = kit;
const state = { side: 'toys', roll: 'all', toys: 'kaleido', vistas: 'window' };
const colours = new Map();
const wrap = (i, n) => (i + n) % n;

function pixels(img, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

// Bright details must outweigh the near-black ground.
function dominant(img) {
  const data = pixels(img, 36, 36);
  const bins = Array(36).fill(0);
  let light = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const high = Math.max(r, g, b), range = high - Math.min(r, g, b);
    light += high;
    if (range <= 18) continue;
    const sector = high === r ? (g - b) / range
      : high === g ? 2 + (b - r) / range : 4 + (r - g) / range;
    const bin = wrap(sector * 6, 36), base = Math.floor(bin);
    const weight = (range - 18) ** 2;
    bins[base] += weight * (1 - (bin - base));
    bins[(base + 1) % 36] += weight * (bin - base);
  }
  const energy = bins.reduce((a, b) => a + b, 0);
  const area = data.length / 4;
  if (energy / area < 6 ** 2) return { group: 12, order: 360 + light / area / 10, ink: 'var(--line)' };
  const scores = bins.map((v, i) => 2 * v + bins[wrap(i - 1, 36)] + bins[(i + 1) % 36]);
  const peak = scores.indexOf(Math.max(...scores));
  const drift = (bins[(peak + 1) % 36] - bins[wrap(peak - 1, 36)]) / scores[peak];
  const hue = (peak + drift) * 10, order = wrap(hue + 15, 360);
  return { group: Math.floor(order / 30), order, ink: `hsl(${hue} 83% 11%)` };
}

async function spectrum(ids, signal) {
  await Promise.all(ids.map(async (id) => {
    if (colours.has(id)) return;
    try {
      const img = await kit.picOf(kit.stillOf(id));
      if (!signal.aborted && !colours.has(id)) colours.set(id, dominant(img));
    } catch {
      // Some local copies disallow canvas reads.
      if (!signal.aborted) colours.set(id, { group: 12, order: 390, ink: 'var(--line)' });
    }
  }));
  if (signal.aborted) return [];
  return ids.slice().sort((a, b) => colours.get(a).order - colours.get(b).order);
}

// Cut near hue boundaries, reserving one picture for each remaining tower.
function towers(ids, limits, floor) {
  const weights = limits.map((limit, i) => limit * [0.72, 1.32, 0.92, 1.12, 0.56][i % 5]);
  let start = 0;
  return limits.map((limit, i) => {
    const left = ids.length - start;
    const min = Math.max(floor, left - limits.slice(i + 1).reduce((a, b) => a + b, 0));
    const max = Math.min(limit, left - floor * (limits.length - i - 1));
    const aim = left * weights[i] / weights.slice(i).reduce((a, b) => a + b, 0);
    let height = min, best = -Infinity;
    for (let h = min; h <= max; h++) {
      const a = colours.get(ids[start + h - 1]), b = colours.get(ids[start + h]);
      const gap = b ? Math.min(2, (b.order - a.order) / 12) : 0;
      const score = gap - Math.abs(h - aim);
      if (score > best) { best = score; height = h; }
    }
    start += height;
    return ids.slice(start - height, start);
  });
}

function picture(id) {
  const name = esc(toys[id].name);
  return `<a class="x10-tile" href="${kit.page(id)}" data-id="${id}" style="--tone:${colours.get(id).ink}" aria-label="${name}" title="${name}">
    <img src="${kit.stillOf(id)}" alt="" draggable="false"></a>`;
}

function city(el, ids, pitch, limits, floor = 1) {
  el.style.setProperty('--pitch', `${pitch}px`);
  el.innerHTML = towers(ids, limits, floor).map((stack) =>
    `<div class="x10-tower">${stack.map(picture).join('')}</div>`).join('');
}

function layout(stage, street, ids) {
  const w = stage.clientWidth, h = stage.clientHeight;
  const small = getComputedStyle(stage).getPropertyValue('--stacked').trim() === '1';
  const cap = Math.ceil(ids.length * 0.72);
  if (small) {
    const n = Math.max(1, Math.min(cap, Math.floor((w - 16) / 48), 7));
    const pitch = Math.min(50, Math.floor((w - 28) / n));
    const rows = Math.ceil(ids.length / n) + 1;
    city(street, ids, pitch, Array(n).fill(rows), Math.max(1, rows - 3));
    return;
  }

  const hero = stage.querySelector('.x10-hero');
  const roof = Math.max(...[...stage.querySelectorAll('header, nav')].map(el => el.offsetTop + el.offsetHeight));
  const first = Math.min(cap, 2 * Math.round(w / Math.min(192, h * 0.16)));
  // A short window needs more columns to clear the name.
  for (let n = first; n <= ids.length; n++) {
    const pitch = Math.min(96, w / n);
    const limits = Array.from({ length: n }, (_, i) => {
      const inner = (Math.abs(i + 0.5 - n / 2) - 0.5) * pitch;
      const ceiling = inner < hero.offsetWidth / 2 + 8 ? hero.offsetTop + hero.offsetHeight : roof;
      return Math.max(1, Math.floor((h - ceiling - 14) / pitch));
    });
    if (limits.reduce((a, b) => a + b, 0) >= ids.length) {
      city(street, ids, pitch, limits);
      return;
    }
  }
}

function menu(root, signal) {
  root.innerHTML = `<main class="x10-stage">
    <header>${kit.mark()}<div class="bar x10-sides">
      ${kit.w('data-side="toys"', state.side === 'toys', 'Toys')}
      ${kit.w('data-side="vistas"', state.side === 'vistas', 'Vistas')}
    </div></header>
    <nav class="bar ly-strip x10-series" aria-label="Series"></nav>
    <a class="x10-hero is-held" data-movie data-no-deal><img alt="" draggable="false"><h1></h1></a>
    <div class="x10-street" data-no-deal><div class="x10-city"></div></div>
  </main>`;
  const stage = root.firstElementChild;
  const [, series, hero, street] = stage.children;
  const image = hero.querySelector('img');
  const blocks = street.firstElementChild;
  let groups = [], active, generation = 0;

  function markCurrent() {
    blocks.querySelector('[aria-current]')?.removeAttribute('aria-current');
    blocks.querySelector(`[data-id="${active}"]`)?.setAttribute('aria-current', 'true');
  }

  function show(id) {
    if (active === id) return;
    active = state[state.side] = id;
    markCurrent();
    hero.dataset.id = id;
    hero.href = kit.page(id);
    image.src = kit.stillOf(id);
    const name = document.createElement('h1');
    name.className = 'ly-title';
    name.textContent = toys[id].name;
    hero.querySelector('h1').replaceWith(name);
    const height = hero.clientHeight - image.clientHeight;
    kit.fitLine(name, hero.clientWidth - 2, Math.floor(height / 1.14));
  }

  function controls() {
    series.innerHTML = ['all', ...kit.seriesOf(state.side)].map(key => {
      const label = esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" aria-label="${label}" title="${label}"`,
        key === state.roll, key === 'all' ? 'All' : kit.hex(key));
    }).join('');
  }

  async function deal() {
    const turn = ++generation;
    const list = kit.rollIds(state.side, state.roll);
    show(list.includes(state[state.side]) ? state[state.side] : list[0]);
    groups = [];
    blocks.replaceChildren();
    const ids = await spectrum(list, signal);
    if (signal.aborted || turn !== generation) return;
    layout(stage, blocks, ids);
    markCurrent();
    street.scrollTop = 0;
    for (const id of ids) {
      if (!groups.length || colours.get(groups.at(-1)[0]).group !== colours.get(id).group) groups.push([]);
      groups.at(-1).push(id);
    }
    street.style.clipPath = 'inset(100% 0 0)';
    kit.play(8 * 33.4, k => {
      if (turn === generation) street.style.clipPath = k === 1 ? '' : `inset(${100 * (1 - k)}% 0 0)`;
    }, signal);
  }

  controls();
  deal();
  root.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.side) {
      if (state.side === button.dataset.side) return;
      state.side = button.dataset.side;
      state.roll = 'all';
      controls();
      root.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b === button));
    } else {
      state.roll = button.dataset.roll === state.roll ? 'all' : button.dataset.roll;
      series.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.roll === state.roll));
    }
    deal();
  }, { signal });

  const preview = el => {
    const tile = el?.closest('.x10-tile');
    if (tile && blocks.contains(tile)) show(tile.dataset.id);
  };
  blocks.addEventListener('focusin', e => preview(e.target), { signal });
  let press, dragged = false;
  blocks.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    dragged = false;
    press = e;
    preview(e.target);
  }, { signal });
  blocks.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    if (!press) {
      if (e.pointerType !== 'touch') preview(e.target);
      return;
    }
    if (Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) > 8) dragged = true;
    if (dragged) preview(document.elementFromPoint(e.clientX, e.clientY));
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(type, e => { if (press?.pointerId === e.pointerId) press = null; }, { signal });
  }
  blocks.addEventListener('click', e => { if (dragged && e.detail) e.preventDefault(); }, { signal });

  window.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || (e.target !== document.body && !root.contains(e.target))) return;
    if (e.key === 'Enter' && e.target === document.body) { hero.click(); return; }
    if (!groups.length || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const i = groups.findIndex(group => group.includes(active));
    const row = groups[i], j = row.indexOf(active);
    const across = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    const by = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const id = across ? groups[wrap(i + by, groups.length)][0] : row[wrap(j + by, row.length)];
    blocks.querySelector(`[data-id="${id}"]`).focus();
    show(id);
  }, { signal });
}

// The strongest colour change in each strip sets its lower edge.
async function cut(img, signal) {
  const n = kit.phone() ? 9 : 21;
  try {
    const photo = await kit.picOf(img.src);
    if (signal.aborted) return;
    const data = pixels(photo, n, 16);
    const points = ['0 0'];
    for (let x = 0; x < n; x++) {
      let peak = -1, edge = 0;
      for (let y = 10; y < 16; y++) {
        const p = (n * y + x) * 4;
        let delta = 0;
        for (let c = p; c < p + 3; c++) delta += Math.abs(data[c] - data[c - 4 * n]);
        if (delta > peak) { peak = delta; edge = y; }
      }
      const y = 100 - (15 - edge) * 5;
      points.push(`${100 * x / n}% ${y}%`, `${100 * (x + 1) / n}% ${y}%`);
    }
    img.style.clipPath = `polygon(${points.join(',')},100% 0)`;
  } catch {
    // Keep the rectangular photograph if pixel access fails.
  }
}

async function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  const opening = `<h1 class="ly-title">${esc(toys[toy].name)}</h1>
    <div class="ly-sub">${kit.nameParts(toy)}</div>`;
  root.innerHTML = `<main class="x10-read">
    ${kit.back(toy)}${opening}
    ${parts.length ? `<div class="x10-wide is-held" data-id="${toy}" data-movie><img alt="" src="${kit.stillOf(toy)}"></div>
      ${parts.map(part => kit.partHtml(part.key === 'Also try'
        ? { ...part, html: '<div class="x10-near"></div>' } : part)).join('')}`
      : `<p class="ly-one">${esc(kit.NO_WORDS)}</p>`}
    ${kit.foot()}
  </main>`;
  if (!parts.length) return;
  cut(root.querySelector('.x10-wide img'), signal);
  const ids = await spectrum(kit.near(toy), signal);
  if (signal.aborted) return;
  const nearby = root.querySelector('.x10-near');
  nearby.innerHTML = ids.map(id =>
    `<a href="${kit.page(id)}" data-id="${id}"><img src="${kit.stillOf(id)}" alt=""><span>${esc(toys[id].name)}</span></a>`).join('');
  for (const link of nearby.children) {
    for (const type of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
      link.addEventListener(type, () => {
        const active = type === 'pointerenter' || type === 'focus' || link.matches(':hover, :focus-visible');
        link.classList.toggle('is-held', active);
        link.toggleAttribute('data-movie', active);
      }, { signal });
    }
  }
}

// One Tab stop keeps the bibliography within reach.
function browse(blocks, signal) {
  const tiles = [...blocks.querySelectorAll('.x10-tile')];
  let index = 0;
  for (const tile of tiles.slice(1)) tile.tabIndex = -1;
  blocks.addEventListener('focusin', e => {
    const next = tiles.indexOf(e.target);
    if (next < 0) return;
    tiles[index].tabIndex = -1;
    index = next;
    tiles[index].tabIndex = 0;
  }, { signal });
  blocks.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    tiles[wrap(index + by, tiles.length)].focus();
  }, { signal });
}

async function credits(root, signal) {
  root.innerHTML = `<main class="x10-credits">
    <header>${kit.mark()}<h1 class="ly-title">Attributions</h1></header>
    <div class="rd x10-statement">${kit.statement}</div>
    <div class="x10-key"><div class="x10-city" role="group" aria-label="Toys and Vistas"></div><div class="x10-used"></div></div>
    <div class="x10-list">${kit.kinds.map(kit.sourceList).join('')}</div>
    ${kit.foot()}
  </main>`;
  const key = root.querySelector('.x10-key'), blocks = key.firstElementChild;
  const count = Math.max(1, Math.floor(blocks.clientWidth / (kit.phone() ? 24 : 42)));
  const n = Math.min(count, kit.shelf.length);
  const limit = Math.ceil(kit.shelf.length / n) + 1;
  const pitch = blocks.clientWidth / n;
  blocks.style.height = `${Math.ceil(pitch * limit)}px`;
  root.style.setProperty('--key', `${key.offsetHeight}px`);
  let current = null, held = null;
  function light() {
    for (const tile of blocks.querySelectorAll('.x10-tile')) {
      tile.toggleAttribute('data-dim', !!current && !current.ids.has(tile.dataset.id));
    }
  }
  for (const button of root.querySelectorAll('.ly-src')) {
    button.setAttribute('aria-description', kit.sourceAt(button.dataset.src).used.join(', '));
    button.setAttribute('aria-pressed', 'false');
  }
  const caption = key.querySelector('.x10-used');
  let shown;
  kit.pointAtSources(root, signal, (row, button) => {
    if (row !== current) {
      current = row;
      light();
    }
    if (held && !held.classList.contains('is-held')) {
      held.setAttribute('aria-pressed', 'false');
      held = null;
    }
    if (button?.classList.contains('is-held')) {
      held = button;
      held.setAttribute('aria-pressed', 'true');
    }
    if (!shown) caption.textContent = row ? row.used.join(', ') : '';
  });
  const identify = e => {
    const tile = e.target.closest('.x10-tile');
    if (tile === shown) return;
    shown?.classList.remove('is-held');
    shown = tile;
    if (!shown) {
      caption.textContent = current ? current.used.join(', ') : '';
      return;
    }
    shown.classList.add('is-held');
    caption.innerHTML = `<span class="ly-title">${esc(toys[shown.dataset.id].name)}</span>`;
  };
  for (const type of ['pointerover', 'focusin']) {
    root.addEventListener(type, identify, { signal });
  }
  const ids = await spectrum(kit.shelf, signal);
  if (signal.aborted) return;
  city(blocks, ids, pitch, Array(n).fill(limit));
  browse(blocks, signal);
  light();
}

export default {
  key: 'x10', name: 'Colour City', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
