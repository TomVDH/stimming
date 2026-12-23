// Parcel sorter: the huge automated hall.
// ?station opens the small station that you work by hand.
// ?flow opens the hub: the new hall, where each box has a route.
import { qs } from './setup.ts';

if (qs.has('station')) await import('./station.ts');
else if (qs.has('flow')) await import('./hub/run.ts');
else await import('./hall/run.ts');
