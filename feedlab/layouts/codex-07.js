import * as kit from './kit.js';

const book = { side: 'toys', toys: 'kintsugi', vistas: 'window', hand: 0 };
const leaf = (i) => `<a class="x07-leaf" data-leaf="${i}" draggable="false">
  <span class="x07-photo" data-no-deal></span><span class="x07-caption"></span>
</a>`;
const turnButton = (by, label, arrow) =>
  `<button class="w" type="button" data-turn="${by}" aria-label="${label}" title="${label}">${arrow}</button>`;

function menu(root, signal) {
  root.innerHTML = `<header class="x07-top">${kit.mark()}
    <div class="bar x07-sides">${kit.w('data-side="toys"', book.side === 'toys', 'Toys')}
      <span class="sl" aria-hidden="true">/</span>${kit.w('data-side="vistas"', book.side === 'vistas', 'Vistas')}
    </div>
  </header>
  <main class="x07-spread">
    <nav class="bar x07-fold" aria-label="Browse">
      ${turnButton(-1, 'Previous pair', '↑')}
      <div class="bar x07-series"></div>
      ${turnButton(1, 'Next pair', '↓')}
    </nav>
    <div class="x07-pair" aria-live="polite" aria-atomic="true">${leaf(0)}${leaf(1)}</div>
  </main>`;
  const strip = root.querySelector('.x07-series');
  const spread = root.querySelector('.x07-spread');
  const links = [...root.querySelectorAll('.x07-leaf')];
  let ids, start, revision = 0;
  const idAt = (i) => ids[(start + i) % ids.length];

  function namePage(link, id) {
    const caption = link.querySelector('.x07-caption');
    const name = document.createElement('span');
    name.className = 'ly-title';
    name.textContent = kit.toys[id].name;
    caption.replaceChildren(name);
    kit.fitLine(name, caption.clientWidth - 2, Math.floor(caption.clientHeight / 1.14));
  }

  function select(i) {
    book.hand = i;
    links.forEach((link, n) => {
      const frame = link.querySelector('.x07-photo');
      frame.classList.toggle('is-held', n === i);
      frame.toggleAttribute('data-movie', n === i);
      if (n === i) namePage(link, idAt(n));
    });
    const home = kit.homeOf(idAt(i));
    for (const button of strip.children) button.setAttribute('aria-pressed', button.dataset.series === home);
  }

  function show(index, hand = book.hand) {
    start = (index + ids.length) % ids.length;
    book[book.side] = idAt(0);
    const turn = ++revision;
    const pages = links.map((link, i) => {
      const id = idAt(i);
      const frame = link.querySelector('.x07-photo');
      const previous = frame.querySelector('img');
      frame.dataset.id = id;
      link.href = kit.page(id);
      if (i !== hand) namePage(link, id);
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      img.src = kit.stillOf(id);
      link.querySelector('.x07-old')?.remove();
      frame.replaceChildren(img);
      const old = previous && !kit.calm() ? new Image() : null;
      if (old) {
        old.alt = '';
        old.className = 'x07-old';
        old.srcset = previous.src;
        frame.before(old);
        frame.style.setProperty('--cut', '100%');
      } else {
        frame.style.removeProperty('--cut');
      }
      return { frame, img, old };
    });
    select(hand);
    if (!pages.some(page => page.old)) return;

    // Both edges start together, even if one picture loads late.
    Promise.allSettled(pages.map(({ img }) => img.decode())).then(() => {
      if (signal.aborted || revision !== turn) return;
      kit.play(200, (k) => {
        if (revision !== turn) return;
        for (const { frame, old } of pages) {
          frame.style.setProperty('--cut', `${(1 - k) * 100}%`);
          if (k === 1) old?.remove();
        }
      }, signal);
    });
  }

  function openSide(side, hand) {
    book.side = side;
    ids = kit.rollIds(side);
    for (const b of root.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === side);
    strip.innerHTML = kit.seriesOf(side).map((key) => {
      const name = kit.esc(kit.series[key].name);
      return kit.w(`data-series="${key}" title="${name}" aria-label="${name}"`, false, kit.hex(key));
    }).join('');
    show(Math.max(0, ids.indexOf(book[side])), hand);
  }

  openSide(book.side, book.hand);
  const turn = (by) => show(start + 2 * by);
  const point = (e) => {
    const link = e.target.closest('.x07-leaf');
    if (link && +link.dataset.leaf !== book.hand) select(+link.dataset.leaf);
  };
  spread.addEventListener('focusin', point, { signal });
  spread.addEventListener('pointermove', (e) => {
    if (!e.buttons && e.pointerType !== 'touch') point(e);
  }, { signal });

  let drag = null, suppressClick = false;
  spread.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    if (e.target.closest('button')) return;
    point(e);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.target.setPointerCapture(e.pointerId);
  }, { signal });
  spread.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - drag.x), dy = drag.y - e.clientY;
    drag = null;
    suppressClick = Math.max(dx, Math.abs(dy)) > 10;
    if (Math.abs(dy) > Math.max(dx, 34)) turn(Math.sign(dy));
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    spread.addEventListener(type, (e) => {
      if (drag?.id === e.pointerId) drag = null;
    }, { signal });
  }
  root.addEventListener('click', (e) => {
    if (suppressClick && e.detail && e.target.closest('.x07-leaf')) {
      e.preventDefault();
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    const { side, series, turn: by } = b.dataset;
    if (side && side !== book.side) openSide(side, 0);
    if (by) turn(+by);
    if (series) {
      // Each hex jumps within the full shelf, including single-toy series.
      const members = kit.rollIds(book.side, series);
      const next = (members.indexOf(idAt(book.hand)) + 1) % members.length;
      show(ids.indexOf(members[next]), 0);
    }
  }, { signal });

  let sum = 0, last = -Infinity;
  root.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    if (e.timeStamp - last < 220) return;
    if (sum * e.deltaY < 0) sum = 0;
    sum += e.deltaY * (e.deltaMode ? 40 : 1);
    if (Math.abs(sum) < 36) return;
    turn(Math.sign(sum));
    sum = 0;
    last = e.timeStamp;
  }, { signal, passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.target !== document.body && !root.contains(e.target)) return;
    const by = { PageUp: -1, PageDown: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (by) turn(by);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') select(+(e.key === 'ArrowRight'));
    else if (e.key === 'Enter' && (e.target === document.body || links.includes(e.target))) {
      if (e.target === links[book.hand]) return;
      links[book.hand].click();
    }
    else return;
    e.preventDefault();
    links[book.hand].focus({ preventScroll: true });
  }, { signal });
}

function annex(root, id) {
  const [idea, how, ...rest] = kit.annexParts(id);
  root.innerHTML = `<main class="x07-article">
    ${kit.back(id)}
    <div class="x07-name">
      <h1 class="ly-title">${kit.esc(kit.toys[id].name)}</h1>
      <div class="ly-sub">${kit.nameParts(id)}</div>
    </div>
    ${idea ? `<a class="x07-panorama is-held" data-id="${id}" data-movie href="${kit.page(id)}" aria-label="${kit.esc(kit.toys[id].name)}">
      <img src="${kit.stillOf(id)}" alt="">
    </a>
    <div class="x07-story">${kit.partHtml(idea)}${kit.partHtml(how)}</div>
    ${rest.map(kit.partHtml).join('')}` : `<p class="ly-one">${kit.NO_WORDS}</p>`}
    ${kit.foot()}
  </main>`;
  if (!idea) return;
  for (const card of root.querySelectorAll('.sm-card')) {
    card.querySelector('.obj').dataset.id = card.dataset.id;
    card.removeAttribute('data-id');
  }
  // Four opening paragraphs face How. The rest span the spread.
  const section = root.querySelector('[data-part="Idea"]');
  const opening = document.createElement('div');
  opening.append(...section.children);
  const continuation = document.createElement('div');
  continuation.className = 'rd x07-continuation';
  continuation.append(...opening.querySelectorAll('p:nth-child(n+5)'));
  section.append(opening, continuation);
}

function credits(root, signal) {
  // The image credits start the second half of the bibliography.
  const lists = kit.kinds.map(kit.sourceList);
  root.innerHTML = `<main class="x07-credits">
    <header class="x07-top">${kit.mark()}<h1>Attributions</h1></header>
    <div class="rd x07-statement">${kit.statement}</div>
    <div class="x07-sources">
      <div class="x07-biblio">${lists.slice(0, 5).join('')}</div>
      <div class="x07-biblio">${lists.slice(5).join('')}</div>
      <div class="x07-icons"></div>
    </div>
    ${kit.foot()}
  </main>`;
  const icons = root.querySelector('.x07-icons');
  let last = null;
  kit.pointAtSources(root, signal, (row, button) => {
    // Only a held source adds its links to the tab order.
    icons.inert = !button?.classList.contains('is-held');
    if (row === last) return;
    last = row;
    icons.innerHTML = row ? [...row.ids].map((id) => {
      const name = kit.esc(kit.toys[id].name);
      return `<a data-id="${id}" href="${kit.page(id)}" title="${name}" aria-label="${name}"><img src="${kit.iconOf(id)}" alt=""></a>`;
    }).join('') : '';
    icons.scrollTop = 0;
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' && e.target.matches('.ly-src.is-held') && icons.firstElementChild) {
      e.preventDefault();
      icons.firstElementChild.focus();
    } else if (e.key === 'Escape' && icons.contains(e.target)) {
      root.querySelector('.ly-src.is-held')?.focus();
    }
  }, { signal });
}

export default {
  key: 'x07', name: 'Opposite Pages', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
    if (page === 'menu') return;
    for (const type of ['focusin', 'focusout']) {
      root.addEventListener(type, e => {
        const icon = e.target.closest('.x07-icons a') ?? e.target.querySelector('.obj');
        icon?.classList.toggle('is-held', type === 'focusin');
      }, { signal });
    }
  },
};
