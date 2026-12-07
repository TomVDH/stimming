// Parcel sorter: ?hall opens the huge automated hall.
import { qs } from './setup.ts';

if (qs.has('hall')) await import('./hall/run.ts');
else await import('./station.ts');
