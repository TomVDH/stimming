// The Shader bench's quick tips: anything in the bench panel with a title shows a tip. Import it for its effect.
// Moved from the page's inline script with no change (stimming-xx3m).
// A quick tip for anything in the bench panel with a title (Tom, 2026-12-08: "pls add little tooltips for all").
// The title moves to data-tip, so the browser's slow tooltip does not show as well.
const tipBox = Object.assign(document.createElement('div'), { className: 'tip', hidden: true, role: 'tooltip' });
document.body.append(tipBox);
let tipAt = 0;
function tipShow(el) {
  if (el.title) { el.dataset.tip = el.title; el.removeAttribute('title'); }
  clearTimeout(tipAt);
  tipAt = setTimeout(() => {
    tipBox.textContent = el.dataset.tip;
    tipBox.hidden = false;
    const r = el.getBoundingClientRect(), w = tipBox.offsetWidth, h = tipBox.offsetHeight;
    const x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    tipBox.style.left = `${x}px`;
    tipBox.style.top = `${r.bottom + 6 + h > innerHeight ? r.top - h - 6 : r.bottom + 6}px`;
  }, 180);
}
function tipHide() { clearTimeout(tipAt); tipBox.hidden = true; }
const tipOf = e => e.target.closest?.('#pBench [title], #pBench [data-tip]');
document.addEventListener('pointerover', e => { const el = tipOf(e); if (el) tipShow(el); else tipHide(); });
document.addEventListener('focusin', e => { const el = tipOf(e); if (el) tipShow(el); else tipHide(); });
document.addEventListener('pointerdown', tipHide);
document.addEventListener('focusout', tipHide);

