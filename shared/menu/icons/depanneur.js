// @ts-check
// Vitrine MTL, A from depanneur-4.
import { context } from './kit.js';

/** Frame the steel and snow, excluding the glow. */
export const attrs = { viewBox: '-2.33 -2.83 132.65 132.65', 'data-box': '7 8 114 111' };

// Embed the two crops so the standalone SVG needs no requests.
// depanneur/posters.webp: Bingo 203x347+0+0, Café 177x128+0+347.
const bingo = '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';
const coffee = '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';

/** @param {import('../types.js').GradientStop[]} colors */
const stops = colors => colors.map(([offset, color, alpha = 1]) =>
  `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('');
/** @param {string} id @param {import('../types.js').GradientStop[]} colors */
const linear = (id, colors, axis = 'x2="0" y2="1"') =>
  `<linearGradient id="depanneur-${id}" ${axis}>${stops(colors)}</linearGradient>`;
/** @param {string} id @param {import('../types.js').GradientStop[]} colors */
const radial = (id, colors, axis = '') =>
  `<radialGradient id="depanneur-${id}" ${axis}>${stops(colors)}</radialGradient>`;
/** @param {string} id @param {number} x @param {number} y @param {number} w @param {number} h */
const halo = (id, x, y, w, h, alpha = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#depanneur-${id})" opacity="${alpha}"/>`;
/** @param {string} d @param {string} id */
const body = (d, id) => `<path d="${d}" fill="url(#depanneur-${id})"/>
  <path d="${d}" fill="url(#depanneur-lit)"/>
  <path d="${d}" fill="none" stroke="url(#depanneur-rim)" stroke-width="2"/>`;

const pane = 'M17 24L106 15V103L17 107Z';
const tubes = 'M0 0V14H7L10 11V3L7 0ZM27 0H17V14H27M17 7H25M20 -3L24 -6M34 14V0H42L45 3V6L42 9H34';
const drops = Array.from({ length: 56 }, (_, i) => {
  const x = 13 + (i * 37) % 102, y = 14 + (i * i * 11 + i * 7) % 94;
  const h = i % 6 ? 1.7 : 8 + i % 13;
  return `<path d="M${x} ${y}l.57 ${h}q-.9 1.6-1.3 0Z" fill="#e1f6f6" opacity="${i % 2 ? .52 : .31}"/>`;
}).join('');

/** The clear patch starts closed, including in the static SVG. */
export const markup = `<defs>
  ${linear('rim', [[0,'#fff',.62],[.5,'#fff',0]], 'x2="1" y2="1"')}
  ${radial('lit', [[0,'#fff',.38],[1,'#fff',0]], 'cx=".32" cy=".26" r=".7"')}
  ${linear('steel', [[0,'#6c8792'],[.15,'#223741'],[.67,'#111f29'],[1,'#507280']])}
  ${linear('snow', [[0,'#e2eceb'],[.58,'#b3ced4'],[1,'#648196']])}
  ${linear('paper', [[0,'#fff0cb'],[.76,'#f8dfac'],[1,'#c9a075']])}
  ${linear('glass', [[0,'#142433'],[.3,'#244859'],[.6,'#b28b62'],[1,'#203444']])}
  ${linear('cold', [[0,'#183e57',.65],[.31,'#d7e7df',.04],[.72,'#75a3ad',.16],[1,'#abd3db',.87]])}
  ${linear('shine', [[0,'#c9eced',.5],[.6,'#b8d6e2',0]], 'x1="0" y1="0" x2=".76" y2=".6"')}
  ${radial('red', [[0,'#ff5033',.95],[.42,'#fe3a29',.49],[1,'#b12222',0]])}
  ${radial('fog', [[0,'#daece8',.89],[.4,'#9cbdc6',.61],[1,'#6995a6',0]])}
  ${radial('amber', [[0,'#fff2ac'],[.35,'#ffc064',.75],[1,'#ff853a',0]])}
  ${radial('clear', [[0,'#000'],[.58,'#000',.95],[1,'#000',0]])}
  <filter id="depanneur-blur" x="-50%" y="-60%" width="200%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="depanneur-diffuse"><feGaussianBlur stdDeviation="1.25"/></filter>
  <clipPath id="depanneur-pane"><path d="${pane}"/></clipPath>
  <mask id="depanneur-dew" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128">
    <path fill="white" d="M0 0H128V128H0Z"/>
    <ellipse class="dp-wipe" fill="url(#depanneur-clear)" cx="64" cy="64" rx="0" ry="0"/>
  </mask>
</defs>
${halo('fog',67,58,65,61,.69)}
<path d="M112 9L118 13V111L112 115Z" fill="#193140"/>
${body('M11 19L112 9V111L11 114Z','steel')}
<path d="M15 22L108 13V106L15 110Z" fill="#0b171e"/>
<g clip-path="url(#depanneur-pane)">
  <path d="${pane}" fill="url(#depanneur-glass)"/>
  <g filter="url(#depanneur-blur)">
    ${halo('amber',33,69,55,44)}
    ${halo('amber',100,44,32,38)}
    <path d="M14 53L106 45V49L14 57Z" fill="#fff1b8"/>
    <path d="M12 90L34 87V68H42V88H53V76H59V98L12 106Z" fill="#243440"/>
  </g>
  <path d="M31 19V32H33V19ZM77 14V28H79V14Z" fill="#13252e"/>
  <g transform="matrix(1.09 -.1 0 .98 26 33)">
    ${halo('red',23,7,42,24)}
    <g fill="none" stroke-linejoin="bevel">
      <path d="${tubes}" stroke="#ff341d" stroke-width="7" filter="url(#depanneur-blur)"/>
      <path d="${tubes}" stroke="#ff4836" stroke-width="4"/>
      <path d="${tubes}" stroke="#ffcf9e" stroke-width="1.8"/>
    </g>
  </g>
  <g id="depanneur-prints">
    <g transform="translate(21 55) rotate(-7) scale(1.12)">
      <rect x="1" y="2" width="24" height="41" fill="#101b21" opacity=".52"/>
      <image href="data:image/webp;base64,${bingo}" width="24" height="41" preserveAspectRatio="none"/>
    </g>
    <g transform="translate(23 78) rotate(4)">
      <rect x="1" y="2" width="34" height="25" fill="#101b21" opacity=".52"/>
      <image href="data:image/webp;base64,${coffee}" width="34" height="25" preserveAspectRatio="none"/>
    </g>
    <g transform="translate(57 46) rotate(3.5) scale(.9)">
      <path d="M1 2H51V68H1Z" fill="#17232b"/>
      <path d="M0 0H50V66H0Z" fill="url(#depanneur-paper)"/>
      <path d="M3 3H47V63H3Z" fill="#053474"/>
      <path d="M3 3H47V22L3 30Z" fill="#cf371e"/>
      <path d="M6 23V7H10L14 14L17 7H21V23H17V14L14 20L10 14V23ZM23 7H35V11H31V23H27V11H23ZM37 7H41V19H45V23H37Z" fill="#fff1c9"/>
      <path d="M25 25C17 35 20 36 23 48H21C18 34 7 34 7 43Q7 49 14 50Q10 43 15 43Q18 43 19 48H16V51H21L16 56Q21 56 23 53L25 60L27 53Q29 56 34 56L29 51H34V48H31Q32 43 35 43Q40 43 36 50Q43 49 43 43C43 34 32 34 29 48H27C30 36 33 35 25 25Z" fill="#ffecc5"/>
      <path d="M0 60L7 66H0Z" fill="#a88462"/>
      <path d="M0 60L7 60V66Z" fill="#ffeac0"/>
      <path d="M12 -3L36 -4L35 3L13 4Z" fill="#e7d4a5" opacity=".67"/>
    </g>
  </g>
</g>
<g clip-path="url(#depanneur-pane)" mask="url(#depanneur-dew)">
  <use href="#depanneur-prints" filter="url(#depanneur-diffuse)" opacity=".42"/>
  <path d="M0 0H128V128H0Z" fill="url(#depanneur-cold)"/>
  ${halo('fog',102,23,42,38,.97)}
  ${halo('fog',22,95,46,39,.94)}
  ${halo('fog',103,103,46,23,.77)}
  ${halo('fog',17,50,12,51,.76)}
  ${halo('fog',108,65,12,58,.75)}
  <path d="M-4 93L60 0H77L0 115ZM73 124L128 37V81L101 124Z" fill="url(#depanneur-shine)"/>
  ${drops}
</g>
<path d="M10 18L33 15L52 15L96 9L112 8L118 11L11 21Z" fill="url(#depanneur-snow)"/>
<path d="M7 111L116 106L121 111V115L7 119Z" fill="#2f4b59"/>
${body('M7 111L17 106L38 104L59 106L97 102L110 99L121 110L8 115Z','snow')}
${halo('fog',38,110,44,11,.62)}
${halo('red',46,37,49,25,.26)}`;

/** Clear the glass under the pointer. @param {SVGSVGElement} svg */
export function draw(svg) {
  const { gsap, kit, toys, reduce } = context(svg, 'depanneur');
  const wipe = svg.querySelector('.dp-wipe');
  if (!wipe || reduce) return {};
  /** @param {import('../types.js').Point | null} point */
  const aim = point => {
    const [cx, cy] = point ?? [65, 68];
    gsap.to(wipe, { attr: { cx, cy, rx: 38, ry: 33 }, duration: .33, ease: 'power2.out', overwrite: true });
  };
  kit.hook('depanneur', {
    enter(point) {
      const [cx, cy] = point ?? [65, 68];
      gsap.set(wipe, { attr: { cx, cy } });
      aim(point);
    },
    move: aim,
    leave() {
      gsap.to(wipe, { attr: { rx: 0, ry: 0 }, duration: 1.35, ease: 'sine.inOut', overwrite: true });
    },
  }, { period: 6, at: a => [65 + 24 * Math.sin(a), 64 + 21 * Math.cos(a)] });
  return toys.depanneur;
}
