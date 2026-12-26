// The place that the toy shows, and the setting that changes it.

export type Place = 'belgium' | 'vancouver' | 'brussels' | 'mechelen';
const KEY = 'stimming.transit.place', PLACES: readonly [Place, string][] = [['belgium', 'Classic'], ['vancouver', 'Vancouver'], ['brussels', 'Brussels'], ['mechelen', 'Mechelen']];
/** The place for an address and a saved choice. The address wins, and Classic is the first one. */
export function placeOf(search: string, saved: string | null): Place {
  const asked = new URLSearchParams(search).get('place'), known = (v: string | null) => PLACES.find(([id]) => id === v)?.[0];
  return known(asked) ?? known(saved) ?? 'belgium';
}
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const chosenPlace = () => placeOf(location.search, saved());
/** The address that opens a place. It keeps every other part of the address. */
export function addressOf(href: string, place: Place): string {
  const url = new URL(href);
  url.searchParams.set('place', place);
  return url.href;
}
/** The Place row for the Settings. A choice loads the page again, so the other place lets go of the graphics card first. */
export const placeRow = () => ({
  id: 'place', label: 'Place', type: 'choice' as const, display: 'stepper' as const, value: chosenPlace(), persist: false,
  options: PLACES.map(([value, label]) => ({ value, label })),
  onPick(v: string) {
    if (v === chosenPlace()) return;
    try { localStorage.setItem(KEY, v); } catch { /* storage is off */ }
    location.replace(addressOf(location.href, v as Place));
  },
});
