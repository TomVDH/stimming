// The shared defs the menu icons paint with: rim, lit, gray, grain and a few icon defs.
// A copy of <svg class="defs"> in index.html; keep both the same.
export const DEFS = `
  <defs>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.62"/>
      <stop offset="0.5" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="lit" cx="0.32" cy="0.26" r="0.7">
      <stop offset="0" stop-color="#fff" stop-opacity="0.38"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="m-goo" gradientUnits="userSpaceOnUse" x1="24" y1="40" x2="100" y2="104">
      <stop offset="0" style="stop-color: oklch(0.8 0.11 305)"/>
      <stop offset="1" style="stop-color: oklch(0.64 0.17 330)"/>
    </linearGradient>
    <linearGradient id="g-morph" x1="0" y1="0" x2="1" y2="1">
      <stop id="morph-a" offset="0" style="stop-color: #f7b65b"/>
      <stop id="morph-b" offset="1" style="stop-color: #d23c34"/>
    </linearGradient>
    <linearGradient id="g-blob" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: #f7a1c4"/>
      <stop offset="1" style="stop-color: #d63b6e"/>
    </linearGradient>
    <linearGradient id="g-knob" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.89 0.13 88)"/>
      <stop offset="1" style="stop-color: oklch(0.64 0.17 48)"/>
    </linearGradient>
    <linearGradient id="g-cell" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.92 0.1 165)"/>
      <stop offset="1" style="stop-color: oklch(0.64 0.13 225)"/>
    </linearGradient>
    <linearGradient id="g-sand" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.9 0.05 85)"/>
      <stop offset="1" style="stop-color: oklch(0.76 0.07 62)"/>
    </linearGradient>
    <linearGradient id="g-stone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.5 0.015 250)"/>
      <stop offset="1" style="stop-color: oklch(0.22 0.01 260)"/>
    </linearGradient>
    <linearGradient id="g-fire" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" style="stop-color: oklch(0.9 0.14 85)"/>
      <stop offset="0.45" style="stop-color: oklch(0.74 0.19 55)"/>
      <stop offset="1" style="stop-color: oklch(0.56 0.21 30)"/>
    </linearGradient>
    <linearGradient id="g-fire-core" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" style="stop-color: oklch(0.98 0.05 95)"/>
      <stop offset="1" style="stop-color: oklch(0.88 0.15 80)"/>
    </linearGradient>
    <linearGradient id="g-slime" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.72 0.2 318)"/>
      <stop offset="1" style="stop-color: oklch(0.52 0.24 296)"/>
    </linearGradient>
    <radialGradient id="g-ball" cx="0.36" cy="0.3" r="0.72">
      <stop offset="0" style="stop-color: oklch(0.98 0.004 260)"/>
      <stop offset="0.38" style="stop-color: oklch(0.72 0.01 260)"/>
      <stop offset="1" style="stop-color: oklch(0.3 0.012 260)"/>
    </radialGradient>
    <linearGradient id="g-lid" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.9 0.08 220)"/>
      <stop offset="1" style="stop-color: oklch(0.76 0.1 232)"/>
    </linearGradient>
    <linearGradient id="g-shell" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.66 0.16 260)"/>
      <stop offset="1" style="stop-color: oklch(0.48 0.17 266)"/>
    </linearGradient>
    <linearGradient id="g-ferro" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color: oklch(0.46 0.03 270)"/>
      <stop offset="1" style="stop-color: oklch(0.12 0.01 270)"/>
    </linearGradient>
    <!-- The accretion disk: hot white inside, gold, then ember at the edge. -->
    <radialGradient id="g-gx-disk">
      <stop offset="0.36" style="stop-color: oklch(0.98 0.03 235)"/>
      <stop offset="0.52" style="stop-color: oklch(0.93 0.08 88)"/>
      <stop offset="0.78" style="stop-color: oklch(0.78 0.14 66)"/>
      <stop offset="1" style="stop-color: oklch(0.56 0.15 42)"/>
    </radialGradient>
    <linearGradient id="g-gx-jet" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" style="stop-color: oklch(0.95 0.05 230)"/>
      <stop offset="1" style="stop-color: oklch(0.8 0.1 250)" stop-opacity="0"/>
    </linearGradient>
    <!-- The back clip keeps the disk's far half; the front clip keeps the near half. -->
    <clipPath id="c-gx-back"><rect x="8" y="30" width="112" height="34"/></clipPath>
    <clipPath id="c-gx-front"><rect x="8" y="64" width="112" height="34"/></clipPath>
    <linearGradient id="g-soap" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.92 0.06 350)"/>
      <stop offset="1" style="stop-color: oklch(0.78 0.11 345)"/>
    </linearGradient>
    <linearGradient id="g-tape" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color: oklch(0.64 0.12 200)"/>
      <stop offset="1" style="stop-color: oklch(0.48 0.12 215)"/>
    </linearGradient>
    <linearGradient id="g-film" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.8 0.15 340)"/>
      <stop offset="0.5" style="stop-color: oklch(0.9 0.13 90)"/>
      <stop offset="1" style="stop-color: oklch(0.84 0.11 200)"/>
    </linearGradient>
    <linearGradient id="g-top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.8 0.15 45)"/>
      <stop offset="1" style="stop-color: oklch(0.55 0.2 25)"/>
    </linearGradient>
    <radialGradient id="g-plasma" cx="0.5" cy="0.5" r="0.55">
      <stop offset="0" style="stop-color: oklch(0.46 0.17 305)"/>
      <stop offset="1" style="stop-color: oklch(0.18 0.06 285)"/>
    </radialGradient>
    <linearGradient id="g-marble" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.97 0.02 90)"/>
      <stop offset="1" style="stop-color: oklch(0.88 0.04 80)"/>
    </linearGradient>
    <linearGradient id="g-pool" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.8 0.12 192)"/>
      <stop offset="1" style="stop-color: oklch(0.5 0.13 235)"/>
    </linearGradient>
    <linearGradient id="g-k1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.78 0.16 350)"/>
      <stop offset="1" style="stop-color: oklch(0.55 0.21 305)"/>
    </linearGradient>
    <linearGradient id="g-k2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.86 0.12 175)"/>
      <stop offset="1" style="stop-color: oklch(0.58 0.15 240)"/>
    </linearGradient>
    <linearGradient id="g-k3" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.92 0.14 95)"/>
      <stop offset="1" style="stop-color: oklch(0.72 0.18 50)"/>
    </linearGradient>
    <linearGradient id="g-plate" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.44 0.02 250)"/>
      <stop offset="1" style="stop-color: oklch(0.24 0.015 260)"/>
    </linearGradient>
    <linearGradient id="g-prism" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.94 0.04 210)"/>
      <stop offset="1" style="stop-color: oklch(0.72 0.09 250)"/>
    </linearGradient>
    <radialGradient id="g-globe" cx="0.4" cy="0.35" r="0.7">
      <stop offset="0" style="stop-color: oklch(0.66 0.09 235)"/>
      <stop offset="1" style="stop-color: oklch(0.36 0.09 258)"/>
    </radialGradient>
    <linearGradient id="g-wood" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.56 0.08 55)"/>
      <stop offset="1" style="stop-color: oklch(0.36 0.06 45)"/>
    </linearGradient>
    <linearGradient id="g-dusk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color: oklch(0.82 0.12 62)"/>
      <stop offset="1" style="stop-color: oklch(0.46 0.15 305)"/>
    </linearGradient>
    <linearGradient id="g-frostglass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.4 0.09 245)"/>
      <stop offset="1" style="stop-color: oklch(0.2 0.05 262)"/>
    </linearGradient>
    <linearGradient id="g-brass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.88 0.12 92)"/>
      <stop offset="1" style="stop-color: oklch(0.62 0.12 68)"/>
    </linearGradient>
    <linearGradient id="g-steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.88 0.01 250)"/>
      <stop offset="1" style="stop-color: oklch(0.56 0.02 255)"/>
    </linearGradient>
    <linearGradient id="g-paper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.97 0.015 90)"/>
      <stop offset="1" style="stop-color: oklch(0.9 0.03 85)"/>
    </linearGradient>
    <linearGradient id="g-flap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color: oklch(0.34 0.012 260)"/>
      <stop offset="1" style="stop-color: oklch(0.22 0.01 260)"/>
    </linearGradient>
    <clipPath id="mb-clip"><rect x="22" y="34" width="52" height="60" rx="10"/></clipPath>
    <radialGradient id="g-sun" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" style="stop-color: oklch(0.95 0.1 95)"/>
      <stop offset="1" style="stop-color: oklch(0.72 0.18 55)"/>
    </radialGradient>
    <!-- Brut style: neutral grey shading and fine grain. -->
    <linearGradient id="g-gray" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: oklch(0.9 0.004 275)"/>
      <stop offset="1" style="stop-color: oklch(0.5 0.008 275)"/>
    </linearGradient>
    <filter id="grain" filterUnits="userSpaceOnUse" x="-8" y="-8" width="144" height="144">
      <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" result="noise"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.25" result="specks"/>
      <feComposite in="specks" in2="SourceGraphic" operator="in" result="grit"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="grit"/></feMerge>
    </filter>
    <radialGradient id="g-pin" cx="0.36" cy="0.3" r="0.72">
      <stop offset="0" style="stop-color: oklch(0.98 0.02 215)"/>
      <stop offset="0.45" style="stop-color: oklch(0.84 0.09 225)"/>
      <stop offset="1" style="stop-color: oklch(0.6 0.13 245)"/>
    </radialGradient>
    <linearGradient id="g-pinframe" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.7"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0.2"/>
    </linearGradient>
    <clipPath id="tray-clip"><rect x="12" y="20" width="104" height="88" rx="18"/></clipPath>
  </defs>
`;
