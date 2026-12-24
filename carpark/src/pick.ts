// Which garage the page shows. One page holds one garage; a new pick loads the page again.
import type { Site } from './site.ts';

const KEY = 'stimming.carpark.model';
export const GARAGES: { value: Site['id']; label: string }[] = [
  { value: 'tower', label: 'Tower' }, { value: 'shaft', label: 'Shaft' }, { value: 'silo', label: 'Silo' }, { value: 'screw', label: 'Screw' }, { value: 'barge', label: 'Barge' },
];

/** The garage from the address (?model=), else the stored one, else the tower. */
export function picked(): Site['id'] {
  let v = new URLSearchParams(location.search).get('model');
  try { v ??= localStorage.getItem(KEY); } catch { /* storage is off */ }
  return GARAGES.find(g => g.value === v)?.value ?? 'tower';
}
/** Shows another garage. index.html skips the intro on this load. */
export function swap(id: string) {
  if (id === picked()) return;
  const to = new URL(location.href);
  try {
    localStorage.setItem(KEY, id);
    sessionStorage.setItem('stimming.carpark.swap', '1');
    to.searchParams.delete('model');
  } catch { to.searchParams.set('model', id); }
  location.replace(to);
}
