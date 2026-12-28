import type { ActionSpec, BarSpec, ChoiceOption } from './stim.js';

export interface ControlOption {
    value: string;
    label: string;
    group?: string;
    key?: string;
}
export interface ControlIndexEntry {
    kind: 'action' | 'choice' | 'slider' | 'setting' | 'gesture' | 'system';
    id: string;
    location: 'bar' | 'settings' | 'canvas' | 'system';
    label: string;
    group?: string;
    key?: string;
    value?: string;
    control?: string;
    options?: ControlOption[];
}
export interface ControlInspection {
    index: ControlIndexEntry[];
    panel: { helpQuip: string | null; entries: { input: string; label: string }[] };
}

const plain = (html: string) => html.replace(/<[^>]+>/g, '').trim();
const actionLabel = (a: ActionSpec) => a.label || (a.verb === 'add' ? `+ ${a.noun ?? 'One'}` : a.verb.charAt(0).toUpperCase() + a.verb.slice(1));
const actionName = (a: ActionSpec) => a.tray?.title || a.verb.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const optionsOf = (options: ChoiceOption[]): ControlOption[] => options.map(o => ({
    value: String(o.value), label: o.label,
    ...(o.group ? { group: o.group } : {}), ...(o.key ? { key: o.key } : {}),
}));

export function inspectBar(spec: BarSpec, currentLabel: (verb: string) => string | undefined, helpQuip: string | null, soundVisible: boolean): ControlInspection {
    const index: ControlIndexEntry[] = [];
    if (spec.choice) index.push({
        kind: 'choice', id: 'choice', location: 'bar', label: spec.choice.label,
        ...(spec.choice.closeKey ? { key: spec.choice.closeKey } : {}), options: optionsOf(spec.choice.options),
    });
    for (const a of spec.actions || []) index.push({
        kind: 'action', id: a.verb, location: 'bar', label: actionName(a), value: plain(currentLabel(a.verb) ?? actionLabel(a)),
        ...(a.key || a.tray?.closeKey ? { key: a.key || a.tray?.closeKey } : {}),
        ...(a.tray ? { options: optionsOf(a.tray.options) } : {}),
    });
    if (spec.slider) index.push({ kind: 'slider', id: 'main', location: 'settings', label: spec.slider.label });
    for (const row of [...(spec.settings || []), ...(spec.performance || []), ...(spec.graphics || [])]) index.push({
        kind: 'setting', id: row.id, location: 'settings', label: row.label, control: row.type,
        ...(row.group ? { group: row.group } : {}),
        ...(row.type === 'choice' ? { options: optionsOf(row.options) } : {}),
    });
    if (soundVisible) index.push({ kind: 'system', id: 'sound', location: 'system', label: 'Sound' });
    if (spec.settings?.length || spec.performance?.length || spec.graphics?.length || spec.quality || spec.reset || spec.slider)
        index.push({ kind: 'system', id: 'settings', location: 'system', label: 'Settings' });
    if (spec.quality) index.push({
        kind: 'system', id: 'quality', location: 'system', label: 'Quality', control: 'choice',
        options: [{ value: 'standard', label: 'Standard' }, { value: 'high', label: 'High' }],
    });
    if (spec.reset) index.push({ kind: 'system', id: 'reset', location: 'system', label: 'Reset', control: 'button' });

    const entries = (spec.help || spec.keys || []).filter(([word]) => !/^(pinch|tap|double-tap|long-press|two-finger|swipe)\b/i.test(word))
        .map(([input, label]) => ({ input, label }));
    if (!spec.help) {
        const listed = new Set((spec.keys || []).map(([word]) => word.toLowerCase()));
        for (const a of spec.actions || []) if (a.key && !listed.has(a.key.toLowerCase()))
            entries.push({ input: a.key, label: plain(actionLabel(a)).toLowerCase() });
        for (const o of spec.choice?.options || []) if (o.key) entries.push({ input: o.key, label: o.label.toLowerCase() });
    }
    if (entries.length) index.push({ kind: 'system', id: 'how-to', location: 'system', label: 'How to play' });
    return { index, panel: { helpQuip, entries } };
}
