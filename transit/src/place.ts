// The places of the toy, and which one opens. Pure: no page and no three.js here.

export type Place = 'belgium' | 'vancouver' | 'brussels' | 'mechelen' | 'waterfront';
/** Each place: its name, its line in the tray, and its bundle in dist/. */
export const PLACES: Record<Place, { name: string; about: string; bundle: string }> = {
  belgium: { name: 'Classic', about: 'A Belgian hub that never was', bundle: 'hub' },
  vancouver: { name: 'Vancouver', about: 'Commercial–Broadway', bundle: 'broadway' },
  brussels: { name: 'Brussels', about: 'The north end of Midi station', bundle: 'brussels' },
  mechelen: { name: 'Mechelen', about: 'The station of 2030', bundle: 'mechelen' },
  waterfront: { name: 'Waterfront', about: 'Vancouver, down to the harbour', bundle: 'waterfront' },
};
/** Where the choice is saved. */
export const KEY = 'stimming.transit.place';
export const IDS = Object.keys(PLACES) as Place[];
/** The card of the place that opens next. The page puts it up before its first picture, and takes it out of the store. */
export const CARD = 'stimming.transit.card';
/** The place for an address and a saved choice. The address wins, and Classic is the first one. */
export function placeOf(search: string, saved: string | null): Place {
  const asked = new URLSearchParams(search).get('place'), known = (v: string | null) => IDS.find(id => id === v);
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
/** The address of a place's bundle, beside this one. */
export const bundleOf = (place: Place) => new URL(`./${PLACES[place].bundle}.js`, import.meta.url).href;
