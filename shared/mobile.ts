// One choice per tab covers the menu and every toy.
const KEY = 'stimming.mobile.continue';
let started = false;

export function phoneBlock(): void {
    if (started) return;
    started = true;
    const query = new URLSearchParams(location.search);
    const forced = query.has('phone');
    // A ?dev page skips the notice; ?phone still forces it.
    if (!forced && query.has('dev')) return;
    const phone = matchMedia('(pointer: coarse) and (max-width: 599px), (pointer: coarse) and (max-height: 599px)');
    if (!forced && !phone.matches) return;
    try { if (!forced && sessionStorage.getItem(KEY) === '1') return; } catch { /* Storage can be unavailable. */ }

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('./mobile.css', import.meta.url).href;
    const dialog = document.createElement('dialog');
    dialog.className = 'stim-phone';
    dialog.setAttribute('aria-labelledby', 'stim-phone-h');
    dialog.setAttribute('aria-describedby', 'stim-phone-copy');
    dialog.innerHTML = `<div class="stim-phone-content">
      <div class="stim-phone-window" aria-hidden="true"><span>stimmings</span><i></i><i></i><i></i></div>
      <h2 id="stim-phone-h">Mobile is<br>under construction.</h2>
      <p id="stim-phone-copy">The mobile experience is still unpredictable and messy. Layouts and controls may break.</p>
      <button type="button" autofocus>Continue on mobile <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20"><path d="M4 16 16 4M5 4h11v11" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button>
    </div>`;
    const close = (remember: boolean) => {
        if (remember) {
            try { sessionStorage.setItem(KEY, '1'); } catch { /* Continue without storage. */ }
        }
        dialog.close();
        dialog.remove();
        document.documentElement.classList.remove('stim-phone-on');
        phone.removeEventListener('change', resize);
        window.removeEventListener('keydown', guardKeys, true);
        window.removeEventListener('keyup', guardKeys, true);
    };
    const resize = () => { if (!forced && !phone.matches) close(false); };
    // Native modality blocks pointer input and preserves existing inert states.
    const guardKeys = (event: KeyboardEvent) => {
        if (dialog.open) event.stopImmediatePropagation();
    };
    dialog.querySelector('button')!.addEventListener('click', () => close(true));
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(true); });
    phone.addEventListener('change', resize);
    const show = () => {
        if (!dialog.isConnected || dialog.open) return;
        if (!forced && !phone.matches) { close(false); return; }
        document.documentElement.classList.add('stim-phone-on');
        dialog.showModal();
        window.addEventListener('keydown', guardKeys, true);
        window.addEventListener('keyup', guardKeys, true);
    };
    css.addEventListener('load', show, { once: true });
    css.addEventListener('error', show, { once: true });
    document.body.append(dialog);
    document.head.append(css);
}
