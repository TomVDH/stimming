// The catalog kit's records: what a card and an article show for one object.
// Star Chart, Planetarium and Deep Field fill them with their own values.

export type Row = [key: string, value: string];

export interface CatalogFact {
  id: string;
  name: string;
  // What the object is, in plain words.
  type: string;
  // Its place: a class, an order from the Sun, a moon's number. Null leaves it out.
  place: string | null;
  // The formal name, where it differs from the common one.
  latin: string | null;
  // Every fact row, in reading order. The card keeps the rows it names.
  rows: Row[];
  // The article the facts are checked against.
  wiki: string | null;
  // The name's colour. Null takes the kit's ink option, then white.
  colour: string | null;
  // The object's size in compare units. Null shows no compare mark.
  compare: number | null;
}

// The body every object stands beside on the card: the Sun, Earth, the Milky Way.
export interface Compare {
  // A text character, such as ☉ or ⊕, or a drawn mark, such as Deep Field's spiral.
  glyph: string | (() => Element);
  name: string;
}

// The card's figure slot: a drawing and its caption.
export interface FigureMark {
  node: Element;
  label?: string;
}

export type CardStyle = 'intro' | 'stamp' | 'caption';

// The stops of the zoom: each has its own open sky for the card.
export type CatalogView = 'long' | 'wide' | 'full' | 'far';

// How the type line shows the place: (G2 V) or / 3rd from the Sun.
export type PlaceStyle = 'bracket' | 'slash';

// Another culture's name: the culture, the name, its own script, its meaning.
export type OtherName = [who: string, word: string, script?: string | null, means?: string | null];

export interface Photo {
  src: string;
  alt?: string;
  credit: string;
  // The paragraph an inline photo follows.
  after?: number;
  // The large copy, streamed in when the photo nears view.
  full?: string;
}

export interface EggText {
  name: string;
  how: string;
  what: string;
  background: string;
}

export interface ArticleEntry {
  // Paragraphs split by a blank line.
  text?: string;
  fun?: string[];
  names?: OtherName[];
  photo?: Photo;
  photos?: Photo[];
}

export interface ArticleText {
  ARTICLES: Record<string, ArticleEntry | undefined>;
  EGG_TEXT?: Record<string, EggText[] | undefined>;
}
