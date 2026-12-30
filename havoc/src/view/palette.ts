// The only source of colours in Havoc.
export const PALETTE = {
  grass: '#8DBF5A',
  pasture: '#7DB356',
  wheat: '#E8C766',
  rapeseed: '#F2D64B',
  corn: '#C9B458',
  plough: '#8A6A4A',
  // Second ends of each crop range; each field takes a point between.
  wheatB: '#C99543',
  pastureB: '#4E8C3C',
  rapeseedB: '#E0C238',
  cornB: '#97A84C',
  ploughB: '#5C4331',
  road: '#C9BFA8',
  wallCream: '#F1E3C6',
  wallWhite: '#F4EFE6',
  stone: '#B9B0A2',
  // Meteor ejecta cool to this charred rock.
  basalt: '#2B2522',
  roofTerracotta: '#C2603F',
  roofSlate: '#5B6A7A',
  timber: '#7A5A3E',
  leaf: '#5E9E4A',
  leafDark: '#3F7A3A',
  waterShallow: '#5CC6C9',
  waterDeep: '#1F5F8B',
  sand: '#E6D3A3',
  soil: '#6B4F3A',
  rock: '#8C8478',
  cowWhite: '#F7F3EC',
  cowPatch: '#3A332E',
  cowBrown: '#8B5A3C',
  cowNose: '#E2A79B',
  skyTop: '#8EC5EA',
  horizonGolden: '#F6D9B0',
  // Sky and sun keys for the time of day.
  horizonDay: '#D9E9F1',
  skyTwilight: '#5D79A6',
  horizonTwilight: '#EFA47E',
  skyNight: '#0A1326',
  horizonNight: '#1B2741',
  sunGolden: '#FFB46B',
  sunNoon: '#FFFFFF',
  // Disaster tints for the sky.
  tintNuke: '#FF7A2E',
  tintMoon: '#A3142E',
  tintNight: '#020308',
};

// Part and debris colours come as plain strings; an unknown key gives undefined.
export const swatch = (key: string): string | undefined => (PALETTE as Record<string, string>)[key];
