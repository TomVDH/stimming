// Transit hub: the start. It loads the chosen place, and no other.
import { chosenPlace } from './place.ts';

const [bundle, label] = chosenPlace() === 'vancouver'
  ? ['./broadway.js', 'A block of East Vancouver round a station: a deep trench with two tracks, a platform and a freight line, two street bridges over it, and a raised guideway that curves across to the upper station. Blue and black trains with no driver run on both lines. All else stands in plain grey shapes. Drag, or press the left and right arrow keys, to turn the block.']
  : ['./hub.js', null];
const stage = document.getElementById('stage')!;
if (label) stage.setAttribute('aria-label', label);
// The name goes through a URL, so the two places stay in their own files.
import(new URL(bundle, import.meta.url).href).catch(err => { console.error(err); stage.querySelector<HTMLElement>('.fail')!.hidden = false; });
