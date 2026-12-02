// @ts-check
// Feedback preview icons, accent tokens, and temporary iframe DOM patching.
import { parseOklch } from './accent.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const EYE_IDLE_TITLE = 'Reflected in toy preview';
const EYE_LIVE_TITLE = 'Active in toy preview';

/**
 * Builds an SVG preview eye icon in the SVG namespace.
 * @param {boolean} [live]
 * @param {Document} [doc]
 */
export function createPreviewEye(live = false, doc = document) {
  const eye = doc.createElementNS(SVG_NS, 'svg');
  eye.setAttribute('viewBox', '0 0 24 24');
  eye.setAttribute('aria-hidden', 'true');
  eye.classList.add('ctl-previewEye');
  if (live) eye.classList.add('is-live');
  const title = doc.createElementNS(SVG_NS, 'title');
  title.textContent = live ? EYE_LIVE_TITLE : EYE_IDLE_TITLE;
  const path = doc.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z');
  const iris = doc.createElementNS(SVG_NS, 'circle');
  iris.setAttribute('cx', '12');
  iris.setAttribute('cy', '12');
  iris.setAttribute('r', '2.5');
  eye.append(title, path, iris);
  return eye;
}

/**
 * Updates live state and tooltip on every preview eye under root.
 * @param {ParentNode} root
 * @param {boolean} live
 */
export function syncPreviewEyes(root, live) {
  for (const eye of root.querySelectorAll('.ctl-previewEye')) {
    eye.classList.toggle('is-live', live);
    const title = eye.querySelector('title');
    if (title) title.textContent = live ? EYE_LIVE_TITLE : EYE_IDLE_TITLE;
  }
}

/**
 * Computes Signal Stim accent CSS tokens with a 4.5:1 contrast fallback.
 * @param {string | null | undefined} accent
 */
export function computeAccentVars(accent) {
  const raw = accent || 'var(--fg)';
  const stops = raw.match(/oklch\([^)]*\)/gi) || [];
  const gradient = raw.includes('gradient(');
  const img = gradient ? raw : `linear-gradient(${raw}, ${raw})`;
  let fill = img;
  let on = 'var(--bg)';
  const contrast = (/** @type {string} */ value) => {
    const l = parseOklch(value)?.l;
    return l == null ? 21 : (l ** 3 + 0.05) / 0.0541;
  };
  if (stops.length && Math.min(...stops.map(contrast)) < 4.5) {
    const best = stops.reduce((a, b) => ((parseOklch(a)?.l || 0) > (parseOklch(b)?.l || 0) ? a : b));
    fill = `linear-gradient(${best}, ${best})`;
    if (contrast(best) < 4.5) on = 'var(--fg)';
  }
  return {
    ink: stops[0] && gradient ? stops[0] : raw,
    img,
    fill,
    on,
  };
}

/**
 * Projects current review record edits into a preview payload.
 * @param {any} rec
 * @param {any} [baseToy]
 */
export function buildPreviewSpec(rec, baseToy = {}) {
  const meta = rec?.meta || {};
  const controls = rec?.controls || {};
  const observed = controls.observed || {};
  const edits = controls.edits || {};
  const obsPanel = observed.panel || {};
  const editPanel = edits.panel || {};

  const hasHelpEdit = editPanel.helpQuip !== null && editPanel.helpQuip !== undefined;
  const helpQuip = hasHelpEdit
    ? String(editPanel.helpQuip || '')
    : String(obsPanel.helpQuip ?? baseToy.helpQuip ?? '');

  const info = {
    ...baseToy,
    name: meta.name ?? baseToy.name ?? '',
    nl: meta.nl ?? baseToy.nl ?? '',
    ipa: meta.ipa ?? baseToy.ipa ?? '',
    tag: meta.tag ?? baseToy.tag ?? '',
    tagNl: meta.tagNl ?? baseToy.tagNl ?? '',
    accent: meta.accent || baseToy.accent || '',
    helpQuip,
  };

  const obsIndex = Array.isArray(observed.index) ? observed.index : [];
  const curIndex = Array.isArray(edits.index) ? edits.index : obsIndex;
  const manual = ['manual', 'own'].includes(observed.source || '');

  /** @type {{ obs: any, cur: any } | null} */
  let choice = null;
  /** @type {{ obs: any, cur: any } | null} */
  let slider = null;
  /** @type {{ obs: any, cur: any } | null} */
  let quality = null;
  /** @type {{ obs: any, cur: any } | null} */
  let reset = null;
  /** @type {{ obs: any, cur: any }[]} */
  const actions = [];
  /** @type {{ obs: any, cur: any }[]} */
  const settings = [];
  /** @type {any[]} */
  const addedSettings = [];

  // Observed rows map by index position so id edits keep their target.
  const limit = Math.max(obsIndex.length, curIndex.length);
  for (let i = 0; i < limit; i++) {
    const obs = manual ? null : (obsIndex[i] || null);
    const cur = curIndex[i] || null;
    if (!cur) continue;
    const ref = obs || cur;
    if (obs) {
      if (ref.kind === 'choice' && !choice) choice = { obs, cur };
      else if (ref.kind === 'action' && ref.location === 'bar') actions.push({ obs, cur });
      else if (ref.kind === 'slider') slider = { obs, cur };
      else if (ref.kind === 'setting' && ref.location === 'settings') settings.push({ obs, cur });
      else if (ref.location === 'system' && ref.id === 'quality') quality = { obs, cur };
      else if (ref.location === 'system' && ref.id === 'reset') reset = { obs, cur };
    } else if (!cur.delete && cur.location === 'settings') {
      addedSettings.push(cur);
    }
  }

  const rawEntries = Array.isArray(editPanel.entries) ? editPanel.entries : (Array.isArray(obsPanel.entries) ? obsPanel.entries : []);
  const entriesEdited = Array.isArray(editPanel.entries) || manual;
  const helpEntries = rawEntries
    .filter((/** @type {any} */ row) => row && !row.delete && (String(row.input || '').trim() || String(row.label || '').trim()))
    .map((/** @type {any} */ row) => ({ input: String(row.input || ''), label: String(row.label || '') }));

  return {
    info,
    controls: { choice, actions, slider, settings, quality, reset, addedSettings },
    help: { quipEdited: hasHelpEdit, entriesEdited, entries: helpEntries },
  };
}

/**
 * Updates the toy intro card in place inside a preview document.
 * @param {Document} doc
 * @param {any} info
 */
export function patchIntroDOM(doc, info) {
  const intro = /** @type {HTMLElement | null} */ (doc.querySelector('.intro'));
  const text = intro?.querySelector('.intro-text');
  const name = text?.querySelector('.intro-name');
  if (!intro || !text || !name) return;
  if (name.textContent !== info.name) name.textContent = String(info.name ?? '');
  const accent = String(info.accent || '');
  if (accent) intro.style.setProperty('--ink', accent);
  const nls = [...text.querySelectorAll('.intro-nl')];
  const nl = nls[0] || null;
  for (let i = 1; i < nls.length; i++) nls[i].remove();
  let nlLine = nl;
  if (info.nl) {
    nlLine = nl || doc.createElement('span');
    nlLine.className = 'intro-nl';
    nlLine.setAttribute('lang', 'nl');
    if (nlLine.textContent !== `${info.nl}${info.ipa ? ` /${info.ipa}/` : ''}`) {
      nlLine.replaceChildren(doc.createTextNode(`${info.nl}${info.ipa ? ' ' : ''}`));
      if (info.ipa) {
        const ipa = doc.createElement('span');
        ipa.className = 'ipa';
        ipa.textContent = `/${info.ipa}/`;
        nlLine.append(ipa);
      }
    }
    if (name.nextElementSibling !== nlLine) name.after(nlLine);
  } else {
    nl?.remove();
    nlLine = null;
  }
  const enTags = [...text.querySelectorAll('.intro-tag:not(.intro-tag--nl)')];
  const nlTags = [...text.querySelectorAll('.intro-tag--nl')];
  for (let i = 1; i < enTags.length; i++) enTags[i].remove();
  for (let i = 1; i < nlTags.length; i++) nlTags[i].remove();
  const english = enTags[0] || null;
  const dutch = nlTags[0] || null;
  const setTag = (
    /** @type {Element | null} */ existing,
    /** @type {string | null | undefined} */ value,
    /** @type {string} */ cls,
    /** @type {string} */ lang,
    /** @type {Element} */ after,
  ) => {
    if (!value) { existing?.remove(); return null; }
    const tag = existing || doc.createElement('span');
    tag.className = cls;
    tag.setAttribute('lang', lang);
    if (tag.textContent !== value) tag.textContent = value;
    if (after.nextElementSibling !== tag) after.after(tag);
    return tag;
  };
  const anchor = text.querySelector('.intro-sub') || nlLine || name;
  const en = setTag(english, info.tag, 'intro-tag', 'en', anchor);
  setTag(dutch, info.tagNl, 'intro-tag intro-tag--nl', 'nl', en || anchor);
}

/** @param {HTMLElement | null} el @param {boolean} hidden */
function setPreviewHidden(el, hidden) {
  if (!el) return;
  if (hidden) {
    if (!el.dataset.fbHidden) {
      el.dataset.fbOrigDisplay = el.style.display;
      el.dataset.fbHidden = '1';
    }
    el.style.display = 'none';
    return;
  }
  if (el.dataset.fbHidden) {
    el.style.display = el.dataset.fbOrigDisplay || '';
    delete el.dataset.fbHidden;
    delete el.dataset.fbOrigDisplay;
  }
}

/** @param {HTMLElement | null} el @param {string} next @param {boolean} edited */
function setPreviewText(el, next, edited) {
  if (!el) return;
  if (el.dataset.fbOrig === undefined) el.dataset.fbOrig = el.textContent || '';
  const target = edited ? next : el.dataset.fbOrig;
  if (el.textContent !== target) el.textContent = target;
}

/**
 * Patches Signal Stim accent, controls, settings, and Help inside a preview document.
 * @param {Document} doc
 * @param {ReturnType<typeof buildPreviewSpec>} spec
 * @param {(input: string, mobile: boolean) => HTMLElement} renderHelpInput
 */
export function patchSignalDOM(doc, spec, renderHelpInput) {
  const layer = /** @type {(HTMLElement & { __fbSpec?: ReturnType<typeof buildPreviewSpec> }) | null} */ (doc.querySelector('.sg-ui'));
  if (!layer) return false;
  layer.__fbSpec = spec;

  // Apply accent tokens directly because Signal Stim caches toys.json once.
  const vars = computeAccentVars(spec.info.accent);
  layer.style.setProperty('--acc-ink', vars.ink);
  layer.style.setProperty('--acc-img', vars.img);
  layer.style.setProperty('--acc-fill', vars.fill);
  layer.style.setProperty('--acc-on', vars.on);

  const home = layer.querySelector('.sg-home a, .sg-home');
  if (home && spec.info.name) {
    home.setAttribute('aria-label', `${spec.info.name}. Back to the main menu`);
  }

  // Patch Bar choice segments, picker button, and pick sheet options.
  const choice = spec.controls.choice;
  if (choice) {
    const deleted = Boolean(choice.cur?.delete);
    const seg = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-bar .sg-seg.sg-wide'));
    const pick = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-bar .sg-pick'));
    setPreviewHidden(seg, deleted);
    setPreviewHidden(pick, deleted);
    if (pick && choice.cur?.label) pick.setAttribute('aria-label', choice.cur.label);
    const pickSheet = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-sheet--pick:not(.sg-tray)'));
    const sheetHead = /** @type {HTMLElement | null} */ (pickSheet?.querySelector('.sg-sheet-hd') || null);
    if (sheetHead && choice.cur?.label) {
      setPreviewText(sheetHead, choice.cur.label, choice.cur.label !== choice.obs?.label);
    }
    const opts = choice.cur?.options || [];
    const obsOpts = choice.obs?.options || [];
    const segBtns = /** @type {NodeListOf<HTMLElement>} */ (seg ? seg.querySelectorAll(':scope > button') : []);
    const gridBtns = /** @type {NodeListOf<HTMLElement>} */ (pickSheet ? pickSheet.querySelectorAll('.sg-grid > button.sg-opt') : []);
    opts.forEach((/** @type {any} */ opt, /** @type {number} */ i) => {
      const edited = opt.label !== obsOpts[i]?.label;
      setPreviewText(/** @type {HTMLElement | null} */ (segBtns[i]?.querySelector('span') || null), opt.label, edited);
      setPreviewText(/** @type {HTMLElement | null} */ (gridBtns[i]?.querySelector('span') || null), opt.label, edited);
      if (gridBtns[i]?.getAttribute('aria-pressed') === 'true' || segBtns[i]?.getAttribute('aria-pressed') === 'true') {
        setPreviewText(/** @type {HTMLElement | null} */ (pick?.querySelector('span') || null), opt.label, edited);
      }
    });
  }

  // Patch Bar actions by observed order without overwriting live dynamic values.
  const actBtns = /** @type {NodeListOf<HTMLElement>} */ (layer.querySelectorAll('.sg-bar .sg-act'));
  const traySheets = /** @type {NodeListOf<HTMLElement>} */ (layer.querySelectorAll('.sg-sheet.sg-tray'));
  let trayIdx = 0;
  spec.controls.actions.forEach((entry, i) => {
    const btn = actBtns[i];
    if (!btn) return;
    setPreviewHidden(btn, Boolean(entry.cur?.delete));
    const edited = entry.cur?.label !== entry.obs?.label;
    setPreviewText(/** @type {HTMLElement | null} */ (btn.querySelector('span') || null), entry.cur?.label || '', edited);
    if (entry.obs?.options) {
      const tray = traySheets[trayIdx++];
      const curOpts = entry.cur?.options || [];
      const obsOpts = entry.obs?.options || [];
      const trayBtns = /** @type {NodeListOf<HTMLElement>} */ (tray ? tray.querySelectorAll('.sg-grid > button.sg-opt') : []);
      curOpts.forEach((/** @type {any} */ opt, /** @type {number} */ oi) => {
        setPreviewText(/** @type {HTMLElement | null} */ (trayBtns[oi]?.querySelector('span') || null), opt.label, opt.label !== obsOpts[oi]?.label);
      });
    }
  });

  // Patch main slider in both the bar and narrow settings sheet.
  const slider = spec.controls.slider;
  if (slider) {
    const edited = slider.cur?.label !== slider.obs?.label;
    const barSlider = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-bar .sg-main > .sg-slider'));
    const sheetSlider = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-sheet--rows:not(.sg-sheet--how) .sg-row--main'));
    setPreviewHidden(barSlider, Boolean(slider.cur?.delete));
    setPreviewHidden(sheetSlider, Boolean(slider.cur?.delete));
    setPreviewText(/** @type {HTMLElement | null} */ (barSlider?.querySelector('span') || null), slider.cur?.label || '', edited);
    setPreviewText(/** @type {HTMLElement | null} */ (sheetSlider?.querySelector('span') || null), slider.cur?.label || '', edited);
  }

  // Patch Settings sheet rows, deletions, and newly added rows.
  const rowsHost = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-sheet--rows:not(.sg-sheet--how) .sg-rows'));
  if (rowsHost) {
    const nativeRows = /** @type {HTMLElement[]} */ ([...rowsHost.querySelectorAll(':scope > .sg-row:not(.sg-row--main):not([data-fb-added])')]);
    const ordered = [
      ...spec.controls.settings,
      ...(spec.controls.quality ? [spec.controls.quality] : []),
      ...(spec.controls.reset ? [spec.controls.reset] : []),
    ];
    ordered.forEach((entry, i) => {
      const rowEl = nativeRows[i];
      if (!rowEl) return;
      setPreviewHidden(rowEl, Boolean(entry.cur?.delete));
      const edited = entry.cur?.label !== entry.obs?.label;
      if (entry.obs?.id === 'reset') {
        setPreviewText(/** @type {HTMLElement | null} */ (rowEl.querySelector('.sg-word') || null), entry.cur?.label || 'Reset', edited);
      } else {
        setPreviewText(/** @type {HTMLElement | null} */ (rowEl.querySelector(':scope > span') || null), entry.cur?.label || '', edited);
      }
      if (Array.isArray(entry.cur?.options)) {
        const segBtns = /** @type {NodeListOf<HTMLElement>} */ (rowEl.querySelectorAll(':scope > .sg-seg > button'));
        const obsOpts = entry.obs?.options || [];
        entry.cur.options.forEach((/** @type {any} */ opt, /** @type {number} */ oi) => {
          setPreviewText(/** @type {HTMLElement | null} */ (segBtns[oi]?.querySelector('span') || null), opt.label, opt.label !== obsOpts[oi]?.label);
        });
      }
    });

    // Rebuild lightweight preview rows only when added settings change.
    const addedKey = JSON.stringify(spec.controls.addedSettings.map(a => [a.id, a.label, a.options || null]));
    if (rowsHost.dataset.fbAddedKey !== addedKey) {
      rowsHost.dataset.fbAddedKey = addedKey;
      for (const stale of rowsHost.querySelectorAll(':scope > [data-fb-added]')) stale.remove();
      for (const added of spec.controls.addedSettings) {
        const row = doc.createElement('div');
        row.className = 'sg-row';
        row.dataset.fbAdded = '1';
        const label = doc.createElement('span');
        label.textContent = added.label || added.id || 'New setting';
        const badge = doc.createElement('span');
        badge.style.opacity = '0.55';
        badge.textContent = added.options?.length ? added.options.map((/** @type {any} */ o) => o.label || o.value).filter(Boolean).join(' / ') : 'Preview';
        row.append(label, badge);
        rowsHost.append(row);
      }
    }
  }

  // Patch How to play pane 1 quip and pane 2 rows.
  const howSheet = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-sheet--how'));
  if (howSheet) {
    const syncQuip = (/** @type {boolean} */ resetStep) => {
      const active = layer.__fbSpec;
      if (!active) return;
      const quipEl = /** @type {HTMLElement | null} */ (howSheet.querySelector('.sg-quip'));
      if (!quipEl) return;
      const text = active.info.helpQuip || '';
      if (quipEl.textContent !== text) quipEl.textContent = text;
      const hasTwo = Boolean(text);
      if (howSheet.hasAttribute('data-two') !== hasTwo) howSheet.toggleAttribute('data-two', hasTwo);
      if (resetStep) {
        const nextStep = hasTwo ? '1' : '2';
        if (howSheet.dataset.step !== nextStep) howSheet.dataset.step = nextStep;
      } else if (!hasTwo && howSheet.dataset.step === '1') {
        howSheet.dataset.step = '2';
      }
    };
    syncQuip(false);

    // Bubble listener overrides Signal Stim's cached toy.helpQuip on open.
    const helpBtn = /** @type {HTMLElement | null} */ (layer.querySelector('.sg-sys button[aria-label="How to play"]'));
    if (helpBtn && !helpBtn.dataset.fbBound) {
      helpBtn.dataset.fbBound = '1';
      helpBtn.addEventListener('click', () => {
        if (!howSheet.hidden) syncQuip(true);
      });
    }

    const howList = /** @type {HTMLElement | null} */ (howSheet.querySelector('.sg-how'));
    if (howList) {
      if (howList.dataset.fbOrigHtml === undefined) howList.dataset.fbOrigHtml = howList.innerHTML;
      const entriesKey = spec.help.entriesEdited ? JSON.stringify(spec.help.entries) : '';
      if (howList.dataset.fbEntriesKey !== entriesKey) {
        howList.dataset.fbEntriesKey = entriesKey;
        if (spec.help.entriesEdited) {
          const rows = spec.help.entries.map((/** @type {{ input: string, label: string }} */ entry) => {
            const row = doc.createElement('div');
            row.className = 'sg-how-row';
            const inputNode = doc.importNode(renderHelpInput(entry.input, false), true);
            inputNode.setAttribute('role', 'img');
            inputNode.setAttribute('aria-label', entry.input.toLowerCase());
            const verb = doc.createElement('span');
            verb.textContent = entry.label;
            row.append(inputNode, verb);
            return row;
          });
          howList.replaceChildren(...rows);
        } else if (howList.innerHTML !== howList.dataset.fbOrigHtml) {
          howList.innerHTML = howList.dataset.fbOrigHtml;
        }
      }
    }
  }

  return true;
}
