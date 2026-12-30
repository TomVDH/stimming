import * as kit from './kit.js';

const name = (id) => kit.esc(kit.toys[id].name);
const icon = (id, label = '') => `<a class="x12-piece" data-id="${id}" href="${kit.page(id)}"
  aria-label="${name(id)}" title="${name(id)}" draggable="false"><img alt="" draggable="false" src="${kit.iconOf(id)}">${label}</a>`;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const mod = (i, n) => (i % n + n) % n;

// Each square lands on the highest support under its footprint.
function pile(width, height, small, large, limit, slope) {
  const seats = [];
  const edges = new Set([0]);
  for (let i = 0; i < limit; i++) {
    const size = small + Math.round(((0.46 + i * 0.618) % 1) * (large - small));
    // Transparent margins let the drawings stand closer together.
    const span = Math.max(46, Math.round(size * 0.9));
    let best = Infinity, seat;
    for (const x of edges) {
      if (x + size > width) continue;
      let y = 0;
      for (const s of seats) {
        if (s.x < x + span && s.x + s.span > x) y = Math.max(y, s.y + s.span);
      }
      if (y + size > height || y + size + x * slope > height + small * 0.7) continue;
      const score = y + x * slope + Math.sin(x * 0.32 + i * 4) * small * 0.32;
      if (score < best) {
        seat = { x, y, size, span };
        best = score;
      }
    }
    if (!seat) break;
    seats.push(seat);
    edges.add(seat.x + span);
  }
  return seats;
}

// Keep the last frame so a second pull starts there.
const poses = new WeakMap();
function place(el, p) {
  poses.set(el, p);
  el.style.transform = `translate(${Math.round(p.x)}px,${-Math.round(p.y)}px) scale(${p.size / 64})`;
}

function move(el, a, b, t) {
  const mix = (v, w) => v + (w - v) * t;
  place(el, { x: mix(a.x, b.x), y: mix(a.y, b.y), size: mix(a.size, b.size) });
}

function motion(signal) {
  let run;
  return (ms, draw) => {
    run?.abort();
    run = new AbortController();
    kit.play(ms, draw, AbortSignal.any([signal, run.signal]));
  };
}

const state = { side: 'toys', roll: 'all', toys: 'galaxy', vistas: 'window' };

function menu(root, signal) {
  root.innerHTML = `<div class="x12-stage">
    <header class="x12-top">${kit.mark()}
      <div class="bar x12-sides">${kit.w('data-side="toys"', false, 'Toys')}${kit.w('data-side="vistas"', false, 'Vistas')}</div>
      <div class="bar x12-series"></div>
    </header>
    <a class="x12-photo" data-no-deal draggable="false"><img data-movie alt="" draggable="false">
      <div class="x12-name" aria-live="polite" aria-atomic="true"></div>
    </a>
    <div class="x12-loose"></div>
  </div>`;
  const find = (q) => root.querySelector(q);
  // The shared wordmark looks up its letters by this class.
  root.querySelectorAll('.title span').forEach((el) => el.classList.add('l'));
  const stage = find('.x12-stage'), photo = find('.x12-photo'), film = find('[data-movie]');
  const loose = find('.x12-loose'), caption = find('.x12-name'), series = find('.x12-series');
  const narrow = kit.phone(), W = stage.clientWidth, H = stage.clientHeight;
  const rim = narrow ? 7 : 12;
  const width = Math.floor((narrow ? W : W * 0.54) - rim * 2);
  const height = Math.floor((narrow ? Math.min(280, H * 0.43) : H * 0.66) - rim);
  const seats = pile(width, height, narrow ? 48 : 64, narrow ? 64 : 104, kit.shelf.length, height / width);
  const batch = seats.length + 1;
  const play = motion(signal), spread = motion(signal);
  let ids, start, pieces, held, hand, drag, suppress = false;
  const rest = (i) => ({ ...seats[i], x: seats[i].x + rim, y: seats[i].y + rim });

  // Rake the nearest toys apart without moving their resting places.
  let near = -1;
  const offsets = new WeakMap();
  function rake(index) {
    if (near === index || kit.calm()) return;
    near = index;
    const center = seats[index];
    const shifts = [];
    pieces.forEach((el, i) => {
      const p = seats[i], from = offsets.get(el) || [0, 0];
      let x = 0, y = 0;
      if (center && el !== drag?.el) {
        const dx = p.x - center.x + (p.size - center.size) / 2;
        const dy = p.y - center.y + (p.size - center.size) / 2;
        const force = Math.max(0, 1 - Math.hypot(dx, dy) / (center.size * 1.9));
        x = Math.max(-rim, dx * force * 0.24);
        y = i === index ? p.size * 0.08 : Math.max(0, dy * force * 0.25);
      }
      if (x || y || from[0] || from[1]) shifts.push({ el, x, y, from });
    });
    spread(134, (t) => {
      for (const { el, x, y, from } of shifts) {
        const dx = Math.round(from[0] + (x - from[0]) * t);
        const dy = Math.round(from[1] + (y - from[1]) * t);
        el.style.translate = dx || dy ? `${dx}px ${-dy}px` : '';
        offsets.set(el, [dx, dy]);
      }
    });
  }

  function show(el) {
    const id = el.dataset.id;
    held = el;
    state[state.side] = id;
    el.classList.add('is-held');
    photo.dataset.id = id;
    photo.href = kit.page(id);
    film.src = kit.stillOf(id);
    caption.innerHTML = `<h1 class="ly-title">${name(id)}</h1>`;
    const title = caption.querySelector('.ly-title');
    const size = narrow ? clamp(H * 0.09, 48, 72) : clamp(W * 0.081, 80, 128);
    const gap = narrow ? 10 : 18;
    const room = (narrow ? W - 32 : W * 0.46 - W * 0.034) - size - gap;
    kit.fitLine(title, room, Math.floor(size * 0.94));
    const x = narrow ? (W - title.offsetWidth + size + gap) / 2 : W * 0.97 - title.offsetWidth;
    const y = narrow ? H - clamp(H * 0.28, 136, 216) : W * 0.03 + size / 2;
    caption.style.left = `${Math.round(x)}px`;
    caption.style.bottom = `${Math.round(y)}px`;
    hand = { x: x - gap - size, y: y - size / 2, size };
    for (const b of series.querySelectorAll('[data-roll]')) {
      b.toggleAttribute('data-home', b.dataset.roll === kit.homeOf(id));
    }
  }

  function deal(id) {
    near = -1;
    start = Math.floor(ids.indexOf(id) / batch) * batch;
    const list = Array.from({ length: Math.min(batch, ids.length) }, (_, i) => ids[(start + i) % ids.length]);
    loose.innerHTML = list.map((key) => icon(key)).join('');
    const links = [...loose.querySelectorAll('.x12-piece')];
    pieces = links.filter((el) => el.dataset.id !== id);
    show(links.find((el) => el.dataset.id === id));
    place(held, hand);
    pieces.forEach((el, i) => place(el, rest(i)));
    // Start each fall with the flash that live.js deals.
    const gap = Math.min(52, 1000 / links.length);
    const drops = links.map((el, i) => ({ el, end: poses.get(el), delay: links.length < 4 ? 0 : i * gap }));
    const duration = gap * (links.length - 1) + 368;
    play(duration, (k) => {
      for (const { el, end, delay } of drops) {
        if (el === held || el === drag?.el) continue;
        const t = clamp((k * duration - delay) / 368, 0, 1);
        place(el, { ...end, y: end.y + (1 - t * t) * end.size * 1.65 });
      }
    });
  }

  function settle() {
    const moves = [held, ...pieces].map((el, i) => ({ el, a: poses.get(el), b: i ? rest(i - 1) : hand }));
    play(300, (t) => {
      for (const { el, a, b } of moves) {
        if (el !== drag?.el) move(el, a, b, el === held ? 1 - (1 - t) ** 3 : t * t);
      }
    });
  }

  function extract(id) {
    rake(-1);
    if (id === held.dataset.id) return settle();
    let hole = pieces.findIndex((el) => el.dataset.id === id);
    if (hole < 0) return deal(id);
    const picked = pieces[hole];
    // Only toys directly above the hole fall into it.
    for (;;) {
      const s = seats[hole];
      const next = seats.findIndex((p, j) => j < pieces.length && p.y === s.y + s.span &&
        p.x < s.x + s.span && p.x + p.span > s.x);
      if (next < 0) break;
      pieces[hole] = pieces[next];
      hole = next;
    }
    held.classList.remove('is-held');
    pieces[hole] = held;
    show(picked);
    settle();
  }

  function filter() {
    ids = kit.rollIds(state.side, state.roll);
    for (const b of root.querySelectorAll('[data-side], [data-roll]')) {
      b.setAttribute('aria-pressed', String(b.dataset.side === state.side || b.dataset.roll === state.roll));
    }
    deal(ids.includes(state[state.side]) ? state[state.side] : ids[0]);
  }
  function sides() {
    series.innerHTML = kit.w('data-roll="all"', false, 'All') + kit.seriesOf(state.side).map((key) => {
      const label = kit.esc(kit.series[key].name);
      return kit.w(`data-roll="${key}" title="${label}" aria-label="${label}"`, false, kit.hex(key));
    }).join('');
    filter();
    series.querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  sides();

  const step = (by) => extract(ids[mod(ids.indexOf(held.dataset.id) + by, ids.length)]);
  function sweep(by) {
    if (ids.length <= batch) return step(by);
    const page = mod(start / batch + by, Math.ceil(ids.length / batch));
    deal(ids[page * batch]);
  }
  stage.addEventListener('click', (e) => {
    if (suppress && (e.detail || e.pointerType)) { e.preventDefault(); return; }
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    if (b.dataset.side) {
      state.side = b.dataset.side;
      state.roll = 'all';
      sides();
    } else if (b.dataset.roll) {
      state.roll = b.dataset.roll;
      filter();
    }
  }, { signal });

  let sum = 0, last = -Infinity;
  stage.addEventListener('wheel', (e) => {
    if (e.ctrlKey || drag || (series.contains(e.target) && series.scrollWidth > series.clientWidth)) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.timeStamp - last < 100) return;
    sum = (Math.sign(sum) === Math.sign(d) ? sum : 0) + d * (e.deltaMode ? 40 : 1);
    if (Math.abs(sum) < 36) return;
    last = e.timeStamp;
    step(Math.sign(sum));
    sum = 0;
  }, { signal, passive: false });
  addEventListener('keydown', (e) => {
    if (drag || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target !== document.body && !stage.contains(e.target)) return;
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (by) {
      e.preventDefault();
      step(by);
      photo.focus({ preventScroll: true });
    } else if (e.key === 'Enter' && e.target === document.body) photo.click();
  }, { signal });

  stage.addEventListener('pointerdown', (e) => {
    if (drag || !e.isPrimary || e.button !== 0) return;
    suppress = false;
    const link = e.target.closest('a');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const el = link === photo ? null : link;
    rake(-1);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, el, from: poses.get(el) };
    link.setPointerCapture(e.pointerId);
  }, { signal });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType !== 'touch') rake(pieces.indexOf(e.target.closest('.x12-piece')));
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!suppress && Math.hypot(dx, dy) < 8) return;
    suppress = true;
    const x = e.clientX - rim, y = H - e.clientY - rim;
    rake(seats.findIndex((s, i) => i < pieces.length && x >= s.x && x < s.x + s.size && y >= s.y && y < s.y + s.size));
    const { el, from } = drag;
    if (!el) return;
    el.classList.add('x12-pulled');
    place(el, { ...from, x: from.x + dx, y: from.y - dy });
  }, { signal });
  stage.addEventListener('pointerleave', () => rake(-1), { signal });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, el = drag.el;
    drag = null;
    rake(-1);
    el?.classList.remove('x12-pulled');
    if (!suppress) return;
    if (e.type !== 'pointerup') return settle();
    const across = Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.35;
    const open = e.clientX / width + (H - e.clientY) / height > 1.16;
    if (across && (narrow || !el || !open)) sweep(-Math.sign(dx));
    else if (el && (dy < -30 || dx > 32 || (open && Math.hypot(dx, dy) > 32))) extract(el.dataset.id);
    else if (!el && Math.abs(dy) > 44) step(-Math.sign(dy));
    else settle();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(type, release, { signal });
}

function annex(root, id, signal) {
  const parts = kit.annexParts(id);
  const opening = parts.length ? `<a class="x12-wide" href="${kit.page(id)}" aria-label="${name(id)}"><img src="${kit.wideOf(id)}" alt=""></a>` : '';
  const article = parts.map((part) => {
    if (part.key !== 'Also try') return kit.partHtml(part);
    const toys = kit.near(id).map((key) => icon(key, `<span>${name(key)}</span>`)).join('');
    return kit.partHtml({ ...part, html: `<div class="ly-also">${toys}</div>` });
  }).join('');
  root.innerHTML = `<article class="x12-article">
    ${kit.back(id)}${opening}
    <h1 class="ly-title">${name(id)}</h1>
    <div class="ly-sub">${kit.nameParts(id)}</div>
    ${article || `<p class="ly-one">${kit.NO_WORDS}</p>`}
    ${kit.foot()}
  </article>`;
  const page = root.querySelector('.x12-article');
  kit.fitLine(page.querySelector('h1'), page.clientWidth - 2, kit.phone() ? 52 : 78);
  const also = page.querySelector('.ly-also');
  if (!also || kit.calm()) return;
  const links = also.querySelectorAll('.x12-piece');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || signal.aborted) return;
    observer.disconnect();
    kit.play(500, (k) => {
      links.forEach((el, i) => {
        const t = clamp((k * 500 - 66 * i) / 360, 0, 1);
        el.style.translate = `0 ${Math.round((t * t - 1) * 42)}px`;
      });
    }, signal);
  }, { rootMargin: '0px 0px -46px' });
  observer.observe(also);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}

function credits(root, signal) {
  root.innerHTML = `<div class="x12-reading">
    <div class="rd x12-statement">${kit.statement}</div>
    <div class="x12-cols">${kit.kinds.map(kit.sourceList).join('')}</div>
    <div class="x12-bank">
      <div class="x12-scroll"><div class="x12-floor">${kit.shelf.map((id) => icon(id)).join('')}</div></div>
      <div class="x12-used" aria-live="polite"></div>
    </div>
  </div>${kit.foot()}`;
  const strip = root.querySelector('.x12-scroll'), used = root.querySelector('.x12-used');
  const floor = root.querySelector('.x12-floor'), links = [...floor.querySelectorAll('a')];
  const play = motion(signal);
  const W = strip.clientWidth, H = floor.clientHeight;
  // Repeated slopes keep even a whole-shelf credit within scrolling reach.
  const width = Math.min(760, W);
  const group = pile(width, H - 48, 48, 62, links.length, (H - 82) / width);
  const slot = (i) => {
    const p = group[i % group.length];
    return { ...p, x: p.x + width * Math.floor(i / group.length) };
  };
  const extent = (count) => Math.max(W, ...links.slice(0, count).map((_, i) => {
    const p = slot(i);
    return p.x + p.size;
  }));
  const full = extent(links.length);
  floor.style.width = `${full}px`;
  links.forEach((el, i) => place(el, slot(i)));
  let current;
  kit.pointAtSources(root, signal, (row) => {
    if (row === current) return;
    current = row;
    used.textContent = row?.used.join(', ') ?? '';
    floor.style.width = `${full}px`;
    used.scrollLeft = strip.scrollLeft = 0;
    const together = row && row.ids.size * 70 <= W;
    let n = 0;
    const moves = links.map((el, i) => {
      const hit = row?.ids.has(el.dataset.id);
      let end = slot(i);
      if (hit) {
        if (together) end = { x: n * 70, y: H - 74, size: end.size + 10 };
        else {
          end = slot(n);
          end.y += 46;
        }
        n++;
      } else if (row) end.y -= 26;
      el.toggleAttribute('data-match', !!hit);
      el.inert = !!row && !hit;
      return { el, from: poses.get(el), end };
    });
    play(270, (t) => {
      for (const { el, from, end } of moves) move(el, from, end, 1 - (1 - t) ** 2);
      if (t === 1 && row) floor.style.width = `${together ? W : extent(n)}px`;
    });
  });
  // Keep a tabbed source above the fixed viewer and the toys.
  root.addEventListener('focusin', (e) => {
    const source = e.target.closest('.ly-src');
    if (!source || !source.matches(':focus-visible')) return;
    const overlap = source.getBoundingClientRect().bottom - strip.getBoundingClientRect().top;
    if (overlap > 0) scrollBy(0, Math.ceil(overlap) + 8);
  }, { signal });
}

export default {
  key: 'x12', name: 'Loose Change', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
