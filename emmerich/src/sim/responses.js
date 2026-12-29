// One table of reaction thresholds per kind (spec 6.6). Impulses are in m/s.
export const RESPONSE = {
  cow: { thrownAt: 4, sweptAt: 2, swimDepth: 0.9, alertFear: 0.2 },
  person: { downedAt: 3, sweptAt: 1.5, alertFear: 0.2 },
  car: { flipAt: 6, floatAt: 0.8 },
  // Building hp loss is lossPerImp2 x impulse squared.
  building: { lossPerImp2: 0.4, tier1Below: 70, tier2Below: 30 },
  tree: { leanAt: 5, snapAt: 12 },
  field: { flattenAt: 2 },
  stall: { scatterAt: 3 },
  boat: { capsizeAt: 6 },
};
