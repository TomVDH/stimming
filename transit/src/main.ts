// Transit hub: the start. It loads the chosen place, and no other.
import { bundleOf, CARD, chosenPlace } from './place.ts';
import type { Place } from './place.ts';

// Each place's label for a screen reader. The hub's label stands in the page.
const LABELS: Partial<Record<Place, string>> = {
  vancouver: 'A block of East Vancouver round a station: a deep trench with two tracks, a platform and a freight line, two street bridges over it, and a raised guideway that curves across to the upper station. Blue and black trains with no driver run on both lines. Drag, or press the left and right arrow keys, to turn the block.',
  brussels: 'The north end of the big railway station of Brussels: tracks that fan out over a viaduct to ten platforms, a covered street under them, an avenue, a tower, and two metro levels under the street. Belgian trains and white, red and blue high-speed trains come and go over the switches, and metro trains and trams run below. Drag, or press the left and right arrow keys, to turn the block.',
  mechelen: 'The railway station of Mechelen as it is planned for 2030: twelve tracks under a roof of white waves, an open hall below them with a road for buses, a bus station on the roof of a car park, and a road tunnel under the platforms. Trains run on all the tracks, buses use the bus station, and cars drive in the tunnel, on the square and in the car park, and cyclists ride on three paths. People walk through it all, board and get off. Drag, or press the left and right arrow keys, to turn the block.',
  drive: 'Commercial Drive in Vancouver as one long street, a test in plain grey: houses as boxes on both sides, cross streets, cars, two trolleybuses and people on the pavements. Drag, or press the left and right arrow keys, to travel along the street. Hold Shift to turn the view.',
  waterfront: 'The waterfront of Vancouver, from Cordova Street to the harbour: the old station with its columns, a slope down to the tracks of the metro and the commuter train, a freight yard, and a covered walkway over it to a floating pier with two ferries. All of it stands in plain grey shapes, and nothing moves yet. Drag, or press the left and right arrow keys, to turn the block.',
  cologne: 'The main station of Cologne and its cathedral, in plain grey: eleven tracks run through an old arched hall and under a roof of glass peaks, and go round one curve to a steel bridge over the Rhine. The cathedral with its two towers stands beside them, over the station square, and a light rail station lies below. Nothing moves yet. Drag, or press the left and right arrow keys, to turn the block.',
  antwerp: 'The central station of Antwerp and the square before it, in plain grey: a stone building with a tall dome, a long train hall of iron arches and glass, a tram loop round a green, and below the street two more floors with tracks and two tram stations, open at the west side and the south end. Trains come and go on all three levels. Drag, or press the left and right arrow keys, to turn the block.',
  rotterdam: 'The central station of Rotterdam and its square, in plain grey: a hall under a leaning steel roof that ends in a point, a glass roof over fourteen tracks on a dam, a tram stop, a big road with a tunnel, and under the square a metro station and a park for bicycles. Yellow, white and high-speed trains come and go under the glass roof. Drag, or press the left and right arrow keys, to turn the block.',
  montreal: 'Gare Centrale in Montréal, in plain grey: a hill with streets, a station hall, a hotel and a big concrete block, cut open to show the tracks that lie level under all of it and come out on a viaduct over a street at the foot. Trains run on them, and the metro passes below. Drag or use the arrow keys to turn and tilt the block.',
  berri: 'The metro station Berri-UQAM in Montréal and the streets over it, in plain grey: the ground sinks and shows three metro lines at three depths, two of them crossing under one street corner, with a hall over them and a square, a library and a university building round it. Nothing moves yet. Drag, or press the left and right arrow keys, to turn the block.',
};
const place = chosenPlace(), label = LABELS[place], stage = document.getElementById('stage')!;
if (label) stage.setAttribute('aria-label', label);
const AGAIN = 'stimming.transit.again';
/** A lost connection gets two more tries, with the same card. Then the fail line shows. */
function failed(err: unknown) {
  console.error(err);
  try {
    const tries = Number(sessionStorage.getItem(AGAIN)) + 1;
    if (tries < 3) {
      sessionStorage.setItem(AGAIN, String(tries));
      const card = document.querySelector('.place-card');
      if (card) sessionStorage.setItem(CARD, card.outerHTML);
      setTimeout(() => location.reload(), 600);
      return;
    }
    sessionStorage.removeItem(AGAIN);
  } catch { /* storage is off */ }
  stage.querySelector<HTMLElement>('.fail')!.hidden = false;
}
// The name goes through a URL, so the places stay in their own files.
import(bundleOf(place)).then(() => { try { sessionStorage.removeItem(AGAIN); } catch { /* storage is off */ } }, failed);
