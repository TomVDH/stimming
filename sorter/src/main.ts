// Parcel sorter: the huge automated hall.
// ?station opens the small station that you work by hand.
import { qs } from './setup.ts';

if (qs.has('station')) await import('./station.ts');
else await import('./hall/run.ts');
