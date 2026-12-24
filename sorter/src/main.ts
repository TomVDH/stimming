// Parcel sorter: the hub, a huge automated hall where each box has a route.
// ?hall opens the first hall.
// ?station opens the small station that you work by hand.
import { qs } from './setup.ts';

if (qs.has('station')) await import('./station.ts');
else if (qs.has('hall')) await import('./hall/run.ts');
else await import('./hub/run.ts');
