// Probe: a name rail for the Signal bar (stimming-bifv).
// ?row2 shows it; ?style=top or bottom places it; the backslash key swaps.
// The rail grows out of the slashes and names each control left of them.
// It shows while the bar is in use and goes back into the slashes after.

const STYLES = ['top', 'bottom'];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const F = 33;

const CSS = `
.sg-rail { position: absolute; z-index: 3; height: 9px; pointer-events: none; color: var(--fg); clip-path: inset(-6px 0 -6px calc((1 - var(--k, 0)) * 100%)); }
.sg-rail > i { position: absolute; top: 4px; height: 1px; background: currentColor; opacity: 0.45; }
.sg-rail > b { position: absolute; top: 0; font: 800 9px/9px var(--slab); letter-spacing: 0.18em; text-transform: uppercase; white-space: nowrap; opacity: 0.6; -webkit-text-stroke: var(--edge) var(--ink); paint-order: stroke fill; }
.sg-rail > b.is-on { opacity: 1; color: var(--fg); }
.sg-rail > b.is-hit { opacity: 1; color: #fff; }
/* Each bracket end drops straight down toward its control. */
.sg-rail > s { position: absolute; top: 4px; width: 1px; height: 6px; background: currentColor; opacity: 0.45; }
.sg-rail[data-at="bottom"] > s { top: -1px; }
`;

const plain = html => String(html ?? '').replace(/<[^>]+>/g, '').trim();

export function row2(layer, bar, spec) {
  if (!document.getElementById('sg-row2-css'))
    document.head.append(Object.assign(document.createElement('style'), { id: 'sg-row2-css', textContent: CSS }));
  layer.querySelector('.sg-rail')?.remove();
  const rail = document.createElement('div');
  rail.className = 'sg-rail';
  rail.setAttribute('aria-hidden', 'true');
  layer.append(rail);

  let at = new URLSearchParams(location.search).get('style');
  if (!STYLES.includes(at))
    at = STYLES[0];

  // Each named control: the choice, then every action but Reset.
  const named = () => {
    const out = [];
    const pick = [...bar.querySelectorAll('.sg-pick, .sg-seg')].find(el => el.offsetWidth);
    if (pick && spec.choice)
      out.push({ el: pick, name: spec.choice.label || 'Pick' });
    const acts = bar.querySelectorAll('.sg-act');
    (spec.actions || []).forEach((a, i) => {
      const el = acts[i];
      if (el?.offsetWidth)
        out.push({ el, name: a.tray?.title || a.noun || a.verb });
    });
    // A control whose own words already say its name takes no label.
    const stem = w => w.toLowerCase().replace(/s$/, '');
    return out.filter(p => !plain(p.el.textContent).toLowerCase().includes(stem(plain(p.name))));
  };

  // The rail takes its places from the bar's own boxes, on events only.
  let parts = [];
  const layout = () => {
    const L = layer.getBoundingClientRect();
    const sys = bar.querySelector('.sg-sys')?.getBoundingClientRect();
    parts = named();
    if (!parts.length || !sys)
      return;
    const first = parts[0].el.getBoundingClientRect();
    const b = bar.getBoundingClientRect();
    const x0 = first.left - L.left + 4;
    const x1 = sys.left - L.left;
    rail.dataset.at = at;
    rail.style.left = `${x0}px`;
    rail.style.width = `${x1 - x0}px`;
    rail.style.top = `${(at === 'top' ? b.top - 8 : b.bottom - 6) - L.top}px`;
    rail.replaceChildren();
    const add = (tag, x, w) => { const el = document.createElement(tag); el.style.left = `${x}px`; if (w != null) el.style.width = `${w}px`; rail.append(el); return el; };
    for (const p of parts) {
      // One bracket per control: the name centred, a line each side, an end that drops.
      const r = p.el.getBoundingClientRect();
      const a = r.left - L.left + 6 - x0, z = r.right - L.left - 6 - x0;
      const tag = add('b', 0);
      tag.textContent = plain(p.name);
      const w = tag.offsetWidth, mid = (a + z) / 2;
      tag.style.left = `${mid - w / 2}px`;
      p.tag = tag;
      add('i', a, Math.max(0, mid - w / 2 - 5 - a));
      add('i', mid + w / 2 + 3, Math.max(0, z - mid - w / 2 - 3));
      add('s', a);
      add('s', z);
    }
    mark();
  };

  // The pointed or open control's name takes the toy's ink.
  let pointed = null;
  const mark = () => parts.forEach(p => p.tag?.classList.toggle('is-on', p.el === pointed || p.el.getAttribute('aria-expanded') === 'true'));

  // In: the rail wipes out of the slashes, leftward, in four frames.
  // Out: it goes back into them in two. A newer run stops the old one.
  let run = 0, shown = false;
  const go = async list => {
    const me = ++run;
    for (const v of list) {
      if (me !== run)
        return;
      rail.style.setProperty('--k', v);
      await new Promise(r => setTimeout(r, F));
    }
  };
  const show = on => {
    if (on === shown)
      return;
    shown = on;
    if (on)
      layout();
    go(RM.matches ? [on ? 1 : 0] : on ? [0.12, 0.4, 0.78, 1] : [0.35, 0]);
  };

  // Only the controls left of the slashes call the rail: pointed, focused, or with a tray open.
  const PLAY = ':scope > .sg-grp:not(.sg-sys, .sg-read)';
  const inUse = () => !bar.hasAttribute('data-off') && [...bar.querySelectorAll(PLAY)].some(g => g.matches(':hover') || !!g.querySelector(':focus-visible, [aria-expanded="true"]'));
  let leaveTimer = 0, teaching = false;
  const check = () => {
    clearTimeout(leaveTimer);
    if (inUse())
      return show(true);
    if (teaching)
      return;
    // A short wait keeps the rail while the pointer crosses a gap.
    leaveTimer = setTimeout(() => show(inUse()), 300);
  };
  bar.addEventListener('pointerover', check);
  bar.addEventListener('pointerleave', check);
  bar.addEventListener('focusin', check);
  bar.addEventListener('focusout', check);
  bar.addEventListener('pointerover', e => {
    pointed = parts.find(p => p.el.contains(e.target))?.el ?? null;
    mark();
  });
  // A press lights its name white for two frames.
  bar.addEventListener('pointerdown', e => {
    const p = parts.find(p => p.el.contains(e.target));
    if (!p?.tag)
      return;
    p.tag.classList.add('is-hit');
    setTimeout(() => p.tag.classList.remove('is-hit'), RM.matches ? 0 : 2 * F);
  });
  new MutationObserver(() => { check(); mark(); }).observe(bar, { attributes: true, subtree: true, attributeFilter: ['data-off', 'aria-expanded'] });
  new ResizeObserver(() => { if (shown) layout(); }).observe(bar);

  // The first arrival shows the rail for three seconds, so the names are learnt.
  const teach = new MutationObserver(() => {
    if (bar.hasAttribute('data-off'))
      return;
    teach.disconnect();
    teaching = true;
    setTimeout(() => { show(true); setTimeout(() => { teaching = false; check(); }, 3000); }, 6 * F);
  });
  teach.observe(bar, { attributes: true, attributeFilter: ['data-off'] });

  addEventListener('keydown', e => {
    if (e.key !== '\\' || !bar.isConnected)
      return;
    at = STYLES[(STYLES.indexOf(at) + 1) % STYLES.length];
    shown = false;
    teaching = true;
    show(true);
    setTimeout(() => { teaching = false; check(); }, 1500);
  });
}
