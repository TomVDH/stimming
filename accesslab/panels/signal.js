// @ts-check
// Signal panel: the Signal Stim kitchen sink, in a frame from ../signal.html.
// The frame loads the real shell CSS, which the desk does not load.
// The frame also keeps the live bar's keys and listeners off the desk.

const STYLE = `
.ks-views { margin-bottom: var(--s-4); }
.ks-frame { display: block; width: 100%; height: 80vh; border: 0; background: var(--bg); }
`;

// The kitchen sink's sections, in page order; one shows at a time.
/** @type {[string, string][]} */
const VIEWS = [['parts', 'Parts'], ['live', 'Live'], ['sheets', 'Sheets'], ['gates', 'Gates'], ['annex', 'Annex'], ['type', 'Type and ink']];
const isView = (/** @type {any} */ v) => VIEWS.some(([id]) => id === v);
let view = 'parts';

/** @type {HTMLIFrameElement | null} */
let frame = null;
/** @type {ResizeObserver | null} */
let ro = null;

/** The frame grows to its page, so the desk keeps one scroll. */
function fit() {
  const f = frame, win = f?.contentWindow, doc = f?.contentDocument;
  if (!f || !win || !doc) return;
  // The frame's vh follows its own height, so the desk lends its vh.
  doc.documentElement.style.setProperty('--ks-vh', `${innerHeight / 100}px`);
  // The body holds only its content, so a short view shrinks the frame.
  // Round up, so a fractional body height leaves no inner scroll.
  const size = () => { f.style.height = `${Math.ceil(doc.body.getBoundingClientRect().height)}px`; };
  ro?.disconnect();
  ro = new win.ResizeObserver(size);
  ro.observe(doc.body);
  size();
}

export default {
  id: 'signal',
  label: 'Signal',
  setup(/** @type {any} */ desk) {
    const st = document.createElement('style');
    st.textContent = STYLE;
    document.head.append(st);
    // Old view names open their new views: ink is in Type, Beats is Live.
    const OLD = /** @type {Record<string, string>} */ ({ ink: 'type', beats: 'live' });
    const raw = new URLSearchParams(location.search).get('view') ?? '';
    const kept = desk.keep.get('signal.view', 'parts');
    view = OLD[raw] ?? (isView(raw) ? raw : OLD[kept] ?? kept);
    if (!isView(view)) view = 'parts';
  },
  mount(/** @type {HTMLElement} */ host, /** @type {any} */ it, /** @type {any} */ desk) {
    const row = document.createElement('div');
    row.className = 'bar ks-views';
    row.setAttribute('aria-label', 'Views');
    const draw = () => { row.innerHTML = desk.words(VIEWS, 'data-ks-view', (/** @type {string} */ v) => v === view); };
    draw();
    row.addEventListener('click', e => {
      const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('[data-ks-view]'));
      if (!b?.dataset.ksView || b.dataset.ksView === view) return;
      view = b.dataset.ksView;
      desk.keep.set('signal.view', view);
      const a = new URL(location.href);
      a.searchParams.set('view', view);
      history.replaceState(null, '', a);
      draw();
      frame?.contentWindow?.postMessage({ ks: 'view', id: view }, location.origin);
      // A long view can leave the page below a short one.
      if (row.getBoundingClientRect().top < 0) row.scrollIntoView({ block: 'start' });
    });
    const u = new URL('signal.html', location.href);
    u.searchParams.set('embed', '');
    u.searchParams.set('toy', it.id);
    u.searchParams.set('view', view);
    // ?vs= on the desk passes a candidate page to the gates.
    const vs = new URLSearchParams(location.search).get('vs');
    if (vs) u.searchParams.set('vs', vs);
    frame = Object.assign(document.createElement('iframe'), { className: 'ks-frame', src: u.href, title: 'Signal Stim kitchen sink' });
    frame.addEventListener('load', fit);
    addEventListener('resize', fit);
    host.replaceChildren(row, frame);
  },
  // A new toy re-inks the frame in place; the live bar stays.
  step(/** @type {any} */ it) {
    const win = frame?.isConnected ? frame.contentWindow : null;
    if (!win) return false;
    win.postMessage({ ks: 'toy', id: it.id }, location.origin);
    return true;
  },
  unmount() {
    removeEventListener('resize', fit);
    ro?.disconnect();
    ro = null;
    frame?.remove();
    frame = null;
  },
  status() { return ''; },
  yaml() { return null; },
};
