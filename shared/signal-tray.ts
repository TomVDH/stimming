export interface TrayItem {
value: string;
label: string;
group?: string;
preview?: string | Element;
about?: string;
aria?: string;
size?: number;
colour?: string;
children?: TrayItem[];
}
import { UI_FPS, UI_STEP } from './ui-motion.js';
// Signal Stim tray: one ribbon of tiles, group by group, on a band of soft glass.
// Spec: docs/reference/bar.md, Tray. Star Chart's star tray is the reference.
// signal.js builds it from an action's `tray: { ribbon: true }` spec.
const RM = matchMedia('(prefers-reduced-motion: reduce)');
// The Signal sheet beat (signal.ts, land), one entry a frame at UI_FPS: [box split %, scaleY].
const SHEET_OPEN: [number, number][] = [[0, 0.06], [0, 1], [0, 1], [16, 1], [34, 1]];
const SHEET_CLOSE: [number, number][] = [[0, 0.4], [0, 0.06]];
const fr = (/** @type {number} */ n: number) => new Promise(r => setTimeout(r, n * 1000 / UI_FPS));
/**
 * @param {string} tag
 * @param {string} [cls]
 * @param {string} [text]
 */
const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
    const el = document.createElement(tag);
    if (cls)
        el.className = cls;
    if (text != null)
        el.textContent = text;
    return el;
};
let styled = false;
let nextChildrenId = 0;

/**
 * Builds a ribbon tray. It mounts in the bar's layer when it opens.
 * @param {{ layer: HTMLElement, focusBack: HTMLElement, title: string, items: TrayItem[],
 *   get: () => string, onPick: (v: string, tile: HTMLElement) => void, onOpen?: (on: boolean) => void, closeKey?: string, clear?: boolean }} o
 */
export function makeTray(o: {
    layer: HTMLElement;
    focusBack: HTMLElement;
    title: string;
    items: TrayItem[];
    get: () => string;
    onPick: (v: string, tile: HTMLElement) => void;
    onOpen?: (on: boolean) => void;
    closeKey?: string;
    // The glass does not blur: the tray changes the picture itself.
    clear?: boolean;
}) {
    if (!styled) {
        styled = true;
        const link = /** @type {HTMLLinkElement} */ h('link') as HTMLLinkElement;
        link.rel = 'stylesheet';
        link.href = new URL('signal-tray.css', import.meta.url).href;
        document.head.append(link);
    }
    const glass = h('div', 'sgt-glass');
    if (o.clear) glass.dataset.clear = '';
    const el = h('div', 'sg-sheet sgt-tray');
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', o.title);
    // The heading shows only the tile's name.
    const hd = h('div', 'sgt-hd');
    const info = h('div', 'sgt-info');
    info.setAttribute('aria-live', 'polite');
    hd.append(info);
    // A tray whose tiles carry `about` shows it as a line under the name.
    const hasAbout = (items: TrayItem[]): boolean => items.some(s => !!s.about || hasAbout(s.children ?? []));
    const about = hasAbout(o.items) ? h('div', 'sgt-about') : null;
    if (about) {
        hd.classList.add('has-about');
        hd.append(about);
    }
    // The tray's flash box: the sheets' own (`sg-box sg-box--sheet`), so it opens and shuts as they do.
    const sheetFlash = h('i', 'sg-box sg-box--sheet');
    const ribbon = h('div', 'sgt-ribbon');
    const ladder = h('div', 'sgt-ladder');
    // Page arrows at the ends; each shows only where more lies.
    const prev = h('button', 'sgt-page sgt-page--prev', '‹'), next = h('button', 'sgt-page sgt-page--next', '›');
    for (const [b, dir, label] of /** @type {[HTMLButtonElement, number, string][]} */ [[prev, -1, 'Earlier'], [next, 1, 'Later']] as [
        HTMLButtonElement,
        number,
        string
    ][]) {
        b.type = 'button';
        b.setAttribute('aria-label', label);
        b.tabIndex = -1;
        // A page moves three quarters of the ribbon, then settles on a tile.
        b.addEventListener('click', () => springTo(nearest((goal ?? pos) + dir * ladder.clientWidth * 0.75)));
    }
    ribbon.append(prev, ladder, next);
    el.append(hd, ribbon, sheetFlash);
    type TileRef = { b: HTMLButtonElement; s: TrayItem; g: number; depth: number };
    type FocusRef = TileRef & { kind: 'tile' | 'expand'; parent?: HTMLButtonElement };
    type ParentRef = { s: TrayItem; b: HTMLButtonElement; expand: HTMLButtonElement; children: HTMLElement; depth: number };
    const btns: TileRef[] = [];
    const focusables: FocusRef[] = [];
    const parents: ParentRef[] = [];
    /** @type {HTMLElement | null} */
    let row: HTMLElement | null = null;
    let group = /** @type {string | undefined} */ undefined as string | undefined, gi = -1;
    const grouped = o.items.some(s => s.group);
    let expanded = new Map<number, string>();

    function renderItem(s: TrayItem, host: HTMLElement, g: number, depth = 0) {
        const entry = h('div', depth ? 'sgt-entry sgt-entry--child' : 'sgt-entry');
        const b = /** @type {HTMLButtonElement} */ h('button', 'sgt-tile') as HTMLButtonElement;
        b.type = 'button';
        b.dataset.value = s.value;
        if (depth)
            b.classList.add('sgt-tile--child');
        if (s.colour)
            b.style.setProperty('--c', s.colour);
        if (s.size != null)
            b.style.setProperty('--f', s.size.toFixed(3));
        const well = h('span', 'sgt-well');
        if (typeof s.preview === 'string')
            well.innerHTML = s.preview;
        else if (s.preview)
            well.append(s.preview);
        // A non-breaking hyphen keeps a name such as Cygnus X-1 whole.
        // The pick's flash box, as the bar's sg-box.
        const flash = h('i', 'sgt-box');
        b.append(well, h('span', 'sgt-name', s.label.replace(/-/g, '‑')), flash);
        b.setAttribute('aria-label', s.aria || s.label);
        b.addEventListener('click', async (e) => {
            // A drag that ends on a tile is not a pick.
            if (dragged) {
                e.preventDefault();
                return;
            }
            o.onPick(s.value, b);
            sync();
            // The pick lands as the bar does, stepped at UI_FPS: the white box fills, holds, parts; then the tray shuts.
            if (!RM.matches)
                for (const split of [0, 0, 0, 16, 34, 50]) {
                    flash.style.setProperty('--sg-split', `${split}%`);
                    b.classList.toggle('is-boxed', split < 50);
                    await fr(1);
                }
            open(false);
        });
        b.addEventListener('pointerenter', () => tell(s));
        // Only keyboard focus glides the tile to the middle (Tom, 2026-11-25).
        // A glide under a press moves the tile from under the pointer, and the click misses.
        b.addEventListener('focus', () => { tell(s); if (b.matches(':focus-visible'))
            centre(b); });
        b.addEventListener('pointerleave', () => tell());
        // The head stacks the tile and, for a parent, its pips under the name.
        const head = h('div', 'sgt-head');
        head.append(b);
        entry.append(head);
        host.append(entry);
        const tile: TileRef = { b, s, g, depth };
        btns.push(tile);
        focusables.push({ ...tile, kind: 'tile' });

        if (!s.children?.length)
            return;
        const expand = /** @type {HTMLButtonElement} */ h('button', 'sgt-expand') as HTMLButtonElement;
        expand.type = 'button';
        expand.setAttribute('aria-expanded', 'false');
        expand.setAttribute('aria-label', `Show children of ${s.label}`);
        expand.title = `Show children of ${s.label}`;
        // One pip per child, in a row under the name; pressing the pips opens the children.
        // Past six children, six pips and a plus (Tom, 2026-12-08: 'if more than 6 options add 6 pips and a +').
        const PIPS = 6, more = s.children.length > PIPS;
        expand.innerHTML = s.children.slice(0, PIPS).map(() => '<i class="sgt-pip" aria-hidden="true"></i>').join('') + (more ? '<i class="sgt-pip-more" aria-hidden="true">+</i>' : '');
        const childrenId = `sgt-children-${++nextChildrenId}`;
        expand.setAttribute('aria-controls', childrenId);
        expand.addEventListener('click', () => {
            if (expanded.get(depth) === s.value) {
                for (const d of [...expanded.keys()]) if (d >= depth) expanded.delete(d);
            }
            else {
                for (const d of [...expanded.keys()]) if (d >= depth) expanded.delete(d);
                expanded.set(depth, s.value);
            }
            applyExpansion();
            measure();
            edges();
            if (expanded.get(depth) === s.value)
                landChildren(children);
        });
        expand.addEventListener('pointerenter', () => tell(s));
        expand.addEventListener('focus', () => { tell(s); if (expand.matches(':focus-visible'))
            centre(expand); });
        expand.addEventListener('pointerleave', () => tell());
        head.append(expand);
        focusables.push({ b: expand, s, g, depth, kind: 'expand', parent: b });
        const children = h('div', 'sgt-children');
        // The band's flash box, as the bar's and the sheets' (`sg-box`).
        children.append(h('i', 'sgt-box'));
        children.id = childrenId;
        children.hidden = true;
        children.setAttribute('role', 'group');
        children.setAttribute('aria-label', `Children of ${s.label}`);
        entry.append(children);
        parents.push({ s, b, expand, children, depth });
        for (const child of s.children)
            renderItem(child, children, g, depth + 1);
    }

    for (const s of o.items) {
        // A group is a stretch of the ribbon, its name over its first tile.
        if (!row || s.group !== group) {
            group = s.group;
            gi++;
            const seg = h('div', 'sgt-seg');
            // A stretch with no name keeps the name's row, so all tiles align.
            if (grouped)
                seg.append(h('div', 'sgt-seg-name', group || ''));
            row = h('div', 'sgt-seg-row');
            seg.append(row);
            ladder.append(seg);
        }
        renderItem(s, row, gi);
    }
    const byValue = new Map<string, TrayItem>();
    const indexItems = (items: TrayItem[]) => { for (const s of items) { byValue.set(s.value, s); if (s.children) indexItems(s.children); } };
    indexItems(o.items);
    function parentPath(items: TrayItem[], value: string, path: TrayItem[] = []): TrayItem[] | null {
        for (const s of items) {
            if (s.value === value)
                return path;
            if (s.children) {
                const found = parentPath(s.children, value, [...path, s]);
                if (found)
                    return found;
            }
        }
        return null;
    }
    function syncSelectedPath() {
        const path = parentPath(o.items, o.get());
        if (path?.length) {
            expanded = new Map(path.map((s, depth) => [depth, s.value]));
        }
    }
    function applyExpansion() {
        for (const p of parents) {
            const isOpen = expanded.get(p.depth) === p.s.value;
            if (!isOpen && p.children.contains(document.activeElement))
                p.expand.focus({ preventScroll: true });
            p.children.hidden = !isOpen;
            // A shut band drops any beat in flight.
            if (!isOpen && p.children.classList.contains('is-boxed')) {
                landRun.set(p.children, (landRun.get(p.children) ?? 0) + 1);
                p.children.classList.remove('is-boxed');
                p.children.style.transform = '';
                p.children.querySelector<HTMLElement>(':scope > .sgt-box')?.style.setProperty('--sg-split', '50%');
            }
            p.expand.setAttribute('aria-expanded', String(isOpen));
            const selectedChild = p.s.children?.some(s => s.value === o.get()) ?? false;
            p.expand.setAttribute('aria-label', `${isOpen ? 'Hide' : 'Show'} children of ${p.s.label}${selectedChild && !isOpen ? `; ${byValue.get(o.get())?.label} is selected` : ''}`);
            p.expand.title = `${isOpen ? 'Hide' : 'Show'} children of ${p.s.label}`;
            p.b.classList.toggle('sgt-tile--has-current-child', selectedChild);
        }
    }
    // The children's band lands as a sheet does, frame by frame at UI_FPS:
    // the white box grows out of the pips, holds, then parts from the middle.
    const landRun = new WeakMap<HTMLElement, number>();
    async function landChildren(band: HTMLElement) {
        if (RM.matches)
            return;
        const me = (landRun.get(band) ?? 0) + 1;
        landRun.set(band, me);
        const box = band.querySelector<HTMLElement>(':scope > .sgt-box');
        for (const [split, sx] of [[0, 0.06], [0, 1], [0, 1], [16, 1], [34, 1], [50, 1]]) {
            if (landRun.get(band) !== me)
                return;
            box?.style.setProperty('--sg-split', `${split}%`);
            band.classList.toggle('is-boxed', split < 50);
            band.style.transform = sx === 1 ? '' : `scaleX(${sx})`;
            await fr(1);
        }
    }
    // The heading names the pointed, focused or current tile.
    function tell(/** @type {TrayItem} */ s: TrayItem | undefined = undefined) {
        const cur = s || byValue.get(o.get());
        if (!cur)
            return;
        info.textContent = cur.label;
        if (about)
            about.textContent = cur.about || '';
    }
    function sync() {
        for (const { b, s } of btns)
            b.setAttribute('aria-pressed', String(s.value === o.get()));
        syncSelectedPath();
        applyExpansion();
        if (!el.contains(document.activeElement))
            tell();
    }
    /* ---------- the ribbon's motion ---------- */
    // One spring carries every move: the wheel, a throw, the keys and the arrows.
    // The position is a float, so slow motion never steps in whole pixels.
    // No CSS scroll snap: it fought each set position, and the ribbon jittered (Tom, 2026-11-24).
    let pos = 0, vel = 0, goal = /** @type {number | null} */ null as number | null, anim = 0, lastT = 0;
    /** @type {number[]} */
    let centres: number[] = [];
    // The spring's rate per ms, critically damped: it settles in about 0.25 s.
    const W = 0.016;
    const maxPos = () => Math.max(0, ladder.scrollWidth - ladder.clientWidth);
    const clampPos = (/** @type {number} */ x: number) => Math.max(0, Math.min(maxPos(), x));
    function setPos(/** @type {number} */ x: number) { pos = clampPos(x); ladder.scrollLeft = pos; }
    const visibleTiles = () => btns.filter(({ b }) => !b.closest('[hidden]'));
    const visibleFocusables = () => focusables.filter(({ b }) => !b.closest('[hidden]'));
    // Each tile's centre as a scroll position, so a move can settle on one.
    function measure() {
        const l = ladder.getBoundingClientRect();
        centres = visibleTiles().map(({ b }) => { const r = b.getBoundingClientRect(); return clampPos(ladder.scrollLeft + r.left + r.width / 2 - l.left - l.width / 2); });
    }
    const nearest = (/** @type {number} */ x: number) => centres.reduce((a, c) => Math.abs(c - x) < Math.abs(a - x) ? c : a, centres[0] ?? x);
    function stop() { cancelAnimationFrame(anim); anim = 0; goal = null; vel = 0; }
    function tick(/** @type {number} */ now: number) {
        if (goal == null) {
            anim = 0;
            return;
        }
        if (now - lastT < UI_STEP - 1) {
            anim = requestAnimationFrame(tick);
            return;
        }
        const dt = Math.min(64, now - lastT);
        lastT = now;
        // Four small steps a frame keep the spring stable at any frame rate.
        for (let i = 0; i < 4; i++) {
            const k = dt / 4;
            vel += (-W * W * (pos - goal) - 2 * W * vel) * k;
            pos += vel * k;
        }
        if (Math.abs(pos - goal) < 0.3 && Math.abs(vel) < 0.01) {
            setPos(goal);
            anim = 0;
            goal = null;
            vel = 0;
            return;
        }
        setPos(pos);
        anim = requestAnimationFrame(tick);
    }
    // Sends the ribbon toward g and keeps its speed; reduced motion jumps.
    function springTo(/** @type {number} */ g: number, v0 = vel) {
        goal = clampPos(g);
        vel = v0;
        if (RM.matches) {
            setPos(goal);
            stop();
            return;
        }
        if (!anim) {
            lastT = performance.now();
            anim = requestAnimationFrame(tick);
        }
    }
    // The tile glides to the ribbon's middle.
    function centre(/** @type {HTMLElement} */ b: HTMLElement, smooth = true) {
        // Measured on screen: the tile's offset parent is the sheet, not the ribbon.
        const r = b.getBoundingClientRect(), l = ladder.getBoundingClientRect();
        const to = ladder.scrollLeft + r.left + r.width / 2 - l.left - l.width / 2;
        if (smooth)
            springTo(to);
        else {
            stop();
            setPos(to);
        }
    }
    // The arrows and the edge fades show only where more lies.
    function edges() {
        const max = maxPos();
        const atStart = ladder.scrollLeft <= 2, atEnd = ladder.scrollLeft >= max - 2;
        prev.hidden = atStart;
        next.hidden = atEnd;
        ribbon.classList.toggle('more-left', !atStart);
        ribbon.classList.toggle('more-right', !atEnd);
    }
    // A native scroll (touch) moves the ribbon; the spring takes over from there.
    let touching = false;
    ladder.addEventListener('scroll', () => { if (!anim && !drag)
        pos = ladder.scrollLeft; edges(); }, { passive: true });
    // After a touch scroll ends, the ribbon settles on the nearest tile.
    ladder.addEventListener('scrollend', () => { if (touching && !anim && !drag)
        springTo(nearest(ladder.scrollLeft), 0); });
    new ResizeObserver(() => { measure(); edges(); }).observe(ladder);
    // A wheel, either axis, steers the spring; a pause settles it on the nearest tile.
    let wheelT = 0;
    ladder.addEventListener('wheel', e => {
        e.preventDefault();
        touching = false;
        const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? ladder.clientWidth : 1;
        const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * k;
        springTo((goal ?? pos) + d);
        clearTimeout(wheelT);
        wheelT = setTimeout(() => springTo(nearest(goal ?? pos)), 160);
    }, { passive: false });
    // A mouse drag holds the ribbon to the hand; a throw lands on the tile nearest its coast.
    /** @type {{ x: number, start: number, id: number, samples: number[][] } | null} */
    let drag: {
        x: number;
        start: number;
        id: number;
        samples: number[][];
    } | null = null;
    let dragged = false;
    ladder.addEventListener('pointerdown', e => {
        touching = e.pointerType !== 'mouse';
        // Any press stops the ribbon, so the tile under the pointer stays there.
        stop();
        clearTimeout(wheelT);
        pos = ladder.scrollLeft;
        if (e.pointerType !== 'mouse' || e.button !== 0)
            return;
        drag = { x: e.clientX, start: pos, id: e.pointerId, samples: [[e.timeStamp, e.clientX]] };
        dragged = false;
    });
    ladder.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id)
            return;
        const dx = e.clientX - drag.x;
        // A press becomes a drag after 8 px.
        if (!dragged && Math.abs(dx) < 8)
            return;
        if (!dragged) {
            dragged = true;
            ladder.setPointerCapture(e.pointerId);
            ladder.classList.add('is-dragging');
        }
        setPos(drag.start - dx);
        // The last 100 ms of the hand give the throw's speed.
        drag.samples.push([e.timeStamp, e.clientX]);
        while (drag.samples.length > 2 && e.timeStamp - drag.samples[0][0] > 100)
            drag.samples.shift();
    });
    const endDrag = (/** @type {PointerEvent} */ e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id)
            return;
        const s = drag.samples, a = s[0], z = s[s.length - 1];
        drag = null;
        ladder.classList.remove('is-dragging');
        if (!dragged)
            return;
        // The click that ends a drag clears after it fires.
        setTimeout(() => { dragged = false; }, 0);
        // A hand that rested before it let go throws nothing.
        const v = e.timeStamp - z[0] > 80 || z[0] === a[0] ? 0 : -(z[1] - a[1]) / (z[0] - a[0]);
        // A coast with a 0.26 s time constant ends here; the ribbon settles on the nearest tile.
        springTo(nearest(pos + v * 260), v);
    };
    ladder.addEventListener('pointerup', endDrag);
    ladder.addEventListener('pointercancel', endDrag);
    ladder.addEventListener('lostpointercapture', endDrag);
    // The tray joins the bar's layer, so it takes the bar's ink.
    function mount() {
        if (el.parentElement !== o.layer)
            o.layer.append(glass, el);
    }
    let closedAt = 0, run = 0;
    // One frame of the tray's beat: its box split and its height, from the ribbon's foot.
    const sheetFrame = (split: number, sy: number) => {
        sheetFlash.style.setProperty('--sg-split', `${split}%`);
        el.classList.toggle('is-boxed', split < 50);
        el.style.transform = sy === 1 ? '' : `scaleY(${sy})`;
    };
    async function open(/** @type {boolean} */ on: boolean) {
        if (on === !el.hidden)
            return;
        const me = ++run;
        if (on) {
            mount();
            sync();
            el.hidden = false;
            // The glass reaches only a band above the ribbon, so the stage stays in view (Tom, 2026-11-24).
            const top = el.getBoundingClientRect().top, foot = o.layer.getBoundingClientRect().bottom;
            glass.style.height = `${Math.round(foot - top + 70)}px`;
            glass.dataset.on = '';
            el.classList.remove('is-closing');
            // The ribbon opens with the current tile at its middle.
            const cur = visibleTiles().find(x => x.s.value === o.get())?.b;
            measure();
            if (cur) {
                centre(cur, false);
                cur.focus({ preventScroll: true });
            }
            edges();
            o.onOpen?.(true);
            // It lands as a Signal sheet does: a sliver, the full box, then the box parts.
            if (!RM.matches)
                for (const [split, sy] of SHEET_OPEN) {
                    if (me !== run)
                        return;
                    sheetFrame(split, sy);
                    await fr(1);
                }
            if (me === run)
                sheetFrame(50, 1);
        }
        else {
            stop();
            closedAt = performance.now();
            const inside = el.contains(document.activeElement);
            delete glass.dataset.on;
            // It shuts as a Signal sheet does: the box fills and folds to a line.
            if (!RM.matches) {
                el.classList.add('is-closing');
                for (const [split, sy] of SHEET_CLOSE) {
                    if (me !== run)
                        return;
                    sheetFrame(split, sy);
                    await fr(1);
                }
                if (me !== run)
                    return;
                el.classList.remove('is-closing');
                sheetFrame(50, 1);
            }
            el.hidden = true;
            if (inside)
                o.focusBack.focus({ preventScroll: true });
            o.onOpen?.(false);
        }
    }
    // A press outside closes the tray; the press on its own button must not reopen it.
    addEventListener('pointerdown', e => { if (!el.hidden && !el.contains(e.target as Node))
        open(false); }, true);
    // Left and right step; up and down jump a group; Home and End go to the ends.
    // A letter jumps to the next name that starts with it. Enter picks; Escape closes.
    // While the tray is open, the toy's own keys wait.
    const closeKey = o.closeKey?.toLowerCase();
    addEventListener('keydown', e => {
        if (el.hidden)
            return;
        const items = visibleFocusables();
        if (!items.length)
            return;
        const f = items.findIndex(x => x.b === document.activeElement);
        const current = items.findIndex(x => x.kind === 'tile' && x.s.value === o.get());
        const at = f >= 0 ? f : Math.max(0, current);
        // The key moves focus and glides the tile to the middle; it does not wait on a focus event.
        const to = (/** @type {typeof focusables[number]} */ x: typeof focusables[number]) => { x.b.focus({ preventScroll: true }); tell(x.s); centre(x.b); };
        const go = (/** @type {number} */ i: number) => to(items[Math.max(0, Math.min(items.length - 1, i))]);
        const step = /** @type {Record<string, number>} */ ({ ArrowLeft: -1, ArrowRight: 1, '[': -1, ']': 1 } as Record<string, number>)[e.key];
        const g = items[at].g, first = (/** @type {number} */ gi: number) => items.findIndex(x => x.g === gi);
        if (e.key === 'Escape' || (closeKey && e.key.toLowerCase() === closeKey)) {
            e.preventDefault();
            open(false);
        }
        else if (step) {
            e.preventDefault();
            go(at + step);
        }
        else if (e.key === 'ArrowUp') {
            e.preventDefault();
            go(at === first(g) ? first(Math.max(0, g - 1)) : first(g));
        }
        else if (e.key === 'ArrowDown') {
            e.preventDefault();
            const i = items.findIndex(x => x.g > g);
            if (i >= 0)
                go(i);
        }
        else if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            go(e.key === 'Home' ? 0 : items.length - 1);
        }
        else if (e.key === 'Tab') {
            e.preventDefault();
            go(at + (e.shiftKey ? -1 : 1));
        }
        else if (/^[a-z0-9]$/i.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault();
            const k = e.key.toLowerCase();
            for (let n = 1; n <= items.length; n++) {
                const x = items[(at + n) % items.length];
                if (x.s.label.toLowerCase().startsWith(k)) {
                    to(x);
                    break;
                }
            }
        }
        // Enter and Space still press the focused tile.
        e.stopPropagation();
    }, true);
    return {
        open,
        // A press on the tray's button right after an outside close keeps it shut.
        toggle() { if (el.hidden && performance.now() - closedAt < 250)
            return; open(!!el.hidden); },
        get isOpen() { return !el.hidden; },
        // The tiles in ribbon order, so [ and ] step as the ribbon does.
        order: btns.map(x => x.s.value),
        sync,
        /** A new bar draw hands over its button and empties the layer. */
        attach(/** @type {HTMLElement} */ b: HTMLElement) {
            // No aria-expanded: Signal draws an expanded button as held.
            b.setAttribute('aria-haspopup', 'dialog');
            if (!el.hidden)
                mount();
        },
    };
}
