// The Aqua bench panel as plain data: sections, subsections and items.
// lab/ocean/panel.js renders it; ocean.js finds each control by id.
// No DOM here, so node tests can read it.

// Item shapes, told apart by kindOf():
//   range:   { id, label, hint, min, max, step, value, only?, name?, button? }
//   select:  { id, label, hint, options: [[value, label]], value }
//   buttons: { buttons: [{ id?, label, hint, on?, data?, only?, hidden? }] }
//   note:    { note, id?, hint? }
// `only` shows the control in one mode: 'open' or 'slice'.
// `name` marks a wave label that ocean.js renames to its tile.
// `button` takes the number box's place, for the weather mix.
// `when` shows a range, select or button only while a parent allows it.
// A section names its tab; a section or subsection can carry `only`.
export function kindOf(item) {
  if ('buttons' in item) return 'buttons';
  if ('options' in item) return 'select';
  if ('note' in item) return 'note';
  return 'range';
}

export const TITLE = 'Aqua bench';

// The tabs, in bar order: id and label.
export const TABS = [['view', 'View'], ['sky', 'Sky and weather'], ['water', 'Water'], ['actors', 'Actors'], ['sound', 'Sound']];

// A `when` rule holds one test, or `any` or `all` of a list of tests.
// A test names a control by id and checks one thing on it:
//   on: true or false, for a button's 'on' class.
//   text: the button label, for a button that cycles labels.
//   is or not: a list of select values.
const on = (id) => ({ id, on: true });
const off = (id) => ({ id, on: false });
const FALLING = { any: [{ id: 'precip', not: ['none'] }, on('rainOn')] };
// Live GPU waves morph a blend, so patches apply to baked waves only.
const PATCHES = { all: [off('wavesGpu'), on('blendStyle')] };

export const SECTIONS = [
  {
    title: 'Scene',
    tab: 'view',
    items: [
      { buttons: [
        { label: 'Open sea', hint: 'The open sea to the horizon. Reloads the page.', data: { mode: 'open' } },
        { label: 'Slice', hint: 'A square of sea with cut glass walls and a seabed. Reloads the page.', data: { mode: 'slice' } },
      ] },
      { buttons: [
        { label: 'Diorama', hint: 'High view over the whole sea, as in the toy.', data: { cam: 'far' }, only: 'open' },
        { label: 'Corner', hint: 'The slice from above one corner.', data: { cam: 'corner' }, only: 'slice' },
        { label: 'Side wall', hint: 'Close on the west wall, at the waterline.', data: { cam: 'wall' }, only: 'slice' },
        { label: 'Fish', hint: 'Follows a school of fish from outside the wall.', data: { cam: 'fish' }, only: 'slice' },
        { label: 'Mid', hint: 'A middle view over the waves.', data: { cam: 'mid' } },
        { label: 'Close', hint: 'Low and close over the water.', data: { cam: 'near' } },
        { label: 'Low', hint: 'Near the water, looking out to the horizon.', data: { cam: 'low' }, only: 'open' },
        { label: 'Sunward', hint: 'Looks toward the sun, where glint and haze show most.', data: { cam: 'sun' }, only: 'open' },
        { label: 'Boat', hint: 'Trails MV Tallybot from her quarter.', data: { cam: 'boat' } },
        { id: 'isoCam', label: 'Iso off', hint: 'Isometric view: orthographic, 35 degrees down, turned 45 degrees. Orbit and zoom still work.' },
      ] },
      { id: 'timeScale', label: 'Time scale', hint: 'Slows or speeds every motion at once, to study slow effects. 1 is real time.', min: 0.05, max: 3, step: 0.01, value: 1 },
      { buttons: [{ id: 'slowMo', label: 'Slow-mo off', hint: 'A quarter of the time scale while on.' }] },
      { id: 'tier', label: 'Quality', hint: 'The toy\'s tiers: march steps, light shafts and render scale.', value: 'medium',
        options: [['low', 'LO'], ['medium', 'MD'], ['high', 'HI'], ['max', 'MX'], ['xp', 'XP']] },
      { buttons: [{ id: 'play', label: 'Pause', hint: 'Stops or starts the sea and everything on it.', on: true }] },
      { id: 'speed', label: 'Speed', hint: 'How fast time runs: 1 is real time, 0 stops it.', min: 0, max: 3, step: 0.01, value: 1 },
    ],
  },
  {
    title: 'Image',
    tab: 'view',
    items: [
      { id: 'gExpo', label: 'Exposure', hint: 'Overall brightness, on top of the weather and time of day.', min: 0.3, max: 2, step: 0.01, value: 1.06 },
      { id: 'gContrast', label: 'Contrast', hint: 'Above 1 deepens shadows and lifts highlights.', min: 0.6, max: 1.6, step: 0.01, value: 1.05 },
      { id: 'gSat', label: 'Saturation', hint: 'Colour strength: 0 is grey, 2 is vivid.', min: 0, max: 2, step: 0.01, value: 1.12 },
      { buttons: [{ id: 'dofOn', label: 'Tilt-shift off', hint: 'The toy miniature look: a sharp strip through the orbit target, soft above and below.' }] },
      { id: 'dofKind', label: 'Blur kind', hint: 'Lens: a smooth disc. Soft: a wide photo-edit haze. Bokeh: lamps open into discs. Depth: a real lens, blur by distance.', value: 'lens', when: on('dofOn'),
        options: [['lens', 'Lens'], ['soft', 'Soft'], ['bokeh', 'Bokeh'], ['depth', 'Depth']] },
      { id: 'dofBand', label: 'Focus band', hint: 'How tall the sharp strip through the target is, as a share of the screen. Smaller looks more like a model.', min: 0.05, max: 1, step: 0.01, value: 0.3, when: on('dofOn') },
      { id: 'dofBokeh', label: 'Blur', hint: 'How soft the parts above and below the strip get.', min: 0, max: 10, step: 0.1, value: 3, when: on('dofOn') },
      { buttons: [{ id: 'fxaaOn', label: 'FXAA off', hint: 'Smooths jagged edges with a post pass. The first switch-on compiles once.' }] },
    ],
  },
  {
    title: 'Now',
    tab: 'sky',
    items: [{ note: '', id: 'wxDash', hint: 'The weather now. Arrow: where the wind blows, its length the live speed with gusts; dashed ring: the set speed; grey wedge: where the camera looks. Bars: what falls, fog, lightning. Then the sea and the rotation.' }],
  },
  {
    title: 'Rotation',
    tab: 'sky',
    items: [{ note: '', id: 'rotUI', hint: 'Weather moods in turn, about 20 minutes round. Each mood sets the sea, what falls, wind, gusts, fog and lightning.' }],
  },
  {
    title: 'Sea state',
    tab: 'sky',
    items: [
      { id: 'stages', label: 'Stages', hint: 'On: a pick plays one or two passing weathers on the way, such as Freshening before a storm. Off: straight there.', value: 'on',
        options: [['on', 'On'], ['off', 'Off']] },
      { id: 'weather', label: 'Sea state', hint: 'Pick a sea state; the sea blends to it live.', value: 'calm',
        options: [['calm', 'Calm'], ['regular', 'Regular (pick)'], ['choppy', 'Choppy'], ['stormy', 'Stormy'], ['soup', 'Soup (extreme)'], ['sh4', 'SH4 (first bake)'], ['peril', 'Peril']] },
      { buttons: [{ id: 'wavesGpu', label: 'Waves: baked', hint: 'Baked: wave loops from the bake files; blends crossfade or patch two seas. Live GPU: the GPU builds the waves every frame; a blend morphs one sea into the next. No download.' }] },
      { id: 'blendS', label: 'Blend time s', hint: 'How many seconds a Sea state pick takes to blend in.', min: 3, max: 60, step: 1, value: 15 },
      { buttons: [{ id: 'blendStyle', label: 'Blend: patches', hint: 'Patches: the new sea spreads in patch by patch, like a weather front. Crossfade: both seas fade over each other everywhere.', on: true, when: off('wavesGpu') }] },
      { id: 'blendPatch', label: 'Patch size m', hint: 'How big the patches are that switch over one at a time.', min: 40, max: 900, step: 10, value: 260, when: PATCHES },
      { id: 'blendEdge', label: 'Patch edge', hint: 'How soft the edge between the old and new sea is.', min: 0.02, max: 0.5, step: 0.01, value: 0.12, when: PATCHES },
      { note: '-', id: 'wxStatus', hint: 'The sea showing now, and how far a blend has gone.' },
    ],
    subs: [
      {
        title: 'Compare',
        items: [
          { id: 'toWx', label: 'Compare with', hint: 'Loads a second sea for a manual A and B blend.', value: '',
            options: [['', '(no transition)'], ['calm', 'Calm'], ['regular', 'Regular'], ['choppy', 'Choppy'], ['stormy', 'Stormy'], ['soup', 'Soup (extreme)'], ['peril', 'Peril']] },
          { id: 'mixwx', label: 'Weather mix', hint: 'Drag from the first sea (0) to the compare sea (1).', min: 0, max: 1, step: 0.005, value: 0,
            button: { id: 'playmix', label: 'Play', hint: 'Sweeps the mix to the far end over 40 seconds.' }, when: { id: 'toWx', not: [''] } },
        ],
      },
    ],
  },
  {
    title: 'Wind',
    tab: 'sky',
    items: [
      { id: 'windPreset', label: 'Preset', hint: 'Sets strength and gusts; the wind eases to it along the curve below.', value: '',
        options: [['', '(custom)'], ['still', 'Still'], ['air', 'Light air'], ['breeze', 'Breeze'], ['fresh', 'Fresh'], ['strong', 'Strong'], ['gale', 'Gale'], ['storm', 'Storm']] },
      { id: 'windDir', label: 'Direction °', hint: 'Where the wind blows toward: 0 is east, 90 south.', min: 0, max: 360, step: 1, value: 30 },
      { id: 'windSpeed', label: 'Strength m/s', hint: 'Wind speed; rain slants and snow drifts with it.', min: 0, max: 35, step: 0.1, value: 7 },
      { id: 'gust', label: 'Gusts', hint: 'How much the wind rises and falls.', min: 0, max: 1, step: 0.01, value: 0.2 },
    ],
    subs: [
      {
        title: 'Ease',
        items: [
          { id: 'windBlend', label: 'Ease time s', hint: 'How long a wind change takes.', min: 0.5, max: 60, step: 0.5, value: 8 },
          { id: 'bzX1', label: 'Handle 1 x', hint: 'Bezier handle 1, time axis; like CSS cubic-bezier.', min: 0, max: 1, step: 0.01, value: 0.42 },
          { id: 'bzY1', label: 'Handle 1 y', hint: 'Bezier handle 1, value axis; above 1 overshoots.', min: -0.5, max: 1.5, step: 0.01, value: 0 },
          { id: 'bzX2', label: 'Handle 2 x', hint: 'Bezier handle 2, time axis.', min: 0, max: 1, step: 0.01, value: 0.58 },
          { id: 'bzY2', label: 'Handle 2 y', hint: 'Bezier handle 2, value axis; below 0 pulls back first.', min: -0.5, max: 1.5, step: 0.01, value: 1 },
          { note: '-', id: 'windNow', hint: 'The wind now: direction and strength, gusts included.' },
        ],
      },
    ],
  },
  {
    title: 'Rain and snow',
    tab: 'sky',
    items: [
      { id: 'precip', label: 'Falling', hint: 'What falls on this sea state: nothing, rain, storm rain or snow.', value: 'none',
            options: [['none', 'Nothing'], ['rain', 'Rain'], ['storm', 'Storm rain'], ['snow', 'Snow']] },
      { id: 'precipAmt', label: 'Amount', hint: 'How hard it rains or snows.', min: 0, max: 1, step: 0.01, value: 0.7, when: FALLING },
      { id: 'lightning', label: 'Lightning', hint: 'How often lightning strikes; 0 never. Thunder follows after your first click.', min: 0, max: 3, step: 0.01, value: 0 },
      { buttons: [{ id: 'strikeNow', label: 'Strike', hint: 'A lightning strike now.' }] },
      { buttons: [{ id: 'rainOn', label: 'Rain off', hint: 'Rain follows the sea state: light, heavy or torrential.' }] },
    ],
    subs: [
      {
        title: 'Drop look',
        items: [
          { id: 'rainSpeed', label: 'Rain speed', hint: 'How fast the drops fall.', min: 0.2, max: 10, step: 0.01, value: 1, when: FALLING },
          { id: 'rainScatter', label: 'Rain scatter', hint: 'How much drops differ in speed and lean; 0 falls in lockstep.', min: 0, max: 5, step: 0.01, value: 1, when: FALLING },
          { id: 'rainWidth', label: 'Drop width', hint: 'How fat each streak is.', min: 0.2, max: 4, step: 0.01, value: 0.6, when: FALLING },
          { id: 'rainLen', label: 'Drop length', hint: 'How long each streak is.', min: 0.2, max: 6, step: 0.01, value: 0.8, when: FALLING },
          { id: 'rainAlpha', label: 'Rain opacity', hint: 'How solid the drops are.', min: 0, max: 3, step: 0.01, value: 0.8, when: FALLING },
          { id: 'rainAmb', label: 'Rain ambient', hint: 'How much sky light an unlit drop takes; lamps and the beam light drops on top.', min: 0, max: 1.5, step: 0.01, value: 0.35, when: FALLING },
        ],
      },
    ],
  },
  {
    title: 'Fog',
    tab: 'sky',
    items: [
      { id: 'fog', label: 'Fog', hint: 'Sea fog: hides the far sea and shows the searchlight beam.', min: 0, max: 1, step: 0.01, value: 0 },
      { id: 'fogTop', label: 'Fog height m', hint: 'How high the boxed fog reaches above the water.', min: 20, max: 400, step: 1, value: 160 },
      { id: 'fogSteps', label: 'Fog steps', hint: 'Raymarch steps through the fog box; fewer is cheaper and grainier.', min: 2, max: 32, step: 1, value: 7 },
      { id: 'distFade', label: 'Distance fade', hint: 'The far sea melts into the backdrop, so the edge never cuts hard.', min: 0, max: 3, step: 0.01, value: 0.8, only: 'open' },
      { id: 'fogEdge', label: 'Edge fade m', hint: 'Slice: how wide the soft edge is. Fog, rain and the sea surface all fade out over it.', min: 0, max: 300, step: 1, value: 0 },
    ],
  },
  {
    title: 'Sky and sun',
    tab: 'sky',
    items: [
      { id: 'hour', label: 'Clock h', hint: '0 is midnight, 12 is noon; the moon lights the night.', min: 0, max: 24, step: 0.05, value: 18.5 },
      { id: 'clockRate', label: 'Clock speed', hint: '0 stops the clock. 1 runs a game minute each second, a day in 24 minutes; 5 runs a day in under 5.', min: 0, max: 5, step: 0.1, value: 0 },
      { id: 'sunBear', label: 'Sun bearing °', hint: 'Turns the sun\'s path round the sky, so light falls from any side.', min: 0, max: 360, step: 1, value: 0 },
      { id: 'photoSky', label: 'Photo sky', hint: 'Blends a painted sky photo over the physical sky, per sea state.', min: 0, max: 1, step: 0.01, value: 0.92 },
      { buttons: [{ id: 'skybox', label: 'Sky off', hint: 'Shows the sky or a plain backdrop; the water reflects the sky either way.' }] },
      { buttons: [{ id: 'moonFollow', label: 'Moon follows view', hint: 'Off: the moon sits opposite the sun, moved by the clock and Sun bearing, and lights the night from there. On: it eases round in front of the view, so its glade always shows; the light follows it.' }] },
    ],
    subs: [
      {
        title: 'Sun disc and flare',
        items: [
          { id: 'sunSize', label: 'Sun size °', hint: 'How big the round sun disc is, in degrees across the sky.', min: 0.2, max: 3, step: 0.05, value: 0.8 },
          { buttons: [{ id: 'sunFlareOn', label: 'Sun flare on', hint: 'A lens flare when the camera looks toward the sun: on or off.', on: true }] },
          { id: 'flSunOrb', label: 'Orb', hint: 'The wide soft glow round the sun on screen.', min: 0, max: 2, step: 0.01, value: 0.5, when: on('sunFlareOn') },
          { id: 'flSunStreak', label: 'Streak', hint: 'The thin horizontal flare line through the sun.', min: 0, max: 1, step: 0.01, value: 0.4, when: on('sunFlareOn') },
          { id: 'flSunGhost', label: 'Ghosts', hint: 'The soft ghosts the sun throws across the frame.', min: 0, max: 1, step: 0.01, value: 0.3, when: on('sunFlareOn') },
          { note: 'Streak length and thinness are shared with the lamps: Actors, Glow and flares.' },
        ],
      },
    ],
  },
  {
    title: 'Waves',
    tab: 'water',
    items: [
      { id: 'amp0', name: 0, label: 'Long', hint: 'Height of the long swell tile; Swell in the game.', min: 0, max: 6, step: 0.01, value: 1.3 },
      { id: 'amp1', name: 1, label: 'Mid', hint: 'Height of the middle wave tile.', min: 0, max: 6, step: 0.01, value: 0.7 },
      { id: 'amp2', name: 2, label: 'Short', hint: 'Height of the short chop tile.', min: 0, max: 6, step: 0.01, value: 1 },
      { id: 'elev', label: 'Elevation', hint: 'Scales every wave height together.', min: 0.25, max: 6, step: 0.01, value: 1.6 },
      { id: 'sharp', label: 'Crest sharpness', hint: 'Above 0 pinches the crests into peaks; below 0 rounds them and pinches the troughs.', min: -2, max: 4, step: 0.01, value: 0.4 },
      { id: 'waveShade', label: 'Wave self-shadow', hint: 'Slopes turned away from the sun darken; the boat shadow stops at the crests.', min: 0, max: 1, step: 0.01, value: 0.5 },
      { id: 'lambda', label: 'Choppiness', hint: 'Sideways push that leans and narrows the crests.', min: 0, max: 2.5, step: 0.01, value: 1.3 },
      { id: 'lean', label: 'Crest lean', hint: 'Leans crests downwind: steep fronts, long backs that taper into the sea. 0 is symmetric.', min: 0, max: 1.5, step: 0.01, value: 0 },
      { id: 'patScale', label: 'Pattern scale', hint: 'Stretches or shrinks the whole baked wave pattern: above 1 longer, gentler waves; below 1 tighter, choppier ones. Heights stay.', min: 0.25, max: 4, step: 0.01, value: 1 },
      { id: 'soft', label: 'Crest soften', hint: 'Rounds off crests above this height; 0 is off.', min: 0, max: 8, step: 0.05, value: 6 },
      { id: 'sets', label: 'Sets', hint: 'Groups waves into sets of big and small; Swell scatter in the game.', min: 0, max: 1, step: 0.01, value: 0.5 },
      { id: 'micro', label: 'Ripples', hint: 'Fine ripples on the surface; below 0 it smooths.', min: -1, max: 2, step: 0.01, value: 1 },
      { id: 'relief', label: 'Relief', hint: 'How strongly the surface normals show the wave shapes.', min: 0, max: 2, step: 0.01, value: 0.73 },
    ],
  },
  {
    title: 'Foam and spray',
    tab: 'water',
    items: [
      { id: 'foam', label: 'Whitecaps', hint: 'How much foam breaks on the crests; Foam in the game.', min: 0, max: 2.5, step: 0.01, value: 2.02 },
      { id: 'crestFoam', label: 'Crest foam', hint: 'Foam banks on the high, steep ridges; they fade as the crest moves on.', min: 0, max: 2, step: 0.01, value: 1.46 },
      { id: 'breakup', label: 'Foam breakup', hint: 'Tears solid foam into lacy streaks.', min: 0, max: 1, step: 0.01, value: 0.29 },
      { id: 'wakeBreak', label: 'Wake breakup', hint: 'Boat and sub wakes: 0 is solid foam, 1 breaks it into washed streaks of lace.', min: 0, max: 1, step: 0.01, value: 0.29 },
      { id: 'capH', label: 'Whitecap height', hint: 'How high on a wave the whitecaps start.', min: -0.5, max: 1.2, step: 0.01, value: -0.21 },
      { id: 'hollow', label: 'Hollow foam', hint: 'Clears foam from the wave troughs.', min: 0, max: 2, step: 0.01, value: 1.51 },
      { id: 'spray', label: 'Spray', hint: 'Water spray from impacts; Spray in the game.', min: 0, max: 2.5, step: 0.01, value: 1.84 },
    ],
  },
  {
    title: 'Water',
    tab: 'water',
    items: [
      { id: 'palette', label: 'Sea', hint: 'The sea palette: water, deep, scatter and seabed colours. From the weather keeps each weather\'s own.', value: 'atlantic',
        options: [['weather', 'From the weather'], ['channel', 'Channel'], ['northsea', 'North Sea'], ['atlantic', 'Atlantic'], ['mediterranean', 'Mediterranean'], ['arctic', 'Arctic'], ['tropical', 'Tropical']] },
      { note: 'Volume and fog act the same through the surface and through the glass. Surface rows act from above only; Glass rows act on the cut walls only.' },
    ],
    subs: [
      {
        title: 'Volume and fog (surface and glass)',
        items: [
          { id: 'clarity', label: 'Clarity', hint: 'How far you see through the water. It divides every absorption and the fog: 2 sees twice as far.', min: 0.1, max: 8, step: 0.01, value: 1.78 },
          { id: 'tint', label: 'Colour filter', hint: 'How much the water drains colour with distance: 0 fades evenly to grey, high takes red first, then green, as real water does.', min: 0, max: 5, step: 0.01, value: 2.74 },
          { id: 'fogK', label: 'Underwater fog', hint: 'The haze in the water: how much light scatters back toward the eye and how fast far things veil over. Same through surface and glass.', min: 0, max: 4, step: 0.01, value: 1 },
          { id: 'glassGlow', label: 'Glow in the water', hint: 'How bright the scattered light in the water is: the ambient glow of the volume, through glass and surface. Stronger at night.', min: 0, max: 5, step: 0.01, value: 1.76 },
          { id: 'disp', label: 'Dispersion', hint: 'Colour fringes on things seen through the water, growing with distance.', min: 0, max: 3, step: 0.01, value: 0.6 },
        ],
      },
      {
        title: 'Surface (from above)',
        items: [
          { id: 'seeThru', label: 'See-through', hint: 'How much of the water below shows through the surface. Above 1 the reflection thins too.', min: 0, max: 1.5, step: 0.01, value: 0.13, only: 'slice' },
          { id: 'refract', label: 'Refraction', hint: 'How strongly the waves bend the view into the water.', min: 0, max: 2.5, step: 0.01, value: 1, only: 'slice' },
          { id: 'skyRefl', label: 'Sky reflection', hint: 'How strongly the surface mirrors the sky or skybox.', min: 0, max: 2, step: 0.01, value: 1.16 },
          { id: 'glint', label: 'Sun glint', hint: 'The sun\'s sparkle on the waves.', min: 0, max: 8, step: 0.01, value: 3.35 },
          { id: 'glow', label: 'Backlit glow', hint: 'Light through the crests with the sun behind them, in the scatter colour.', min: 0, max: 3, step: 0.01, value: 0.5 },
          { id: 'sss', label: 'Subsurface', hint: 'Soft light under the surface of the thinner waves.', min: 0, max: 3, step: 0.01, value: 0.57 },
        ],
      },
      {
        title: 'Glass walls only',
        items: [
          { id: 'uwTint', label: 'Glass tint', hint: 'Lays the palette water colour over the view through the glass, on top of the colour filter. Walls only.', min: 0, max: 2, step: 0.01, value: 0.02, only: 'slice' },
          { id: 'volfade', label: 'Wall flatten', hint: 'Fades the walls toward one flat water colour, like a thick tank. 0 is the true view through the water. Walls only.', min: 0, max: 1, step: 0.01, value: 0.45 },
          { id: 'waterline', label: 'Waterline', hint: 'The soft rim where the cut walls meet the surface.', min: 0, max: 1, step: 0.01, value: 0.35, only: 'slice' },
        ],
      },
    ],
  },
  {
    title: 'Caustics',
    tab: 'water',
    items: [
      { id: 'cMaster', label: 'Caustics master', hint: 'Scales every caustic effect at once: the seabed web, the light shafts, the shafts from above and the light on hulls.', min: 0, max: 3, step: 0.01, value: 1 },
      { id: 'cdepth', label: 'Reach depth', hint: 'How deep the web and the shafts reach before they fade.', min: 0.2, max: 3, step: 0.01, value: 1.33 },
      { id: 'cHull', label: 'On hulls and fish', hint: 'The same moving light plays over the sub, the boat\'s hull and the fish.', min: 0, max: 3, step: 0.01, value: 0.6 },
    ],
    subs: [
      {
        title: 'Seabed web',
        items: [
          { id: 'caustics', label: 'Web strength', hint: 'The bright light web on the seabed.', min: 0, max: 5, step: 0.01, value: 1.03 },
          { id: 'cscale', label: 'Cell size', hint: 'Size of the light cells, on the bed, the shafts and the hulls.', min: 0.25, max: 4, step: 0.01, value: 3.56 },
          { id: 'csharp', label: 'Sharpness', hint: 'Thin crisp lines or a soft glow.', min: 0.2, max: 3, step: 0.01, value: 2.42 },
          { id: 'cspeed', label: 'Shimmer speed', hint: 'How fast the light web moves.', min: 0, max: 3, step: 0.01, value: 0.41 },
        ],
      },
      {
        title: 'Light shafts',
        items: [
          { id: 'cpatch', label: 'Shaft strength', hint: 'Sun shafts in the water, through the glass.', min: 0, max: 3, step: 0.01, value: 0.53 },
          { id: 'shaftTop', label: 'Shafts from above', hint: 'How much the shafts glow up through the surface, seen from above.', min: 0, max: 3, step: 0.01, value: 0.13 },
          { id: 'pscale', label: 'Bundle size', hint: 'Size of the shaft bundles.', min: 0.25, max: 4, step: 0.01, value: 2.71 },
          { buttons: [{ id: 'pDrift', label: 'Patch drift off', hint: 'The shaft bundles drift across the slice with the wind and tile as they go.' }] },
          { id: 'pcover', label: 'Coverage', hint: 'How much of the water has shafts.', min: 0, max: 1, step: 0.01, value: 0.41 },
          { id: 'psoft', label: 'Softness', hint: 'Hard clumps or gentle fades.', min: 0.02, max: 1.5, step: 0.01, value: 0.45 },
        ],
      },
    ],
  },
  {
    title: 'Edge',
    tab: 'water',
    only: 'slice',
    items: [
      { buttons: [{ id: 'islandOn', label: 'Edge: off', hint: 'Slice edge. Off: the classic boxed slice. Lip: the surface and the water dissolve on one dither, from Edge fade m inside the glass to Lip m outside it. Haze: the surface melts into the backdrop over Edge fade (best with the sky off). Dither: it thins out pixel by pixel. Haze and dither drop the walls.', only: 'slice' }] },
      { id: 'lipW', label: 'Lip m', hint: 'Edge: lip. How far past the glass the sea, surface and water, runs before it has dithered away. Edge fade m (Fog) sets how far inside the glass the dissolve begins.', min: 0, max: 160, step: 0.5, value: 12, only: 'slice', when: { id: 'islandOn', text: 'Edge: lip' } },
    ],
  },
  {
    title: 'Impacts',
    tab: 'water',
    items: [
      { note: 'Click the water to drop a projectile.' },
      { id: 'impact', label: 'Impact size m', hint: 'Radius of the blast and its ripple ring, in metres.', min: 4, max: 60, step: 1, value: 60 },
      { id: 'ripSpeed', label: 'Ripple speed m/s', hint: 'How fast impact rings and wakes spread across the water.', min: 4, max: 60, step: 1, value: 18 },
      { id: 'ripLife', label: 'Ripple life', hint: 'How long rings keep going before the water calms. 1 is the default.', min: 0.2, max: 3, step: 0.05, value: 1 },
      { id: 'wakePush', label: 'Hull cleave', hint: 'How hard a hull pushes the water aside: bow wave and wake height. 1 is the default.', min: 0, max: 4, step: 0.05, value: 1 },
      { id: 'wakeFoam', label: 'Wake foam', hint: 'How much white water a hull leaves behind. 1 is the default.', min: 0, max: 3, step: 0.05, value: 1 },
    ],
  },
  {
    title: 'Live GPU sea',
    tab: 'water',
    items: [
      { note: 'Shapes the live GPU sea on top of each sea state. Bakes stay as they are.', when: { id: 'wavesGpu', on: true } },
      { buttons: [{ id: 'gpuGrid', label: 'Grid: 256', hint: 'Texels per wave tile: 128 is fast, 256 is the bake match, 512 is fine detail. Rebuilds the sea.', when: { id: 'wavesGpu', on: true } }] },
      { id: 'gpuHz', label: 'Tick rate Hz', hint: 'How often the GPU rebuilds the waves. 0 is every frame; lower saves GPU time but steps the motion.', min: 0, max: 120, step: 5, value: 0, when: { id: 'wavesGpu', on: true } },
      // The Toy builds its Aqua rows from these; Buoy Business hides them (only: toy).
{ id: 'gpuWind', label: 'Wind m/s', hint: 'Drives the main wave system from wind and fetch, like the Blender ocean. 0 keeps the sea state.', min: 0, max: 35, step: 0.5, value: 0, only: 'toy' },
      { id: 'gpuFetch', label: 'Fetch km', hint: 'How far the wind has blown over open water. Longer fetch, bigger and longer waves.', min: 1, max: 800, step: 1, value: 120, only: 'toy' },
      { id: 'gpuSpread', label: 'Crest length ×', hint: 'Scales the directional spread: higher gives long, aligned crests; lower gives a confused sea.', min: 0.1, max: 4, step: 0.05, value: 1, only: 'toy' },
      { id: 'gpuGamma', label: 'Peak sharpness ×', hint: 'Scales the spectrum peak: higher bunches waves into clear groups.', min: 0.3, max: 3, step: 0.05, value: 1, only: 'toy' },
      { id: 'gpuDamp', label: 'Damping', hint: 'Takes out waves that run against the main direction. 1 removes them all.', min: 0, max: 1, step: 0.01, value: 0, only: 'toy' },
      { id: 'seaFetch', label: 'Fetch km', hint: 'How far the wind blows over open water: longer fetch grows bigger, longer waves.', min: 1, max: 3000, step: 1, value: 120, when: { id: 'wavesGpu', on: true } },
      { id: 'wsGamma', label: 'Peak sharpness', hint: 'The wind sea peak: higher bunches waves into clear groups.', min: 1, max: 10, step: 0.05, value: 3.3, when: { id: 'wavesGpu', on: true } },
      { id: 'wsSpread', label: 'Crest length', hint: 'The grown wind sea crest length; a young sea is shorter-crested.', min: 1, max: 200, step: 0.5, value: 4, when: { id: 'wavesGpu', on: true } },
      { id: 'sw1Hs', label: 'Swell 1 height m', hint: 'Height of this swell from far weather; 0 switches it off.', min: 0, max: 20, step: 0.05, value: 0, when: { id: 'wavesGpu', on: true } },
      { id: 'sw1Tp', label: 'Swell 1 period s', hint: 'Seconds between crests; longer swells run faster.', min: 2, max: 25, step: 0.1, value: 10, when: { id: 'wavesGpu', on: true } },
      { id: 'sw1Dir', label: 'Swell 1 heading °', hint: 'Where the swell runs toward: 0 is east, 90 south.', min: 0, max: 359, step: 1, value: 0, when: { id: 'wavesGpu', on: true } },
      { id: 'sw1Gamma', label: 'Swell 1 sharpness', hint: 'Peak sharpness: higher bunches the swell into clear groups.', min: 1, max: 10, step: 0.05, value: 3.3, when: { id: 'wavesGpu', on: true } },
      { id: 'sw1Spread', label: 'Swell 1 crest length', hint: 'Higher gives long, aligned crests.', min: 1, max: 200, step: 0.5, value: 20, when: { id: 'wavesGpu', on: true } },
      { id: 'sw2Hs', label: 'Swell 2 height m', hint: 'Height of this swell from far weather; 0 switches it off.', min: 0, max: 20, step: 0.05, value: 0, when: { id: 'wavesGpu', on: true } },
      { id: 'sw2Tp', label: 'Swell 2 period s', hint: 'Seconds between crests; longer swells run faster.', min: 2, max: 25, step: 0.1, value: 10, when: { id: 'wavesGpu', on: true } },
      { id: 'sw2Dir', label: 'Swell 2 heading °', hint: 'Where the swell runs toward: 0 is east, 90 south.', min: 0, max: 359, step: 1, value: 0, when: { id: 'wavesGpu', on: true } },
      { id: 'sw2Gamma', label: 'Swell 2 sharpness', hint: 'Peak sharpness: higher bunches the swell into clear groups.', min: 1, max: 10, step: 0.05, value: 3.3, when: { id: 'wavesGpu', on: true } },
      { id: 'sw2Spread', label: 'Swell 2 crest length', hint: 'Higher gives long, aligned crests.', min: 1, max: 200, step: 0.5, value: 20, when: { id: 'wavesGpu', on: true } },
      { id: 'seaDamp', label: 'Damping', hint: 'Takes out waves that run against the wind sea. 1 removes them all.', min: 0, max: 1, step: 0.01, value: 0, when: { id: 'wavesGpu', on: true } },
      { id: 'seaCut', label: 'Smallest wave m', hint: 'Waves shorter than this fade out of the spectrum.', min: 0.1, max: 4, step: 0.05, value: 0.5, when: { id: 'wavesGpu', on: true } },
      { id: 'seaGrowth', label: 'Growth', hint: 'How fast the wind grows the sea: Standard is 60 times real time, Realistic 30.', value: 'standard',
        options: [['standard', 'Standard'], ['realistic', 'Realistic']], when: { id: 'wavesGpu', on: true } },
      { buttons: [
        { id: 'seaGrowNow', label: 'Grow now', hint: 'Grows the wind sea to its full height for this wind and fetch at once.', when: { id: 'wavesGpu', on: true } },
        { id: 'seaClearOld', label: 'Clear old sea', hint: 'Removes the old sea a drop or turn of the wind left behind.', when: { id: 'wavesGpu', on: true } },
      ] },
    ],
  },
  {
    title: 'MV Tallybot',
    tab: 'actors',
    items: [
      { buttons: [
        { id: 'boatOn', label: 'Boat on', hint: 'Shows or hides MV Tallybot, the fishing boat.', on: true },
        { id: 'shadowsOn', label: 'Shadows on', hint: 'The boat shades itself and casts a shadow that rides the waves.', on: true },
      ] },
      { id: 'shadowK', label: 'Sea shadow dark', hint: 'How dark the boat\'s shadow is on the sea. Above 1 also darkens the mirrored sky there.', min: 0, max: 1.5, step: 0.01, value: 1 },
          { id: 'selfShadowK', label: 'Self-shadow dark', hint: 'How dark the boat shades itself, on its own decks and hull. Above 1 also darkens its fill light.', min: 0, max: 1.5, step: 0.01, value: 1.2 },
      { buttons: [
        { id: 'drive', label: 'Drive', hint: 'Take the helm with the keys below.' },
        { id: 'bellNow', label: 'Bell', hint: 'Rings the bell. While driving: B.' },
        { id: 'hornNow', label: 'Horn', hint: 'Sounds the horn. While driving: G.' },
        { id: 'handling', label: 'Handling: Real', hint: 'Real: heavy, pushed by the sea. Arcade: quick, flat and fast.' },
        { id: 'fishing', label: 'Fishing on', hint: 'A 60 s cycle: poles out, net down, trawl, reel in, rest.', on: true },
      ] },
      { id: 'boatSize', label: 'Boat size', hint: 'Exaggerated so she reads from afar: 1 is a 12 m boat.', min: 0.5, max: 6, step: 0.1, value: 2 },
      { buttons: [
        { id: 'fire', label: 'Fire at boat', hint: 'Drops a projectile beside the boat; its wave rolls into her.' },
        { id: 'sinkStern', label: 'Sink: stern first', hint: 'Fire, a blast, then down stern first, bow up.' },
        { id: 'sinkSplit', label: 'Sink: in two', hint: 'Fire, a blast amidships, then she breaks in two.' },
        { id: 'boatReset', label: 'Reset boat', hint: 'Brings the boat back afloat, whole.' },
      ] },
      { note: '-', id: 'boatInfo', hint: 'The boat\'s live speed, heading and state.' },
      { note: 'Drive: W and S throttle, A and D rudder, Space stops, F fires near the boat.' },
    ],
    subs: [
      {
        title: 'Searchlight',
        items: [
          { buttons: [{ id: 'search', label: 'Searchlight: auto', hint: 'Auto sweeps 15 to 45 s at a time by night or in fog. Click for on, off, auto.', on: true }] },
          { id: 'lSearch', label: 'Brightness', hint: 'Beam, halo and pool on the sea, and how strongly it shows in fog. It also lights the buoy and a surfaced sub.', min: 0, max: 3, step: 0.01, value: 2.47 },
          { id: 'flSearchOrb', label: 'Orb', hint: 'The soft glow round the lamp on screen.', min: 0, max: 2, step: 0.01, value: 2 },
          { id: 'flSearchStreak', label: 'Streak', hint: 'The thin horizontal flare line.', min: 0, max: 1, step: 0.01, value: 0.69 },
          { id: 'flSearchGhost', label: 'Ghosts', hint: 'The soft ghosts it throws across the frame.', min: 0, max: 1, step: 0.01, value: 0.81 },
        ],
      },
      {
        title: 'Running lights',
        items: [
          { buttons: [{ id: 'navOn', label: 'Running lights on', hint: 'Port, starboard and masthead lamps: on or off.', on: true }, { id: 'boomOn', label: 'Boom lamps on', hint: 'The work lamps on the boom ends: on or off.', on: true }] },
          { id: 'lNav', label: 'Brightness', hint: 'Port, starboard, masthead and boom lamps together.', min: 0, max: 3, step: 0.01, value: 1.8 },
          { id: 'flNavOrb', label: 'Orb', hint: 'The soft glow round each lamp on screen.', min: 0, max: 2, step: 0.01, value: 0.37 },
          { id: 'flNavStreak', label: 'Streak', hint: 'The thin horizontal flare line from each lamp.', min: 0, max: 1, step: 0.01, value: 0 },
          { id: 'flNavGhost', label: 'Ghosts', hint: 'The soft ghosts each lamp throws.', min: 0, max: 1, step: 0.01, value: 0 },
        ],
      },
      {
        title: 'Glow and flares, all lamps',
        items: [
          { id: 'flareK', label: 'Flare strength', hint: 'One master for every lamp flare: orbs, streaks and ghosts.', min: 0, max: 3, step: 0.01, value: 3 },
          { id: 'flDist', label: 'Flare reach m', hint: 'Flares are bold up close and fade with distance; this is how far they reach.', min: 10, max: 800, step: 1, value: 370 },
          { id: 'flOrbSize', label: 'Orb size', hint: 'How wide the orbs spread, as a share of the frame.', min: 0.01, max: 0.3, step: 0.005, value: 0.05 },
          { id: 'flLength', label: 'Streak length', hint: 'How far every streak reaches across the frame.', min: 0.02, max: 1.5, step: 0.01, value: 0.22 },
          { id: 'flThin', label: 'Streak thinness', hint: 'Higher is a finer line.', min: 20, max: 600, step: 1, value: 209 },
          { id: 'lHalo', label: 'Halo size', hint: 'The glow sprite round each lamp in the scene: how far it spreads.', min: 0.2, max: 4, step: 0.01, value: 0.31 },
          { id: 'lHaloA', label: 'Halo opacity', hint: 'How solid that glow is.', min: 0, max: 1.5, step: 0.01, value: 0.34 },
          { id: 'lSoft', label: 'Halo softness', hint: '0 is a tight bright point, 1 a wide soft bloom.', min: 0, max: 1, step: 0.01, value: 0 },
        ],
      },
      {
        title: 'Cabin and hull',
        items: [
          { buttons: [{ id: 'cabinOn', label: 'Cabin glow on', hint: 'Wheelhouse windows, deck floodlight and their glint on the water: on or off.', on: true }] },
          { id: 'lBridge', label: 'Cabin glow', hint: 'Warm light in the wheelhouse windows at night, with a faint glint on the water.', min: 0, max: 3, step: 0.01, value: 1.3 },
          { id: 'winRough', label: 'Glass roughness', hint: 'Wheelhouse windows: 0 is a sharp mirror, higher is frosted.', min: 0, max: 1, step: 0.005, value: 0.085 },
          { id: 'winRefl', label: 'Glass reflection', hint: 'How strongly the windows mirror the sky.', min: 0, max: 4, step: 0.005, value: 0.065 },
          { id: 'lFill', label: 'Hull light', hint: 'Sun and sky light on the boat itself.', min: 0, max: 2, step: 0.01, value: 0.8 },
          { id: 'lFade', label: 'Light fade s', hint: 'When keys change the boat lights, they ramp to the new values over this many seconds.', min: 3, max: 12, step: 0.5, value: 7 },
        ],
      },
      {
        title: 'Exhaust',
        items: [
          { id: 'exWidth', label: 'Exhaust width', hint: 'How thick the exhaust wisp grows.', min: 0.2, max: 4, step: 0.01, value: 3 },
          { id: 'exLife', label: 'Exhaust length', hint: 'How long the wisp trails before it fades.', min: 0.3, max: 3, step: 0.01, value: 2.03 },
          { buttons: [{ id: 'exBob', label: 'Lift bob on', hint: 'The lift wanders on its own, 0.30 to 1.40: eased moves of 2 to 4 s and the odd 1 s twitch. Off hands it to the slider.', on: true }] },
          { id: 'exLift', label: 'Exhaust lift', hint: 'How far the hot gas rises before it hangs. Used when Lift bob is off.', min: 0, max: 4, step: 0.01, value: 3, when: off('exBob') },
          { id: 'exAlpha', label: 'Exhaust opacity', hint: 'How dense the wisp is.', min: 0, max: 3, step: 0.01, value: 2 },
          { id: 'exShade', label: 'Exhaust shade', hint: 'How dark the smoke is: 0 pale grey, 1 black diesel.', min: 0, max: 1, step: 0.01, value: 0.55 },
        ],
      },
    ],
  },
  {
    title: 'Akula',
    tab: 'actors',
    items: [
      { buttons: [
        { id: 'subOn', label: 'Sub on', hint: 'Shows or hides the Akula submarine.', on: true },
        { id: 'subCav', label: 'Cavitation on', hint: 'A fine stream of bubbles off the prop.', on: true },
        { id: 'subFunky', label: 'Funky on', hint: 'A red star on the sail and the odd barrel roll.', on: true },
      ] },
      { id: 'subWall', label: 'Sub wall', hint: 'Which wall the sub keeps to.', value: '-1',
        options: [['-1', 'Random'], ['0', 'North'], ['1', 'East'], ['2', 'South'], ['3', 'West']] },
      { id: 'subTow', label: 'Towed array', hint: 'Towed sonar: Auto streams it out and reels it in.', value: 'auto',
        options: [['auto', 'Auto'], ['out', 'Out'], ['in', 'In']] },
      { id: 'subDepth', label: 'Sub depth m', hint: 'Keel depth in metres, well clear of the seabed.', min: 18, max: 40, step: 0.5, value: 30 },
      { id: 'subSpeed', label: 'Sub speed', hint: 'Metres per second along the wall.', min: 0, max: 10, step: 0.1, value: 4.9 },
      { id: 'subNear', label: 'Sub closest m', hint: 'How near the glass it comes; it drifts 40 m out and back.', min: 4, max: 40, step: 0.5, value: 20.5 },
      { id: 'subLights', label: 'Sub lights', hint: 'The red flank lamps.', min: 0, max: 3, step: 0.01, value: 1 },
      { id: 'subHeft', label: 'Sub heft', hint: 'How heavy the hull feels: 1 answers a new speed or depth in about 10 s; higher is slower.', min: 0.2, max: 4, step: 0.01, value: 1 },
      { id: 'subCuts', label: 'Crossings', hint: 'How often the sub cuts across the middle; 0 keeps it on the walls.', min: 0, max: 4, step: 0.01, value: 1 },
      { id: 'subStalk', label: 'Stalk chance', hint: 'The share of crossings near the boat that follow it.', min: 0, max: 1, step: 0.01, value: 0.1 },
      { buttons: [
        { id: 'sonarOn', label: 'Sonar on', hint: 'A rare active ping, minutes apart, when the sub patrols a wall in view.', on: true, only: 'slice' },
        { id: 'sonarNow', label: 'Ping now', hint: 'The sub pings now, wherever it is.', only: 'slice', when: on('sonarOn') },
      ] },
      { id: 'subLamps', label: 'Lamp layout', hint: 'Rows: seven lamps down each flank. Points: a pair aft of the bow taper, one on the sail top, a pair before the stern taper. Pairs: the bow and stern pairs alone.', value: 'rows', only: 'slice',
        options: [['rows', 'Rows'], ['points', 'Points'], ['pairs', 'Pairs']] },
      { id: 'lampGlow', label: 'Lamp glow', hint: 'How bright the flank lamps glow in the water. 0 leaves the bare lamps.', min: 0, max: 4, step: 0.05, value: 1, only: 'slice' },
      { id: 'lampSize', label: 'Lamp glow size m', hint: 'The radius of each lamp glow; the soft halo spreads about 2.5 times wider.', min: 0.3, max: 6, step: 0.1, value: 1.6, only: 'slice' },
      { id: 'lampPulse', label: 'Lamp pulse Hz', hint: 'How fast the lamps breathe. 0.08 is one slow breath every 12 seconds.', min: 0, max: 1, step: 0.01, value: 0.08, only: 'slice' },
      { id: 'lampFlare', label: 'Lamp flare', hint: 'A thin flat streak on each lamp, like a small lens flare. 0 is plain round glows.', min: 0, max: 2, step: 0.05, value: 0, only: 'slice' },
      { id: 'lampFlareLen', label: 'Lamp flare length', hint: 'How long the flat streak runs side to side, in glow radii.', min: 2, max: 20, step: 0.5, value: 7, only: 'slice', when: { id: 'lampFlare', not: ['0'] } },
      { id: 'sonarGlow', label: 'Sonar glow', hint: 'The glow behind the hull at each ping; it lights the silhouette, and shows from above.', min: 0, max: 5, step: 0.01, value: 1.6, only: 'slice', when: on('sonarOn') },
    ],
  },
  {
    title: 'Life',
    tab: 'actors',
    items: [
      { buttons: [
        { id: 'fishOn', label: 'Fish on', hint: 'Shows or hides the fish schools inside the walls.', only: 'slice' },
        { id: 'gullOn', label: 'Gulls on', hint: 'Shows or hides the gulls above the sea.' },
      ] },
      { id: 'fishSize', label: 'Fish size', hint: 'Exaggerated so they read: 1 is a 1 m fish.', min: 0.5, max: 12, step: 0.1, value: 2.5, only: 'slice', when: on('fishOn') },
      { id: 'gullSize', label: 'Gull size', hint: 'Exaggerated so they read: 1 is a 1 m wingspan.', min: 0.5, max: 30, step: 0.1, value: 2.7, when: on('gullOn') },
      { id: 'fishSpeed', label: 'Fish speed', hint: 'How fast the schools swim their loops. 1 is the natural pace.', min: 0, max: 4, step: 0.01, value: 1, only: 'slice', when: on('fishOn') },
      { id: 'gullSpeed', label: 'Gull speed', hint: 'How fast the gulls wheel round the sky. 1 is the natural pace.', min: 0, max: 4, step: 0.01, value: 1, when: on('gullOn') },
      { buttons: [
        { id: 'orcaOn', label: 'Orca on', hint: 'Now and then an orca crosses the slice and breathes at the surface.', on: true, only: 'slice' },
        { id: 'orcaNow', label: 'Orca now', hint: 'Sends the orca through the slice now.', only: 'slice' },
        { id: 'escortNow', label: 'Escort now', hint: 'Two schools join the sub, swim beside it, then go their own way.', only: 'slice' },
      ] },
      { buttons: [{ id: 'buoyOn', label: 'Buoy on', hint: 'A red channel buoy that bobs on the waves, its lamp blinking softly.', on: true }] },
      { id: 'buoySize', label: 'Buoy size', hint: 'Exaggerated so it reads: 1 is a buoy about 2 m tall.', min: 0.5, max: 8, step: 0.1, value: 2.5, when: on('buoyOn') },
      { note: 'Fish swim in Slice mode, inside the cut walls.' },
    ],
  },
  {
    title: 'Triggers',
    tab: 'actors',
    items: [
      { note: 'Every egg and co-animation on demand, to test them. Each still comes by itself in its own time.' },
      { note: 'Ships and visitors' },
      { buttons: [
        { id: 'egg-ship', label: 'KS Vlootzak', hint: 'The KS Vlootzak sails in: a third of the time she anchors, a third she wedges Ever Given style, a third she sails through. Or type vlootzak or ship.' },
        { id: 'egg-anchor', label: 'Vlootzak anchors', hint: 'The Vlootzak crosses and drops anchor mid-slab; she drifts, blocks traffic and weighs anchor within 48 game hours. Or type anchor.' },
        { id: 'egg-evergiven', label: 'Ever Given', hint: 'The Vlootzak wedges sideways at the middle for 25 s, then frees herself. Or type evergiven.' },
        { id: 'egg-halloran', label: 'Halloran', hint: 'The container ship crosses. Or type halloran.' },
        { id: 'egg-jaws', label: 'Jaws', hint: 'A fin circles and bumps the boat. Or type jaws.' },
        { id: 'egg-passage', label: 'Vlootzak passage', hint: 'The Vlootzak sails straight across: no anchor, no wedge.' },
        { id: 'egg-capsize', label: 'Capsize', hint: 'The Vlootzak rolls over and sinks; her lamps fizzle out. A rogue wave in a 20 m/s blow does it on its own.' },
        { id: 'egg-salute', label: 'Horn salute', hint: 'The Tallybot toots twice; the Vlootzak answers with one long blast if she is here.' },
        { id: 'co-backfire', label: 'Backfire', hint: 'The Tallybot engine backfires: a flash at the funnel and two black puffs.' },
        { id: 'egg-anna', label: 'Anna', hint: 'Tom\'s Boten Anna song, with a light party on the boat. Best at night. Or type anna.' },
      ] },
      { note: 'The sub', only: 'slice' },
      { buttons: [
        { id: 'egg-torpedo', label: 'Torpedo', hint: 'The sub fires at a school; the blast stuns it and the fish float up; the boat comes over and nets them. Or type torpedo.', only: 'slice' },
        { id: 'egg-periscope', label: 'Periscope', hint: 'The sub rises to periscope depth now: the mast comes up and trails a feather. Spot it within 110 m and it dives. Or type periscope.', only: 'slice' },
        { id: 'egg-morse', label: 'Morse 42', hint: 'The sub flank lamps spell 42. Or type morse.', only: 'slice' },
        { id: 'egg-sos', label: 'SOS', hint: 'The flank lamps spell SOS. Or type sos.', only: 'slice' },
        { id: 'egg-yellow', label: 'Yellow sub', hint: 'Toggles a yellow submarine. Or type yellow.' },
        { id: 'co-onepingonly', label: 'One ping only', hint: 'One ping, then 60 s silent running: lamps out, engine off, half speed.', only: 'slice' },
        { id: 'co-sonar', label: 'Sonar ping', hint: 'The sub pings now.', only: 'slice' },
        { id: 'co-surface', label: 'Surface', hint: 'The sub surfaces.', only: 'slice' },
        { id: 'co-stalk', label: 'Stalk the boat', hint: 'The sub moves near the boat and follows it for two minutes.', only: 'slice' },
        { id: 'co-peek', label: 'Glass peek', hint: 'The sub comes to look through the glass.', only: 'slice' },
        { id: 'co-blow', label: 'Blow tanks', hint: 'The sub blows its ballast: a burst of bubbles.', only: 'slice' },
        { id: 'co-listen', label: 'Listen', hint: 'The sub stops to listen.', only: 'slice' },
        { id: 'egg-mine', label: 'Sea mine', hint: 'A rusty mine drifts in on the swell; the boat keeps clear, the sub pings it and a torpedo sets it off. Or type mine.' },
        { id: 'co-creak', label: 'Hull creaks', hint: 'The sub\'s hull groans or pops now, as it does below 34 m. Heard near the sub, through the glass.', only: 'slice' },
      ] },
      { note: 'Life' },
      { buttons: [
        { id: 'co-hitchhike', label: 'Hitchhiker gull', hint: 'A gull lands on the boat\'s yard, rides a while, cries and flies off.' },
        { id: 'co-flock', label: 'Gull flock', hint: 'A flock of gulls sweeps over.' },
        { id: 'co-jelly', label: 'Jellyfish bloom', hint: 'Moon jellies gather by one glass wall for a few minutes, pulsing; at night they glow.', only: 'slice' },
        { id: 'co-orca', label: 'Orca', hint: 'The orca crosses the slice now.', only: 'slice' },
        { id: 'co-escort', label: 'Escort', hint: 'Two schools join the sub, swim beside it, then go their own way.', only: 'slice' },
      ] },
      { note: 'Ocean and weather' },
      { buttons: [
        { id: 'egg-rogue', label: 'Rogue wave', hint: 'A rogue wave builds as it crosses: a wall of water up to 55 m with a hole before it, its crest swooping forward and warbling along its length. Boats ride it. Or type rogue.' },
        { id: 'egg-greenwater', label: 'Green water', hint: 'The Vlootzak buries her bow: water sweeps the foredeck and pours from the freeing ports.' },
        { id: 'egg-bowspray', label: 'Bow spray', hint: 'The Vlootzak throws spray off her bow now, if she is here.' },
        { id: 'co-drizzle', label: 'Drizzle', hint: 'A light shower passes now, rings on the water and a patter, whatever the sea.' },
        { id: 'co-slicks', label: 'Glassy calm', hint: 'A calm sea and a light air: wind slicks streak the water.' },
        { id: 'co-nightcalm', label: 'Moon and stars', hint: 'Sets a calm sea at night: the moon glade and the stars mirrored in the water.' },
      ] },
    ],
  },
  {
    title: 'KS Vlootzak',
    tab: 'actors',
    items: [
      { id: 'shipDraft', label: 'Draft m', hint: 'How deep the KS Vlootzak sits: plus sinks her deeper, minus lifts her.', min: -6, max: 6, step: 0.1, value: 0 },
      { id: 'shipWakeArms', label: 'Wake arms', hint: 'Foam on the two arms of her V wake.', min: 0, max: 2, step: 0.05, value: 1 },
      { id: 'shipWakeSpread', label: 'Wake spread', hint: 'How wide her V opens: 1 is the Kelvin angle.', min: 0.3, max: 2.5, step: 0.05, value: 1 },
      { id: 'shipWakeWidth', label: 'Wake width', hint: 'How broad each wake mark is, arms and wash.', min: 0.3, max: 3, step: 0.05, value: 1 },
      { id: 'shipWakeWash', label: 'Prop wash', hint: 'The white band behind her stern.', min: 0, max: 2, step: 0.05, value: 1 },
      { id: 'shipWakeLife', label: 'Wake life', hint: 'How long her wake lasts on the water.', min: 0.3, max: 3, step: 0.05, value: 1 },
      { id: 'shipSmoke', label: 'Smoke', hint: 'How dense her funnel smoke is; 0 is none.', min: 0, max: 2, step: 0.05, value: 1 },
      { id: 'shipSmokeW', label: 'Smoke width', hint: 'How fat her smoke band is.', min: 0.2, max: 3, step: 0.05, value: 1 },
      { id: 'dfLens', label: 'Flare: lens', hint: 'The distress flare: how strong its lens flare is.', min: 0, max: 3, step: 0.05, value: 1 },
      { id: 'dfGlow', label: 'Flare: glow', hint: 'How big the glowing ball round the flare is.', min: 0.2, max: 4, step: 0.05, value: 1 },
      { id: 'dfSky', label: 'Flare: sky light', hint: 'How much the flare lights the sea and the sky round it.', min: 0, max: 4, step: 0.05, value: 1 },
      { id: 'dfBurn', label: 'Flare: burn s', hint: 'How long the flare burns before it dies.', min: 5, max: 90, step: 1, value: 35 },
      { id: 'shipSmokeSway', label: 'Smoke sway', hint: 'How much her smoke snakes and wanders across the wind.', min: 0, max: 3, step: 0.05, value: 1 },
      { buttons: [
        { id: 'shipSelfOn', label: 'Self-shadow on', hint: 'Her decks, cranes and house shade one another in the sun. Needs Shadows on (Graphics).', on: true },
        { id: 'shipSeaOn', label: 'Sea shadow on', hint: 'Her silhouette falls on the water, by day. Needs Shadows on (Graphics).', on: true },
      ] },
      { id: 'shipSelfK', label: 'Self-shadow dark', hint: 'How dark her shadows on herself fall.', min: 0, max: 1, step: 0.01, value: 0.8 },
      { id: 'shipSeaK', label: 'Sea shadow dark', hint: 'How dark the shadow she casts on the water falls.', min: 0, max: 1, step: 0.01, value: 0.55 },
      { id: 'shipSprayK', label: 'Bow spray', hint: 'How heavy the white water is when she pitches into a sea: how many volumes and drops; 0 is none.', min: 0, max: 3, step: 0.05, value: 1 },
      { id: 'shipSprayW', label: 'Spray thickness', hint: 'How big the spray volumes and drops are.', min: 0.3, max: 3, step: 0.05, value: 1 },
      { id: 'shipSprayT', label: 'Spray traces', hint: 'How long the spray hangs in the air before it falls back.', min: 0.3, max: 3, step: 0.05, value: 1 },
      { id: 'shipWear', label: 'Weathering', hint: 'Her starting rust and weathering. The in-game days add more as they pass: five days take her to full rust.', min: 0, max: 1, step: 0.01, value: 0.1 },
      { id: 'shipVisit', label: 'Visit chance %', hint: 'Every 5 minutes, while she is away, the chance the KS Vlootzak sails in by herself. A third of visits she anchors, a third she wedges Ever Given style, a third she sails through.', min: 0, max: 100, step: 1, value: 6 },
      { id: 'shipSize', label: 'Size', hint: 'Scales the KS Vlootzak against the bench: 1 is her true 200 m. Her wake and pace scale with her.', min: 0.25, max: 3, step: 0.05, value: 1 },
    ],
  },
  {
    title: 'Sound',
    tab: 'sound',
    items: [
      { note: 'Sound starts on your first click in the page.' },
      { buttons: [{ id: 'musicOn', label: 'Music on', hint: 'The Tally chorus comes and goes: from about 10 s in, two loops, then 25 to 35 s of rest. Piano leads; strings, synths and bass drift.', on: true }] },
      { id: 'musicVol', label: 'Music volume', hint: 'How loud the background music plays.', min: 0, max: 1, step: 0.01, value: 0.25, when: on('musicOn') },
      { id: 'ambVol', label: 'Ambience volume', hint: 'Sea, storm, rain and underwater loops together.', min: 0, max: 2, step: 0.01, value: 1 },
      { id: 'sfxVol', label: 'Boat volume', hint: 'Engine, bell and horn together.', min: 0, max: 2, step: 0.01, value: 1 },
      { buttons: [{ id: 'engineVoice', label: 'Engine: chugger', hint: 'The boat engine: the chugger and the troller fire the Yanmar recording\'s real pulses on their own rhythm; detroit fires the 8V71 recording\'s; recording plays the plain loop. Same throttle, distance and level.' }] },
    ],
    subs: [
      {
        title: 'Akula',
        only: 'slice',
        items: [
          { id: 'engineVol', label: 'Engine volume', hint: 'The sub engine, heard when the sub is in view and near; fullest under water.', min: 0, max: 2, step: 0.01, value: 0.8, only: 'slice' },
          { id: 'sonarVol', label: 'Sonar volume', hint: 'The ping, kept quiet; it falls off with distance and follows SFX volume.', min: 0, max: 1, step: 0.01, value: 0.18, only: 'slice', when: on('sonarOn') },
        ],
      },
    ],
  },
];

// Every control id a `when` rule reads, for the panel and the tests.
export function whenIds(rule) {
  if (!rule) return [];
  if (rule.any || rule.all) return (rule.any ?? rule.all).flatMap(whenIds);
  return [rule.id];
}

// The footer: settings as JSON, and Reset.
export const FOOTER = {
  buttons: [
    { id: 'jsonCopy', label: 'Copy JSON', hint: 'Copies every setting as JSON to the clipboard.' },
    { id: 'jsonSave', label: 'Download', hint: 'Saves every setting as aqua-water.json.' },
    { id: 'jsonLoad', label: 'Load', hint: 'Loads settings from a JSON file.' },
    { id: 'resetAll', label: 'Reset', hint: 'This sea state back to its built-in look; global settings back to defaults.' },
    { id: 'resetFull', label: 'Full reset', hint: 'Clears every saved key in every sea state and time of day, and every setting, then reloads at the defaults. Asks first.' },
    { id: 'copyLooks', label: 'Copy looks', hint: 'Copies every saved sea state look as looks.json, to commit as the new defaults.' },
  ],
};

// Every item in panel order, with its section and subsection titles.
export function* allItems(sections = SECTIONS) {
  for (const s of sections) {
    for (const item of s.items) yield { item, section: s.title, sub: null };
    for (const sub of s.subs ?? []) for (const item of sub.items) yield { item, section: s.title, sub: sub.title };
  }
}
