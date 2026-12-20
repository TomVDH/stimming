// Solar loop: what the star card says about each star.
// Sources: SIMBAD-cited Wikipedia values, the ATNF Pulsar Catalogue, Joyce et al. 2020.
// Black holes: GRAVITY Collaboration 2022 (Sagittarius A*); Miller-Jones et al. 2021 (Cygnus X-1).
// 3C 273: its mass, about 886 million suns, after Wikipedia; Hipparcos measured it as a star.
// WR 124: Hamann et al. 2019 (radius, age); the Gaia distance.
// Thorne-Zytkow object: Thorne and Zytkow 1977; model sizes after Farmer et al. 2023.
// status: what is known of an object that is only predicted. core: what hides inside.
// Fomalhaut: Kalas et al. 2008 (Hubble), Gaspar et al. 2023 (JWST); Mamajek 2012 (age). rings: a ring system's size.
// J1407b: Mamajek et al. 2012; Kenworthy and Mamajek 2015 (the 2007 eclipse and 37+ rings).
// Beta Lyrae: Harmanec and Scholz 1993 (the period); Mennickent and Djurasevic 2013 (the disc). orbit: a binary's period.
// S5-HVS1: Koposov et al. 2020. speed: a runaway's speed through the galaxy.
// mag may be a range in words.
// "about" marks an estimate or a value that sources dispute; null leaves the line out.
// name: the card's name where it differs from the tray's short one.
// wiki: the Wikipedia article the facts and the article text are checked against.
// type: what kind of object it is, in plain words, then its class.
// latin: the formal name; it is left out where it equals the common name.
// turn: one rotation. mag: apparent visual magnitude. wide: the radius, in R☉ or km.
// mass: a black hole's mass; a star leaves it out.
// found: the year of discovery; a naked-eye star is known since antiquity.
// Years: Innes 1915, Luhman 2013 and 2014, Hind 1852, Lalande 1801, Merrill 1938, Mamajek 2012,
// Goodricke 1784, Clark 1862, Bowyer 1964, Balick and Brown 1974, Schmidt 1963, Large 1968.

export interface FactRow {
  type: string;
  name?: string;
  latin: string | null;
  cat: string | null;
  turn: string | null;
  mag: number | string | null;
  wide: string | null;
  dist: string | null;
  age: string | null;
  found: string | null;
  mass?: string | null;
  status?: string;
  core?: string;
  rings?: string;
  orbit?: string;
  speed?: string;
  wiki: string | null;
}

export interface CardLineData {
  id: string;
  name: string;
  type: string;
  latin: string | null;
  wiki: string | null;
  rows: [string, string][];
}

export const FACTS: Record<string, FactRow> = {
  zetaoph: { type: 'blue main-sequence star · O9.5 V', latin: null, cat: 'HIP 81377', turn: 'about 1 d', mag: 2.57, wide: '9.1 R☉', dist: '440 ly', age: 'at least 6 Myr', found: 'known since antiquity', mass: 'about 19 to 20 M☉', wiki: 'https://en.wikipedia.org/wiki/Zeta_Ophiuchi' },
  s5hvs1: { name: 'S5-HVS1', type: 'hypervelocity star · A-type main sequence', latin: null, cat: 'HE 2251−5127', status: 'thrown out by Sagittarius A* 4.8 million years ago', mass: 'about 2.35 M☉', speed: 'about 1,755 km/s, leaving the galaxy', turn: null, mag: null, wide: null, dist: 'about 29,000 ly', age: null, found: '2019', wiki: 'https://en.wikipedia.org/wiki/S5-HVS1' },
  regulus: { type: 'blue-white subgiant · B8 IV', latin: 'Alpha Leonis', cat: 'HIP 49669', turn: '15.9 h', mag: 1.4, wide: '4.2 R☉', dist: '79 ly', age: 'at least 1 Gyr', found: 'known since antiquity', mass: 'about 4.15 M☉', wiki: 'https://en.wikipedia.org/wiki/Regulus' },
  vega: { type: 'white main-sequence star · A0 V', latin: 'Alpha Lyrae', cat: 'HIP 91262', turn: '16.3 h', mag: 0.03, wide: '2.7 R☉', dist: '25 ly', age: 'about 700 Myr', found: 'known since antiquity', mass: 'about 2.1 M☉', wiki: 'https://en.wikipedia.org/wiki/Vega' },
  sirius: { type: 'white main-sequence star · A1 V', latin: 'Alpha Canis Majoris A', cat: 'HIP 32349', turn: 'about 2 to 5 d', mag: -1.46, wide: '1.7 R☉', dist: '8.6 ly', age: '242 Myr', found: 'known since antiquity', mass: 'about 2.1 M☉', wiki: 'https://en.wikipedia.org/wiki/Sirius' },
  procyon: { type: 'yellow-white subgiant · F5 IV', latin: 'Alpha Canis Minoris A', cat: 'HIP 37279', turn: 'about 23 d', mag: 0.34, wide: '2 R☉', dist: '11.5 ly', age: '1.9 Gyr', found: 'known since antiquity', mass: 'about 1.5 M☉', wiki: 'https://en.wikipedia.org/wiki/Procyon' },
  przyb: { type: 'chemically peculiar star · Ap, a rapid oscillator', name: "Przybylski's star", latin: null, cat: 'HD 101065', status: 'rare earth metals in its light, iron weak', mass: 'about 1.5 M☉', turn: 'perhaps 188 yr', mag: 7.95, wide: 'about 2 R☉', dist: 'about 356 ly', age: null, found: '1961, Antoni Przybylski', wiki: "https://en.wikipedia.org/wiki/Przybylski%27s_Star" },
  sun: { type: 'yellow dwarf · G2 V', name: 'The Sun', latin: 'Sol', cat: null, turn: '25 d at the equator', mag: -26.74, wide: '695,700 km', dist: '149.6 million km (1 AU)', age: '4.6 Gyr', found: null, mass: '1.99 × 10³⁰ kg', wiki: 'https://en.wikipedia.org/wiki/Sun' },
  epseri: { type: 'orange dwarf · K2 V', latin: null, cat: 'HIP 16537', turn: '11.6 d', mag: 3.73, wide: '0.74 R☉', dist: '10.5 ly', age: 'about 1.1 Gyr', found: 'known since antiquity', mass: 'about 0.82 M☉', wiki: 'https://en.wikipedia.org/wiki/Epsilon_Eridani' },
  proxima: { type: 'red dwarf, a flare star · M5.5 V', name: 'Proxima Centauri', latin: 'Alpha Centauri C', cat: 'HIP 70890', turn: 'about 85 d', mag: 11.1, wide: '0.16 R☉', dist: '4.25 ly', age: 'about 4.85 Gyr', found: '1915', mass: 'about 0.12 M☉', wiki: 'https://en.wikipedia.org/wiki/Proxima_Centauri' },
  luhman: { type: 'a pair of brown dwarfs · L7.5 + T0.5', latin: null, cat: 'WISE J104915.57−531906.1', turn: '5.3 and 6.9 h, a pair', mag: 16.2, wide: '0.1 R☉', dist: '6.5 ly', age: 'about 510 Myr', found: '2013', mass: 'about 0.034 and 0.028 M☉ (35 and 29 Jupiter masses), a pair', wiki: 'https://en.wikipedia.org/wiki/Luhman_16' },
  wise: { type: 'brown dwarf · Y4', name: 'WISE 0855−0714', latin: null, cat: 'WISE J085510.83−071442.5', turn: 'about 10 to 14 h', mag: null, wide: '0.11 R☉', dist: '7.4 ly', age: 'about 1 to 10 Gyr', found: '2014', mass: 'about 3 to 10 Jupiter masses', wiki: 'https://en.wikipedia.org/wiki/WISE_0855−0714' },
  ttauri: { type: 'protostar · K0', latin: null, cat: 'HIP 20390', turn: 'about 2.8 d', mag: 10.1, wide: '2.9 R☉', dist: '471 ly', age: 'about 1 Myr', found: '1852', mass: 'about 2.1 to 2.4 M☉', wiki: 'https://en.wikipedia.org/wiki/T_Tauri' },
  arcturus: { type: 'red giant · K1.5 III', latin: 'Alpha Boötis', cat: 'HIP 69673', turn: 'about 2 yr', mag: -0.05, wide: '25 R☉', dist: '36.7 ly', age: 'about 7.1 Gyr', found: 'known since antiquity', mass: 'about 1.1 M☉', wiki: 'https://en.wikipedia.org/wiki/Arcturus' },
  rigel: { type: 'blue supergiant · B8 Ia', latin: 'Beta Orionis A', cat: 'HIP 24436', turn: 'about 100 d', mag: 0.13, wide: '74 R☉', dist: 'about 850 ly', age: 'about 8 Myr', found: 'known since antiquity', mass: 'about 21 M☉', wiki: 'https://en.wikipedia.org/wiki/Rigel' },
  hubblev1: { type: 'Cepheid variable · a yellow supergiant', name: 'Hubble V1', latin: null, cat: 'M31-V1, in the Andromeda Galaxy', status: 'the star that proved other galaxies exist (1923)', mass: null, turn: null, mag: '18.2 to 19.4, every 31.4 d', wide: 'about 150 R☉ (an estimate)', dist: 'about 2.5 Mly', age: null, found: '1923, Edwin Hubble', wiki: 'https://science.nasa.gov/missions/hubble/hubble-views-the-star-that-changed-the-universe/' },
  gaiabh1: { type: 'sun-like star round a dormant black hole · G V', name: 'Gaia BH1', latin: null, cat: 'Gaia DR3 4373465352415301632', status: 'the first sure dormant black hole round a sun-like star, found by its pull alone; the nearest known until 2026', mass: 'star 0.93 M☉; black hole 9.6 M☉', orbit: '186 d, 1.4 AU', turn: null, mag: 13.8, wide: 'about 1 R☉', dist: 'about 1,560 ly', age: null, found: '2022, Gaia', wiki: 'https://en.wikipedia.org/wiki/Gaia_BH1' },
  etacar: { type: 'luminous blue variable in a binary · in the Homunculus Nebula', name: 'Eta Carinae', latin: 'Eta Carinae', cat: 'HD 93308', status: 'its Great Eruption of the 1840s threw off the Homunculus', mass: 'about 100 M☉, its partner 30 to 80 M☉', turn: null, mag: '4.3 now; −0.8 at its peak in 1843', wide: '60 to 800 R☉', dist: 'about 7,500 ly', age: 'about 3 Myr', found: 'catalogued by Edmond Halley, 1677', wiki: 'https://en.wikipedia.org/wiki/Eta_Carinae' },
  polaris: { type: 'Cepheid variable, a yellow supergiant · F7 Ib', name: 'Polaris', latin: 'Alpha Ursae Minoris', cat: 'HIP 11767', status: 'the North Star; it swells and shrinks every 4 days', turn: 'about 100 d', mag: '1.86 to 2.13', wide: '46 R☉', dist: 'about 447 ly', age: 'about 45 to 67 Myr', found: '1911, its pulsing (Hertzsprung)', mass: 'about 5.1 M☉', wiki: 'https://en.wikipedia.org/wiki/Polaris' },
  rlep: { type: 'carbon star · C7,6e', name: 'R Leporis', latin: null, cat: 'HIP 23203', status: 'Hind’s Crimson Star: soot in its air filters out the blue', turn: null, mag: '5.5 to 11.7, over 427 d', wide: '710 to 910 R☉', dist: 'about 1,490 ly', age: null, found: '1845, its colour (Hind)', mass: 'about 1.0 to 1.5 M☉', wiki: 'https://en.wikipedia.org/wiki/R_Leporis' },
  ring: { type: 'planetary nebula round a white dwarf', name: 'Ring Nebula', latin: 'Messier 57', cat: 'NGC 6720', status: 'a barrel of gas seen near end on, blown off about 1,600 years ago round a star of 125,000 K', turn: null, mag: 8.8, wide: 'about 0.5 ly', dist: 'about 2,570 ly', age: 'about 1,600 years', found: '1779 (Messier)', mass: 'about 0.61 M☉, the white dwarf', wiki: 'https://en.wikipedia.org/wiki/Ring_Nebula' },
  crab: { type: 'supernova remnant, a pulsar wind nebula', name: 'Crab Nebula', latin: 'Messier 1', cat: 'NGC 1952', status: 'the supernova of 4 July 1054, bright enough to see by day; the Crab pulsar at its heart', turn: '33.4 ms, the pulsar', mag: 8.4, wide: 'about 5.5 ly', dist: 'about 6,500 ly', age: 'about 970 years', found: '1731 (Bevis)', mass: null, wiki: 'https://en.wikipedia.org/wiki/Crab_Nebula' },
  magnetar: { type: 'magnetar, a neutron star · soft gamma repeater', name: 'SGR 1806-20', latin: null, cat: null, status: 'a field over 10¹⁵ gauss; its giant flare of 27 December 2004 was the brightest light seen from beyond the solar system, until a gamma-ray burst in 2008', turn: '7.56 s', mag: null, wide: 'about 10 km', dist: 'about 42,000 ly', age: null, found: '1979', mass: null, wiki: 'https://en.wikipedia.org/wiki/SGR_1806-20' },
  mira: { type: 'pulsing red giant · M7 IIIe', name: 'Mira', latin: 'Omicron Ceti', cat: 'HIP 10826', status: 'a bow shock and a tail 13 light years long, seen by GALEX in 2007', speed: 'about 130 km/s through the gas', turn: null, mag: '2.0 to 10.1, over 332 d', wide: '332 to 402 R☉, as it pulses', dist: 'about 300 ly', age: 'about 6 Gyr', found: '1596, its variability (Fabricius)', mass: 'about 1 M☉', wiki: 'https://en.wikipedia.org/wiki/Mira' },
  betelgeuse: { type: 'red supergiant · M1 Ia', latin: 'Alpha Orionis', cat: 'HIP 27989', turn: 'about 36 yr', mag: 0.5, wide: 'about 760 R☉', dist: 'about 550 ly', age: 'about 8 to 14 Myr', found: 'known since antiquity', mass: 'about 9.5 to 21 M☉', wiki: 'https://en.wikipedia.org/wiki/Betelgeuse' },
  vycma: { type: 'red hypergiant · M5 Ia', name: 'VY Canis Majoris', latin: null, cat: 'HIP 35793', turn: null, mag: 7.95, wide: 'about 1,420 R☉', dist: 'about 3,800 ly', age: 'about 8 Myr', found: '1801', mass: 'about 17 M☉', wiki: 'https://en.wikipedia.org/wiki/VY_Canis_Majoris' },
  wr124: { type: 'Wolf-Rayet star · WN8h', name: 'WR 124', latin: 'QR Sagittae', cat: 'HIP 94289', turn: null, mag: 11.2, wide: 'about 12 R☉', dist: 'about 21,000 ly', age: 'about 8.6 Myr', found: '1938', mass: 'about 20 to 33 M☉', wiki: 'https://en.wikipedia.org/wiki/WR_124' },
  tzo: { type: 'Thorne–Żytkow object, a model', name: 'Thorne–Żytkow object', latin: null, cat: null, status: 'predicted in 1977, not yet found', core: 'a neutron star about 20 km wide', turn: null, mag: null, wide: 'about 1,000 R☉, a model', dist: null, age: null, found: null, wiki: 'https://en.wikipedia.org/wiki/Thorne–Żytkow_object' },
  fomalhaut: { latin: 'Alpha Piscis Austrini', type: 'white main-sequence star with a dust belt · A3 V', cat: 'HIP 113368', status: 'its belt imaged by Hubble (2008) and JWST (2023)', rings: 'a dust belt 133 to 158 AU out, and an inner belt; scaled here', turn: null, mag: 1.16, wide: 'about 1.8 R☉', dist: '25 ly', age: 'about 440 Myr', found: 'known since antiquity', mass: 'about 1.9 M☉', wiki: 'https://en.wikipedia.org/wiki/Fomalhaut' },
  j1407: { name: 'J1407b', type: 'young orange star eclipsed by giant rings · K5', latin: 'V1400 Centauri', cat: '1SWASP J140747.93−394542.6', status: 'eclipsed V1400 Centauri for 56 days in 2007; perhaps a free-floating body', rings: 'at least 37 rings spanning about 0.6 AU (180 million km), with gaps; scaled here', turn: 'about 3.2 d (the star)', mag: 12.3, wide: 'about 0.96 R☉ (the star)', dist: 'about 451 ly', age: 'about 16 Myr', found: '2012, Mamajek et al.', mass: 'star about 0.9 M☉; companion 10 to 40 Jupiter masses', wiki: 'https://en.wikipedia.org/wiki/V1400_Centauri' },
  betalyr: { type: 'interacting binary · B7 II donor', latin: 'Sheliak', cat: 'HIP 92420', orbit: '12.94 d, 19 s longer each yr', turn: null, mag: '3.3 to 4.4', wide: 'about 15 R☉ (donor) and 6 R☉ (gainer)', dist: 'about 1,000 ly', age: 'about 23 to 100 Myr', found: 'known since antiquity; its eclipses in 1784', mass: 'about 3 M☉ (donor) and 13 M☉ (gainer)', wiki: 'https://en.wikipedia.org/wiki/Beta_Lyrae' },
  siriusb: { type: 'white dwarf · DA2', latin: 'Alpha Canis Majoris B', cat: 'WD 0642−166', turn: null, mag: 8.44, wide: '0.008 R☉', dist: '8.6 ly', age: 'about 228 Myr', found: '1862', mass: 'about 1.02 M☉', wiki: 'https://en.wikipedia.org/wiki/Sirius#Sirius_B' },
  cygx1: { type: 'stellar black hole', latin: null, cat: 'HDE 226868, its companion', mass: '21 M☉', turn: 'about 790 turns a second', mag: '8.72 to 8.93', wide: 'its horizon, 62 km', dist: 'about 7,200 ly', age: 'about 5 Myr', found: '1964', wiki: 'https://en.wikipedia.org/wiki/Cygnus_X-1' },
  sgra: { type: 'supermassive black hole', latin: null, cat: null, mass: 'about 4.3 × 10⁶ M☉', turn: null, mag: null, wide: 'its horizon, about 18 R☉', dist: 'about 26,700 ly', age: null, found: '1974', wiki: 'https://en.wikipedia.org/wiki/Sagittarius_A*' },
  qso: { type: 'quasar', latin: null, cat: 'HIP 60936', mass: 'about 8.9 × 10⁸ M☉', turn: null, mag: 12.9, wide: 'its horizon, about 3,800 R☉', dist: 'about 2.4 Gly', age: null, found: '1963, as a quasar', wiki: 'https://en.wikipedia.org/wiki/3C_273' },
  st218: { type: 'red supergiant, perhaps a hypergiant', name: 'Stephenson 2-18', latin: null, cat: 'IRAS 18363−0607', turn: null, mag: null, wide: 'about 1,840 R☉', dist: 'about 19,000 ly', age: null, found: '1988', wiki: 'https://en.wikipedia.org/wiki/Stephenson_2_DFK_1' },
  wohg64: { type: 'red supergiant in a dust torus · M7.5', name: 'WOH G64', latin: null, cat: 'IRAS 04553−6825', status: 'its torus imaged by VLTI in 2024, the first close-up of a star in another galaxy', turn: null, mag: '17.7 to 18.8', wide: 'about 1,540 R☉', dist: 'about 163,000 ly, in the Large Magellanic Cloud', age: 'under 5 Myr', found: 'the 1970s', mass: 'about 20 M☉', wiki: 'https://en.wikipedia.org/wiki/WOH_G64' },
  quasi: { type: 'quasi-star, a model', name: 'Quasi-star', latin: null, cat: null, status: 'proposed in 2006, not yet found; JWST’s little red dots may be some', core: 'a black hole, fed by the envelope instead of fusion', turn: null, mag: null, wide: 'about 8,200 to 40,700 R☉, a model', dist: 'the early universe', age: null, found: null, mass: 'at least 1,000 M☉, a model', wiki: 'https://en.wikipedia.org/wiki/Quasi-star' },
  wr140: { type: 'colliding-wind binary, a Wolf-Rayet and an O star', name: 'WR 140', latin: 'V1687 Cygni', cat: 'HD 193793', status: 'more than 17 dust shells imaged by JWST, over 130 years of soot', orbit: '7.9 yr, 1.3 to 23.9 AU apart', turn: null, mag: 6.85, wide: 'about 35 R☉ (the O star)', dist: 'about 5,000 ly', age: null, found: null, mass: 'about 10 M☉ (Wolf-Rayet) and 29 M☉ (O star)', wiki: 'https://en.wikipedia.org/wiki/WR_140' },
  vfts352: { type: 'contact binary, two O stars', name: 'VFTS 352', latin: null, cat: '2MASS J05382845−6911191', status: 'the most massive contact pair known; it may merge, or end as two black holes', orbit: 'under 27 h', turn: 'about 27 h', mag: 14.38, wide: 'about 7.2 R☉ each', dist: 'about 160,000 ly, in the Tarantula Nebula', age: 'about 1 Myr', found: '2015', mass: 'about 29 M☉ each', wiki: 'https://en.wikipedia.org/wiki/VFTS_352' },
  xxtri: { type: 'spotted orange giant · K0 III', name: 'XX Trianguli', latin: null, cat: 'HD 12545', status: 'a starspot wider than the Sun, mapped by Doppler imaging', orbit: '24 d, an unseen partner', turn: 'about 24 d', mag: '8.1 to 8.7', wide: 'about 9 to 11 R☉', dist: 'about 640 ly', age: 'about 8 Gyr', found: '1985, its variability', mass: 'about 1.26 M☉', wiki: 'https://en.wikipedia.org/wiki/XX_Trianguli' },
  epsaur: { type: 'eclipsing binary, a supergiant and a dark disc · F0', name: 'Epsilon Aurigae', latin: 'Almaaz', cat: 'HD 31964', status: 'a dusty disc 3.8 AU wide crosses it every 27 years', orbit: '27 yr; each eclipse lasts about 2 yr', turn: null, mag: '2.92 to 3.83', wide: 'about 143 to 358 R☉', dist: 'about 3,300 ly', age: null, found: 'known since antiquity; its dimming in 1821', mass: 'about 2.2 to 15 M☉', wiki: 'https://en.wikipedia.org/wiki/Epsilon_Aurigae' },
  mothra: { type: 'lensed binary, a yellow hypergiant and a blue supergiant', name: 'Mothra', latin: null, cat: 'EMO J041608.8−240358', status: 'magnified by an unseen lens of 10,000 to a million suns, perhaps dark matter', turn: null, mag: null, wide: '271 R☉ and 60 R☉', dist: 'about 10.5 Gly', age: null, found: '2023', mass: 'about 15 M☉ at birth (the yellow star)', wiki: 'https://en.wikipedia.org/wiki/Mothra_(star)' },
  uhz1: { type: 'galaxy with a feeding black hole, lensed', name: 'UHZ1', latin: null, cat: 'behind Abell 2744', status: 'the most distant black hole seen in X-rays; it was born heavy', mass: 'black hole 10⁷ to 10⁸ M☉, about 4 × 10⁷', turn: null, mag: null, wide: null, dist: 'redshift 10.1, light 13.2 billion years old', age: null, found: '2023, JWST and Chandra', wiki: 'https://en.wikipedia.org/wiki/UHZ1' },
  momz14: { type: 'galaxy, the most distant confirmed', name: 'MoM-z14', latin: null, cat: 'in the COSMOS field', status: 'seen 280 million years after the Big Bang', mass: null, turn: null, mag: null, wide: 'a few hundred light years', dist: 'redshift 14.44, light 13.5 billion years old', age: null, found: '2025, JWST', wiki: 'https://en.wikipedia.org/wiki/MoM-z14' },
  eincross: { type: 'quasar lensed into four images', name: 'Einstein Cross', latin: null, cat: 'Q2237+030', status: 'four images of one quasar round the core of a near galaxy', mass: null, turn: null, mag: 'about 17 (all four)', wide: 'the images, 1.6 arcseconds apart', dist: 'quasar about 8 Gly; lens galaxy about 400 Mly', age: null, found: '1985, John Huchra', wiki: 'https://en.wikipedia.org/wiki/Einstein_Cross' },
  v838: { type: 'red supergiant after a stellar merger · in a light echo', name: 'V838 Monocerotis', latin: 'V838 Monocerotis', cat: 'V838 Mon', status: 'in 2002 it flared to about a million suns, and its flash still lights the dust round it', mass: 'about 5 to 10 M☉', turn: null, mag: '15.6 before; 6.8 at its peak in 2002', wide: 'about 470 R☉', dist: 'about 19,000 ly', age: null, found: '2002, Nicholas Brown', wiki: 'https://en.wikipedia.org/wiki/V838_Monocerotis' },
  earendel: { type: 'lensed star, perhaps a star cluster · B', name: 'Earendel', latin: null, cat: 'WHL0137-LS', status: 'magnified by the galaxy cluster WHL0137-08; JWST suggests a star cluster', turn: null, mag: null, wide: 'about 103 to 393 R☉, if one star', dist: '28 Gly now; its light left 12.9 Gyr ago', age: null, found: '2022', mass: 'about 20 to 200 M☉, if one star', wiki: 'https://en.wikipedia.org/wiki/Earendel_(star)' },
  powehi: { type: 'supermassive black hole', name: 'Pōwehi', latin: 'M87*', cat: 'in the galaxy Messier 87', status: 'the first black hole imaged, by the Event Horizon Telescope (2019)', mass: 'about 6.5 × 10⁹ M☉', turn: null, mag: null, wide: 'its horizon, about 26,000 R☉', dist: 'about 53 Mly', age: null, found: '1781, its galaxy; 2019, its image', wiki: 'https://en.wikipedia.org/wiki/Messier_87' },
  gargantua: { type: 'supermassive black hole', name: 'Gargantua', latin: null, cat: 'from Interstellar (2014), drawn with real physics', status: 'not real: a model built by physicists for Interstellar', mass: 'about 10⁸ M☉ in Interstellar', turn: 'near the fastest possible spin', mag: null, wide: 'its horizon, about 210 R☉ at its spin (420 with no spin)', dist: null, age: null, found: '2014, Interstellar', wiki: null },
  neutron: { type: 'pulsar, a spinning neutron star', name: 'The Vela pulsar', latin: 'PSR B0833−45', cat: 'PSR J0835−4510', turn: '0.089 s', mag: 23.6, wide: '12 km', dist: 'about 940 ly', age: 'about 11,000 yr', found: '1968', mass: 'about 1.4 M☉', wiki: 'https://en.wikipedia.org/wiki/Vela_Pulsar' },
};

// A magnitude with a true minus sign.
const fmtMag: (m: number) => string = m => `${m < 0 ? '−' : ''}${Math.abs(m)}`;

/**
 * The card for an object: its name, its type and formal name, then one fact per row.
 */
export function cardLines(id: string, name: string): CardLineData {
  const f = FACTS[id];
  const mag = f.mag == null ? null : typeof f.mag === 'string' ? f.mag : fmtMag(f.mag);
  // The type carries the spectral class after a dot; the card shows it as its own row (Tom, 2026-11-24).
  const [kind, spec = null] = f.type.split(' · ');
  return {
    id, name: f.name ?? name, type: kind, latin: f.latin, wiki: f.wiki ?? null,
    // The order reads for a visitor first (Tom, 2026-12-06): the story, then the numbers, the catalogue last.
    rows: ([['spectral class', spec], ['discovered', f.found], ['distance', f.dist], ['rotation', f.turn], ['mass', f.mass], ['age', f.age],
      ['status', f.status], ['core', f.core], ['rings', f.rings], ['orbit', f.orbit], ['speed', f.speed], ['magnitude', mag], ['radius', f.wide],
      ['catalogue', f.cat]] as [string, string | null | undefined][]).filter(([, v]) => v != null) as [string, string][],
  };
}
