// The icon of each place, for the tray and the loading card. Each is one bold picture of 128 by 128.
import type { Place } from './place.ts';

const stops = (list: readonly [number, string][]) => list.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('');
/** A gradient from top to bottom, or across. */
const fade = (id: string, list: readonly [number, string][], across = false) => `<linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops(list)}</linearGradient>`;
/** The shared light: a soft glint at the top left, over the shape d. */
const lit = (id: string, d: string) => `<path d="${d}" fill="url(#${id}-lit)"/>`;
const icon = (id: string, defs: string, body: string) => `<svg class="place-icon" viewBox="0 0 128 128" aria-hidden="true"><defs>
<radialGradient id="${id}-lit" cx="0.3" cy="0.2" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${defs}</defs>${body}</svg>`;

// Classic: a train comes out from under the arched roof.
const HALL = 'M8 104V72A56 56 0 0 1 120 72V104H106V72A42 42 0 0 0 22 72V104Z', NOSE = 'M40 58Q40 46 52 45H76Q88 46 88 58V98Q88 104 82 104H46Q40 104 40 98Z';
const classic = (id: string) => icon(id,
  fade(`${id}-g`, [[0, '#7fb7d6'], [1, '#234257']]) + fade(`${id}-s`, [[0, '#aeb9c0'], [1, '#56626b']]) + fade(`${id}-t`, [[0, '#f4f5f3'], [1, '#b9bec0']]) + fade(`${id}-y`, [[0, '#ffd23c'], [1, '#e79a12']]) + fade(`${id}-w`, [[0, '#33424c'], [1, '#0c1216']]),
  `<path d="M22 104V72A42 42 0 0 1 106 72V104Z" fill="url(#${id}-g)"/>
<path d="M64 30V104M43 36V104M85 36V104" stroke="#173040" stroke-width="4" opacity="0.55"/>
<path d="${HALL}" fill="url(#${id}-s)"/>${lit(id, HALL)}
<rect x="4" y="104" width="120" height="14" rx="3" fill="#6d6a66"/><rect x="4" y="104" width="120" height="5" rx="2" fill="#a39f98"/>
<g class="place-go" style="--go: 0 4px"><path d="${NOSE}" fill="url(#${id}-t)"/><path d="M40 78H88V98Q88 104 82 104H46Q40 104 40 98Z" fill="url(#${id}-y)"/>
<path d="M46 60Q46 52 54 52H74Q82 52 82 60V74H46Z" fill="url(#${id}-w)"/><path d="M46 60Q46 52 54 52H62L52 74H46Z" fill="#fff" opacity="0.16"/>
<rect x="40" y="79" width="48" height="5" fill="#c9202c"/><circle cx="50" cy="92" r="4.5" fill="#fffbe6"/><circle cx="78" cy="92" r="4.5" fill="#fffbe6"/>${lit(id, NOSE)}</g>`);

// Vancouver: a blue and black train on the guideway, with the mountains behind.
const CAR = 'M10 52H92Q112 52 117 70Q118 78 110 78H10Z';
const vancouver = (id: string) => icon(id,
  fade(`${id}-m`, [[0, '#8fb0c9'], [1, '#31526b']]) + fade(`${id}-n`, [[0, '#6b8ea9'], [1, '#274459']]) + fade(`${id}-c`, [[0, '#d9d6cf'], [1, '#8d8a84']]) + fade(`${id}-t`, [[0, '#fbfbf9'], [1, '#c3c8cc']]) + fade(`${id}-b`, [[0, '#2f8fe0'], [1, '#0d4fa0']]) + fade(`${id}-e`, [[0, '#5f9a4c'], [1, '#2c5a2c']]),
  `<path d="M2 78L40 20L78 78Z" fill="url(#${id}-m)"/><path d="M40 20L54 41L46 38L40 46L33 39L27 40Z" fill="#fff"/>
<path d="M52 78L88 28L126 78Z" fill="url(#${id}-n)"/><path d="M88 28L102 47L94 44L88 51L81 45L75 46Z" fill="#eef5fa"/>
<path d="M4 118Q30 104 64 106Q100 108 124 118Z" fill="url(#${id}-e)"/>
<path d="M50 88H78L72 98V114H56V98Z" fill="#7f7c76"/><path d="M50 88H64V114H56V98Z" fill="#a8a59e"/>
<rect x="2" y="78" width="124" height="12" rx="2" fill="url(#${id}-c)"/><rect x="2" y="78" width="124" height="4" rx="2" fill="#f1eee8"/>
<g class="place-go" style="--go: 5px 0"><path d="${CAR}" fill="url(#${id}-t)"/><path d="M10 70H117Q118 78 110 78H10Z" fill="url(#${id}-b)"/>
<path d="M10 56H90Q104 56 109 68H10Z" fill="#141a20"/><path d="M36 56H42V68H36ZM66 56H72V68H66Z" fill="#dfe4e8"/><path d="M92 56Q104 57 109 68H97Z" fill="#3d5566"/>${lit(id, CAR)}</g>`);

// Brussels: a tram comes out from under the brick viaduct, with the glass tower over it.
const TOWER = 'M52 6L92 12V70H52Z', TRAM = 'M43 84Q43 76 51 76H77Q85 76 85 84V112Q85 117 80 117H48Q43 117 43 112Z';
const brussels = (id: string) => icon(id,
  fade(`${id}-g`, [[0, '#a9d3dd'], [0.5, '#4f8697'], [1, '#25495a']]) + fade(`${id}-k`, [[0, '#e3c184'], [1, '#a77a3e']]) + fade(`${id}-t`, [[0, '#eceef0'], [1, '#9aa1a8']]) + fade(`${id}-o`, [[0, '#d99f4a'], [1, '#94601c']]) + fade(`${id}-w`, [[0, '#39474f'], [1, '#0c1114']]),
  `<path d="M38 12L52 6V70H38Z" fill="#1d3a48"/><path d="${TOWER}" fill="url(#${id}-g)"/><path d="M52 20L92 25M52 34L92 38M52 48L92 51" stroke="#17323f" stroke-width="3.4" opacity="0.6"/>${lit(id, TOWER)}
<path d="M4 58H124V116H4Z" fill="url(#${id}-k)"/><path d="M28 116V94A36 28 0 0 1 100 94V116Z" fill="#8a6430"/><path d="M34 116V94A30 23 0 0 1 94 94V116Z" fill="#17130f"/>
<rect x="2" y="52" width="124" height="9" rx="2" fill="#8f8a82"/><rect x="2" y="52" width="124" height="4" rx="2" fill="#c9c4ba"/>
<g class="place-go" style="--go: 0 4px"><path d="${TRAM}" fill="url(#${id}-t)"/><path d="M43 100H85V112Q85 117 80 117H48Q43 117 43 112Z" fill="url(#${id}-o)"/>
<path d="M48 86Q48 81 53 81H75Q80 81 80 86V98H48Z" fill="url(#${id}-w)"/><path d="M48 86Q48 81 53 81H60L54 98H48Z" fill="#fff" opacity="0.16"/>
<circle cx="52" cy="108" r="4" fill="#fffbe6"/><circle cx="76" cy="108" r="4" fill="#fffbe6"/>${lit(id, TRAM)}</g>`);

// Mechelen: three white waves of roof over the trains.
const wave = (x: number, w: number, top: number, t: number) => `M${x} 78C${x + 2} ${top} ${x + w - 2} ${top} ${x + w} 78H${x + w - t}C${x + w - t - 2} ${top + t * 1.4} ${x + t + 2} ${top + t * 1.4} ${x + t} 78Z`;
const mechelen = (id: string) => {
  const waves = [wave(0, 44, 30, 7), wave(84, 44, 30, 7), wave(35, 58, 8, 8)];
  return icon(id,
    fade(`${id}-w`, [[0, '#ffffff'], [1, '#b7c3cc']]) + fade(`${id}-i`, [[0, '#d6a868'], [1, '#7d5730']]) + fade(`${id}-t`, [[0, '#f1f3f3'], [1, '#aab1b5']]) + fade(`${id}-y`, [[0, '#ffd23c'], [1, '#e79a12']]) + fade(`${id}-d`, [[0, '#33424c'], [1, '#0c1216']]) + fade(`${id}-p`, [[0, '#b9b4ab'], [1, '#6f6b65']]),
    `<path d="M7 78C9 40 35 40 37 78ZM91 78C93 40 119 40 121 78ZM43 78C45 20 83 20 85 78Z" fill="url(#${id}-i)"/>
<path d="M7 77H121V99H7Z" fill="#1a2329"/>
<path d="M4 80V100M39.5 80V100M88.5 80V100M124 80V100" stroke="#dfe6ea" stroke-width="5" stroke-linecap="round"/>
${waves.map(d => `<path d="${d}" fill="url(#${id}-w)"/>${lit(id, d)}`).join('')}
<rect x="2" y="98" width="124" height="18" rx="3" fill="url(#${id}-p)"/><rect x="2" y="98" width="124" height="5" rx="2" fill="#e2ddd3"/>
<g class="place-go" style="--go: 0 4px"><path d="M46 66Q46 56 55 56H73Q82 56 82 66V98Q82 102 78 102H50Q46 102 46 98Z" fill="url(#${id}-t)"/><path d="M46 84H82V98Q82 102 78 102H50Q46 102 46 98Z" fill="url(#${id}-y)"/>
<path d="M51 67Q51 61 57 61H71Q77 61 77 67V80H51Z" fill="url(#${id}-d)"/><circle cx="54" cy="93" r="3.8" fill="#fffbe6"/><circle cx="74" cy="93" r="3.8" fill="#fffbe6"/></g>`);
};

// Waterfront: the ferry crosses the harbour, with one long ridge behind it.
const FERRY = 'M16 74H112L106 92Q104 98 97 98H31Q24 98 22 92Z', DECK = 'M26 56Q26 50 32 50H96Q102 50 102 56V74H26Z';
const waterfront = (id: string) => icon(id,
  fade(`${id}-m`, [[0, '#a9c0d2'], [1, '#3c5f78']]) + fade(`${id}-s`, [[0, '#2f7f9d'], [1, '#0d3448']]) + fade(`${id}-t`, [[0, '#ffffff'], [1, '#c5ccd1']]) + fade(`${id}-b`, [[0, '#2b84d2'], [1, '#0c4488']]) + fade(`${id}-w`, [[0, '#33424c'], [1, '#0c1216']]),
  `<path d="M2 88V62L22 38L36 50L62 16L84 42L98 32L126 64V88Z" fill="url(#${id}-m)"/><path d="M62 16L84 42L74 38L66 46L58 38L48 42L45 38ZM22 38L31 46L22 47L13 49ZM98 32L108 43L99 42L91 45L88 39Z" fill="#fff"/>
<path d="M2 86H126V108Q126 118 116 118H12Q2 118 2 108Z" fill="url(#${id}-s)"/>
<g class="place-go" style="--go: 5px 0"><rect x="46" y="38" width="36" height="14" rx="4" fill="url(#${id}-t)"/><rect x="50" y="42" width="28" height="6" rx="2" fill="url(#${id}-w)"/>
<path d="${DECK}" fill="url(#${id}-t)"/><rect x="32" y="56" width="64" height="11" rx="3" fill="url(#${id}-w)"/><path d="M45 56H50V67H45ZM62 56H67V67H62ZM79 56H84V67H79Z" fill="#eef1f2"/>
<path d="${FERRY}" fill="url(#${id}-b)"/><path d="M16 74H112L110.500 79H17.500Z" fill="#f4c531"/>${lit(id, DECK)}${lit(id, FERRY)}</g>
<path d="M2 95Q12 90 22 95T43 95T64 95T85 95T106 95T126 95V108Q126 118 116 118H12Q2 118 2 108Z" fill="url(#${id}-s)"/><path d="M2 95Q12 90 22 95T43 95T64 95T85 95T106 95T126 95V99Q116 95 106 99T85 99T64 99T43 99T22 99T2 99Z" fill="#8fd0e2"/>`);

// The Drive: a trolleybus comes down the street, with a row of shops at each side.
const COACH = 'M38 46Q38 36 48 36H80Q90 36 90 46V102Q90 108 84 108H44Q38 108 38 102Z';
const drive = (id: string) => icon(id,
  fade(`${id}-r`, [[0, '#8a8f94'], [1, '#3c4045']]) + fade(`${id}-a`, [[0, '#c9704a'], [1, '#7c3a26']]) + fade(`${id}-g`, [[0, '#e6c57a'], [1, '#a9803a']]) + fade(`${id}-t`, [[0, '#fbfbf9'], [1, '#c3c8cc']]) + fade(`${id}-b`, [[0, '#2f8fe0'], [1, '#0d4fa0']]) + fade(`${id}-w`, [[0, '#33424c'], [1, '#0c1216']]),
  `<path d="M34 116L56 40H72L94 116Z" fill="url(#${id}-r)"/><path d="M4 18L50 38V94L4 116Z" fill="url(#${id}-a)"/><path d="M124 18L78 38V94L124 116Z" fill="url(#${id}-g)"/>
<path d="M4 64L50 66V74L4 78Z" fill="#f1eee8"/><path d="M124 64L78 66V74L124 78Z" fill="#2e6b5a"/><path d="M10 84L30 82V103L10 112Z" fill="#17232b"/><path d="M118 84L98 82V103L118 112Z" fill="#17232b"/>
<path d="M12 34L24 38V54L12 52ZM116 34L104 38V54L116 52Z" fill="#f7e3ae"/>
<g class="place-go" style="--go: 0 4px"><path d="M56 36L50 14M72 36L78 14" stroke="#cfd5d9" stroke-width="4" stroke-linecap="round"/><path d="${COACH}" fill="url(#${id}-t)"/><path d="M38 82H90V102Q90 108 84 108H44Q38 108 38 102Z" fill="url(#${id}-b)"/>
<path d="M43 52Q43 47 48 47H80Q85 47 85 52V80H43Z" fill="url(#${id}-w)"/><path d="M43 52Q43 47 48 47H58L48 80H43Z" fill="#fff" opacity="0.16"/><circle cx="47" cy="95" r="4.500" fill="#fffbe6"/><circle cx="81" cy="95" r="4.500" fill="#fffbe6"/>${lit(id, COACH)}</g>`);

// Antwerp: the station's dome with its fan window, between two towers.
const CUPOLA = 'M24 84Q26 38 56 27H72Q102 38 104 84Z', TURRET = 'M0 116V82Q0 70 10 67Q20 70 20 82V116Z';
const antwerp = (id: string) => icon(id,
  fade(`${id}-d`, [[0, '#a9694a'], [1, '#5b2f22']]) + fade(`${id}-s`, [[0, '#f3ead6'], [1, '#b3a286']]) + fade(`${id}-g`, [[0, '#ffe2a0'], [1, '#d9903c']]) + fade(`${id}-b`, [[0, '#8fa9ba'], [1, '#47606f']]),
  `<path d="M58 29L64 4L70 29Z" fill="#e9b84a"/><rect x="55" y="22" width="18" height="9" rx="3" fill="url(#${id}-s)"/>
<path d="${CUPOLA}" fill="url(#${id}-d)"/>${lit(id, CUPOLA)}<rect x="18" y="82" width="92" height="36" rx="3" fill="url(#${id}-s)"/>
<g class="place-go" style="--go: 0 3px"><path d="M34 88A30 30 0 0 1 94 88V104H34Z" fill="url(#${id}-s)"/><path d="M40 88A24 24 0 0 1 88 88V104H40Z" fill="url(#${id}-g)"/><path d="M64 64V104M64 88L47 71M64 88L81 71M40 88H88" stroke="#6b4a2c" stroke-width="4"/></g>
<g transform="translate(4 0)"><path d="${TURRET}" fill="url(#${id}-s)"/><path d="M0 80Q0 66 10 54Q20 66 20 80Z" fill="url(#${id}-b)"/></g><g transform="translate(104 0)"><path d="${TURRET}" fill="url(#${id}-s)"/><path d="M0 80Q0 66 10 54Q20 66 20 80Z" fill="url(#${id}-b)"/></g>
<rect x="2" y="112" width="124" height="8" rx="3" fill="#6d6a66"/>`);

// Rotterdam: the steel point of the hall over its glass front, with the folds of the glass roof behind it.
const POINT = 'M4 78L112 16L122 24L98 104L88 104L92 72L4 84Z', FOLDS = 'M4 62L14 50L24 62L34 50L44 62L54 50L64 62V80H4Z';
const rotterdam = (id: string) => icon(id,
  fade(`${id}-s`, [[0, '#f4f6f7'], [1, '#8f9aa1']]) + fade(`${id}-g`, [[0, '#9fd0e6'], [1, '#2d6b8c']]) + fade(`${id}-w`, [[0, '#c98a4e'], [1, '#7a4522']]) + fade(`${id}-h`, [[0, '#ffe3a6'], [1, '#e0983f']]) + fade(`${id}-r`, [[0, '#a5564a'], [1, '#6d2f28']]),
  `<path d="${FOLDS}" fill="url(#${id}-g)"/>${lit(id, FOLDS)}<rect x="2" y="102" width="124" height="16" rx="4" fill="url(#${id}-r)"/>
<path d="M12 80H90V104H12Z" fill="url(#${id}-h)"/><path d="M28 80V104M44 80V104M60 80V104M76 80V104" stroke="#6b4a2c" stroke-width="3.500"/>
<g class="place-go" style="--go: 3px -2px"><path d="M12 82L112 26L92 78Z" fill="url(#${id}-w)"/><path d="${POINT}" fill="url(#${id}-s)"/>${lit(id, POINT)}</g>`);

// Cologne: the two dark towers of the cathedral, and a white train out of the arched hall before them.
const SPIRES = 'M34 4L38 26L45 50V84H22V50L30 26ZM94 4L98 26L106 50V84H83V50L90 26Z', NAVE = 'M42 84V56L64 34L86 56V84Z', FRONT = 'M42 84Q42 72 52 71H76Q86 72 86 84V108Q86 113 81 113H47Q42 113 42 108Z';
const cologne = (id: string) => icon(id,
  fade(`${id}-s`, [[0, '#a9a49d'], [0.5, '#6d6a69'], [1, '#383839']]) + fade(`${id}-n`, [[0, '#8f9ba3'], [1, '#4a5157']]) + fade(`${id}-a`, [[0, '#9db7ae'], [1, '#4d6a62']]) + fade(`${id}-g`, [[0, '#bfe3ee'], [1, '#3f7186']]) + fade(`${id}-t`, [[0, '#ffffff'], [1, '#bcc3c7']]) + fade(`${id}-w`, [[0, '#33424c'], [1, '#0c1216']]),
  `<path d="${NAVE}" fill="url(#${id}-n)"/><circle cx="64" cy="56" r="7" fill="#ffd98a"/><path d="${SPIRES}" fill="url(#${id}-s)"/><path d="M22 50H45M83 50H106M26 38H41M87 38H102" stroke="#c9c4bb" stroke-width="3.4"/>${lit(id, SPIRES)}
<path d="M4 114V98A60 40 0 0 1 124 98V114Z" fill="url(#${id}-a)"/><path d="M12 114V99A52 33 0 0 1 116 99V114Z" fill="url(#${id}-g)"/><path d="M30 76V114M98 76V114" stroke="#2f5562" stroke-width="4" opacity="0.6"/>${lit(id, 'M4 114V98A60 40 0 0 1 124 98V114Z')}
<rect x="2" y="112" width="124" height="9" rx="3" fill="#6d6a66"/>
<g class="place-go" style="--go: 0 4px"><path d="${FRONT}" fill="url(#${id}-t)"/><path d="M48 84Q48 77 55 77H73Q80 77 80 84V93H48Z" fill="url(#${id}-w)"/><path d="M48 84Q48 77 55 77H61L54 93H48Z" fill="#fff" opacity="0.16"/><rect x="42" y="97" width="44" height="4.500" fill="#d5202c"/><circle cx="51" cy="106" r="3.800" fill="#fffbe6"/><circle cx="77" cy="106" r="3.800" fill="#fffbe6"/>${lit(id, FRONT)}</g>`);

// Montréal: the cross-shaped tower on the hill, and a white and green train that comes out on the viaduct.
const CROSS = 'M50 8H78V18H96V66H32V18H50Z', HILL = 'M4 96V84Q30 78 44 66H124V96Z', LIGHT = 'M12 78H84Q102 78 108 92Q109 100 102 100H12Z';
const montreal = (id: string) => icon(id,
  fade(`${id}-c`, [[0, '#dfe5e8'], [1, '#7f8d96']]) + fade(`${id}-e`, [[0, '#8a9a6a'], [1, '#4a5a3c']]) + fade(`${id}-k`, [[0, '#c9c4ba'], [1, '#7c776d']]) + fade(`${id}-t`, [[0, '#ffffff'], [1, '#c2c9cc']]) + fade(`${id}-g`, [[0, '#a5d63a'], [1, '#5f9a1c']]),
  `<path d="${CROSS}" fill="url(#${id}-c)"/><path d="M50 18V66M78 18V66M32 34H96M32 50H96" stroke="#4d5a63" stroke-width="4" opacity="0.6"/>${lit(id, CROSS)}
<path d="${HILL}" fill="url(#${id}-e)"/>${lit(id, HILL)}<path d="M2 100H126V110H112V122H96V110H72V122H56V110H32V122H16V110H2Z" fill="url(#${id}-k)"/>
<g class="place-go" style="--go: 5px 0"><path d="${LIGHT}" fill="url(#${id}-t)"/><path d="M12 82H82Q95 82 100 91H12Z" fill="#141a20"/><path d="M36 82H42V91H36ZM62 82H68V91H62Z" fill="#dfe4e8"/><path d="M12 95H108Q108 100 102 100H12Z" fill="url(#${id}-g)"/>${lit(id, LIGHT)}</g>`);

// Berri-UQAM: a street corner cut open, with three metro trains at three depths.
const SOIL = 'M6 30H122V120H6Z', BERRI_LINES = [['o', 40, 44], ['n', 14, 68], ['y', 40, 94]] as const;
const berri = (id: string) => icon(id,
  fade(`${id}-e`, [[0, '#8b8378'], [1, '#4d473f']]) + fade(`${id}-r`, [[0, '#c9c6be'], [1, '#8d8a83']]) + fade(`${id}-o`, [[0, '#f59a3c'], [1, '#c4641a']]) + fade(`${id}-n`, [[0, '#4fb868'], [1, '#1f7d3b']]) + fade(`${id}-y`, [[0, '#ffd94a'], [1, '#cf9f10']]),
  `<path d="M44 6H84V24H44Z" fill="url(#${id}-r)"/><path d="M50 11H56V18H50ZM61 11H67V18H61ZM72 11H78V18H72Z" fill="#4d5a63"/><path d="${SOIL}" fill="url(#${id}-e)"/>${lit(id, SOIL)}<rect x="2" y="22" width="124" height="10" rx="3" fill="url(#${id}-r)"/>
${BERRI_LINES.map(([c, x, y]) => `<rect x="6" y="${y - 4}" width="116" height="22" fill="#1d1f22"/><g class="place-go" style="--go: ${c === 'n' ? -5 : 5}px 0"><rect x="${x}" y="${y}" width="74" height="16" rx="5" fill="url(#${id}-${c})"/><path d="M${x + 6} ${y + 4}H${x + 68}V${y + 9}H${x + 6}Z" fill="#141a20"/><path d="M${x + 22} ${y + 4}H${x + 28}V${y + 14}H${x + 22}ZM${x + 46} ${y + 4}H${x + 52}V${y + 14}H${x + 46}Z" fill="#fff" opacity="0.55"/></g>`).join('')}`);

const DRAW: Record<Place, (id: string) => string> = { belgium: classic, vancouver, brussels, mechelen, waterfront, cologne, antwerp, drive, rotterdam, montreal, berri };
let made = 0;
/** The icon as SVG text. Each one has its own ids, so two of them on one page keep their colours. */
export const placeIcon = (place: Place) => DRAW[place](`pi${++made}`);
