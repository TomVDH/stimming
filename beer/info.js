// Beer pour: the info mode, after Star Chart's card and article (Tom, 2026-11-29).
// I shows the card; a second I opens the article; I or Escape closes it.
// Duvel's look: the red wordmark, cream type on a soft dark shade, each line wipes on.
// The text is our own; its facts are checked against the two Wikipedia articles it links.

const RM = matchMedia('(prefers-reduced-motion: reduce)');

// One beer's card and article. Lines: [English, Dutch] or a plain string.
const INFO = {
  duvel: {
    logo: './tex/duvel-logo.png',
    red: '#d2232a', cream: '#fbf8ef',
    type: ['Belgian strong golden ale', 'Sterk blond bier'],
    rows: [['Strength', '8.5% vol'], ['Colour', '5.7 EBC, blond'], ['Bitterness', '32 EBU'], ['Brewery', 'Duvel Moortgat, Breendonk'], ['Since', '1871']],
    sections: [
      { head: ['The beer', 'Het bier'], text: [
        'Duvel is a strong golden ale of 8.5 percent, as pale as straw, with a firm, clean bitterness. It is brewed from pilsner malt and a little dextrose, and hopped with Saaz and Styrian Goldings.',
        'It is finished in the bottle: at bottling the brewers add yeast and a dose of sugar, and the beer makes its own sparkle there. That is why a little yeast rests at the bottom of every bottle.',
        'After the First World War the brewery made a dark Scotch-style ale called Victory Ale. In the 1920s a taster called the beer “nen echten duvel”, a real devil, and the name stuck. Duvel is Brabantian dialect for devil; standard Dutch says duivel.',
        'The yeast still comes from the Scottish culture Albert Moortgat brought back from Britain after the war. The Dutch article names its source: McEwan’s.',
      ] },
      { head: ['The pour', 'Het inschenken'], text: [
        'Here the bottle comes in with its cap on. Hook the opener under it and lever it off: the cold beer sighs a little mist from the neck.',
        'The glass leans into the first of the pour, then rights itself as it fills. The stream pulses as air gulps back into the bottle.',
        'Duvel throws a tall, stiff head, and the last finger of beer stays in the bottle with its yeast.',
      ] },
      { head: ['The glass', 'Het glas'], text: [
        'Duvel is drunk from a tulip glass: a round bowl that narrows toward the rim, so the head stands tall and the aroma gathers.',
        'A D is engraved in the bottom of the bowl. It keeps the beer sparkling: a thin column of bubbles rises from it for as long as the beer holds its gas. Older glasses had a plain scratch.',
      ] },
      { head: ['The brewery', 'De brouwerij'], text: [
        'Jan-Leonard Moortgat founded the brewery in 1871 in Breendonk, in the province of Antwerp. The family company, Duvel Moortgat, is still based there.',
      ] },
    ],
    sources: [['Duvel Moortgat Brewery', 'https://en.wikipedia.org/wiki/Duvel_Moortgat_Brewery'], ['Duvel (bier)', 'https://nl.wikipedia.org/wiki/Duvel_(bier)']],
    mark: 'Duvel is a trademark of Duvel Moortgat. A fan’s tribute, with love from Belgium.',
  },
  'westmalle-tripel': {
    // Westmalle's logo, in full colour.
    logo: './tex/westmalle-logo.webp', pic: true, name: 'Westmalle',
    red: '#c8202f', cream: '#fbf3dc', head: '#e9c547',
    type: 'Trappist tripel',
    rows: [['Strength', '9.5% vol'], ['Colour', 'Golden blond'], ['Brewery', 'Westmalle Abbey, Malle'], ['Since', '1934'], ['Bottle', '33 cl and 75 cl']],
    sections: [
      { head: ['The beer', 'Het bier'], text: [
        'Westmalle Tripel is a strong golden ale of 9.5 percent. The monks first brewed it in 1934, and the recipe has stayed the same since 1956.',
        'It is brewed from light pilsner malts and pale candy sugar, and hopped with Styrian Goldings, Saaz and German varieties.',
        'It ferments a second time in the bottle, for about three weeks. The English article calls it the first golden strong pale ale to carry the name Tripel.',
      ] },
      { head: ['The pour', 'Het inschenken'], text: [
        'Here the bottle comes in with its cream cap on. Lever it off, and the beer pours into a wide chalice under a head of about three centimetres.',
        'Leave the last of the beer in the bottle: the yeast rests there.',
      ] },
      { head: ['The glass', 'Het glas'], text: [
        'Here it is a chalice: a wide, round bowl on a stem, with the abbey’s red crest printed on the bowl.',
      ] },
      { head: ['The abbey', 'De abdij'], text: [
        'The beer comes from the Trappist abbey of Our Lady of the Sacred Heart, at Westmalle in Malle, in the province of Antwerp. The community was founded on 6 June 1794.',
        'The monks brewed their first beer in 1836 and began to sell it in 1856.',
      ] },
    ],
    sources: [['Westmalle Brewery', 'https://en.wikipedia.org/wiki/Westmalle_Brewery'], ['Westmalle Tripel', 'https://nl.wikipedia.org/wiki/Westmalle_Tripel']],
    mark: 'Westmalle is a trademark of the Westmalle Abbey brewery. A fan’s tribute, with love from Belgium.',
  },
  'chimay-blue': {
    logo: './tex/chimay-crest.webp', pic: true, name: 'Chimay',
    red: '#1e3c8c', cream: '#f4f1ea', head: '#d9b866',
    type: ['Trappist dark strong ale', 'Donker trappistenbier'],
    rows: [['Strength', '9% vol'], ['Colour', 'Copper brown'], ['Serve at', '10 to 12 °C'], ['Brewery', 'Scourmont Abbey, Chimay'], ['Since', '1948']],
    sections: [
      { head: ['The beer', 'Het bier'], text: [
        'Chimay Blue is a dark Trappist ale of 9 percent: copper brown, with a light, creamy head and a slightly bitter finish. The English article calls it the classic Chimay, fruity and peppery.',
        'The monks first brewed it in 1948 as a Christmas beer. It sold so well that it has been brewed all year since 1954.',
        'It is brewed from water, malted barley, wheat starch, sugar, hop extract and yeast; a little malt extract gives the colour. It referments in the bottle for three weeks, and its taste goes on developing for some years.',
        'In the 75 cl bottle it is called Grande Réserve, for how well it keeps.',
      ] },
      { head: ['The pour', 'Het inschenken'], text: [
        'Here the bottle comes in with its blue cap on. Lever it off, and the beer pours into a wide chalice under a head of about two and a half centimetres.',
        'Leave the last of the beer in the bottle: the yeast rests there.',
      ] },
      { head: ['The glass', 'Het glas'], text: [
        'Here it is a chalice: a wide, round bowl on a stem, with the gold shield of Chimay printed on the bowl.',
      ] },
      { head: ['The abbey', 'De abdij'], text: [
        'The brewery was founded in 1862 inside the abbey of Notre-Dame de Scourmont, near Chimay in Hainaut. The first beer was a Bavarian-style dark lager; the monks soon chose a strong, top-fermented dark ale instead.',
        'After the Second World War Father Théodore rebuilt the brewery. He isolated the yeast strain that still ferments every Chimay beer.',
        'The water comes from a well inside the abbey walls. Chimay was the first brewery to put the words Trappist Ale on its labels.',
      ] },
    ],
    sources: [['Chimay Brewery', 'https://en.wikipedia.org/wiki/Chimay_Brewery'], ['Chimay (bier)', 'https://nl.wikipedia.org/wiki/Chimay_(bier)']],
    mark: 'Chimay is a trademark of Bières de Chimay. A fan’s tribute, with love from Belgium.',
  },
  kwak: {
    logo: './tex/kwak-band.webp', pic: true, name: 'Pauwel Kwak',
    red: '#b3191e', cream: '#f6ecd6', head: '#e0b45a',
    type: ['Belgian strong amber ale', 'Amber speciaalbier'],
    rows: [['Strength', '8.4% vol'], ['Colour', 'Amber'], ['Brewery', 'Bosteels, Buggenhout'], ['Brand', 'Registered 1980'], ['Glass', 'The coachman’s glass']],
    sections: [
      { head: ['The beer', 'Het bier'], text: [
        'Pauwel Kwak is a strong amber ale of 8.4 percent, top-fermented, with a light malty aroma and a fruity finish. It is filtered before it is bottled.',
        'The brand was registered in 1980 and came on the market soon after. It is said to be named after Pauwel Kwak, an innkeeper and brewer of long ago.',
      ] },
      { head: ['The pour', 'Het inschenken'], text: [
        'Here the bottle comes in with its gold cap on. Lever it off and pour straight down into the tall glass in its wooden stand, under a head of about two and a half centimetres.',
      ] },
      { head: ['The glass', 'Het glas'], text: [
        'The story goes that Pauwel Kwak kept the coaching inn De Hoorn in Dendermonde, and made a glass that coachmen could hang in a clamp on the coach. The round, heavy bulb kept it upright.',
        'In truth the beer and the glass came out together in the 1980s. Glasses like it are older: the yard glass of 17th or 18th century Britain, passed from hand to hand in drinking games. When air reaches the bulb, the beer rushes out all at once.',
        'The glass mattered so much to the brand that Bosteels took a small Walloon brewer to court over another glass in a wooden stand.',
      ] },
      { head: ['The brewery', 'De brouwerij'], text: [
        'Evarist Bosteels founded the brewery in Buggenhout, East Flanders, in 1791, and seven generations of the family ran it. AB InBev bought it in 2016; the brewing stayed in Buggenhout.',
        'It also brews Tripel Karmeliet and DeuS.',
      ] },
    ],
    sources: [['Bosteels Brewery', 'https://en.wikipedia.org/wiki/Bosteels_Brewery'], ['Pauwel Kwak', 'https://nl.wikipedia.org/wiki/Pauwel_Kwak'], ['Brouwerij Bosteels', 'https://nl.wikipedia.org/wiki/Brouwerij_Bosteels']],
    mark: 'Pauwel Kwak is a trademark of Brouwerij Bosteels (AB InBev). A fan’s tribute, with love from Belgium.',
  },
  'lindemans-kriek': {
    // The white wordmark, as a mask in cream.
    logo: './tex/kriek-wordmark.webp', name: 'Lindemans',
    red: '#f4ece0', cream: '#f7eee6', head: '#e8606a',
    type: ['Cherry lambic', 'Kriekenlambiek'],
    rows: [['Strength', '3.5% vol'], ['Colour', 'Cherry red'], ['Brewery', 'Lindemans, Vlezenbeek'], ['Since', '1822'], ['Bottle', '37.5 cl']],
    sections: [
      { head: ['The beer', 'Het bier'], text: [
        'Lindemans Kriek is a cherry lambic of 3.5 percent. Kriek is the Flemish word for the sour cherry.',
        'Lambic ferments spontaneously: wild yeasts and bacteria from the air of the region start it, with no yeast added by the brewer. Lindemans uses its lambic as the base for all its fruit beers.',
        'Sour cherries from Schaerbeek were the traditional fruit, but they have become rare. Lindemans adds cherry juice to a blend of lambics of different ages; the English article calls the result less sour and more fruity.',
      ] },
      { head: ['The pour', 'Het inschenken'], text: [
        'Here the bottle comes in under its red foil. Lever the cap off and pour into the tall tulip glass, under a pink head of about two centimetres.',
      ] },
      { head: ['The glass', 'Het glas'], text: [
        'Here it is a tall tulip on a stem, with the Lindemans name printed in white.',
      ] },
      { head: ['The brewery', 'De brouwerij'], text: [
        'The farm Hof ter Kwadewegen in Vlezenbeek, south-west of Brussels, was brewing by 1704. In 1822 Joos Frans Lindemans married Francisca Josina Vandermissen, the brewer’s daughter who owned the farm brewery. That is where Lindemans begins.',
        'In 1930 the family stopped farming to brew only gueuze and kriek. It is still a family brewery, the largest independent family lambic brewery in Belgium.',
      ] },
    ],
    sources: [['Lindemans Brewery', 'https://en.wikipedia.org/wiki/Lindemans_Brewery'], ['Brouwerij Lindemans', 'https://nl.wikipedia.org/wiki/Brouwerij_Lindemans'], ['Kriek (bier)', 'https://nl.wikipedia.org/wiki/Kriek_(bier)']],
    mark: 'Lindemans is a trademark of Brouwerij Lindemans. A fan’s tribute, with love from Belgium.',
  },
};

const CSS = `
.bi { position: absolute; z-index: 6; right: 4%; top: 9%; width: min(400px, 44%); color: var(--bi-cream); font: 400 14px/1.55 Gabarito, system-ui, sans-serif; pointer-events: none; }
.bi::before { content: ''; position: absolute; inset: -60px -40px -60px -70px; background: radial-gradient(closest-side, rgba(8, 5, 3, 0.82), rgba(8, 5, 3, 0.55) 60%, transparent); z-index: -1; }
.bi.art { top: 6%; bottom: 14%; pointer-events: auto; }
.bi .col { max-height: 100%; overflow: auto; padding-right: 8px; scrollbar-width: thin; }
.bi .logo { display: block; height: 52px; width: 172px; background: var(--bi-red); -webkit-mask: var(--bi-logo) left center / contain no-repeat; mask: var(--bi-logo) left center / contain no-repeat; }
.bi .logo.pic { height: 88px; width: 150px; background: var(--bi-logo) left center / contain no-repeat; -webkit-mask: none; mask: none; }
.bi .type { margin: 6px 0 12px; letter-spacing: 0.14em; text-transform: uppercase; font-size: 12px; }
.bi .nl { display: block; opacity: 0.6; letter-spacing: 0.08em; font-size: 11px; }
.bi .row { display: flex; gap: 12px; padding: 3px 0; border-top: 1px solid rgba(251, 248, 239, 0.12); }
.bi .row b { width: 84px; flex: none; font-weight: 600; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.62; padding-top: 2px; }
/* Small type in Duvel red is hard to read on near-black: headings take a lifted red. */
.bi h3 { margin: 20px 0 6px; font: 700 15px/1.2 Gabarito, system-ui, sans-serif; letter-spacing: 0.12em; text-transform: uppercase; color: var(--bi-head, #f04a4f); }
.bi h3 .nl { color: var(--bi-cream); }
.bi p { margin: 0 0 9px; }
.bi .src, .bi .mark { font-size: 11px; opacity: 0.7; margin-top: 14px; }
.bi .src a { color: inherit; }
.bi .hint { margin-top: 12px; font-size: 11px; letter-spacing: 0.08em; opacity: 0.8; }
.bi .key { display: inline-block; min-width: 16px; padding: 0 4px; margin-right: 6px; border-radius: 3px; background: var(--bi-cream); color: #1a0f0a; font-weight: 700; text-align: center; }
.bi .ln { opacity: 0; transform: translateY(6px); clip-path: inset(0 100% 0 0); transition: opacity 0.35s, transform 0.35s, clip-path 0.45s cubic-bezier(0.2, 0.7, 0.2, 1); }
.bi.on .ln { opacity: 1; transform: none; clip-path: inset(0 0 0 0); }
.bi.rm .ln { transition: none; }
@media (max-width: 640px) { .bi { right: 4%; left: 4%; width: auto; top: auto; bottom: 16%; } .bi.art { top: 8%; } }
`;

const h = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};
// A line in two languages: the English, then the Dutch under it.
const both = (el, pair) => {
  if (typeof pair === 'string') { el.textContent = pair; return el; }
  el.append(pair[0], h('span', 'nl', pair[1]));
  return el;
};

/**
 * @param {HTMLElement} stage
 * @returns {{ key: () => void, close: () => boolean, set: (id: string) => void }}
 */
export function makeInfo(stage) {
  if (!document.getElementById('beer-info-css')) {
    const st = h('style');
    st.id = 'beer-info-css';
    st.textContent = CSS;
    document.head.append(st);
  }
  let id = 'duvel', box = null, mode = 0, timer = 0;
  const close = () => {
    clearTimeout(timer);
    if (!box) return false;
    const b = box;
    box = null; mode = 0;
    b.classList.remove('on');
    setTimeout(() => b.remove(), RM.matches ? 0 : 300);
    return true;
  };
  const open = art => {
    const I = INFO[id];
    if (!I) return;
    if (box) box.remove();
    box = h('div', 'bi' + (art ? ' art' : '') + (RM.matches ? ' rm' : ''));
    box.style.setProperty('--bi-red', I.red);
    box.style.setProperty('--bi-cream', I.cream);
    box.style.setProperty('--bi-logo', `url("${I.logo}")`);
    if (I.head) box.style.setProperty('--bi-head', I.head);
    box.setAttribute('role', art ? 'dialog' : 'status');
    box.setAttribute('aria-label', 'About the beer');
    const col = h('div', 'col'), lines = [];
    const add = el => { el.classList.add('ln'); lines.push(el); col.append(el); return el; };
    const logo = add(h('span', I.pic ? 'logo pic' : 'logo'));
    logo.setAttribute('role', 'img');
    logo.setAttribute('aria-label', I.name || 'Duvel');
    add(both(h('div', 'type'), I.type));
    for (const [k, v] of I.rows) { const r = add(h('div', 'row')); r.append(h('b', null, k), h('span', null, v)); }
    if (art) {
      for (const s of I.sections) {
        add(both(h('h3'), s.head));
        for (const t of s.text) add(h('p', null, t));
      }
      const src = add(h('div', 'src', 'Sources: '));
      I.sources.forEach(([name, url], i) => {
        const a = h('a', null, name);
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
        src.append(i ? ', ' : '', a);
      });
      add(h('div', 'mark', I.mark));
    }
    const hint = add(h('div', 'hint'));
    hint.append(h('span', 'key', 'I'), art ? 'or Esc to close' : 'again for the article');
    box.append(col);
    stage.append(box);
    // Each line wipes on in turn, 70 ms apart.
    lines.forEach((el, i) => { el.style.transitionDelay = RM.matches ? '0s' : `${Math.min(i, 24) * 0.07}s`; });
    // A style flush lets the wipe start from hidden; a background tab runs no frames.
    void box.offsetWidth;
    box.classList.add('on');
    mode = art ? 2 : 1;
    // The card holds 9 s and fades; the article stays until closed.
    if (!art) timer = setTimeout(close, 9000);
  };
  return {
    // I: the card, then the article, then closed.
    key() { if (mode === 0) open(false); else if (mode === 1) open(true); else close(); },
    close,
    set(next) { id = next; if (box) close(); },
  };
}
