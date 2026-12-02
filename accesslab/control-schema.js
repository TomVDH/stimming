// @ts-check
// Inventory control observations are facts; edits replace live toy data.

export const INVENTORY_SCHEMA = 3;
export const CONTROL_SOURCES = ['signal', 'manual', 'own', 'none'];
export const CONTROL_KINDS = ['action', 'choice', 'slider', 'setting', 'gesture', 'system'];
export const CONTROL_LOCATIONS = ['bar', 'settings', 'canvas', 'system'];

export const blankControls = () => ({
    observed: { source: 'none', captured: '', index: [], panel: { helpQuip: null, entries: [] } },
    edits: { index: null, panel: { helpQuip: null, entries: null } },
});

export function upgradeControls(value) {
    const b = blankControls();
    return {
        observed: {
            ...b.observed, ...(value?.observed || {}),
            panel: { ...b.observed.panel, ...(value?.observed?.panel || {}) },
        },
        edits: {
            ...b.edits, ...(value?.edits || {}),
            panel: { ...b.edits.panel, ...(value?.edits?.panel || {}) },
        },
    };
}

export function validateControls(id, controls, bad) {
    const c = upgradeControls(controls), o = c.observed, e = c.edits;
    if (!CONTROL_SOURCES.includes(o.source)) bad(id, `controls source "${o.source}" is invalid`);
    if (typeof o.captured !== 'string') bad(id, 'controls.observed.captured is not a string');
    if (![null, ''].includes(o.panel.helpQuip) && typeof o.panel.helpQuip !== 'string') bad(id, 'observed helpQuip is not text or null');
    if (e.panel.helpQuip !== null && typeof e.panel.helpQuip !== 'string') bad(id, 'edited helpQuip is not text or null');
    const entries = (list, field, panel = false) => {
        if (!Array.isArray(list)) { bad(id, `${field} is not a list`); return; }
        for (const x of list) {
            if (x.delete !== undefined && typeof x.delete !== 'boolean') bad(id, `${field} deletion marker is not boolean`);
            if (panel) {
                if (typeof x.input !== 'string' || !x.input || typeof x.label !== 'string' || !x.label)
                    bad(id, `${field} needs input and label text`);
                continue;
            }
            if (!CONTROL_KINDS.includes(x.kind)) bad(id, `${field} kind "${x.kind}" is invalid`);
            if (!CONTROL_LOCATIONS.includes(x.location)) bad(id, `${field} location "${x.location}" is invalid`);
            if (typeof x.id !== 'string' || !x.id || typeof x.label !== 'string' || !x.label)
                bad(id, `${field} needs id and label text`);
            if (x.options !== undefined && !Array.isArray(x.options)) bad(id, `${field} options is not a list`);
            for (const opt of x.options || []) if (typeof opt.value !== 'string' || typeof opt.label !== 'string')
                bad(id, `${field} option needs value and label text`);
        }
    };
    entries(o.index, 'controls.observed.index');
    entries(o.panel.entries, 'controls.observed.panel.entries', true);
    if (e.index !== null) entries(e.index, 'controls.edits.index');
    if (e.panel.entries !== null) entries(e.panel.entries, 'controls.edits.panel.entries', true);
}
