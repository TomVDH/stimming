// The constellation on the star card (Tom, 2026-12-06): its figure, the object lit.
// Pilot: Lyra only, for Vega and Beta Lyrae.
// Positions are J2000 in degrees: right ascension, declination, then magnitude.

export const FIGURES = {
  lyra: {
    name: 'Lyra',
    stars: {
      alpha: [279.2346, 38.7837, 0.03],
      epsilon: [281.0846, 39.6700, 3.9],
      zeta: [281.1929, 37.6050, 4.36],
      beta: [282.5200, 33.3628, 3.52],
      gamma: [284.7358, 32.6894, 3.26],
      delta: [283.6263, 36.8986, 4.3],
    },
    lines: [['alpha', 'epsilon'], ['epsilon', 'zeta'], ['zeta', 'alpha'], ['zeta', 'beta'], ['beta', 'gamma'], ['gamma', 'delta'], ['delta', 'zeta']],
  },
};

// Each object: its figure, and the figure star it is.
export const IN_FIGURE = {
  vega: ['lyra', 'alpha'],
  betalyr: ['lyra', 'beta'],
};
