// The cameras that imaged each world, and each camera's real filter wheel.
// Wheels contain only bands that PROBE_BANDS already implements.
import type { WorldId } from '../world/bodies.ts';

export const WHEEL: Record<string, string[]> = {
  // Source: https://en.wikipedia.org/wiki/Explorer_6
  explorer6: ['clear'],
  // Source: https://en.wikipedia.org/wiki/Luna_3
  luna3: ['clear'],
  // Source: https://en.wikipedia.org/wiki/TIROS-1
  tiros1: ['clear'],
  // Source: https://nssdc.gsfc.nasa.gov/planetary/lunar/ranger.txt
  ranger: ['clear'],
  // Source: https://en.wikipedia.org/wiki/Lunar_Orbiter_program
  orbiter: ['clear'],
  // Source: https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1964-077A-01
  mariner4: ['green', 'orange'],
  // Source: https://library.ssec.wisc.edu/digital-collections/research-history/msscc-1967
  ats3: ['blue', 'green', 'red'],
  // Source: https://www.planetary.org/space-images/zond-7-image-of-earth
  zond7: ['clear', 'blue', 'green', 'red'],
  // Source: https://www.nasa.gov/image-article/blue-marble-image-of-earth-from-apollo-17/
  apollo: ['clear', 'blue', 'green', 'red'],
  // Source: https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1973-085A-01
  mariner10: ['clear', 'blue', 'uv'],
  // Source: https://ntrs.nasa.gov/citations/19750016107
  pioneer: ['blue', 'red'],
  // Source: https://astrogeology.usgs.gov/docs/concepts/missions/vik/viking-orbiter-data/
  viking: ['clear', 'violet', 'blue', 'green', 'red'],
  // Source: https://pds-rings.seti.org/voyager/iss/
  voyager: ['clear', 'uv', 'violet', 'blue', 'green', 'sodium', 'orange', 'ch4w'],
  // Source: https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1984-125A-01
  vega: ['clear', 'red', 'nir'],
  // Source: https://pds-imaging.jpl.nasa.gov/portal/galileo_mission.html
  galileo: ['clear', 'violet', 'green', 'red', 'ch4m', 'nir', 'ch4s'],
  // Source: https://pds-smallbodies.astro.umd.edu/holdings/near-a-msi-3-edr-v1.0/dataset.html
  near: ['clear', 'blue', 'green', 'nir', 'ch4s'],
  // Source: https://www.msss.com/msss_images/subject/moc_wa.html
  moc: ['clear', 'blue', 'orange'],
  // Source: https://pds-rings.seti.org/cassini/iss/
  cassini: ['clear', 'uv', 'violet', 'blue', 'green', 'red', 'halpha', 'ch4w', 'ch4m', 'ch4s', 'nir'],
  // Source: https://pluto.jhuapl.edu/soc/lorri_about.html
  lorri: ['clear'],
  // Source: https://epic.gsfc.nasa.gov/about/epic
  epic: ['uv', 'blue', 'green', 'red', 'nir'],
  // Source: https://www.missionjuno.swri.edu/junocam/
  junocam: ['blue', 'green', 'red', 'ch4s'],
};

/*
MISSING
Mariner 10: UV polarizing 355 nm; Minus-UV 511 nm; Yellow 575 nm.
Mariner 10: wide-angle relay and defocus lens.
Viking: Minus-Blue, 480 to 700 nm.
Voyager: CH4-JST, 541 nm.
Cassini: UV1 256 nm; UV2 298 nm; BL2 502 nm.
Cassini: CB1 619/635 nm; IR5 1028 nm.
Cassini: P0, P60, P120, IRP0 and IR90 polarizers.
EPIC: 317.5 nm; 325 nm; O2-B 688 nm; O2-A 764 nm.
*/

export const HERE: Partial<Record<WorldId, string[]>> = {
  mercury: ['mariner10'],
  venus: ['mariner10', 'galileo', 'cassini'],
  earth: ['explorer6', 'tiros1', 'ats3', 'apollo', 'zond7', 'mariner10', 'voyager', 'galileo', 'near', 'cassini', 'junocam', 'epic'],
  mars: ['mariner4', 'viking', 'moc'],
  jupiter: ['pioneer', 'voyager', 'galileo', 'cassini', 'lorri', 'junocam'],
  saturn: ['pioneer', 'voyager', 'cassini'],
  uranus: ['voyager'],
  neptune: ['voyager'],
  pluto: ['lorri'],
  moon: ['luna3', 'ranger', 'orbiter', 'apollo', 'zond7', 'mariner10', 'galileo', 'cassini', 'epic'],
  titan: ['pioneer', 'voyager', 'cassini'],
  triton: ['voyager'],
  charon: ['lorri'],
  mimas: ['voyager', 'cassini'],
  phobos: ['viking', 'moc'],
  io: ['pioneer', 'voyager', 'galileo', 'cassini', 'lorri', 'junocam'],
  europa: ['pioneer', 'voyager', 'galileo', 'cassini', 'lorri', 'junocam'],
  ganymede: ['pioneer', 'voyager', 'galileo', 'cassini', 'lorri', 'junocam'],
  callisto: ['pioneer', 'voyager', 'galileo', 'cassini', 'lorri'],
  rhea: ['voyager', 'cassini'],
  dione: ['voyager', 'cassini'],
  enceladus: ['voyager', 'cassini'],
  kelt9b: [],
  tres2b: [],
  ltt9779b: [],
  wasp12b: [],
};
