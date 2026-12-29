import * as kit from './kit.js';

const { toys, esc } = kit;
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
const initial = (s) => fold(s).match(/[\p{L}\p{N}]/u)?.[0] ?? s[0];
const letterOf = (id) => initial(toys[id].name);
const capital = '<canvas class="x05-cap" aria-hidden="true"></canvas>';
const impressions = new WeakMap();

// Fit the ink bounds, since the slab has narrow capitals.
function print(canvas, letter, src, signal) {
  const impression = {};
  impressions.set(canvas, impression);
  const ctx = canvas.getContext('2d');
  const scale = Math.min(devicePixelRatio, 2);
  const width = canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
  const height = canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
  ctx.font = `700 500px ${getComputedStyle(canvas).getPropertyValue('--slab')}`;
  const m = ctx.measureText(letter);
  ctx.save();
  ctx.scale(width / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
    height / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
  ctx.fillStyle = getComputedStyle(canvas).color;
  ctx.fillText(letter, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  ctx.restore();
  if (!src) return;
  // The bare letter is the mask for the moving picture.
  const bare = Object.assign(document.createElement('canvas'), { width, height });
  bare.getContext('2d').drawImage(canvas, 0, 0);
  impression.film = (frame) => {
    if (!impression.done || impressions.get(canvas) !== impression) return;
    const z = 1.65 * Math.max(width / frame.width, height / frame.height);
    ctx.globalCompositeOperation = 'copy'; ctx.globalAlpha = 1; ctx.drawImage(bare, 0, 0);
    ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.85;
    ctx.drawImage(frame, (width - frame.width * z) / 2, (height - frame.height * z) / 2, frame.width * z, frame.height * z);
  };

  // A quick pass over the alphabet can outrun image decoding.
  kit.picOf(src).then((image) => {
    if (signal.aborted || impressions.get(canvas) !== impression) return;
    const zoom = 1.65 * Math.max(width / image.width, height / image.height);
    const w = image.width * zoom, h = image.height * zoom;
    ctx.globalCompositeOperation = 'source-atop';
    // Keep enough white in the letter for dark photographs.
    ctx.globalAlpha = 0.85;
    let top = 0;
    kit.play(167, (k) => {
      if (impressions.get(canvas) !== impression) return;
      const bottom = Math.round(k * height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, top, width, bottom - top);
      ctx.clip();
      ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      ctx.restore();
      top = bottom;
      impression.done = k === 1;
    }, signal);
  }, () => {
    // The solid letter remains if the image fails.
  });
}

function menu(root, signal) {
  const phone = kit.phone();
  const last = { toys: 'kaleido', vistas: 'window' };
  let side = 'toys', roll = 'all', ids, matches, letter, prefix = '', typedAt = 0;
  root.innerHTML = `
    <main class="x05-menu">
      <header class="x05-head">
        ${kit.mark()}
        <div class="bar x05-side">
          ${kit.w('data-side="toys"', true, 'Toys')}<span class="sl">/</span>
          ${kit.w('data-side="vistas"', false, 'Vistas')}
        </div>
        <nav class="bar x05-series" aria-label="Series"></nav>
      </header>
      <div class="x05-stage">
        <a class="x05-open"><img alt="" draggable="false">${capital}</a>
      </div>
      <div class="x05-index">
        <div class="x05-caption bar">
          ${kit.w('data-back aria-label="All initials"', false, 'A–Z')}
          <a class="x05-current"></a>
        </div>
        <div class="x05-matches"></div>
        <nav class="x05-letters bar" aria-label="Initials"></nav>
      </div>
    </main>`;
  const find = (selector) => root.querySelector(selector);
  kit.alsoFilm((frame) => impressions.get(find('canvas.x05-cap'))?.film?.(frame), signal);
  const series = find('.x05-series'), letters = find('.x05-letters');
  const names = find('.x05-matches'), caption = find('.x05-caption');
  const open = find('.x05-open'), picture = open.querySelector('img');
  const index = find('.x05-index');
  const current = find('.x05-current');

  function select(id) {
    last[side] = id;
    const src = kit.stillOf(id), name = toys[id].name;
    open.href = kit.page(id);
    open.setAttribute('aria-label', name);
    picture.src = src;
    for (const link of names.children) {
      if (link.dataset.toy === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (phone) {
      current.href = kit.page(id);
      current.textContent = name;
      caption.style.setProperty('--length', name.length + 1);
    }
    print(find('.x05-cap'), letter, src, signal);
  }

  function group(id, query = '', expanded = false) {
    prefix = query;
    letter = letterOf(id);
    matches = ids.filter((key) => letterOf(key) === letter && fold(toys[key].name).startsWith(query));
    for (const b of letters.children) b.setAttribute('aria-pressed', b.dataset.letter === letter);
    index.classList.toggle('x05-expanded', phone && expanded);
    const cost = matches.reduce((sum, key) => sum + toys[key].name.length + 2, 0);
    names.style.setProperty('--units', cost);
    names.innerHTML = matches.map((key) => {
      const text = toys[key].name;
      return `<a data-toy="${key}" href="${kit.page(key)}"><span><u>${esc(text.slice(0, query.length))}</u>${esc(text.slice(query.length))}</span></a>`;
    }).join('');
    names.scrollTop = 0;
    select(id);
  }

  function deal() {
    ids = kit.rollIds(side, roll);
    const keys = [...new Set(ids.map(letterOf))].sort();
    letters.innerHTML = keys.map((key) => kit.w(`data-letter="${key}"`, false, key)).join('');
    for (const b of series.children) b.setAttribute('aria-pressed', b.dataset.roll === roll);
    group(ids.includes(last[side]) ? last[side] : ids[0]);
  }

  function switchSide(next) {
    side = next;
    roll = 'all';
    for (const b of root.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === side);
    series.innerHTML = ['all', ...kit.seriesOf(side)].map((key) => {
      const label = esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" title="${label}" aria-label="${label}"`, false, key === 'all' ? 'All' : kit.hex(key));
    }).join('');
    deal();
  }
  switchSide(side);

  const focusName = () => {
    const link = names.querySelector('[aria-current]');
    link.focus({ preventScroll: true });
    if (link.offsetTop < names.scrollTop) names.scrollTop = link.offsetTop;
    else if (link.offsetTop + link.offsetHeight > names.scrollTop + names.clientHeight) {
      names.scrollTop = link.offsetTop + link.offsetHeight - names.clientHeight;
    }
  };
  const choose = (key, expanded) => {
    if (phone || key !== letter || prefix) group(ids.find((id) => letterOf(id) === key), '', expanded);
  };
  const back = () => {
    index.classList.remove('x05-expanded');
    letters.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  };
  // A diagonal move to a name can cross other letters.
  let pinned = false;
  letters.addEventListener('pointerleave', () => { pinned = false; }, { signal });
  root.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b) return;
    const data = b.dataset;
    if (data.side) switchSide(data.side);
    if (data.roll) { roll = data.roll; deal(); }
    if (data.letter) {
      pinned = event.detail > 0;
      choose(data.letter, true);
      if (!event.detail) focusName();
    }
    if ('back' in data) back();
  }, { signal });

  function preview(event) {
    const id = event.target.closest('[data-toy]')?.dataset.toy;
    if (id && id !== last[side]) select(id);
  }
  names.addEventListener('focusin', preview, { signal });
  root.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const key = event.target.closest('[data-letter]')?.dataset.letter;
    if (!phone && key && !pinned) choose(key, false);
    else preview(event);
  }, { signal });

  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.target !== document.body && !root.contains(event.target)) return;
    const key = event.key;
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[key];
    if (step) {
      event.preventDefault();
      if (phone) index.classList.add('x05-expanded');
      const i = matches.indexOf(last[side]);
      if (matches.length > 1) select(matches[(i + step + matches.length) % matches.length]);
      focusName();
    } else if (key === 'Escape') {
      group(last[side]);
      back();
    } else if (key === 'Enter' && event.target === document.body) {
      open.click();
    } else if (key === 'Backspace' || /^[\p{L}\p{N} '’-]$/u.test(key)) {
      if (key === ' ' && (!prefix || event.timeStamp - typedAt > 1400)) return;
      event.preventDefault();
      let query = key === 'Backspace' ? prefix.slice(0, -1)
        : (event.timeStamp - typedAt < 1400 ? prefix : '') + fold(key);
      typedAt = event.timeStamp;
      const first = () => ids.find((id) => fold(toys[id].name).startsWith(query));
      if (!query) { group(last[side]); back(); return; }
      if (!first()) query = fold(key);
      const id = first();
      if (id) { group(id, query, true); focusName(); }
    }
  }, { signal });
}

function annex(root, id, signal) {
  const parts = kit.annexParts(id), name = toys[id].name;
  root.innerHTML = `
    <main class="x05-annex">
      ${kit.back(id)}
      <header class="x05-entry">
        ${capital}
        <div><h1>${esc(name)}</h1><div class="ly-sub">${kit.nameParts(id)}</div></div>
      </header>
      ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${esc(kit.NO_WORDS)}</p>`}
      ${kit.foot()}
    </main>`;
  print(root.querySelector('canvas'), letterOf(id), parts.length ? kit.wideOf(id) : null, signal);
  root.querySelector('.ly-also')?.addEventListener('click', (event) => {
    if (!event.target.closest('a')) event.target.closest('.sm-card')?.querySelector('a').click();
  }, { signal });
}

function credits(root, signal) {
  const rows = kit.kinds.flatMap((kind, i) => kind.rows.map((row, j) => ({
    row, key: `${i}.${j}`, letter: initial(row.what),
  })));
  rows.sort((a, b) => a.letter.localeCompare(b.letter) || a.row.what.localeCompare(b.row.what));
  const sources = rows.map(({ row, key, letter }, i) => {
    const heading = rows[i - 1]?.letter === letter ? '' : `<h2>${esc(letter)}</h2>`;
    return heading + kit.sourceRow(row, key);
  }).join('');
  root.innerHTML = `
    <main class="x05-credits">
      ${kit.mark()}
      <h1>Attributions</h1>
      <div class="rd x05-statement">${kit.statement}</div>
      <div class="x05-references">
        <aside class="x05-margin">${capital}<div class="x05-used"></div></aside>
        <div class="x05-sources">${sources}</div>
      </div>
      ${kit.foot()}
    </main>`;
  const margin = root.querySelector('.x05-margin'), used = margin.lastElementChild;
  let previous;
  function light(row) {
    if (row === previous) return;
    previous = row;
    const ids = row ? [...row.ids].sort((a, b) => toys[a].name.localeCompare(toys[b].name)) : [];
    const links = ids.map((id, i) => {
      const key = letterOf(id);
      const head = i && letterOf(ids[i - 1]) === key ? '' : `<b aria-hidden="true">${esc(key)}</b>`;
      return `${head}<a href="${kit.page(id)}">${esc(toys[id].name)}</a>`;
    }).join('');
    const list = links ? `<div class="x05-users">${links}</div>` : esc(row?.used.join(', '));
    used.innerHTML = row ? `<h3>${esc(row.what)}</h3>${list}` : '';
    used.scrollTop = 0;
    print(margin.firstElementChild, row ? initial(row.what) : 'A', ids.length ? kit.stillOf(ids[0]) : null, signal);
  }
  light(null);
  kit.pointAtSources(root, signal, light);
}

export default {
  key: 'x05', name: 'First Letter', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
