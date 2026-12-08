// What the card and the article say about each body.
// Sources: NASA planetary fact sheets (nssdc.gsfc.nasa.gov/planetary/factsheet), checked against Wikipedia.
// Saturn's moon count: NASA, August 2026.
// Uranus's day: Lamy and others (2025); its moon count: NASA, August 2025.
// Jupiter's radius and moon count: Wikipedia, December 2026.
// Far worlds: the NASA Exoplanet Archive's composite table, checked against Wikipedia.
// KELT-9b's numbers are Borsa and others (2019); its temperatures are Wikipedia's.
// Titan: Wikipedia, December 2026.
// Phobos: Wikipedia, December 2026; the radius row gives its three radii.
// Io: Wikipedia, December 2026; the radius and air rows are its infobox's.
// Europa: Wikipedia, December 2026; the radius, surface and air rows are its infobox's.
// Ganymede: Wikipedia, December 2026; the radius, surface and air rows are its infobox's.
// Callisto: Wikipedia, December 2026; the radius, surface and air rows are its infobox's.
// Rhea: Wikipedia, December 2026; the radius, surface and air rows are its infobox's and text's.
// Dione: Wikipedia, December 2026; the radius row is its infobox's, the air row its text's.
// Enceladus: Wikipedia, December 2026; the radius, surface and air rows are its infobox's.
// Charon: Wikipedia, December 2026; the radius row is its infobox's.
// Mimas: Wikipedia, December 2026; the radius row is its mean, the surface row its text's.
// Triton: Wikipedia, December 2026; the radius, surface and air rows are its infobox's and text's.
// Mars: Wikipedia, December 2026; the air and surface rows are its infobox's.
// Mercury: Wikipedia and NASA, December 2026; the surface row is Wikipedia's infobox's.
// Neptune: NASA and Wikipedia, December 2026; the plan session's checked rows.
// Pluto: Wikipedia and NASA, December 2026.
// compare: the body's equatorial radius in Earth's.
import type { CatalogFact } from '../../shared/catalog/types.js';
import { WORLDS } from './world/bodies.ts';

export type BodyKey = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'moon' | 'titan' | 'phobos' | 'io' | 'europa' | 'ganymede' | 'callisto' | 'rhea' | 'dione' | 'enceladus' | 'triton' | 'mimas' | 'charon' | 'kelt9b' | 'tres2b' | 'ltt9779b' | 'wasp12b';

const R_EARTH = WORLDS.earth.rKm;

export const FACTS: Record<BodyKey, CatalogFact> = {
  mercury: {
    id: 'mercury', name: 'Mercury', type: 'rocky planet', place: '1st from the Sun', latin: 'Mercurius',
    rows: [['radius', '0.38 R⊕, 2,440 km'], ['mass', '0.055 M⊕'], ['distance', '0.387 AU from the Sun'],
      ['day', '58.6 d; sunrise to sunrise 176 d'], ['year', '88.0 d'], ['tilt', '0.03°'],
      ['surface', '−173 °C by night, 427 °C by day'], ['moons', 'none']],
    wiki: 'https://en.wikipedia.org/wiki/Mercury_(planet)', colour: WORLDS.mercury.colour, compare: WORLDS.mercury.rKm / R_EARTH,
  },
  venus: {
    id: 'venus', name: 'Venus', type: 'rocky planet', place: '2nd from the Sun', latin: null,
    rows: [['radius', '0.95 R⊕, 6,052 km'], ['mass', '0.815 M⊕'], ['distance', '0.723 AU from the Sun'],
      ['day', '243.0 d, backward; the cloud tops lap it in about 4 d'], ['year', '224.7 d'], ['tilt', '2.6°'],
      ['surface', '464 °C under 93 bar of air'], ['moons', 'none']],
    wiki: 'https://en.wikipedia.org/wiki/Venus', colour: WORLDS.venus.colour, compare: WORLDS.venus.rKm / R_EARTH,
  },
  earth: {
    id: 'earth', name: 'Earth', type: 'rocky planet', place: '3rd from the Sun', latin: 'Terra',
    rows: [['radius', '6,378 km at the equator'], ['mass', '5.97 × 10²⁴ kg'], ['distance', '1 AU from the Sun, 150 million km'],
      ['day', '23 h 56 min'], ['year', '365.26 d'], ['tilt', '23.4°'], ['moons', '1']],
    wiki: 'https://en.wikipedia.org/wiki/Earth', colour: WORLDS.earth.colour, compare: null,
  },
  mars: {
    id: 'mars', name: 'Mars', type: 'rocky planet', place: '4th from the Sun', latin: null,
    rows: [['radius', '0.53 R⊕, 3,396 km at the equator'], ['mass', '0.107 M⊕'], ['distance', '1.52 AU from the Sun'],
      ['day', '24 h 37 min'], ['year', '687.0 d'], ['tilt', '25.2°'], ['surface', '−60 °C on average, −110 to 35 °C'],
      ['air', '0.006 bar, nearly all carbon dioxide'], ['moons', '2, Phobos and Deimos']],
    wiki: 'https://en.wikipedia.org/wiki/Mars', colour: WORLDS.mars.colour, compare: WORLDS.mars.rKm / R_EARTH,
  },
  jupiter: {
    id: 'jupiter', name: 'Jupiter', type: 'gas giant', place: '5th from the Sun', latin: 'Iuppiter',
    rows: [['radius', '11.21 R⊕, 71,488 km at the equator'], ['mass', '317.8 M⊕'], ['distance', '5.20 AU from the Sun'],
      ['day', '9 h 56 min'], ['year', '11.9 yr'], ['tilt', '3.1°'], ['moons', '115 known']],
    wiki: 'https://en.wikipedia.org/wiki/Jupiter', colour: WORLDS.jupiter.colour, compare: WORLDS.jupiter.rKm / R_EARTH,
  },
  saturn: {
    id: 'saturn', name: 'Saturn', type: 'gas giant', place: '6th from the Sun', latin: 'Saturnus',
    rows: [['radius', '9.45 R⊕, 60,268 km at the equator'], ['mass', '95.2 M⊕'], ['distance', '9.58 AU from the Sun'],
      ['day', '10 h 34 min'], ['year', '29.4 yr'], ['tilt', '26.7°'], ['moons', '293 known']],
    wiki: 'https://en.wikipedia.org/wiki/Saturn', colour: WORLDS.saturn.colour, compare: WORLDS.saturn.rKm / R_EARTH,
  },
  uranus: {
    id: 'uranus', name: 'Uranus', type: 'ice giant', place: '7th from the Sun', latin: null,
    rows: [['radius', '4.01 R⊕, 25,559 km at the equator'], ['mass', '14.5 M⊕'], ['distance', '19.2 AU from the Sun'],
      ['day', '17 h 15 min, backward'], ['year', '84.0 yr'], ['tilt', '97.8°'], ['moons', '29 known']],
    wiki: 'https://en.wikipedia.org/wiki/Uranus', colour: WORLDS.uranus.colour, compare: WORLDS.uranus.rKm / R_EARTH,
  },
  neptune: {
    id: 'neptune', name: 'Neptune', type: 'ice giant', place: '8th from the Sun', latin: 'Neptunus',
    rows: [['radius', '3.88 R⊕, 24,764 km at the equator'], ['mass', '17.1 M⊕'], ['distance', '30.1 AU from the Sun'],
      ['day', '16 h 7 min'], ['year', '164.8 yr'], ['tilt', '28.3°'], ['moons', '16 known'],
      ['found', '1846, by Johann Galle, from Le Verrier\'s prediction']],
    wiki: 'https://en.wikipedia.org/wiki/Neptune', colour: WORLDS.neptune.colour, compare: WORLDS.neptune.rKm / R_EARTH,
  },
  pluto: {
    id: 'pluto', name: 'Pluto', type: 'dwarf planet', place: 'the Kuiper belt', latin: null,
    rows: [['radius', '0.19 R⊕, 1,188 km'], ['mass', '0.0022 M⊕'], ['distance', '39.5 AU from the Sun'],
      ['day', '6 d 9 h 18 min, backward'], ['year', '247.9 yr'], ['tilt', '122.5°'], ['moons', '5 known'],
      ['found', '1930, by Clyde Tombaugh']],
    wiki: 'https://en.wikipedia.org/wiki/Pluto', colour: WORLDS.pluto.colour, compare: WORLDS.pluto.rKm / R_EARTH,
  },
  moon: {
    id: 'moon', name: 'The Moon', type: 'moon of Earth', place: 'Earth I', latin: 'Luna',
    rows: [['radius', '0.27 R⊕, 1,738 km at the equator'], ['mass', '0.0123 M⊕'], ['distance', '384,400 km from Earth'],
      ['orbit', '27.3 d, one face to Earth'], ['tilt', '6.7° to its orbit']],
    wiki: 'https://en.wikipedia.org/wiki/Moon', colour: 'oklch(0.86 0.01 90)', compare: 1738.1 / R_EARTH,
  },
  titan: {
    id: 'titan', name: 'Titan', type: 'moon of Saturn', place: 'Saturn VI', latin: null,
    rows: [['radius', '0.40 R⊕, 2,575 km'], ['mass', '0.0225 M⊕'], ['distance', '1,221,870 km from Saturn'],
      ['orbit', '15.9 d, one face to Saturn'], ['air', '1.45 bar, nitrogen with a little methane'],
      ['surface', '−179.5 °C'], ['found', '1655, by Christiaan Huygens']],
    wiki: 'https://en.wikipedia.org/wiki/Titan_(moon)', colour: WORLDS.titan.colour, compare: WORLDS.titan.rKm / R_EARTH,
  },
  phobos: {
    id: 'phobos', name: 'Phobos', type: 'moon of Mars', place: 'Mars I', latin: null,
    rows: [['radius', '13.0 × 11.3 × 9.2 km'], ['mass', '1.06 × 10¹⁶ kg'], ['distance', '9,375 km from Mars'],
      ['orbit', '0.32 d, one face to Mars'], ['surface', '−4 °C in sunlight, −112 °C in shade'], ['found', '1877, by Asaph Hall']],
    wiki: 'https://en.wikipedia.org/wiki/Phobos_(moon)', colour: WORLDS.phobos.colour, compare: WORLDS.phobos.rKm / R_EARTH,
  },
  io: {
    id: 'io', name: 'Io', type: 'moon of Jupiter', place: 'Jupiter I', latin: null,
    rows: [['radius', '0.29 R⊕, 1,824 km'], ['mass', '0.015 M⊕'], ['distance', '421,800 km from Jupiter'],
      ['orbit', '1.77 d, one face to Jupiter'], ['surface', '−163 °C on average; over 400 active volcanoes'],
      ['air', 'about 90 % sulfur dioxide, 5 to 40 billionths of a bar'], ['found', '1610, by Galileo Galilei']],
    wiki: 'https://en.wikipedia.org/wiki/Io_(moon)', colour: WORLDS.io.colour, compare: WORLDS.io.rKm / R_EARTH,
  },
  europa: {
    id: 'europa', name: 'Europa', type: 'moon of Jupiter', place: 'Jupiter II', latin: null,
    rows: [['radius', '0.245 R⊕, 1,561 km'], ['mass', '0.008 M⊕'], ['distance', '671,100 km from Jupiter'],
      ['orbit', '3.55 d, one face to Jupiter'], ['surface', '−171 °C on average; an ocean under the ice'],
      ['air', 'a trace of oxygen, about a trillionth of a bar'], ['found', '1610, by Galileo Galilei']],
    wiki: 'https://en.wikipedia.org/wiki/Europa_(moon)', colour: WORLDS.europa.colour, compare: WORLDS.europa.rKm / R_EARTH,
  },
  ganymede: {
    id: 'ganymede', name: 'Ganymede', type: 'moon of Jupiter', place: 'Jupiter III', latin: null,
    rows: [['radius', '0.413 R⊕, 2,632 km'], ['mass', '0.025 M⊕'], ['distance', '1,070,400 km from Jupiter'],
      ['orbit', '7.155 d, one face to Jupiter'], ['surface', '−163 °C on average; an ocean under the ice'],
      ['air', 'a trace of oxygen, 0.2 to 1.2 micropascals'], ['found', '1610, by Galileo Galilei']],
    wiki: 'https://en.wikipedia.org/wiki/Ganymede_(moon)', colour: WORLDS.ganymede.colour, compare: WORLDS.ganymede.rKm / R_EARTH,
  },
  callisto: {
    id: 'callisto', name: 'Callisto', type: 'moon of Jupiter', place: 'Jupiter IV', latin: null,
    rows: [['radius', '0.378 R⊕, 2,410 km'], ['mass', '0.018 M⊕'], ['distance', '1,882,700 km from Jupiter'],
      ['orbit', '16.69 d, one face to Jupiter'], ['surface', '−139 °C on average; the most cratered ground known'],
      ['air', 'a trace of carbon dioxide, 0.75 micropascals'], ['found', '1610, by Galileo Galilei']],
    wiki: 'https://en.wikipedia.org/wiki/Callisto_(moon)', colour: WORLDS.callisto.colour, compare: WORLDS.callisto.rKm / R_EARTH,
  },
  rhea: {
    id: 'rhea', name: 'Rhea', type: 'moon of Saturn', place: 'Saturn V', latin: null,
    rows: [['radius', '0.120 R⊕, 764 km'], ['mass', '0.0004 M⊕'], ['distance', '527,040 km from Saturn'],
      ['orbit', '4.52 d, one face to Saturn'], ['surface', '−220 to −174 °C'],
      ['air', 'a trace of oxygen and carbon dioxide'], ['found', '1672, by Giovanni Cassini']],
    wiki: 'https://en.wikipedia.org/wiki/Rhea_(moon)', colour: WORLDS.rhea.colour, compare: WORLDS.rhea.rKm / R_EARTH,
  },
  dione: {
    id: 'dione', name: 'Dione', type: 'moon of Saturn', place: 'Saturn IV', latin: null,
    rows: [['radius', '0.088 R⊕, 561 km'], ['mass', '0.0002 M⊕'], ['distance', '377,700 km from Saturn'],
      ['orbit', '2.74 d, one face to Saturn'], ['surface', 'water ice, a bright leading face and a darker trailing one'],
      ['air', 'a trace of oxygen ions'], ['found', '1684, by Giovanni Cassini']],
    wiki: 'https://en.wikipedia.org/wiki/Dione_(moon)', colour: WORLDS.dione.colour, compare: WORLDS.dione.rKm / R_EARTH,
  },
  enceladus: {
    id: 'enceladus', name: 'Enceladus', type: 'moon of Saturn', place: 'Saturn II', latin: null,
    rows: [['radius', '0.0395 R⊕, 252 km'], ['mass', '0.00002 M⊕'], ['distance', '238,037 km from Saturn'],
      ['orbit', '1.37 d, one face to Saturn'], ['surface', '−198 °C on average; geysers at the south pole'],
      ['air', 'a trace, mostly water vapour'], ['found', '1789, by William Herschel']],
    wiki: 'https://en.wikipedia.org/wiki/Enceladus', colour: WORLDS.enceladus.colour, compare: WORLDS.enceladus.rKm / R_EARTH,
  },
  charon: {
    id: 'charon', name: 'Charon', type: 'moon of Pluto', place: 'Pluto I', latin: null,
    rows: [['radius', '0.095 R⊕, 606 km'], ['mass', '0.00027 M⊕'], ['distance', '19,596 km from Pluto'],
      ['orbit', '6.39 d, one face to Pluto'], ['surface', 'water ice; canyons; a dark red north cap'],
      ['air', 'none; a little escaped from Pluto'], ['found', '1978, by James Christy']],
    wiki: 'https://en.wikipedia.org/wiki/Charon_(moon)', colour: WORLDS.charon.colour, compare: WORLDS.charon.rKm / R_EARTH,
  },
  mimas: {
    id: 'mimas', name: 'Mimas', type: 'moon of Saturn', place: 'Saturn I', latin: null,
    rows: [['radius', '0.031 R⊕, 197 km'], ['mass', '0.000006 M⊕'], ['distance', '185,539 km from Saturn'],
      ['orbit', '0.94 d, one face to Saturn'], ['surface', 'water ice, saturated with craters; Herschel, 139 km'],
      ['air', 'none'], ['found', '1789, by William Herschel']],
    wiki: 'https://en.wikipedia.org/wiki/Mimas', colour: WORLDS.mimas.colour, compare: WORLDS.mimas.rKm / R_EARTH,
  },
  triton: {
    id: 'triton', name: 'Triton', type: 'moon of Neptune', place: 'Neptune I', latin: null,
    rows: [['radius', '0.212 R⊕, 1,353 km'], ['mass', '0.0036 M⊕'], ['distance', '354,759 km from Neptune'],
      ['orbit', '5.88 d, backward, one face to Neptune'], ['surface', 'nitrogen ice; geysers; about 40 % seen'],
      ['air', 'thin nitrogen, 1.4 pascals in 1989'], ['found', '1846, by William Lassell']],
    wiki: 'https://en.wikipedia.org/wiki/Triton_(moon)', colour: WORLDS.triton.colour, compare: WORLDS.triton.rKm / R_EARTH,
  },
  kelt9b: {
    id: 'kelt9b', name: 'KELT-9b', type: 'ultra-hot Jupiter', place: 'round KELT-9', latin: null,
    rows: [['radius', '21.7 R⊕, 138,400 km'], ['mass', '915 M⊕'], ['distance', '0.0337 AU from KELT-9, 5.04 million km'],
      ['year', '1.48 d'], ['day', '1.48 d, one face to its star'], ['heat', 'day side 4,600 K, night side 2,400 K'],
      ['star', 'KELT-9: blue-white, about 10,000 K, over twice the Sun across'], ['from Earth', '670 light years, in Cygnus'],
      ['found', '2017, by the KELT-North telescope']],
    wiki: 'https://en.wikipedia.org/wiki/KELT-9b', colour: WORLDS.kelt9b.colour, compare: WORLDS.kelt9b.rKm / R_EARTH,
  },
  tres2b: {
    id: 'tres2b', name: 'TrES-2b', type: 'hot Jupiter', place: 'round TrES-2', latin: null,
    rows: [['radius', '15.2 R⊕, 97,229 km'], ['mass', '474 M⊕'], ['distance', '0.0356 AU from TrES-2, 5.32 million km'],
      ['year', '2.47 d'], ['day', '2.47 d, likely one face to its star'], ['heat', 'night side at most 1,885 K; it glows a faint red'],
      ['star', 'TrES-2: Sun-like, about 5,850 K, 1.12 times the Sun\'s width'], ['from Earth', '704 light years, in Draco'],
      ['found', '2006, by the TrES survey\'s small telescopes']],
    wiki: 'https://en.wikipedia.org/wiki/TrES-2b', colour: WORLDS.tres2b.colour, compare: WORLDS.tres2b.rKm / R_EARTH,
  },
  ltt9779b: {
    id: 'ltt9779b', name: 'LTT 9779b', type: 'ultra-hot Neptune', place: 'round LTT 9779', latin: null,
    rows: [['radius', '4.72 R⊕, 30,105 km'], ['mass', '29.3 M⊕'], ['distance', '0.0168 AU from LTT 9779, 2.51 million km'],
      ['year', '0.792 d, 19 h'], ['day', '0.792 d, one face to its star'], ['heat', 'day side 2,260 K, night side under 1,330 K'],
      ['star', 'LTT 9779: Sun-like, about 5,440 K, a little smaller than the Sun'], ['from Earth', '264 light years, in Sculptor'],
      ['found', '2020, by NASA\'s TESS satellite']],
    wiki: 'https://en.wikipedia.org/wiki/LTT_9779_b', colour: WORLDS.ltt9779b.colour, compare: WORLDS.ltt9779b.rKm / R_EARTH,
  },
  wasp12b: {
    id: 'wasp12b', name: 'WASP-12b', type: 'hot Jupiter', place: 'round WASP-12', latin: null,
    rows: [['radius', '22.0 R⊕, 140,500 km on average'], ['mass', '467 M⊕'], ['distance', '0.0234 AU from WASP-12, 3.50 million km'],
      ['year', '1.09 d'], ['day', '1.09 d, one face to its star'], ['heat', 'day side 3,130 K, night side under 2,530 K'],
      ['star', 'WASP-12: yellow, about 6,300 K, 1.7 times the Sun across'], ['from Earth', '1,350 light years, in Auriga'],
      ['found', '2008, by the SuperWASP survey']],
    wiki: 'https://en.wikipedia.org/wiki/WASP-12b', colour: WORLDS.wasp12b.colour, compare: WORLDS.wasp12b.rKm / R_EARTH,
  },
};

// The rows the card keeps; the article shows them all.
export const CARD_ROWS = ['radius', 'mass', 'distance'];
