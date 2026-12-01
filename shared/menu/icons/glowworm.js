// Menu icon: glowworm. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"5.82 9.82 116.36 116.36"};

export const markup = `<defs><linearGradient id="glowworm-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="glowworm-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="glowworm-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter><filter id="glowworm-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"></feGaussianBlur></filter>
      <linearGradient id="glowworm-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.5 0.035 215); stop-opacity: 1"></stop><stop offset="0.55" style="stop-color: oklch(0.33 0.035 222); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.03 228); stop-opacity: 1"></stop></linearGradient>
      <linearGradient id="glowworm-sof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.08 205); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.16 0.04 225); stop-opacity: 1"></stop></linearGradient>
      <radialGradient id="glowworm-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.72 0.14 205); stop-opacity: 0.34"></stop><stop offset="0.45" style="stop-color: oklch(0.5 0.12 210); stop-opacity: 0.08"></stop><stop offset="1" style="stop-color: oklch(0.4 0.1 215); stop-opacity: 0"></stop></radialGradient>
      <linearGradient id="glowworm-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.85"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0.15"></stop></linearGradient></defs>
        <circle cx="64" cy="62" r="44" fill="url(#glowworm-halo)"></circle>
        
      <mask id="glowworm-m" maskUnits="userSpaceOnUse" x="0" y="68" width="128" height="60">
        <rect x="0" y="68" width="128" height="60" fill="url(#glowworm-fade)"></rect>
        <g class="bars"><path d="M0 75Q32 74 64 75T128 75L128 76Q96 77 64 76T0 76Z" fill="#000"></path><path d="M0 82Q32 81 64 82T128 82L128 83.45Q96 84.45 64 83.45T0 83.45Z" fill="#000"></path><path d="M0 90Q32 89 64 90T128 90L128 91.9Q96 92.9 64 91.9T0 91.9Z" fill="#000"></path><path d="M0 99Q32 98 64 99T128 99L128 101.35Q96 102.35 64 101.35T0 101.35Z" fill="#000"></path><path d="M0 108Q32 107 64 108T128 108L128 110.8Q96 111.8 64 110.8T0 110.8Z" fill="#000"></path></g>
      </mask>
      <g mask="url(#glowworm-m)"><g class="dbl"><g transform="translate(0 136) scale(1 -1)">
        <path d="M37 68L37.13 64.96L37.52 61.95L38.16 59L39.06 56.14L40.19 53.39L41.55 50.78L43.13 48.33L44.91 46.08L46.87 44.04L49 42.22L51.27 40.66L53.67 39.36L56.16 38.33L58.73 37.6L61.35 37.15L64 37L66.65 37.15L69.27 37.6L71.84 38.33L74.33 39.36L76.73 40.66L79 42.22L81.13 44.04L83.09 46.08L84.87 48.33L86.45 50.78L87.81 53.39L88.94 56.14L89.84 59L90.48 61.95L90.87 64.96L91 68L85 69L84.9 66.84L84.6 64.71L84.1 62.61L83.4 60.58L82.52 58.63L81.46 56.78L80.23 55.04L78.85 53.44L77.32 51.99L75.67 50.71L73.9 49.6L72.04 48.67L70.1 47.95L68.1 47.42L66.06 47.11L64 47L61.94 47.11L59.9 47.42L57.9 47.95L55.96 48.67L54.1 49.6L52.33 50.71L50.68 51.99L49.15 53.44L47.77 55.04L46.54 56.78L45.48 58.63L44.6 60.58L43.9 62.61L43.4 64.71L43.1 66.84L43 69Z" fill="url(#glowworm-sof)"></path><path d="M14 68L15.55 62.98L16.06 57.93L17.47 53.02L17.86 47.56L22.72 44.14L24.22 38.81L28.62 35.45L33.17 32.43L37.49 29.18L42.76 27.43L47.4 24.34L52.98 23.57L58.35 21.9L64 22.84L69.67 21.68L75.36 22.2L80.57 24.42L85.91 26.14L90.71 28.9L95.11 32.1L99.42 35.41L102.23 39.95L106.82 43.24L109.24 47.96L110.03 53.18L113.85 57.53L113.14 62.91L114 68L90 68L89.08 65.44L89.43 61.76L87.99 60.04L87.75 55.8L85.84 55.24L85.03 50.37L82.74 51.58L81.4 45.71L78.82 48.16L77 42.02L74.26 44.7L72.03 39.47L69.24 44.31L66.72 38.16L64 43.08L61.28 38.16L58.76 43.26L55.97 39.47L53.74 44.55L51 42.02L49.18 48.1L46.6 45.71L45.26 52.11L42.97 50.37L42.16 55.38L40.25 55.8L40.01 60.55L38.57 61.76L38.92 65.52L38 68Z" fill="url(#glowworm-rock)"></path><g class="rdot" data-i="0">
      <circle cx="40.71" cy="62.53" r="5.59" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="40.71" cy="62.53" r="2.15" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="1">
      <circle cx="40.73" cy="58.7" r="5.16" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="40.73" cy="58.7" r="1.99" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="2">
      <circle cx="43.77" cy="56.52" r="3.75" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="43.77" cy="56.52" r="1.44" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="3">
      <circle cx="44.68" cy="52.74" r="5.05" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="44.68" cy="52.74" r="1.94" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="4">
      <circle cx="46.24" cy="50.74" r="5.84" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M46.24 51.74L46.24 57.28" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="46.24" cy="54.34" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="46.24" cy="57.28" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="46.24" cy="50.74" r="2.24" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="5">
      <circle cx="49" cy="49.04" r="5.17" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="49" cy="49.04" r="1.99" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="6">
      <circle cx="51.57" cy="47.24" r="6.44" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M51.57 48.24L51.57 55.42" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="51.57" cy="51.74" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="51.57" cy="55.42" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="51.57" cy="47.24" r="2.48" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="7">
      <circle cx="54.44" cy="44.41" r="6.06" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="54.44" cy="44.41" r="2.33" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="8">
      <circle cx="57.46" cy="40.59" r="5.78" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M57.46 41.59L57.46 52.43" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="57.46" cy="47.1" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="57.46" cy="52.43" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="57.46" cy="40.59" r="2.22" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="9">
      <circle cx="60.27" cy="40.69" r="6.33" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="60.27" cy="40.69" r="2.44" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="10">
      <circle cx="63.33" cy="42.95" r="5.3" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M63.33 43.95L63.33 50.99" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="63.33" cy="47.37" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="63.33" cy="50.99" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="63.33" cy="42.95" r="2.04" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="11">
      <circle cx="67.05" cy="41.61" r="3.65" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="67.05" cy="41.61" r="1.4" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="12">
      <circle cx="70.67" cy="41.96" r="5.8" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M70.67 42.96L70.67 54.75" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="70.67" cy="49" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="70.67" cy="54.75" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="70.67" cy="41.96" r="2.23" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="13">
      <circle cx="73.56" cy="43.25" r="5.96" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="73.56" cy="43.25" r="2.29" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="14">
      <circle cx="77.52" cy="44.22" r="5.12" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M77.52 45.22L77.52 51.67" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="77.52" cy="48.32" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="77.52" cy="51.67" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="77.52" cy="44.22" r="1.97" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="15">
      <circle cx="78.67" cy="47.37" r="6.33" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="78.67" cy="47.37" r="2.43" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="16">
      <circle cx="81.33" cy="50.73" r="5.16" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M81.33 51.73L81.33 62.36" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="81.33" cy="57.13" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="81.33" cy="62.36" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="81.33" cy="50.73" r="1.98" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="17">
      <circle cx="82.96" cy="53.85" r="5.96" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="82.96" cy="53.85" r="2.29" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="18">
      <circle cx="86.7" cy="54.73" r="5.5" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="86.7" cy="54.73" r="2.12" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="19">
      <circle cx="87.03" cy="59.18" r="5.33" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="87.03" cy="59.18" r="2.05" fill="oklch(0.97 0.05 200)"></circle></g><g class="rdot" data-i="20">
      <circle cx="87.16" cy="63.63" r="5.5" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="87.16" cy="63.63" r="2.12" fill="oklch(0.97 0.05 200)"></circle></g>
      </g></g></g>
        <path d="M37 68L37.13 64.96L37.52 61.95L38.16 59L39.06 56.14L40.19 53.39L41.55 50.78L43.13 48.33L44.91 46.08L46.87 44.04L49 42.22L51.27 40.66L53.67 39.36L56.16 38.33L58.73 37.6L61.35 37.15L64 37L66.65 37.15L69.27 37.6L71.84 38.33L74.33 39.36L76.73 40.66L79 42.22L81.13 44.04L83.09 46.08L84.87 48.33L86.45 50.78L87.81 53.39L88.94 56.14L89.84 59L90.48 61.95L90.87 64.96L91 68L85 69L84.9 66.84L84.6 64.71L84.1 62.61L83.4 60.58L82.52 58.63L81.46 56.78L80.23 55.04L78.85 53.44L77.32 51.99L75.67 50.71L73.9 49.6L72.04 48.67L70.1 47.95L68.1 47.42L66.06 47.11L64 47L61.94 47.11L59.9 47.42L57.9 47.95L55.96 48.67L54.1 49.6L52.33 50.71L50.68 51.99L49.15 53.44L47.77 55.04L46.54 56.78L45.48 58.63L44.6 60.58L43.9 62.61L43.4 64.71L43.1 66.84L43 69Z" fill="url(#glowworm-sof)"></path><path d="M14 68L15.55 62.98L16.06 57.93L17.47 53.02L17.86 47.56L22.72 44.14L24.22 38.81L28.62 35.45L33.17 32.43L37.49 29.18L42.76 27.43L47.4 24.34L52.98 23.57L58.35 21.9L64 22.84L69.67 21.68L75.36 22.2L80.57 24.42L85.91 26.14L90.71 28.9L95.11 32.1L99.42 35.41L102.23 39.95L106.82 43.24L109.24 47.96L110.03 53.18L113.85 57.53L113.14 62.91L114 68L90 68L89.08 65.44L89.43 61.76L87.99 60.04L87.75 55.8L85.84 55.24L85.03 50.37L82.74 51.58L81.4 45.71L78.82 48.16L77 42.02L74.26 44.7L72.03 39.47L69.24 44.31L66.72 38.16L64 43.08L61.28 38.16L58.76 43.26L55.97 39.47L53.74 44.55L51 42.02L49.18 48.1L46.6 45.71L45.26 52.11L42.97 50.37L42.16 55.38L40.25 55.8L40.01 60.55L38.57 61.76L38.92 65.52L38 68Z" fill="url(#glowworm-rock)"></path><path d="M14 68L15.55 62.98L16.06 57.93L17.47 53.02L17.86 47.56L22.72 44.14L24.22 38.81L28.62 35.45L33.17 32.43L37.49 29.18L42.76 27.43L47.4 24.34L52.98 23.57L58.35 21.9L64 22.84L69.67 21.68L75.36 22.2L80.57 24.42L85.91 26.14L90.71 28.9L95.11 32.1L99.42 35.41L102.23 39.95L106.82 43.24L109.24 47.96L110.03 53.18L113.85 57.53L113.14 62.91L114 68L90 68L89.08 65.44L89.43 61.76L87.99 60.04L87.75 55.8L85.84 55.24L85.03 50.37L82.74 51.58L81.4 45.71L78.82 48.16L77 42.02L74.26 44.7L72.03 39.47L69.24 44.31L66.72 38.16L64 43.08L61.28 38.16L58.76 43.26L55.97 39.47L53.74 44.55L51 42.02L49.18 48.1L46.6 45.71L45.26 52.11L42.97 50.37L42.16 55.38L40.25 55.8L40.01 60.55L38.57 61.76L38.92 65.52L38 68Z" fill="url(#glowworm-lit)"></path><path d="M14 68L15.55 62.98L16.06 57.93L17.47 53.02L17.86 47.56L22.72 44.14L24.22 38.81L28.62 35.45L33.17 32.43L37.49 29.18L42.76 27.43L47.4 24.34L52.98 23.57L58.35 21.9L64 22.84L69.67 21.68L75.36 22.2L80.57 24.42L85.91 26.14L90.71 28.9L95.11 32.1L99.42 35.41L102.23 39.95L106.82 43.24L109.24 47.96L110.03 53.18L113.85 57.53L113.14 62.91L114 68L90 68L89.08 65.44L89.43 61.76L87.99 60.04L87.75 55.8L85.84 55.24L85.03 50.37L82.74 51.58L81.4 45.71L78.82 48.16L77 42.02L74.26 44.7L72.03 39.47L69.24 44.31L66.72 38.16L64 43.08L61.28 38.16L58.76 43.26L55.97 39.47L53.74 44.55L51 42.02L49.18 48.1L46.6 45.71L45.26 52.11L42.97 50.37L42.16 55.38L40.25 55.8L40.01 60.55L38.57 61.76L38.92 65.52L38 68Z" fill="none" stroke="url(#glowworm-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M24.4 41.1Q23.8 49.98 26 55.9Q28.2 49.98 27.6 41.1ZM32.4 34.2Q31.8 50.42 34 61.24Q36.2 50.42 35.6 34.2ZM95.4 36.44Q94.8 49.7 97 58.53Q99.2 49.7 98.6 36.44ZM103.4 44.67Q102.8 50.97 105 55.17Q107.2 50.97 106.6 44.67ZM50.4 26.34Q49.8 32.59 52 36.76Q54.2 32.59 53.6 26.34ZM76.4 26.84Q75.8 34.25 78 39.19Q80.2 34.25 79.6 26.84Z" fill="oklch(0.16 0.03 230)" opacity="0.45"></path><g class="dot" data-i="0">
      <circle cx="40.71" cy="62.53" r="5.59" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="40.71" cy="62.53" r="2.15" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="1">
      <circle cx="40.73" cy="58.7" r="5.16" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="40.73" cy="58.7" r="1.99" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="2">
      <circle cx="43.77" cy="56.52" r="3.75" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="43.77" cy="56.52" r="1.44" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="3">
      <circle cx="44.68" cy="52.74" r="5.05" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="44.68" cy="52.74" r="1.94" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="4">
      <circle cx="46.24" cy="50.74" r="5.84" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M46.24 51.74L46.24 57.28" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="46.24" cy="54.34" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="46.24" cy="57.28" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="46.24" cy="50.74" r="2.24" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="5">
      <circle cx="49" cy="49.04" r="5.17" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="49" cy="49.04" r="1.99" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="6">
      <circle cx="51.57" cy="47.24" r="6.44" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M51.57 48.24L51.57 55.42" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="51.57" cy="51.74" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="51.57" cy="55.42" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="51.57" cy="47.24" r="2.48" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="7">
      <circle cx="54.44" cy="44.41" r="6.06" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="54.44" cy="44.41" r="2.33" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="8">
      <circle cx="57.46" cy="40.59" r="5.78" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M57.46 41.59L57.46 52.43" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="57.46" cy="47.1" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="57.46" cy="52.43" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="57.46" cy="40.59" r="2.22" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="9">
      <circle cx="60.27" cy="40.69" r="6.33" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="60.27" cy="40.69" r="2.44" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="10">
      <circle cx="63.33" cy="42.95" r="5.3" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M63.33 43.95L63.33 50.99" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="63.33" cy="47.37" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="63.33" cy="50.99" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="63.33" cy="42.95" r="2.04" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="11">
      <circle cx="67.05" cy="41.61" r="3.65" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="67.05" cy="41.61" r="1.4" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="12">
      <circle cx="70.67" cy="41.96" r="5.8" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M70.67 42.96L70.67 54.75" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="70.67" cy="49" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="70.67" cy="54.75" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="70.67" cy="41.96" r="2.23" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="13">
      <circle cx="73.56" cy="43.25" r="5.96" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="73.56" cy="43.25" r="2.29" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="14">
      <circle cx="77.52" cy="44.22" r="5.12" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M77.52 45.22L77.52 51.67" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="77.52" cy="48.32" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="77.52" cy="51.67" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="77.52" cy="44.22" r="1.97" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="15">
      <circle cx="78.67" cy="47.37" r="6.33" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="78.67" cy="47.37" r="2.43" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="16">
      <circle cx="81.33" cy="50.73" r="5.16" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      <path d="M81.33 51.73L81.33 62.36" stroke="oklch(0.86 0.14 205)" stroke-width="1.4" stroke-linecap="round" opacity="0.7"></path><circle cx="81.33" cy="57.13" r="1.1" fill="oklch(0.97 0.05 200)"></circle><circle cx="81.33" cy="62.36" r="1.4" fill="oklch(0.97 0.05 200)"></circle>
      <circle cx="81.33" cy="50.73" r="1.98" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="17">
      <circle cx="82.96" cy="53.85" r="5.96" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="82.96" cy="53.85" r="2.29" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="18">
      <circle cx="86.7" cy="54.73" r="5.5" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="86.7" cy="54.73" r="2.12" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="19">
      <circle cx="87.03" cy="59.18" r="5.33" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="87.03" cy="59.18" r="2.05" fill="oklch(0.97 0.05 200)"></circle></g><g class="dot" data-i="20">
      <circle cx="87.16" cy="63.63" r="5.5" fill="oklch(0.86 0.14 205)" opacity="0.55" filter="url(#glowworm-g)"></circle>
      
      <circle cx="87.16" cy="63.63" r="2.12" fill="oklch(0.97 0.05 200)"></circle></g>
        <ellipse cx="64" cy="68" rx="52" ry="2.2" fill="oklch(0.86 0.14 205)" opacity="0.35" filter="url(#glowworm-g)"></ellipse>
        <ellipse class="drop" cx="64" cy="30" rx="1.4" ry="2.2" fill="oklch(0.97 0.05 200)" opacity="0"></ellipse>
      <ellipse class="ring" cx="64" cy="68" rx="1" ry="0.4" fill="none" stroke="oklch(0.86 0.14 205)" stroke-width="1.6" opacity="0"></ellipse><ellipse class="ring" cx="64" cy="68" rx="1" ry="0.4" fill="none" stroke="oklch(0.86 0.14 205)" stroke-width="1.6" opacity="0"></ellipse>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'glowworm');
  // Glowworm cave: a limestone arch with glowworms, doubled in black water (icon spike glowworm-1, A).
  // Play: a drop falls from the crown, rings spread, the double shivers, the worms near it dim. Rest: they glow again.
  {
    const svg = $('glowworm').querySelector('svg');
    const dots = [...svg.querySelectorAll('.dot')], rdots = [...svg.querySelectorAll('.rdot')];
    const drop = svg.querySelector('.drop'), rings = svg.querySelectorAll('.ring'), dbl = svg.querySelector('.dbl'), bars = svg.querySelector('.bars');
    const pos = dots.map(g => { const c = g.lastElementChild; return [+c.getAttribute('cx'), +c.getAttribute('cy')]; });
    const y0 = +drop.getAttribute('cy');
    // The plink is a sound: the worms near the crown dim, then come back one by one.
    const dim = () => pos.forEach(([x, y], i) => {
      const d = Math.hypot(x - 64, y - 38), o = Math.max(0.15, 1 - 0.7 * Math.exp(-(d * d) / 500));
      gsap.to([dots[i], rdots[i]], { opacity: o, duration: 0.25 + d / 120, overwrite: true });
      gsap.to([dots[i], rdots[i]], { opacity: 1, duration: 1.2 + Math.random() * 1.4, delay: 0.9 + d / 60, ease: 'power1.in' });
    });
    let tl = null;
    toys.glowworm = {
      play() {
        tl?.kill();
        tl = gsap.timeline({ repeat: -1, repeatDelay: 1.1 });
        tl.set(drop, { attr: { cy: y0 }, opacity: 1 })
          .to(drop, { attr: { cy: y0 + 37 }, duration: 0.42, ease: 'power2.in' })
          .set(drop, { opacity: 0 })
          .call(dim)
          .fromTo(rings, { attr: { rx: 1, ry: 0.4 }, opacity: 0.9 }, { attr: { rx: 34, ry: 6 }, opacity: 0, duration: 1.3, stagger: 0.18, ease: 'power1.out' }, '<')
          .fromTo(dbl, { x: 0 }, { keyframes: { x: [1.6, -1.4, 1, -0.6, 0] }, duration: 1.1, ease: 'none' }, '<')
          .fromTo(bars, { y: 0 }, { y: -3, duration: 1.3, ease: 'power1.out' }, '<');
        return tl;
      },
      rest() {
        tl?.kill();
        tl = null;
        gsap.set(drop, { opacity: 0 });
        gsap.to(dbl, { x: 0, duration: 0.4, overwrite: true });
        gsap.to(bars, { y: 0, duration: 0.4, overwrite: true });
        gsap.to([...dots, ...rdots], { opacity: 1, duration: 1.4, stagger: { each: 0.05, from: 'random' }, overwrite: true });
      },
    };
  }
  return toys["glowworm"];
}
