// Start the logo before fetching the icon and renderer modules.
import '../motion.js';
import { phoneBlock } from '../mobile.js';
phoneBlock();
import './wordmark.js';
import './navigation.js';
import { createStartup } from './startup.js';
const root = document.documentElement;
const view = root.dataset.view;
const enabled = ['dial', 'all', 'lab'].includes(view ?? '');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// The icon collection retains its existing unchecked JavaScript boundary.
const iconModule = new URL('./icons-menu.js', import.meta.url).href;
const showLogo = view === 'dial' && !new URLSearchParams(location.search).has('toy');
/** @type {HTMLElement | null} */
let app: HTMLElement | null = null;
/** @type {HTMLDivElement | null} */
let loader: HTMLDivElement | null = null;
/** @type {HTMLDivElement | null} */
let box: HTMLDivElement | null = null;
let waveTimer = 0, removeTimer = 0;
let finishWiggle = () => { };
export const firstWiggle = new Promise(resolve => {
    finishWiggle = () => resolve(undefined);
});
if (!enabled || !showLogo || calm.matches)
    finishWiggle();
function syncMotion() {
    if (calm.matches)
        finishWiggle();
    box?.toggleAttribute('data-calm', calm.matches);
    box?.toggleAttribute('data-hidden', document.hidden);
}
function stopMotionWatch() {
    calm.removeEventListener('change', syncMotion);
    document.removeEventListener('visibilitychange', syncMotion);
}
// Mark original locations before the dial borrows the shelf's nodes.
const borrowed = enabled ? [...document.querySelectorAll('#title, .credit .onno, .shelf .toy')].map(node => {
    const marker = document.createComment('menu home');
    node.before(marker);
    return { node, marker };
}) : [];
let stopFonts = () => { };
export const fontsReady = new Promise(resolve => {
    if (root.dataset.fonts !== 'wait') {
        resolve(undefined);
        return;
    }
    const observer = new MutationObserver(() => {
        if (root.dataset.fonts !== 'wait')
            stopFonts();
    });
    stopFonts = () => { observer.disconnect(); resolve(undefined); };
    observer.observe(root, { attributes: true, attributeFilter: ['data-fonts'] });
});
function restoreShelf() {
    root.dataset.menuFailed = '';
    clearTimeout(waveTimer);
    clearTimeout(removeTimer);
    stopMotionWatch();
    stopFonts();
    finishWiggle();
    for (const { node, marker } of borrowed)
        marker.replaceWith(node);
    loader?.remove();
    box?.remove();
    app?.querySelectorAll('canvas').forEach(canvas => {
        canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    });
    app?.remove();
    delete root.dataset.view;
    delete root.dataset.dial;
    root.classList.remove('js-reveal');
    dispatchEvent(new Event('menu-load-failed'));
}
const state = createStartup({
    onFailure: restoreShelf,
    timeout: Math.max(0, 8000 - (performance.now() - Number(root.dataset.menuStart || 0))),
});
addEventListener('menu-load-failed', () => state.fail());
addEventListener('pageshow', event => {
    if (!event.persisted || root.dataset.menuReady !== 'true')
        return;
    clearTimeout(removeTimer);
    box?.remove();
    loader?.remove();
});
export const menuLoading = {
    get pending() { return state.pending; },
    fail: state.fail,
    /** @param {HTMLElement} target */
    attach(target: HTMLElement) {
        app = target;
        app.inert = true;
        app.dataset.boot = '';
        app.dataset.bootHand = '';
        app.setAttribute('aria-busy', 'true');
        // Keep the logo mounted; moving it restarts CSS animations.
    },
    ready() {
        if (!state.ready())
            return false;
        root.dataset.menuReady = 'true';
        clearTimeout(waveTimer);
        stopMotionWatch();
        for (const { marker } of borrowed)
            marker.remove();
        if (app) {
            app.inert = false;
            app.removeAttribute('aria-busy');
        }
        if (box) {
            if (calm.matches) {
                box.remove();
                loader?.remove();
            }
            else {
                box.classList.replace('is-in', 'is-out');
                removeTimer = window.setTimeout(() => { box?.remove(); loader?.remove(); }, 600);
            }
        }
        if (!box)
            loader?.remove();
        return true;
    },
};
if (enabled && root.dataset.menuFailed === undefined) {
    if (showLogo) {
        loader = Object.assign(document.createElement('div'), { className: 'sm-app sm-loader' });
        loader.setAttribute('role', 'status');
        loader.setAttribute('aria-label', 'Loading');
        loader.innerHTML = '<div class="sm-stage"><div class="sm-dial-wrap"><div class="sm-dial-mid"></div></div></div>';
        box = Object.assign(document.createElement('div'), { className: 'sm-boot is-in' });
        box.setAttribute('aria-hidden', 'true');
        const mark = Object.assign(document.createElement('span'), { className: 'sm-boot-mark' });
        const tilt = [-8, 6, -3, 4, -5, 7, -4, 3, -6];
        const lift = [0.02, -0.04, 0.03, -0.02, 0.04, -0.05, 0.01, -0.03, 0.02];
        document.querySelectorAll('#title .l').forEach((letter, i) => {
            const source = /** @type {HTMLElement} */ letter as HTMLElement;
            const span = document.createElement('span');
            span.textContent = source.textContent;
            span.style.cssText = `--i:${i};--c:${source.style.getPropertyValue('--c')};--w:${source.style.getPropertyValue('--w')};--r:${tilt[i] ?? 0}deg;--y:${lift[i] ?? 0}em`;
            mark.append(span);
        });
        box.append(mark);
        // The last letter completes one full staggered wave.
        const lastLetter = mark.lastElementChild;
        if (!lastLetter)
            finishWiggle();
        lastLetter?.addEventListener('animationend', () => finishWiggle(), { once: true });
        syncMotion();
        calm.addEventListener('change', syncMotion);
        document.addEventListener('visibilitychange', syncMotion);
        loader.querySelector('.sm-dial-mid')?.append(box);
        document.body.append(loader);
        waveTimer = window.setTimeout(() => {
            if (!calm.matches && state.pending)
                box?.classList.add('is-wave');
        }, 1200);
    }
    // Icons must finish drawing before the dial moves their nodes.
    import(iconModule).then(() => {
        if (state.pending)
            return import('./dial.js');
    }).catch(error => { menuLoading.fail(); console.error('Menu startup:', error); });
}
else {
    if (root.dataset.menuFailed !== undefined)
        state.fail();
    else {
        state.ready();
        import(iconModule).catch(error => console.error('Menu icons:', error));
    }
}
