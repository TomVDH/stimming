import * as kit from './kit.js';

const name = (id) => kit.esc(kit.toys[id].name);
const film = '<canvas class="x14-light" aria-hidden="true"></canvas>';
const mod = (i, n) => (i % n + n) % n;

// The same photograph always leaves the same streaks.
function noise(i) {
  const x = Math.sin(i * 73.13 + 9.7) * 43758.5453;
  return x - Math.floor(x);
}

// Read one colour per line, past any dark margin.
function expose(canvas, image, signal, vertical = false, overlap = 0, slice = 0) {
  if (signal.aborted || !canvas.isConnected || !canvas.clientWidth) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * d);
  canvas.height = Math.round(canvas.clientHeight * d);
  const length = vertical ? canvas.height : canvas.width;
  const rows = vertical ? canvas.width : canvas.height;
  const depth = 128, strip = document.createElement('canvas');
  strip.width = depth;
  strip.height = rows;
  const sample = strip.getContext('2d', { willReadFrequently: true });
  if (vertical) sample.setTransform(0, 1, -1, 0, depth, 0);
  if (slice) {
    const h = image.naturalHeight / 5;
    sample.drawImage(image, 0, h * (slice - 1), image.naturalWidth, h, 0, 0, depth, rows);
  } else {
    sample.drawImage(image, 0, 0, vertical ? rows : depth, vertical ? depth : rows);
  }
  const g = canvas.getContext('2d');
  if (vertical) g.setTransform(0, -1, 1, 0, 0, length);
  const seam = length - overlap * d;
  let data;
  try {
    data = sample.getImageData(0, 0, depth, rows).data;
  } catch {
    // A remote still can disallow pixel reads.
    g.imageSmoothingEnabled = false;
  }
  for (let y = 0; y < rows; y++) {
    const band = noise(Math.floor(y / (d * 6)) + 32);
    const grain = noise(y), spark = noise(y + 321);
    const limit = Math.round(12 + 54 * (0.7 * band + 0.3 * spark));
    let best = -1, x = limit;
    if (data) {
      for (let i = 0; i <= limit; i++) {
        const p = (y * depth + i) * 4;
        const r = data[p], green = data[p + 1], b = data[p + 2];
        const high = Math.max(r, green, b);
        const score = high + (high - Math.min(r, green, b)) * 0.85 - i * 1.35;
        if (score > best) {
          best = score;
          x = i;
        }
      }
      const p = (y * depth + x) * 4;
      g.fillStyle = `rgb(${data[p]} ${data[p + 1]} ${data[p + 2]})`;
    }
    const from = Math.floor(seam * (0.56 * grain ** 2 + 0.36 * band ** 2));
    const to = Math.ceil(seam + overlap * d * Math.min(1, x / 38 + spark * 0.09));
    g.globalAlpha = spark > 0.9 ? 1 : (0.12 + 0.8 * spark) * (0.55 + 0.45 * band);
    if (data) g.fillRect(from, y, to - from, 1);
    else g.drawImage(strip, x, y, 1, 1, from, y, to - from, 1);
  }
  const fade = g.createLinearGradient(0, 0, seam, 0);
  fade.addColorStop(0, 'rgba(0,0,0,0.12)');
  fade.addColorStop(0.68, 'rgba(0,0,0,0.83)');
  fade.addColorStop(1, 'black');
  g.globalCompositeOperation = 'destination-in';
  g.globalAlpha = 1;
  g.fillStyle = fade;
  g.fillRect(0, 0, length, rows);
  kit.play(265, (k) => {
    const cut = Math.round(100 * (1 - k) ** 2);
    canvas.style.clipPath = vertical ? `inset(0 0 ${cut}% 0)` : `inset(0 0 0 ${cut}%)`;
  }, signal);
}

function menu(root, signal) {
  const phone = kit.phone();
  root.innerHTML = `
    <header class="x14-top">
      ${kit.mark()}
      <nav class="bar x14-sides">${kit.w('data-side="toys"', true, 'Toys')}${kit.w('data-side="vistas"', false, 'Vistas')}</nav>
      <nav class="bar x14-series" aria-label="Series"></nav>
    </header>
    <main class="x14-stage">
      <a class="x14-screen" draggable="false" data-no-deal></a>
      <div class="x14-trail"></div>
      <a class="x14-caption" aria-live="polite" draggable="false"></a>
      <div class="x14-record"></div>
    </main>
    <div class="bar x14-step">
      <button class="w" type="button" data-step="-1" aria-label="Previous toy">←</button>
      <button class="w" type="button" data-step="1" aria-label="Next toy">→</button>
    </div>`;
  const find = (s) => root.querySelector(s);
  const stage = find('.x14-stage'), screen = find('.x14-screen'), trail = find('.x14-trail');
  const caption = find('.x14-caption'), record = find('.x14-record'), list = find('.x14-series');
  const size = screen.clientWidth;
  const reach = phone ? trail.clientHeight : trail.clientWidth;
  const count = phone ? Math.max(1, Math.floor((reach - 30) / 46)) : Math.max(3, Math.min(9, Math.floor(reach / 100)));
  const pitch = (reach - (phone ? 32 : 68)) / count;
  const at = { toys: 'kaleido', vistas: 'window' };
  let side = 'toys', roll = 'all', ids, history, index, change;
  let drag = null, timer, suppress = false;

  function show(id, run) {
    screen.href = caption.href = kit.page(id);
    screen.dataset.id = id;
    screen.setAttribute('aria-label', kit.toys[id].name);
    caption.innerHTML = `<h1 class="ly-title">${name(id)}</h1>`;
    kit.fitLine(caption.querySelector('h1'), caption.clientWidth - 2, phone ? 46 : size * 0.17);
    const capture = (source) => {
      if (run.aborted || signal.aborted) return;
      trail.innerHTML = film;
      const light = trail.querySelector('canvas');
      light.dataset.toy = id;
      expose(light, source, run, phone, (phone ? light.clientHeight : light.clientWidth) - reach);
    };
    // The first frames can contain another direction's previous toy.
    let start, taken = false;
    const paint = (frame) => {
      if (taken || run.aborted) return;
      if (start == null) {
        start = performance.now();
        // A new TV with no loop paints only once.
        const still = document.createElement('canvas');
        still.width = phone ? frame.width : 128;
        still.height = phone ? 128 : frame.height;
        still.getContext('2d').drawImage(frame, 0, 0, still.width, still.height);
        const fallback = setTimeout(() => {
          if (!taken) capture(still);
          taken = true;
        }, 220);
        run.addEventListener('abort', () => clearTimeout(fallback), { once: true });
        return;
      }
      if (performance.now() - start < 140) return;
      taken = true;
      capture(frame);
    };
    // Keep the same TV for the transition between two selections.
    const tv = !kit.calm() && kit.movie(id, size, size, paint, signal);
    if (tv) {
      if (tv.parentNode !== screen) screen.replaceChildren(tv);
    } else {
      const still = new Image();
      still.alt = '';
      still.draggable = false;
      still.addEventListener('load', () => capture(still), { signal: run, once: true });
      still.src = kit.stillOf(id);
      screen.replaceChildren(still);
    }
  }

  function stamp(link) {
    const key = link.dataset.id;
    link.insertAdjacentHTML('afterbegin', film);
    const c = link.querySelector('canvas'), old = trail.querySelector('canvas');
    if (old?.dataset.toy === key) {
      c.width = c.clientWidth * 2;
      c.height = c.clientHeight * 2;
      c.getContext('2d').drawImage(old, 0, 0, c.width, c.height);
    } else {
      kit.picOf(kit.stillOf(key)).then((img) => expose(c, img, signal, phone)).catch(() => {});
    }
  }

  function hold(i, shift = 0) {
    index = mod(i, ids.length);
    const id = at[side] = ids[index];
    const limit = Math.min(count, ids.length - 1);
    const visible = [id, ...history.slice(Math.max(0, history.length - limit)).reverse()];
    // Keep previous prints mounted so only new links deal.
    const old = new Map([...record.querySelectorAll('[data-age]')].map((a) => [Number(a.dataset.age), a]));
    const links = visible.map((key, n) => {
      let a = old.get(n - shift);
      if (!shift || a?.dataset.id !== key) {
        a = document.createElement('a');
        a.className = 'x14-print';
        a.href = kit.page(key);
        a.dataset.id = key;
        a.title = kit.toys[key].name;
        a.setAttribute('aria-label', a.title);
        a.draggable = false;
        a.innerHTML = `<img src="${kit.iconOf(key)}" alt="" draggable="false">`;
      } else old.delete(n - shift);
      a.dataset.age = n;
      a.classList.toggle('is-held', !n);
      a.style.setProperty('--distance', `${n * pitch + (phone && n ? 8 : 0)}px`);
      if (!n) a.querySelector('canvas')?.remove();
      return a;
    });
    for (const a of old.values()) a.remove();
    for (const a of links) {
      if (!a.parentNode) {
        if (a.classList.contains('is-held')) record.prepend(a);
        else record.append(a);
      }
      if (!a.classList.contains('is-held') && !a.querySelector('canvas')) stamp(a);
    }
    if (screen.dataset.id !== id) {
      change?.abort();
      change = new AbortController();
      show(id, change.signal);
    }
    record.style.translate = 'none';
    if (shift) kit.play(165, (k) => {
      const delta = Math.round(Math.sign(shift) * pitch * (1 - k) ** 2);
      record.style.translate = phone ? `0 ${-delta}px` : `${delta}px 0`;
    }, change.signal);
  }

  function deal(rebuild = true) {
    const keys = ['all', ...kit.seriesOf(side)];
    if (rebuild) list.innerHTML = keys.map((key) => {
      const label = kit.esc(kit.series[key]?.name ?? 'All');
      return kit.w(`data-roll="${key}" title="${label}" aria-label="${label}"`, key === roll, key === 'all' ? 'All' : kit.hex(key));
    }).join('');
    for (const b of list.querySelectorAll('[data-roll]')) b.setAttribute('aria-pressed', b.dataset.roll === roll);
    for (const button of root.querySelectorAll('[data-side]')) button.setAttribute('aria-pressed', button.dataset.side === side);
    ids = kit.rollIds(side, roll);
    const i = Math.max(0, ids.indexOf(at[side]));
    // The first exposure includes the preceding toys on this roll.
    const n = Math.min(count, ids.length - 1);
    history = Array.from({ length: n }, (_, j) => ids[mod(i - n + j, ids.length)]);
    find('.x14-step').hidden = ids.length < 2;
    hold(i);
  }
  function step(by) {
    if (ids.length < 2) return;
    history.push(ids[index]);
    hold(index + by, 1);
  }
  function retrace(n = 1) {
    if (!history.length) return;
    const [id] = history.splice(-n);
    hold(ids.indexOf(id), -n);
  }
  function stop() {
    clearTimeout(timer);
    drag = null;
  }
  signal.addEventListener('abort', () => { stop(); change?.abort(); }, { once: true });
  deal();

  root.addEventListener('click', (e) => {
    if (suppress && e.detail && stage.contains(e.target)) {
      e.preventDefault();
      return;
    }
    const button = e.target.closest('button');
    if (!button) return;
    const b = button.dataset;
    if (b.step) step(Number(b.step));
    if (b.side && side !== b.side) {
      side = b.side;
      roll = 'all';
      deal();
      list.scrollLeft = 0;
    } else if (b.roll && roll !== b.roll) {
      roll = b.roll;
      deal(false);
    }
  }, { signal });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('.ly-rv, input, textarea')) return;
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (by || e.key === 'Backspace') {
      e.preventDefault();
      screen.focus({ preventScroll: true });
      if (by) step(by);
      else retrace();
    } else if (e.key === 'Enter' && !e.target.closest?.('a, button') && !e.repeat) {
      screen.click();
    }
  }, { signal });
  let last = -Infinity, sum = 0;
  root.addEventListener('wheel', (e) => {
    if (e.ctrlKey || (list.contains(e.target) && list.scrollWidth > list.clientWidth)) return;
    e.preventDefault();
    if (e.timeStamp - last < 120) return;
    sum += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 32 : 1);
    if (Math.abs(sum) < 40) return;
    step(Math.sign(sum));
    sum = 0;
    last = e.timeStamp;
  }, { signal, passive: false });

  const axis = (e) => phone ? e.clientY : -e.clientX;
  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    suppress = false;
    const age = Number(e.target.closest('[data-age]')?.dataset.age || 0);
    stop();
    drag = { id: e.pointerId, origin: axis(e), cursor: axis(e), peak: axis(e), x: e.clientX, y: e.clientY, age };
  }, { signal });
  function repeat() {
    if (!drag || performance.now() - drag.last > 14000 || document.hidden) return;
    step(1);
    timer = setTimeout(repeat, drag.delay);
  }
  stage.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!suppress && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
    if (!suppress) stage.setPointerCapture(e.pointerId);
    suppress = true;
    if (ids.length < 2) return;
    const pos = axis(e);
    if (drag.direction && (drag.peak - pos) * drag.direction > 8) {
      clearTimeout(timer);
      drag.cursor = drag.peak;
      drag.direction = 0;
    }
    if (!drag.direction || (pos - drag.peak) * drag.direction > 0) drag.peak = pos;
    const delta = pos - drag.cursor;
    const threshold = Math.sign(delta) === drag.direction ? pitch : Math.min(32, pitch * 0.55);
    if (Math.abs(delta) < threshold) return;
    clearTimeout(timer);
    const direction = Math.sign(delta);
    const steps = 1 + Math.floor((Math.abs(delta) - threshold) / pitch);
    if (direction < 0) {
      retrace((drag.age || 1) + steps - 1);
    } else {
      for (let i = 0; i < steps; i++) step(1);
      drag.last = performance.now();
      drag.delay = Math.max(185, 660 - Math.max(0, pos - drag.origin) * (phone ? 2 : 1.1));
      timer = setTimeout(repeat, drag.delay + 180);
    }
    drag.age = 0;
    drag.direction = direction;
    drag.cursor += direction * (threshold + pitch * (steps - 1));
  }, { signal });
  for (const event of ['pointerup', 'pointercancel']) {
    addEventListener(event, (e) => { if (drag?.id === e.pointerId) stop(); }, { signal });
  }
  // A finger transfers implicit capture from the image to the stage.
  stage.addEventListener('lostpointercapture', (e) => {
    if (e.target === stage && drag?.id === e.pointerId) stop();
  }, { signal });
  addEventListener('blur', stop, { signal });
}

function annex(root, id, signal) {
  const parts = kit.annexParts(id);
  root.innerHTML = `
    <main class="x14-article">
      ${kit.back(id)}
      <header class="x14-opening">
        ${parts.length ? `<div class="x14-wide"><img src="${kit.wideOf(id)}" alt="">${film}</div>` : ''}
        <div class="x14-name">
          <h1 class="ly-title">${name(id)}</h1>
          <div class="ly-sub">${kit.nameParts(id)}</div>
        </div>
      </header>
      ${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}
      ${kit.foot()}
    </main>`;
  const heading = root.querySelector('.x14-name');
  kit.fitLine(heading.querySelector('h1'), heading.clientWidth - 2, kit.phone() ? 57 : 94);
  if (!parts.length) return;
  const photo = root.querySelector('.x14-wide img');
  const bands = [...root.querySelectorAll('.ly-part h2')].map((h) => {
    h.insertAdjacentHTML('beforeend', film);
    return h.querySelector('canvas');
  });
  // The live icon uses its image parent as its origin.
  for (const link of root.querySelectorAll('.ly-also a')) {
    link.dataset.id = link.closest('[data-id]').dataset.id;
    link.replaceChildren(link.querySelector('img'));
  }
  const print = () => {
    expose(root.querySelector('.x14-wide canvas'), photo, signal);
    bands.forEach((c, i) => expose(c, photo, signal, false, 0, i + 1));
  };
  if (photo.complete && photo.naturalWidth) print();
  else photo.addEventListener('load', print, { signal, once: true });
}

function credits(root, signal) {
  root.innerHTML = `
    <main class="x14-credits">
      <header class="x14-heading">${kit.mark()}<h1>Attributions</h1></header>
      <div class="x14-statement rd">${kit.statement}</div>
      <div class="x14-proof bar">
        <button type="button" class="w" data-pan="-1" aria-label="Previous pictures">←</button>
        <div class="x14-matches"></div>
        <button type="button" class="w" data-pan="1" aria-label="Next pictures">→</button>
      </div>
      <div class="x14-sources">${kit.kinds.map(kit.sourceList).join('')}</div>
      ${kit.foot()}
    </main>`;
  const sources = root.querySelector('.x14-sources'), strip = root.querySelector('.x14-matches');
  const controls = [...root.querySelectorAll('[data-pan]')];
  const first = kit.kinds.flatMap((kind) => kind.rows).find((r) => r.ids.size === 3) ?? kit.kinds[0].rows[0];
  let current, group;
  function show(row) {
    if (!row || row === current) return;
    current = row;
    group?.abort();
    group = new AbortController();
    const run = group.signal;
    const ids = kit.shelf.filter((id) => row.ids.has(id));
    strip.innerHTML = ids.map((id) => `
      <div class="x14-match">
        ${film}
        <a data-id="${id}" href="${kit.page(id)}" title="${name(id)}">
          <img loading="lazy" src="${kit.stillOf(id)}" alt="${name(id)}" draggable="false">
        </a>
      </div>`).join('');
    if (!ids.length) strip.textContent = row.used.join(', ');
    for (const button of controls) button.hidden = true;
    const more = strip.scrollWidth > strip.clientWidth + 1;
    for (const button of controls) button.hidden = !more;
    strip.scrollLeft = 0;
    for (const box of strip.querySelectorAll('.x14-match')) {
      const img = box.querySelector('img');
      const print = () => expose(box.querySelector('canvas'), img, run);
      if (img.complete && img.naturalWidth) print();
      else img.addEventListener('load', print, { signal: run, once: true });
    }
  }
  for (const button of controls) button.addEventListener('click', () => {
    const span = strip.querySelector('.x14-match')?.offsetWidth;
    if (!span) return;
    const delta = Number(button.dataset.pan) * span * Math.max(1, Math.floor(strip.clientWidth / span));
    const end = strip.scrollWidth - strip.clientWidth;
    if (delta > 0 && strip.scrollLeft >= end - 1) strip.scrollLeft = 0;
    else if (delta < 0 && strip.scrollLeft <= 1) strip.scrollLeft = end;
    else strip.scrollLeft += delta;
  }, { signal });
  signal.addEventListener('abort', () => group?.abort(), { once: true });
  show(first);
  kit.pointAtSources(sources, signal, (row) => show(row ?? first));
  const held = () => sources.querySelector('.ly-src.is-held');
  sources.addEventListener('pointerleave', () => {
    const picked = held();
    if (picked) show(kit.sourceAt(picked.dataset.src));
  }, { signal });
  sources.addEventListener('click', (e) => {
    if (!e.detail && e.target.closest('.ly-src.is-held')) strip.querySelector('a')?.focus();
  }, { signal });
  strip.parentNode.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') held()?.focus();
  }, { signal });
}

export default {
  key: 'x14', name: 'Long Exposure', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy, signal);
    else credits(root, signal);
  },
};
