import * as kit from './kit.js';

const mod = (i, n) => ((i % n) + n) % n;
const label = (id) => kit.esc(kit.toys[id].name);
const state = { side: 'toys', roll: 'all', toys: 'oilslick', vistas: 'window' };

// Each arm starts one slot past the preceding arm.
function wheel(box, hub) {
  const w = box.clientWidth, h = box.clientHeight;
  const cx = w / 2, cy = h / 2, r = hub / 2;
  const gap = Math.round(Math.min(w, h) * 0.044);
  const x = cx - r + gap, y = cy - r + gap;
  const a = w * 0.23, b = h * 0.24;
  const arms = [
    [x, 0, w - a, cy - r],
    [cx + r, y, w, h - b],
    [a, cy + r, w - x, h],
    [0, b, cx - r, h - y],
  ].map(rect => rect.map(Math.round));
  const tips = [[w - a, 0], [w, h - b], [a, h], [0, b]];
  // Shorten each rectangle from its outer edge.
  function cut(surface, lengths = []) {
    const path = arms.map(([l, t, right, bottom], i) => {
      const k = lengths[i] ?? 1;
      if (i === 0) t = Math.round(bottom * (1 - k));
      if (i === 1) right = Math.round(l + (w - l) * k);
      if (i === 2) bottom = Math.round(t + (h - t) * k);
      if (i === 3) l = Math.round(right * (1 - k));
      return `M${l} ${t}H${right}V${bottom}H${l}Z`;
    }).join('');
    surface.style.clipPath = `path("${path}")`;
  }
  return { w, h, arms, tips, cut };
}

// The short arm travels clockwise in eight frames.
function turns(shape, surface, signal) {
  let run = 0, frame = 0;
  shape.cut(surface);
  return (direction, goal = 8) => {
    const current = ++run;
    const start = frame;
    kit.play(Math.max(1, Math.abs(goal - start)) * 33.4, k => {
      if (current !== run) return;
      frame = kit.calm() ? 0 : Math.round(start + (goal - start) * k) % 8;
      if (!frame) return shape.cut(surface);
      shape.cut(surface, shape.arms.map((_, i) => {
        const peak = 1 + mod(i * direction, 4) * 2;
        const depth = Math.max(0, 1 - Math.abs(frame - peak) / 3);
        return 1 - 0.46 * depth;
      }));
    }, signal);
  };
}

function icon(id, cls, style = '') {
  return `<a class="${cls}" href="${kit.page(id)}" data-id="${id}" aria-label="${label(id)}" title="${label(id)}" draggable="false" style="${style}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;
}

function menu(root, signal) {
  root.innerHTML = `<header class="x11-top">${kit.mark()}
      <nav class="bar x11-sides">${kit.w('data-side="toys"', false, 'Toys')}<span class="sl">/</span>${kit.w('data-side="vistas"', false, 'Vistas')}</nav>
    </header>
    <nav class="bar x11-rolls" aria-label="Series"></nav>
    <div class="x11-stage">
      <a class="x11-photo" tabindex="-1" draggable="false"></a>
      <div class="x11-centre"></div>
      <div class="x11-tips"></div>
      <a class="x11-name" tabindex="-1" draggable="false" aria-live="polite" aria-atomic="true"></a>
    </div>`;
  // The wordmark module looks for a letter on each span.
  root.querySelectorAll('.title span').forEach(el => el.classList.add('l'));
  const stage = root.querySelector('.x11-stage'), photo = stage.querySelector('.x11-photo');
  const centre = stage.querySelector('.x11-centre'), tips = stage.querySelector('.x11-tips');
  const name = stage.querySelector('.x11-name'), rolls = root.querySelector('.x11-rolls');
  const mobile = kit.phone(), hub = centre.offsetWidth;
  const shape = wheel(stage, hub), { w, h, arms } = shape;
  const turn = turns(shape, photo, signal);
  const room = mobile ? root.clientWidth - 40 : w - arms[1][0];
  if (!mobile) {
    name.style.left = `${arms[1][0]}px`;
    name.style.top = `${arms[1][1]}px`;
  }

  let ids, index;
  function show(direction = 0) {
    const id = state[state.side] = ids[index];
    const refocus = stage.contains(document.activeElement);
    photo.href = name.href = kit.page(id);
    photo.setAttribute('aria-label', kit.toys[id].name);
    // The TV canvas stays intact between cuts, including still-only toys.
    if (kit.calm()) photo.replaceChildren();
    if (!photo.querySelector('canvas')) {
      photo.style.backgroundImage = `url("${kit.stillOf(id)}")`;
    }
    if (!kit.calm()) kit.movie(id, w, h, frame => {
      if (frame.parentNode !== photo) photo.replaceChildren(frame);
    }, signal);
    centre.innerHTML = icon(id, 'x11-hub is-held');
    const used = new Set([id]);
    tips.innerHTML = [1, -1, 2, -2].map(by => {
      const next = ids[mod(index + by, ids.length)];
      if (used.has(next)) return '';
      used.add(next);
      const pos = { 1: 1, 2: 2, '-1': 3, '-2': 0 }[by];
      const [x, y] = shape.tips[pos];
      return icon(next, `x11-tip x11-tip-${pos}`, `left:${x}px;top:${y}px`);
    }).join('');
    name.innerHTML = `<h1 class="ly-title">${label(id)}</h1>`;
    kit.fitLine(name.querySelector('h1'), room - 2, mobile ? 60 : Math.min(144, h * 0.16));
    if (refocus) centre.querySelector('a').focus({ preventScroll: true });
    if (direction) turn(direction);
  }

  function deal() {
    const { side, roll } = state;
    ids = kit.rollIds(side, roll);
    index = Math.max(0, ids.indexOf(state[side]));
    for (const b of root.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === side);
    if (rolls.dataset.bank !== side) {
      rolls.dataset.bank = side;
      rolls.innerHTML = kit.w('data-roll="all"', false, 'All') + kit.seriesOf(side).map(key => {
        const text = kit.esc(kit.series[key].name);
        return kit.w(`data-roll="${key}" title="${text}" aria-label="${text}"`, false, kit.hex(key));
      }).join('');
    }
    for (const b of rolls.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.roll === roll);
    show(1);
  }
  function step(by) {
    if (ids.length < 2) return;
    index = mod(index + by, ids.length);
    show(Math.sign(by));
  }
  deal();
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-roll], [data-side]');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    if (b.dataset.side) state.side = b.dataset.side;
    state.roll = b.dataset.roll ?? 'all';
    deal();
  }, { signal });
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('.ly-rv')) return;
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (by) {
      e.preventDefault();
      step(by);
      centre.querySelector('a').focus({ preventScroll: true });
    } else if (e.key === 'Enter' && !e.target.closest('button, a')) {
      e.preventDefault();
      centre.querySelector('a').click();
    }
  }, { signal });
  let sum = 0, last = -Infinity, previous = -Infinity;
  root.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.timeStamp - previous > 200 || d * sum < 0) sum = 0;
    previous = e.timeStamp;
    sum += d * (e.deltaMode ? 40 : 1);
    if (Math.abs(sum) < 40 || e.timeStamp - last < 80) return;
    last = e.timeStamp;
    step(Math.sign(sum));
    sum = 0;
  }, { signal, passive: false });
  drag(stage, step, (by, frame) => {
    if (ids.length > 1) turn(by, frame);
  }, signal);
}

function drag(stage, step, preview, signal) {
  let grab = null, moved = false;
  const quarter = Math.PI / 2;
  stage.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return;
    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const x = e.clientX - cx, y = e.clientY - cy;
    moved = false;
    const angle = Math.hypot(x, y) > 24 ? Math.atan2(y, x) : null;
    grab = { id: e.pointerId, cx, cy, x, y, angle, total: 0, steps: 0, preview: 0 };
  }, { signal });
  addEventListener('pointermove', e => {
    if (e.pointerId !== grab?.id || !e.buttons) return;
    const x = e.clientX - grab.cx, y = e.clientY - grab.cy;
    if (!moved) {
      if (Math.hypot(x - grab.x, y - grab.y) < 8) return;
      moved = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('x11-turning');
    }
    // Ignore the singularity when a stroke crosses the axle.
    const angle = Math.hypot(x, y) > 24 ? Math.atan2(y, x) : null;
    if (angle !== null && grab.angle !== null) {
      const diff = angle - grab.angle;
      grab.total += Math.atan2(Math.sin(diff), Math.cos(diff));
    }
    grab.angle = angle;
    const by = Math.sign(grab.total);
    if (Math.abs(grab.total) >= quarter) {
      step(by);
      grab.steps++;
      grab.total -= by * quarter;
      grab.preview = 0;
    } else if (!grab.preview && Math.abs(grab.total) > 0.12) {
      grab.preview = by;
      preview(by, 3);
    }
  }, { signal });
  function end(e) {
    if (e.pointerId !== grab?.id) return;
    let by = 0;
    if (moved && e.type === 'pointerup') {
      const dx = e.clientX - grab.cx - grab.x, dy = e.clientY - grab.cy - grab.y;
      if (Math.abs(grab.total) >= quarter / 2) by = Math.sign(grab.total);
      else if (!grab.steps && Math.hypot(dx, dy) > 52) by = Math.sign(Math.abs(dx) > Math.abs(dy) ? -dx : dy);
    }
    if (by) step(by);
    else if (grab.preview) preview(grab.preview, 0);
    stage.classList.remove('x11-turning');
    grab = null;
  }
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, end, { signal });
  stage.addEventListener('click', e => {
    if (moved && e.detail) e.preventDefault();
  }, { signal, capture: true });
}

function annex(root, toy, signal) {
  const parts = kit.annexParts(toy);
  const heading = `<div class="x11-heading"><h1 class="ly-title">${label(toy)}</h1>
      <div class="ly-sub">${kit.nameParts(toy)}</div></div>`;
  if (!parts.length) {
    root.innerHTML = `<div class="x11-bare">${kit.back(toy)}${heading}
      <p class="ly-one">${kit.NO_WORDS}</p>${kit.foot()}</div>`;
    return;
  }
  root.innerHTML = `<article class="x11-read">
    <div class="x11-intro">${kit.back(toy)}${heading}</div>
    <div class="x11-pin"><div class="x11-wide"><img src="${kit.wideOf(toy)}" alt=""></div></div>
    <div class="x11-words">${parts.map(kit.partHtml).join('')}</div>
    </article>${kit.foot()}`;
  const wide = root.querySelector('.x11-wide'), pin = root.querySelector('.x11-pin');
  const heads = [...root.querySelectorAll('[data-part]')].slice(0, 4);
  const shape = wheel(wide, Math.min(112, wide.clientWidth * 0.2));
  const mobile = kit.phone(), small = pin.clientHeight / shape.h;
  const lengths = [1, 1, 1, 1], order = [3, 2, 1, 0];
  const view = root.querySelector('.x11-intro').offsetHeight;
  const first = mobile ? shape.h + 18 : view * 0.96;
  let previous = 0, scale = 1, run = 0;
  function follow() {
    const tops = heads.map(el => el.getBoundingClientRect().top);
    const atEnd = root.getBoundingClientRect().bottom <= innerHeight + 2;
    const line = (mobile ? innerHeight - 46 : view) * 0.68;
    const n = atEnd ? 4 : tops.filter((y, i) => y < (i ? line : first)).length;
    if (n === previous) return;
    previous = n;
    const start = lengths.slice(), initial = scale, current = ++run;
    kit.play(234, k => {
      if (run !== current) return;
      order.forEach((arm, i) => {
        const end = i < n ? 0 : 1;
        lengths[arm] = start[arm] + k * (end - start[arm]);
      });
      shape.cut(wide, lengths);
      if (mobile) {
        scale = initial + ((n ? small : 1) - initial) * k;
        wide.style.scale = scale;
        pin.style.background = n === 4 && k === 1 ? 'none' : '';
      }
    }, signal);
  }
  shape.cut(wide);
  follow();
  addEventListener('scroll', follow, { signal, passive: true });
}

function credits(root, signal) {
  root.innerHTML = `<div class="x11-credit">
    <div class="rd x11-statement">${kit.statement}</div>
    <aside class="x11-sample">
      <div class="x11-print"></div>
      <div class="x11-key">
        <div class="x11-matches" aria-live="polite"></div>
        <div class="bar x11-pages" hidden>
          <button class="w" type="button" data-by="-1" aria-label="Previous toys">←</button>
          <button class="w" type="button" data-by="1" aria-label="Next toys">→</button>
        </div>
      </div>
    </aside>
    <div class="x11-list">${kit.kinds.map(kit.sourceList).join('')}</div>
    </div>${kit.foot()}`;
  const print = root.querySelector('.x11-print'), matches = root.querySelector('.x11-matches');
  const pages = root.querySelector('.x11-pages');
  const shape = wheel(print, print.clientWidth * 0.16), turn = turns(shape, print, signal);
  const opening = ['oilslick', 'window', 'pop', 'kaleido'];
  let row, ids, group;
  function fill(by) {
    const chunk = ids.slice(group * 4, group * 4 + 4);
    const list = chunk.map(id => `<a href="${kit.page(id)}">${label(id)}</a>`).join('');
    matches.innerHTML = row ? list || kit.esc(row.used.join(', ')) : '';
    pages.hidden = ids.length <= 4;
    if (!chunk.length) {
      print.replaceChildren();
      return;
    }
    // A lone toy fills all four cuts with one continuous frame.
    const panes = chunk.length === 1 ? [[0, 0, shape.w, shape.h]] : shape.arms;
    print.innerHTML = panes.map(([l, t, r, b], i) => {
      const id = chunk[i % chunk.length];
      return `<a data-id="${id}" href="${kit.page(id)}" aria-label="${label(id)}" title="${label(id)}"
        style="left:${l}px;top:${t}px;width:${r - l}px;height:${b - t}px" ${i >= chunk.length ? 'tabindex="-1"' : ''}>
        <img src="${kit.stillOf(id)}" alt="" draggable="false" ${i === 0 ? 'data-movie' : ''}></a>`;
    }).join('');
    turn(by);
  }
  function light(source) {
    if (source === row) return;
    row = source;
    ids = source ? kit.shelf.filter(id => source.ids.has(id)) : opening;
    group = 0;
    fill(1);
  }
  function advance(by) {
    if (ids.length <= 4) return;
    group = mod(group + by, Math.ceil(ids.length / 4));
    fill(by);
  }
  light(null);
  kit.pointAtSources(root, signal, light);
  pages.addEventListener('click', e => {
    const b = e.target.closest('[data-by]');
    if (b) advance(Number(b.dataset.by));
  }, { signal });
  root.addEventListener('keydown', e => {
    if (!e.target.closest('.ly-src') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    advance(e.key === 'ArrowRight' ? 1 : -1);
  }, { signal });
}

export default {
  key: 'x11', name: 'Quarter Turn', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
