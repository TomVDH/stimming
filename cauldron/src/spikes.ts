const query = new URLSearchParams(location.search);
const feast = query.has('feast');
const ingredient = query.get('ingredient') || (query.has('tomato') ? 'tomato' : '');
export const spikes = {
  ingredient,
  boil: feast || query.has('boilover'),
  vortex: feast || query.has('vortex'),
  cook: feast || query.has('cook') || !!ingredient,
  residue: feast || query.has('residue'),
  lens: feast || !!ingredient || query.has('macro'),
  macro: query.has('macro'),
  wet: feast || query.has('wet'),
  roll: feast || query.has('roll') || query.has('boilover'),
};
