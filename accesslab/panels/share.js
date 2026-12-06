// @ts-check
// Share panel: the toy's 1200 x 630 share card, from accesslab/share-card.js.
// The icon is the toy's emblem as a luminance mask in white.
import { drawCard, drawMainCard } from '../share-card.js';
import { projectDraftToy } from '../inventory-model.js';

const INV = 'stimming.inventory.';

const STYLE = `
.sh-wrap { display: grid; gap: 12px; }
/* The frame keeps the card's 1200 x 630 shape at any width. */
.sh-frame { position: relative; width: 100%; max-width: 1200px; aspect-ratio: 1200 / 630; overflow: hidden; border-radius: var(--r-stage); box-shadow: 0 0 0 1px var(--line); }
.sh-frame > .sh-host { position: absolute; left: 0; top: 0; width: 1200px; height: 630px; transform-origin: 0 0; }
.sh-note { margin: 0; color: var(--muted); font: 400 13px/1.4 var(--sans); }
`;

/** @type {ResizeObserver | null} */
let ro = null;
let gen = 0;
let showDraft = true;
let showMain = false;
/** @type {any} */
let currentItem = null;
/** @type {HTMLElement | null} */
let hostRef = null;

function readDraft(/** @type {string} */ id) {
  try { return JSON.parse(localStorage.getItem(INV + id) || 'null'); } catch { return null; }
}

function renderShare() {
  const host = hostRef, it = currentItem;
  if (!host || !it) return;
  const my = ++gen;
  const unlisted = it.group === 'unlisted';
  const { toy: draftToy, hasEdits } = unlisted ? { toy: it.raw, hasEdits: false } : projectDraftToy(it.raw, readDraft(it.id));
  const useDraft = showDraft && hasEdits && !showMain;
  const activeToy = useDraft ? draftToy : it.raw;
  const cardTarget = showMain ? 'main' : it.id;

  const bar = `<div class="bar">`
    + `<button class="w" type="button" data-sh="draft" aria-pressed="${useDraft}"${hasEdits && !showMain ? '' : ' disabled'} title="${hasEdits ? 'Preview unsaved Feedback copy, accent, emblem and tech edits' : 'No unsaved Feedback edits on this toy'}">Draft edits</button>`
    + `<span class="sl">/</span>`
    + `<button class="w" type="button" data-sh="main" aria-pressed="${showMain}">Main card</button>`
    + `<span class="sl">/</span>`
    + `<a class="w" href="card.html?toy=${encodeURIComponent(cardTarget)}" target="_blank" rel="noopener">Open full card ↗</a>`
    + `<span class="sl">/</span>`
    + `<a class="w" href="../docs/qa/share-cards/preview.html" target="_blank" rel="noopener">Sample page ↗</a>`
    + `</div>`;

  if (unlisted && !showMain) {
    ro?.disconnect();
    ro = null;
    host.innerHTML = `<div class="sh-wrap">${bar}<p class="sh-note">Not in toys.json yet, so no emblem and no card.</p></div>`;
    return;
  }

  let frame = /** @type {HTMLElement | null} */ (host.querySelector('.sh-frame'));
  let inner = /** @type {HTMLElement | null} */ (host.querySelector('.sh-host'));
  if (!frame || !inner) {
    host.innerHTML = `<div class="sh-wrap">${bar}<div class="sh-frame"><div class="sh-host"></div></div></div>`;
    frame = /** @type {HTMLElement} */ (host.querySelector('.sh-frame'));
    inner = /** @type {HTMLElement} */ (host.querySelector('.sh-host'));
    ro?.disconnect();
    // The card draws at full size; the frame scales it to fit.
    ro = new ResizeObserver(() => {
      if (frame && inner) inner.style.transform = `scale(${frame.clientWidth / 1200})`;
    });
    ro.observe(frame);
  } else {
    const oldBar = host.querySelector('.bar');
    if (oldBar) oldBar.outerHTML = bar;
  }

  const draw = showMain ? drawMainCard(inner) : drawCard(inner, it.id, activeToy);
  draw.catch(() => { if (my === gen && inner) inner.textContent = 'The card did not draw.'; });
}

export default {
  id: 'share',
  label: 'Share',
  setup(/** @type {any} */ d) {
    const st = document.createElement('style');
    st.textContent = STYLE;
    document.head.append(st);
    const panelHost = d.$('panel');
    panelHost.addEventListener('click', (/** @type {Event} */ e) => {
      if (panelHost !== hostRef) return;
      const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('[data-sh]'));
      if (!b) return;
      if (b.dataset.sh === 'draft') showDraft = !showDraft;
      if (b.dataset.sh === 'main') showMain = !showMain;
      renderShare();
    });
  },
  mount(/** @type {HTMLElement} */ host, /** @type {any} */ it) {
    hostRef = host;
    currentItem = it;
    renderShare();
  },
  step(/** @type {any} */ it) {
    if (!hostRef?.isConnected) return false;
    currentItem = it;
    renderShare();
    return true;
  },
  unmount() {
    gen++;
    hostRef = null;
    currentItem = null;
    ro?.disconnect();
    ro = null;
  },
  status() { return ''; },
  yaml() { return null; },
};
