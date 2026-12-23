// The site's Access switch or the system asks for reduced motion.
import '../../shared/motion.js';

const query = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => query.matches;
