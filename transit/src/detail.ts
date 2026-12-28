// How much the picture may cost: Low, Medium or High, and the row in the Settings, for each place. Pure: no three.js here.

export const LEVELS = { low: 'Low', medium: 'Medium', high: 'High' } as const;
export type Level = keyof typeof LEVELS;
/** The level that a place starts with: the saved one. The old switch for GI and ray tracing gives High where the site's quality was high too. A new visitor starts at Medium. */
export function savedLevel(toy: string, store: Pick<Storage, 'getItem'> | null = null): Level {
  try {
    const s = store ?? localStorage, v = s.getItem(`stimming.${toy}.detail`);
    if (v && v in LEVELS) return v as Level;
    if (s.getItem(`stimming.${toy}.full-light`) === '1' && s.getItem('stimming.quality') === 'high') return 'high';
  } catch { /* storage is off */ }
  return 'medium';
}
/** The row in the Settings. */
export const detailRow = ({ first, pick }: { first: Level; pick: (level: Level) => void }) => ({
  id: 'detail', label: 'Detail', type: 'choice' as const, value: first, persist: true,
  hint: 'High traces rays for light, shadows and reflections. Low is for a slow computer.',
  options: Object.entries(LEVELS).map(([value, label]) => ({ value, label })),
  onPick: (v: string) => pick(v as Level),
});
