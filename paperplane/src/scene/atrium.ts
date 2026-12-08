// The atrium: each part adds itself, then the shared boxes build.
import './env.ts';
import './floor.ts';
import './offices.ts';
import './lamps.ts';
import './hall.ts';
import './garden.ts';
import { flush } from './parts.ts';

flush();
