// Robot car park: the start. It loads the picked garage, and the garage loads the rest.
import './setup.ts';
import { picked } from './pick.ts';
import { fail, markReady } from './setup.ts';

try {
  if (picked() === 'shaft') await import('./shaft/index.ts'); else await import('./tower/index.ts');
} catch (err) {
  console.error(err);
  fail();
  markReady();
}
