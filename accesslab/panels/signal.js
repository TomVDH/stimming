// @ts-check
// Signal panel: the Signal Stim kitchen sink, in a frame from ../signal.html.
// The frame loads the real shell CSS, which the desk does not load.
// The frame also keeps the live bar's keys and listeners off the desk.

const STYLE = `
.ks-frame { display: block; width: 100%; height: 80vh; border: 0; background: var(--bg); }
`;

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
  const size = () => { f.style.height = `${doc.documentElement.scrollHeight}px`; };
  ro?.disconnect();
  ro = new win.ResizeObserver(size);
  ro.observe(doc.documentElement);
  size();
}

export default {
  id: 'signal',
  label: 'Signal',
  setup() {
    const st = document.createElement('style');
    st.textContent = STYLE;
    document.head.append(st);
  },
  mount(/** @type {HTMLElement} */ host, /** @type {any} */ it) {
    const u = new URL('signal.html', location.href);
    u.searchParams.set('embed', '');
    u.searchParams.set('toy', it.id);
    // ?vs= on the desk passes a candidate page to the gates.
    const vs = new URLSearchParams(location.search).get('vs');
    if (vs) u.searchParams.set('vs', vs);
    frame = Object.assign(document.createElement('iframe'), { className: 'ks-frame', src: u.href, title: 'Signal Stim kitchen sink' });
    frame.addEventListener('load', fit);
    addEventListener('resize', fit);
    host.replaceChildren(frame);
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
