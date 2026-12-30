// Where the site's files stand, and whether motion is wanted.
export const at = (path) => new URL(`../../${path}`, import.meta.url).href;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
