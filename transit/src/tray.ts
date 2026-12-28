// The tray of places in the bar, and the way from one place to the next.
import { reduced } from '../../shared/stim.js';
import { placeIcon } from './icons.ts';
import { addressOf, bundleOf, CARD, chosenPlace, IDS, KEY, PLACES } from './place.ts';
import type { Place } from './place.ts';

// The picture and the bar fade out in this many ms.
const OUT = 420;
let going = false;
/** Goes to a place: the picture fades, a card takes its spot, and the page loads again, so this place lets go of the graphics card first. */
export function goTo(place: Place) {
  if (going || place === chosenPlace()) return;
  going = true;
  const card = document.createElement('div');
  card.className = 'place-card';
  card.setAttribute('role', 'status');
  card.innerHTML = `${placeIcon(place)}<b>${PLACES[place].name}</b><i></i>`;
  try { localStorage.setItem(KEY, place); sessionStorage.setItem(CARD, card.outerHTML); } catch { /* storage is off */ }
  card.classList.add('is-new');
  document.body.append(card);
  document.documentElement.classList.add('is-leaving');
  setTimeout(() => location.replace(addressOf(location.href, place)), reduced() ? 0 : OUT);
}
// A page that comes back from the browser's own cache shows its block again.
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  going = false;
  document.documentElement.classList.remove('is-leaving');
  document.querySelector('.place-card')?.remove();
});

/** Loads a bundle ahead of the pick. */
const warmed = new Set<Place>();
function warm(place: Place) {
  if (warmed.has(place) || place === chosenPlace()) return;
  warmed.add(place);
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = bundleOf(place);
  document.head.append(link);
}
/** The places in the tray. A trial shows there only while it is open. */
const shown = () => IDS.filter(id => !PLACES[id].trial || id === chosenPlace());
const label = (place: Place) => `<span class="place-act">${placeIcon(place)}<span>${PLACES[place].name}</span></span>`;
/** The bar's button for the tray of places. toggle opens the tray. */
export const placeAction = (toggle: () => void) => ({
  verb: 'place', label: label(chosenPlace()), key: 'P', onPress: toggle,
  tray: {
    ribbon: true, title: 'Place', closeKey: 'P', get: chosenPlace as () => string, onPick: (v: string) => goTo(v as Place),
    // An open tray means a change soon.
    onOpen: (on: boolean) => { if (on) shown().forEach(warm); },
    options: shown().map(id => ({ value: id, label: PLACES[id].name, about: PLACES[id].about, preview: placeIcon(id), size: 0.92, aria: PLACES[id].name })),
  },
});
