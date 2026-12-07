// Uranus's clouds: the ice giant shader with Uranus's profile.
// The profile: a pale cyan haze, faint bands, the bright north cap.
import { makeIceGiant } from './icegiant.ts';
import { PHASE_S, PROFILE_N, R_KM, profileData } from './uranusbands.ts';

export type Uranus = ReturnType<typeof makeUranus>;

// turn: 1 or -1, the way the world turns about its north pole.
export const makeUranus = (turn: number) =>
  makeIceGiant({ data: profileData(), n: PROFILE_N, rKm: R_KM, phaseS: PHASE_S, turn });
