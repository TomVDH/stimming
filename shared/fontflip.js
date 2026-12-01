// ?fontflip swaps the site's two fonts: B612 takes Iosevka's places, Iosevka takes B612's.
// ?fontflip?alc keeps the all-caps text; it is the default.
// ?fontflip?reg also sets every text in regular case.
// ?fontflip=0 turns it off. The choice lasts for the tab's session.
// This file has no import or export, so it runs both as a plain script and as a module.
(() => {
  const KEY = 'stimming.fontflip';
  // Both ?fontflip?reg and ?fontflip&reg work.
  const toks = location.search.slice(1).split(/[?&]/).map(t => t.split('='));
  const ff = toks.find(t => t[0] === 'fontflip');
  const asked = ff ? (ff[1] === '0' ? '' : toks.some(t => t[0] === 'reg') ? 'reg' : 'alc') : null;
  let mode = asked;
  try {
    if (asked === '') sessionStorage.removeItem(KEY);
    else if (asked) sessionStorage.setItem(KEY, asked);
    mode = sessionStorage.getItem(KEY);
  } catch { /* Without storage, only the address counts. */ }
  if (mode !== 'alc' && mode !== 'reg') return;

  const B612 = ['B612'];
  const SLAB = ['Iosevka Term Slab', 'Iosevka Term Slab Nerd Font', 'SC Slab', 'Iosevka'];

  function flip() {
    if (document.getElementById('fontflip')) return;
    /** @type {{ family: string, weight: string, src: string }[]} */
    const faces = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const r of rules) {
        if (!(r instanceof CSSFontFaceRule)) continue;
        const family = r.style.getPropertyValue('font-family').replace(/["']/g, '').trim();
        // Each url() resolves against its own sheet, so the copy works on every page.
        const base = sheet.href || location.href;
        const src = r.style.getPropertyValue('src').replace(/url\((["']?)([^"')]+)\1\)/g, (_, _q, u) => `url("${new URL(u, base).href}")`);
        faces.push({ family, weight: r.style.getPropertyValue('font-weight') || '400', src });
      }
    }
    const b612 = faces.filter(f => B612.includes(f.family));
    const slab = faces.filter(f => f.family === 'Iosevka Term Slab');
    if (!b612.length || !slab.length) return;
    const css = [];
    // B612 has two weights; each covers the weights around it.
    const range = (/** @type {string} */ w) => (Number(w) >= 700 ? '700 900' : '100 600');
    for (const name of SLAB) for (const f of b612) css.push(`@font-face { font-family: "${name}"; font-weight: ${range(f.weight)}; font-display: swap; src: ${f.src}; }`);
    for (const f of slab) css.push(`@font-face { font-family: "B612"; font-weight: ${f.weight}; font-display: swap; src: ${f.src}; }`);
    if (mode === 'reg') css.push('*, *::before, *::after { text-transform: none !important; }');
    // The last face declared wins, so the flip goes at the end of the page.
    const style = Object.assign(document.createElement('style'), { id: 'fontflip', textContent: css.join('\n') });
    (document.body || document.documentElement).append(style);
    document.documentElement.dataset.fontflip = String(mode);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', flip, { once: true });
  else flip();
})();
