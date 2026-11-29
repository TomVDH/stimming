// The field-guide card for each diorama step: a title and short facts.
// Each fact has a source key; docs/toys/salmonrun.md lists the sources.
// "In this creek" marks the toy's own rules, not a claim about every creek.
import type { StepId } from './steps.ts';

export interface Card { title: string; facts: string[]; sources: string[] }

export const CARDS: Record<StepId, Card> = {
  summer: {
    title: 'The creek in summer',
    facts: [
      'Pink salmon reach their BC rivers from mid-August.',
      'Chum follow in the fall, most at 3 or 4 years old.',
      'In this creek, a female digs in clean gravel 15 to 50 cm deep.',
    ],
    sources: ['dfo-pink-2024', 'beacham-1982', 'toy'],
  },
  return: {
    title: 'Home from the sea',
    facts: [
      'A salmon finds its home stream by smell.',
      'In fresh water it stops eating and lives on stored fat.',
      'Pinks live exactly 2 years; even and odd years never meet.',
      'Chum come home at 3 to 5 years old.',
    ],
    sources: ['usgs-home', 'usgs-die', 'dfo-pink-2024', 'beacham-1982'],
  },
  run: {
    title: 'The run',
    facts: [
      'Near home, the silver sea coat turns to spawning colours.',
      'Males grow a hooked jaw; pink males grow a tall hump.',
      'In this creek, they rest in pools and push through riffles.',
    ],
    sources: ['usgs-die', 'adfg-pink', 'toy'],
  },
  spawn: {
    title: 'Spawning',
    facts: [
      'On her side, the female beats a nest into the gravel: a redd.',
      'A chum female carries about 3,200 eggs.',
      'Males fight to spawn beside her.',
    ],
    sources: ['dfo-cycle', 'beacham-1982', 'dfo-cycle'],
  },
  death: {
    title: 'Death feeds the forest',
    facts: [
      'After spawning, every Pacific salmon dies.',
      'Bears carry many of them into the trees to eat.',
      'Up to 75 % of a streamside tree\'s nitrogen can come from salmon.',
    ],
    sources: ['usgs-die', 'reimchen', 'reimchen'],
  },
  eggs: {
    title: 'Eggs in the gravel',
    facts: [
      'Chum and pink eggs take 8 to 16 weeks to hatch.',
      'Cold water slows them; warm water speeds them.',
      'In this creek, a flood over 1.5 m/s for 4 s washes a redd out.',
    ],
    sources: ['fws-stages', 'fws-stages', 'toy'],
  },
  fry: {
    title: 'Alevins and fry',
    facts: [
      'Alevins hatch with a yolk sac and stay in the gravel.',
      'A chum alevin lives on its yolk for about 8 weeks.',
      'Fry come up in spring, mostly at night.',
    ],
    sources: ['fws-alevin', 'fws-alevin', 'nas-2005'],
  },
  sea: {
    title: 'Out to sea',
    facts: [
      'Chum and pink fry head for the sea within days.',
      'Pinks spend about 18 months at sea, then come home.',
      'In this creek, 1.5 in every 100 fry return as adults.',
    ],
    sources: ['nas-2005', 'dfo-pink-2024', 'toy'],
  },
};
