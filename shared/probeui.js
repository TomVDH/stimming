// The probe camera's and the wavelength filter's rows, for any toy's bar.
// Settings: Camera and Filter. Dev: a pick, the values, Export, per camera and band.
// Each camera and band keeps its own Dev values in localStorage.
//
// Use:
//   const probe = probeRows('deepfield', () => { post.probe(probe.probeNow()); post.band(probe.bandNow()); });
//   initPage({ bar: { settings: [...own, ...probe.settings], dev: probe.dev } });
//   probe.bind(ui);
// Planetarium keeps its own copy in planetarium/src/ui/bar.ts.
import { PROBE_BANDS, PROBE_LOOKS, bandFlat, bandUniforms, probeBand, probeExport, probeFlat, probeLook, probeUniforms } from './probecam.js';
import { DEV_ROWS, readRows } from './devrows.js';

const CAM_MODS = ['probe', 'probeTone', 'probeFilm', 'probeFaults'];
const OFF = { value: 'off', label: 'Off' };

/**
 * @param {string} toy The toy's id, for the stored keys.
 * @param {() => void} onChange Runs after any pick or row change.
 */
export function probeRows(toy, onChange) {
  /** @type {any} */
  let ui = null;
  const row = (/** @type {string} */ id) => ui?.setting(id);
  /** @type {Record<string, number>} */
  const camKnobs = {};
  /** @type {Record<string, number>} */
  const bandKnobs = {};
  // One store per kind: camera or band id to its row values.
  const store = (/** @type {string} */ key) => ({
    get() { try { return JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { return {}; } },
    put(/** @type {string} */ id, /** @type {object} */ v) {
      const all = this.get();
      if (Object.keys(v).length) all[id] = { ...v }; else delete all[id];
      try { localStorage.setItem(key, JSON.stringify(all)); } catch { /* storage is optional */ }
    },
  });
  const cams = store(`stimming.${toy}.probe.presets`), bands = store(`stimming.${toy}.probe.bands`);
  const readCam = () => { if (ui) for (const m of CAM_MODS) readRows(ui, m, camKnobs); };
  const readBand = () => { if (ui) readRows(ui, 'probeBand', bandKnobs); };
  // The camera and the band the Dev rows show now.
  let camShown = 'off', bandShown = 'off';

  // Only the rows an edit moved off the preset; a preset change reaches the rest.
  const edits = (/** @type {Record<string, number>} */ now, /** @type {Record<string, number>} */ preset) =>
    Object.fromEntries(Object.entries(now).filter(([k, v]) => !(k in preset) || Math.abs(v - preset[k]) > 1e-6));
  const keepCam = () => { const l = probeLook(camShown); if (l) { readCam(); cams.put(camShown, edits(camKnobs, probeFlat(l))); } };
  const keepBand = () => { const b = probeBand(bandShown); if (b) { readBand(); bands.put(bandShown, edits(bandKnobs, bandFlat(b))); } };
  // Fills the rows with the saved values, else the preset.
  const loadCam = (/** @type {string} */ id) => {
    const l = probeLook(id);
    if (!l) return;
    const own = { ...probeFlat(l), ...cams.get()[id] };
    for (const m of CAM_MODS) for (const [k, , , , , v] of DEV_ROWS[m].rows) row(`${m}.${k}`)?.set(own[k] ?? v);
  };
  const loadBand = (/** @type {string} */ id) => {
    const b = probeBand(id);
    if (!b) return;
    const own = { ...bandFlat(b), ...bands.get()[id] };
    for (const [k, , , , , v] of DEV_ROWS.probeBand.rows) row(`probeBand.${k}`)?.set(own[k] ?? v);
  };
  // A pick saves nothing: only an edit does.
  const pickCam = (/** @type {string} */ id) => {
    camShown = id;
    row('probe')?.set(id);
    row('probeCam')?.set(id);
    loadCam(id);
    onChange();
  };
  const pickBand = (/** @type {string} */ id) => {
    bandShown = id;
    row('band')?.set(id);
    row('bandPick')?.set(id);
    loadBand(id);
    onChange();
  };
  // Copies the camera's values, then saves them as a file.
  const exportCam = () => {
    readCam();
    const l = probeLook(String(row('probe')?.value ?? 'off')) ?? PROBE_LOOKS[0];
    const text = JSON.stringify(probeExport(l, camKnobs), null, 2) + '\n';
    navigator.clipboard?.writeText(text).catch(() => {});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = `probe-${l.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const camOptions = [OFF, ...PROBE_LOOKS.map(l => ({ value: l.id, label: l.name }))];
  const bandOptions = [OFF, ...PROBE_BANDS.map(b => ({ value: b.id, label: b.name }))];
  const sliders = (/** @type {string} */ m, /** @type {() => void} */ keep) => DEV_ROWS[m].rows.map(([k, label, min, max, step, value, hint]) => ({
    type: 'slider', id: `${m}.${k}`, group: DEV_ROWS[m].group, label, hint, min, max, step, value, persist: true,
    onInput: () => { keep(); onChange(); } }));

  return {
    settings: [
      { type: 'choice', id: 'probe', label: 'Camera', hint: 'See it through a space probe’s camera.', value: 'off', persist: true,
        options: camOptions, onPick: pickCam },
      { type: 'choice', id: 'band', label: 'Filter', hint: 'See it in one wavelength band.', value: 'off', persist: true,
        options: bandOptions, onPick: pickBand },
    ],
    dev: [
      { type: 'choice', id: 'probeCam', group: DEV_ROWS.probe.group, label: 'Camera', hint: 'The camera these rows tune; each camera keeps its own.', value: 'off',
        options: camOptions, onPick: pickCam },
      ...CAM_MODS.flatMap(m => sliders(m, keepCam)),
      { type: 'button', id: 'probeJson', group: DEV_ROWS.probe.group, label: 'Export', hint: 'Copies and saves the camera’s parameters as JSON.', text: 'JSON', onClick: exportCam },
      { type: 'choice', id: 'bandPick', group: DEV_ROWS.probeBand.group, label: 'Filter', hint: 'The band these rows tune; each band keeps its own.', value: 'off',
        options: bandOptions, onPick: pickBand },
      ...sliders('probeBand', keepBand),
    ],
    // Takes the page's handle; the rows start on the stored picks.
    bind(/** @type {any} */ handle) {
      ui = handle;
      camShown = String(row('probe')?.value ?? 'off');
      row('probeCam')?.set(camShown);
      loadCam(camShown);
      bandShown = String(row('band')?.value ?? 'off');
      row('bandPick')?.set(bandShown);
      loadBand(bandShown);
    },
    // The picked camera's numbers; null is off.
    probeNow() {
      readCam();
      const l = probeLook(String(row('probe')?.value ?? 'off'));
      return l ? probeUniforms(l, camKnobs) : null;
    },
    // The picked band's numbers; null is off.
    bandNow() {
      readBand();
      const b = probeBand(String(row('band')?.value ?? 'off'));
      return b ? bandUniforms(b, bandKnobs) : null;
    },
    // A camera's or a band's numbers with its saved values, for an intro.
    probeOf: (/** @type {string} */ id) => { const l = probeLook(id); return l ? probeUniforms(l, cams.get()[id] ?? {}) : null; },
    bandOf: (/** @type {string} */ id) => { const b = probeBand(id); return b ? bandUniforms(b, bands.get()[id] ?? {}) : null; },
  };
}
