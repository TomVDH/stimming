// A segmented control: buttons on a track and one indicator that slides to the active one.
export function createSeg({ label, role = 'group' }: { label: string; role?: string }) {
  const el = document.createElement('div');
  el.className = 'seg';
  el.setAttribute('role', role);
  el.setAttribute('aria-label', label);
  const ind = document.createElement('span');
  ind.className = 'ind';
  el.append(ind);
  return {
    el,
    // Moves the indicator under the button, or hides it when none is active.
    point(btn: HTMLElement | null) {
      ind.style.opacity = btn ? '1' : '0';
      if (!btn) return;
      ind.style.width = `${btn.offsetWidth}px`;
      ind.style.transform = `translateX(${btn.offsetLeft}px)`;
    },
  };
}
