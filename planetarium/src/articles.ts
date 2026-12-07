// The article for each body: our own words, checked against the Wikipedia article in facts.ts.
// text: paragraphs split by a blank line. fun: two short facts.
// The texts come in step 9; until then the article shows the facts and the source.
import type { ArticleText } from '../../shared/catalog/types.js';

export const TEXT: ArticleText = { ARTICLES: {
  kelt9b: {
    text: "KELT-9b is a giant planet about 670 light years away, in the constellation Cygnus. It is the hottest planet known. Its day side reaches about 4,600 K, hotter than the surface of any red dwarf, the most common kind of star in our galaxy. Its night side never sees its star, and still stands near 2,400 K.\n\nIt circles KELT-9, a blue-white star more than twice as wide as the Sun. The star's surface is near 10,000 K; the Sun's is under 6,000 K. The planet orbits only 5 million km out, a thirtieth of Earth's distance from the Sun, and goes round once every 1.48 days. Seen from the planet, the star covers about 39 degrees of sky, some 70 times the width of the Sun in ours.\n\nThe planet is close to twice as wide as Jupiter and nearly three times as heavy, yet only about half as dense as water. It keeps one face to its star, as the Moon does to Earth. On the day side the heat breaks molecules apart. The air there holds single atoms of iron, and iron and titanium atoms that have lost an electron.\n\nKELT-9b is losing its air. The top of its swollen atmosphere reaches almost to the point where the star's pull wins over the planet's, and gas streams away. A 2020 estimate puts the loss at 18 to 68 Earth masses every billion years.\n\nKELT, a set of small robotic telescopes, found it. They watch for stars that dim when a planet passes in front. KELT-North in Arizona caught KELT-9b, and Scott Gaudi and others published the find in 2017.",
    fun: ['Its star may be the first B-type star known to have a planet.', 'A year on KELT-9b lasts 35 and a half hours.'],
    names: [['Henry Draper', 'HD 195689 b', '', '']],
  },
} };
