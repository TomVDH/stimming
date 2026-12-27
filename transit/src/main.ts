// Transit hub: the start. It loads the chosen place, and no other.
import { chosenPlace } from './place.ts';
import type { Place } from './place.ts';

// Each place's bundle, and its label for a screen reader. The hub's label stands in the page.
const PLACES: Record<Place, [bundle: string, label?: string]> = {
  belgium: ['./hub.js'],
  vancouver: ['./broadway.js', 'A block of East Vancouver round a station: a deep trench with two tracks, a platform and a freight line, two street bridges over it, and a raised guideway that curves across to the upper station. Blue and black trains with no driver run on both lines. All else stands in plain grey shapes. Drag, or press the left and right arrow keys, to turn the block.'],
  brussels: ['./brussels.js', 'The north end of the big railway station of Brussels: tracks that fan out over a viaduct to ten platforms, a covered street under them, an avenue, a tower, and two metro levels under the street. Belgian trains and white, red and blue high-speed trains come and go over the switches, and metro trains and trams run below. All else stands in plain grey shapes. Drag, or press the left and right arrow keys, to turn the block.'],
  mechelen: ['./mechelen.js', 'The railway station of Mechelen as it is planned for 2030, in plain grey shapes: twelve tracks under a roof of white waves, an open hall below them with a road for buses, a bus station on the roof of a car park, and a road tunnel under the platforms. Trains run on all the tracks, buses use the bus station, and cars drive in the tunnel, on the square and in the car park, and cyclists ride on three paths. People walk through it all, board and get off. Drag, or press the left and right arrow keys, to turn the block.'],
};
const [bundle, label] = PLACES[chosenPlace()], stage = document.getElementById('stage')!;
if (label) stage.setAttribute('aria-label', label);
// The name goes through a URL, so the places stay in their own files.
import(new URL(bundle, import.meta.url).href).catch(err => { console.error(err); stage.querySelector<HTMLElement>('.fail')!.hidden = false; });
