// The toys the load bench visits. Pure: no imports, no Node or DOM API.
const TIERS = ['S', 'A', 'B', 'C'];

const tierRank = t => {
  const i = TIERS.indexOf(t);
  return i < 0 ? TIERS.length : i;
};

export function loadScope(toys, hasPage) {
  const rows = [];
  for (const [id, t] of Object.entries(toys)) {
    if (t.archive || !hasPage(id)) continue;
    const main = t.number != null && t.version != null && t.version !== '';
    if (!main && !t.slate) continue;
    rows.push({ id, shelf: main ? 'main' : 'slate', tier: t.tier ?? null, series: t.series ?? null });
  }
  const key = r => [r.series === 'vistas' ? 0 : 1, tierRank(r.tier), r.shelf === 'main' ? 0 : 1];
  return rows.sort((a, b) => {
    const ka = key(a), kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
