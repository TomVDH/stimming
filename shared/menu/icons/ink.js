// Ink Water: Bloom bottle, round ink-3 A.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '19 9 90 110' };
export const markup = `<defs>
    <linearGradient id="ink-glass" x2=".32" y2="1"><stop offset="0" stop-color="#527085"/><stop offset="0.3333333333333333" stop-color="#192b40"/><stop offset="0.6666666666666666" stop-color="#101828"/><stop offset="1" stop-color="#26374a"/></linearGradient>
    <linearGradient id="ink-ink" x2=".32" y2="1"><stop offset="0" stop-color="#333866"/><stop offset="0.25" stop-color="#505eba"/><stop offset="0.5" stop-color="#9cb7fb"/><stop offset="0.75" stop-color="#6278ca"/><stop offset="1" stop-color="#363e81"/></linearGradient>
    <linearGradient id="ink-lip">
      <stop offset="0" stop-color="#66788a"/><stop offset="0.16666666666666666" stop-color="#dce9ef"/><stop offset="0.3333333333333333" stop-color="#748598"/><stop offset="0.5" stop-color="#384b5f"/><stop offset="0.6666666666666666" stop-color="#252c3a"/><stop offset="0.8333333333333334" stop-color="#72899f"/><stop offset="1" stop-color="#c2d0da"/>
    </linearGradient>
    <radialGradient id="ink-edge" cx=".5" cy=".51" r=".51">
      <stop offset=".7" stop-color="#aecde6" stop-opacity="0"/><stop offset=".94" stop-color="#95b1c9" stop-opacity=".18"/>
      <stop offset="1" stop-color="#cce8ef" stop-opacity=".55"/>
    </radialGradient>
    <radialGradient id="ink-lit" cx=".32" cy=".26" r=".7"><stop stop-color="white" stop-opacity=".38"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    <linearGradient id="ink-rim" x2="1" y2="1"><stop stop-color="white" stop-opacity=".62"/><stop offset=".5" stop-color="white" stop-opacity="0"/></linearGradient>
    <clipPath id="ink-inside"><path d="M47 18H81V34C122 52 116 106 82 118Q64 121 46 118C12 106 6 52 47 34Z"/></clipPath>
    </defs>
    <path d="M47 18H81V34C122 52 116 106 82 118Q64 121 46 118C12 106 6 52 47 34Z" fill="url(#ink-glass)"/>
    <g clip-path="url(#ink-inside)">
      <path fill="url(#ink-glass)" d="M16 54Q63 46 112 54V114H16Z"/>
      <ellipse cx="64" cy="54" rx="37" ry="4" fill="#9fc6e2" opacity=".28"/>
      <g class="ink-bloom">
        <path fill="url(#ink-ink)" opacity=".58" d="M63 26C62 63 88 55 96 78C105 99 82 102 81 90C75 109 51 111 48 95C34 103 22 79 44 69C62 61 60 49 63 26Z"/>
        <path fill="url(#ink-ink)" d="M62 29C68 63 35 61 35 82C35 96 53 95 51 84C46 92 39 81 51 79C64 78 47 97 65 100C83 102 72 81 83 82C93 82 88 93 82 88C91 99 101 77 83 70C67 64 65 57 66 29Z"/>
        <path fill="#b0ccff" opacity=".58" d="M63 53C61 70 34 67 39 86C43 71 57 78 66 65C73 76 88 71 93 84C94 68 68 73 63 53Z"/>
        <path fill="#354481" opacity=".72" d="M67 68C50 82 73 86 61 98C82 91 57 85 67 68Z"/>
      </g>
    </g>
    <path d="M47 18H81V34C122 52 116 106 82 118Q64 121 46 118C12 106 6 52 47 34Z" fill="url(#ink-edge)"/>
    <g opacity=".68"><path d="M47 18H81V34C122 52 116 106 82 118Q64 121 46 118C12 106 6 52 47 34Z" fill="url(#ink-lit)" stroke="url(#ink-rim)" stroke-width="2" stroke-linejoin="round"/></g>
    <rect x="42" y="9" width="44" height="13" rx="4" fill="url(#ink-lip)"/>
    <ellipse cx="64" cy="12" rx="19" ry="3" fill="#1c2739" stroke="#9daebd" stroke-width="2"/>
    <path d="M30 65Q33 53 44 46" stroke="white" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    <path d="M96 93Q91 104 81 109" stroke="#c1d8e9" stroke-width="3" stroke-linecap="round" opacity=".42"/>`;

export function draw(svg) {
  const plume = svg.querySelector('.ink-bloom');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  plume.style.transformOrigin = '64px 31px';
  plume.style.transition = 'transform .75s ease-out';
  function aim(point) {
    if (reduced.matches) return;
    const [x, y] = point || [64, 64];
    plume.style.transform = `rotate(${(x - 64) / 8}deg) scaleY(${1.02 + y / 1600})`;
  }
  return { enter: aim, move: aim, leave() { plume.style.transform = ''; } };
}
