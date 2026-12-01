// Menu icon: greenwave. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"11.65 -2.35 118.69 118.69"};

export const markup = `<defs><linearGradient id="greenwave-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="greenwave-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="greenwave-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"></feGaussianBlur></filter><filter id="greenwave-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="greenwave-w" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"></feGaussianBlur></filter>
          <linearGradient id="greenwave-house" x1="0.1" y1="0" x2="0.7" y2="1"><stop offset="0" style="stop-color: oklch(0.46 0.03 225); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.28 0.022 235); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.16 0.015 245); stop-opacity: 1"></stop></linearGradient><linearGradient id="greenwave-top" x1="0" y1="1" x2="0.3" y2="0"><stop offset="0" style="stop-color: oklch(0.56 0.03 220); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.38 0.025 230); stop-opacity: 1"></stop></linearGradient>
          <linearGradient id="greenwave-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.22 0.018 240); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.12 0.012 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="greenwave-visor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.5 0.03 222); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.18 0.015 245); stop-opacity: 1"></stop></linearGradient>
          <radialGradient id="greenwave-r0" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.36 0.1 25); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.17 0.05 25); stop-opacity: 1"></stop></radialGradient><radialGradient id="greenwave-r1" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.96 0.05 50); stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.7 0.23 30); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.5 0.2 25); stop-opacity: 1"></stop></radialGradient><radialGradient id="greenwave-rs" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.66 0.23 28); stop-opacity: 0.7"></stop><stop offset="0.45" style="stop-color: oklch(0.66 0.23 28); stop-opacity: 0.22"></stop><stop offset="1" style="stop-color: oklch(0.66 0.23 28); stop-opacity: 0"></stop></radialGradient><radialGradient id="greenwave-rh" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.66 0.23 28); stop-opacity: 0.85"></stop><stop offset="0.5" style="stop-color: oklch(0.66 0.23 28); stop-opacity: 0.3"></stop><stop offset="1" style="stop-color: oklch(0.66 0.23 28); stop-opacity: 0"></stop></radialGradient><radialGradient id="greenwave-a0" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.42 0.09 75); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.05 65); stop-opacity: 1"></stop></radialGradient><radialGradient id="greenwave-a1" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.98 0.06 95); stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.86 0.17 78); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.66 0.16 62); stop-opacity: 1"></stop></radialGradient><radialGradient id="greenwave-as" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.82 0.17 75); stop-opacity: 0.7"></stop><stop offset="0.45" style="stop-color: oklch(0.82 0.17 75); stop-opacity: 0.22"></stop><stop offset="1" style="stop-color: oklch(0.82 0.17 75); stop-opacity: 0"></stop></radialGradient><radialGradient id="greenwave-ah" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.82 0.17 75); stop-opacity: 0.85"></stop><stop offset="0.5" style="stop-color: oklch(0.82 0.17 75); stop-opacity: 0.3"></stop><stop offset="1" style="stop-color: oklch(0.82 0.17 75); stop-opacity: 0"></stop></radialGradient><radialGradient id="greenwave-g0" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.36 0.07 155); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.16 0.04 165); stop-opacity: 1"></stop></radialGradient><radialGradient id="greenwave-g1" cx="0.42" cy="0.4" r="0.62"><stop offset="0" style="stop-color: oklch(0.99 0.06 150); stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.86 0.2 150); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.17 152); stop-opacity: 1"></stop></radialGradient><radialGradient id="greenwave-gs" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.8 0.2 150); stop-opacity: 0.7"></stop><stop offset="0.45" style="stop-color: oklch(0.8 0.2 150); stop-opacity: 0.22"></stop><stop offset="1" style="stop-color: oklch(0.8 0.2 150); stop-opacity: 0"></stop></radialGradient><radialGradient id="greenwave-gh" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.8 0.2 150); stop-opacity: 0.85"></stop><stop offset="0.5" style="stop-color: oklch(0.8 0.2 150); stop-opacity: 0.3"></stop><stop offset="1" style="stop-color: oklch(0.8 0.2 150); stop-opacity: 0"></stop></radialGradient></defs><circle data-h="0" data-c="r" cx="36" cy="43" r="26" fill="url(#greenwave-rh)" filter="url(#greenwave-h)" opacity="0"></circle><circle data-h="0" data-c="a" cx="36" cy="69" r="26" fill="url(#greenwave-ah)" filter="url(#greenwave-h)" opacity="0"></circle><circle data-h="0" data-c="g" cx="36" cy="95" r="26" fill="url(#greenwave-gh)" filter="url(#greenwave-h)" opacity="1"></circle><circle data-h="1" data-c="r" cx="79" cy="29.54" r="19.24" fill="url(#greenwave-rh)" filter="url(#greenwave-h)" opacity="0"></circle><circle data-h="1" data-c="a" cx="79" cy="48.78" r="19.24" fill="url(#greenwave-ah)" filter="url(#greenwave-h)" opacity="0"></circle><circle data-h="1" data-c="g" cx="79" cy="68.02" r="19.24" fill="url(#greenwave-gh)" filter="url(#greenwave-h)" opacity="1"></circle><circle data-h="2" data-c="r" cx="109" cy="19.34" r="14.04" fill="url(#greenwave-rh)" filter="url(#greenwave-h)" opacity="0"></circle><circle data-h="2" data-c="a" cx="109" cy="33.38" r="14.04" fill="url(#greenwave-ah)" filter="url(#greenwave-h)" opacity="0"></circle><circle data-h="2" data-c="g" cx="109" cy="47.42" r="14.04" fill="url(#greenwave-gh)" filter="url(#greenwave-h)" opacity="1"></circle><g class="head" data-n="2" data-o="109 8">
        <path d="M107.38 8H110.62Q111.7 8 111.7 9.08V12.86Q111.7 13.94 110.62 13.94H107.38Q106.3 13.94 106.3 12.86V9.08Q106.3 8 107.38 8Z" fill="url(#greenwave-side)"></path><path d="M107.38 8H110.62Q111.7 8 111.7 9.08V12.86Q111.7 13.94 110.62 13.94H107.38Q106.3 13.94 106.3 12.86V9.08Q106.3 8 107.38 8Z" fill="url(#greenwave-lit)"></path>
        <path d="M108.46 9.62H117.1Q120.88 9.62 120.88 13.4V47.96Q120.88 51.74 117.1 51.74H108.46Q104.68 51.74 104.68 47.96V13.4Q104.68 9.62 108.46 9.62Z" fill="url(#greenwave-side)"></path>
        <path d="M104.68 12.32L108.46 9.62L117.1 9.62L113.32 12.32Z" fill="url(#greenwave-top)"></path>
        <path d="M117.1 16.1L120.88 13.4L120.88 47.96L117.1 50.66Z" fill="url(#greenwave-side)"></path>
        <path d="M104.68 12.32H113.32Q117.1 12.32 117.1 16.1V50.66Q117.1 54.44 113.32 54.44H104.68Q100.9 54.44 100.9 50.66V16.1Q100.9 12.32 104.68 12.32Z" fill="url(#greenwave-house)"></path><path d="M104.68 12.32H113.32Q117.1 12.32 117.1 16.1V50.66Q117.1 54.44 113.32 54.44H104.68Q100.9 54.44 100.9 50.66V16.1Q100.9 12.32 104.68 12.32Z" fill="url(#greenwave-lit)"></path><path d="M104.68 12.32H113.32Q117.1 12.32 117.1 16.1V50.66Q117.1 54.44 113.32 54.44H104.68Q100.9 54.44 100.9 50.66V16.1Q100.9 12.32 104.68 12.32Z" fill="none" stroke="url(#greenwave-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M104.68 12.32H113.32Q117.1 12.32 117.1 16.1V50.66Q117.1 54.44 113.32 54.44H104.68Q100.9 54.44 100.9 50.66V16.1Q100.9 12.32 104.68 12.32Z" fill="oklch(0.16 0.012 275)" opacity="0.28"></path><path d="M104.68 12.32L108.46 9.62L117.1 9.62L113.32 12.32Z" fill="oklch(0.16 0.012 275)" opacity="0.28"></path><path d="M117.1 16.1L120.88 13.4L120.88 47.96L117.1 50.66Z" fill="oklch(0.16 0.012 275)" opacity="0.28"></path>
        
        <circle cx="109" cy="19.34" r="5.18" fill="url(#greenwave-r0)"></circle>
        <g data-h="2" data-c="r" opacity="0"><circle cx="109" cy="19.34" r="11.4" fill="url(#greenwave-rs)"></circle><circle cx="109" cy="19.34" r="5.18" fill="url(#greenwave-r1)"></circle></g>
        <ellipse cx="107.13" cy="17.27" rx="1.66" ry="0.93" transform="rotate(-32 107.13 17.27)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M102.12 17.32A7.05 7.36 0 0 1 115.88 17.32L114.26 18.16A5.39 5.39 0 0 0 103.74 18.16Z" fill="url(#greenwave-visor)"></path>
        <path d="M102.12 17.32A7.05 7.36 0 0 1 115.88 17.32L114.26 18.16A5.39 5.39 0 0 0 103.74 18.16Z" fill="url(#greenwave-lit)"></path>
        <circle cx="109" cy="33.38" r="5.18" fill="url(#greenwave-a0)"></circle>
        <g data-h="2" data-c="a" opacity="0"><circle cx="109" cy="33.38" r="11.4" fill="url(#greenwave-as)"></circle><circle cx="109" cy="33.38" r="5.18" fill="url(#greenwave-a1)"></circle></g>
        <ellipse cx="107.13" cy="31.31" rx="1.66" ry="0.93" transform="rotate(-32 107.13 31.31)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M102.12 31.36A7.05 7.36 0 0 1 115.88 31.36L114.26 32.2A5.39 5.39 0 0 0 103.74 32.2Z" fill="url(#greenwave-visor)"></path>
        <path d="M102.12 31.36A7.05 7.36 0 0 1 115.88 31.36L114.26 32.2A5.39 5.39 0 0 0 103.74 32.2Z" fill="url(#greenwave-lit)"></path>
        <circle cx="109" cy="47.42" r="5.18" fill="url(#greenwave-g0)"></circle>
        <g data-h="2" data-c="g" opacity="1"><circle cx="109" cy="47.42" r="11.4" fill="url(#greenwave-gs)"></circle><circle cx="109" cy="47.42" r="5.18" fill="url(#greenwave-g1)"></circle></g>
        <ellipse cx="107.13" cy="45.35" rx="1.66" ry="0.93" transform="rotate(-32 107.13 45.35)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M102.12 45.4A7.05 7.36 0 0 1 115.88 45.4L114.26 46.24A5.39 5.39 0 0 0 103.74 46.24Z" fill="url(#greenwave-visor)"></path>
        <path d="M102.12 45.4A7.05 7.36 0 0 1 115.88 45.4L114.26 46.24A5.39 5.39 0 0 0 103.74 46.24Z" fill="url(#greenwave-lit)"></path>
      </g><g class="head" data-n="1" data-o="79 14">
        <path d="M76.78 14H81.22Q82.7 14 82.7 15.48V20.66Q82.7 22.14 81.22 22.14H76.78Q75.3 22.14 75.3 20.66V15.48Q75.3 14 76.78 14Z" fill="url(#greenwave-side)"></path><path d="M76.78 14H81.22Q82.7 14 82.7 15.48V20.66Q82.7 22.14 81.22 22.14H76.78Q75.3 22.14 75.3 20.66V15.48Q75.3 14 76.78 14Z" fill="url(#greenwave-lit)"></path>
        <path d="M78.26 16.22H90.1Q95.28 16.22 95.28 21.4V68.76Q95.28 73.94 90.1 73.94H78.26Q73.08 73.94 73.08 68.76V21.4Q73.08 16.22 78.26 16.22Z" fill="url(#greenwave-side)"></path>
        <path d="M73.08 19.92L78.26 16.22L90.1 16.22L84.92 19.92Z" fill="url(#greenwave-top)"></path>
        <path d="M90.1 25.1L95.28 21.4L95.28 68.76L90.1 72.46Z" fill="url(#greenwave-side)"></path>
        <path d="M73.08 19.92H84.92Q90.1 19.92 90.1 25.1V72.46Q90.1 77.64 84.92 77.64H73.08Q67.9 77.64 67.9 72.46V25.1Q67.9 19.92 73.08 19.92Z" fill="url(#greenwave-house)"></path><path d="M73.08 19.92H84.92Q90.1 19.92 90.1 25.1V72.46Q90.1 77.64 84.92 77.64H73.08Q67.9 77.64 67.9 72.46V25.1Q67.9 19.92 73.08 19.92Z" fill="url(#greenwave-lit)"></path><path d="M73.08 19.92H84.92Q90.1 19.92 90.1 25.1V72.46Q90.1 77.64 84.92 77.64H73.08Q67.9 77.64 67.9 72.46V25.1Q67.9 19.92 73.08 19.92Z" fill="none" stroke="url(#greenwave-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M73.08 19.92H84.92Q90.1 19.92 90.1 25.1V72.46Q90.1 77.64 84.92 77.64H73.08Q67.9 77.64 67.9 72.46V25.1Q67.9 19.92 73.08 19.92Z" fill="oklch(0.16 0.012 275)" opacity="0.14"></path><path d="M73.08 19.92L78.26 16.22L90.1 16.22L84.92 19.92Z" fill="oklch(0.16 0.012 275)" opacity="0.14"></path><path d="M90.1 25.1L95.28 21.4L95.28 68.76L90.1 72.46Z" fill="oklch(0.16 0.012 275)" opacity="0.14"></path>
        
        <circle cx="79" cy="29.54" r="7.1" fill="url(#greenwave-r0)"></circle>
        <g data-h="1" data-c="r" opacity="0"><circle cx="79" cy="29.54" r="15.63" fill="url(#greenwave-rs)"></circle><circle cx="79" cy="29.54" r="7.1" fill="url(#greenwave-r1)"></circle></g>
        <ellipse cx="76.44" cy="26.7" rx="2.27" ry="1.28" transform="rotate(-32 76.44 26.7)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M69.57 26.77A9.66 10.09 0 0 1 88.43 26.77L86.21 27.93A7.39 7.39 0 0 0 71.79 27.93Z" fill="url(#greenwave-visor)"></path>
        <path d="M69.57 26.77A9.66 10.09 0 0 1 88.43 26.77L86.21 27.93A7.39 7.39 0 0 0 71.79 27.93Z" fill="url(#greenwave-lit)"></path>
        <circle cx="79" cy="48.78" r="7.1" fill="url(#greenwave-a0)"></circle>
        <g data-h="1" data-c="a" opacity="0"><circle cx="79" cy="48.78" r="15.63" fill="url(#greenwave-as)"></circle><circle cx="79" cy="48.78" r="7.1" fill="url(#greenwave-a1)"></circle></g>
        <ellipse cx="76.44" cy="45.94" rx="2.27" ry="1.28" transform="rotate(-32 76.44 45.94)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M69.57 46.01A9.66 10.09 0 0 1 88.43 46.01L86.21 47.17A7.39 7.39 0 0 0 71.79 47.17Z" fill="url(#greenwave-visor)"></path>
        <path d="M69.57 46.01A9.66 10.09 0 0 1 88.43 46.01L86.21 47.17A7.39 7.39 0 0 0 71.79 47.17Z" fill="url(#greenwave-lit)"></path>
        <circle cx="79" cy="68.02" r="7.1" fill="url(#greenwave-g0)"></circle>
        <g data-h="1" data-c="g" opacity="1"><circle cx="79" cy="68.02" r="15.63" fill="url(#greenwave-gs)"></circle><circle cx="79" cy="68.02" r="7.1" fill="url(#greenwave-g1)"></circle></g>
        <ellipse cx="76.44" cy="65.18" rx="2.27" ry="1.28" transform="rotate(-32 76.44 65.18)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M69.57 65.25A9.66 10.09 0 0 1 88.43 65.25L86.21 66.41A7.39 7.39 0 0 0 71.79 66.41Z" fill="url(#greenwave-visor)"></path>
        <path d="M69.57 65.25A9.66 10.09 0 0 1 88.43 65.25L86.21 66.41A7.39 7.39 0 0 0 71.79 66.41Z" fill="url(#greenwave-lit)"></path>
      </g><g class="head" data-n="0" data-o="36 22">
        <path d="M33 22H39Q41 22 41 24V31Q41 33 39 33H33Q31 33 31 31V24Q31 22 33 22Z" fill="url(#greenwave-side)"></path><path d="M33 22H39Q41 22 41 24V31Q41 33 39 33H33Q31 33 31 31V24Q31 22 33 22Z" fill="url(#greenwave-lit)"></path>
        <path d="M35 25H51Q58 25 58 32V96Q58 103 51 103H35Q28 103 28 96V32Q28 25 35 25Z" fill="url(#greenwave-side)"></path>
        <path d="M28 30L35 25L51 25L44 30Z" fill="url(#greenwave-top)"></path>
        <path d="M51 37L58 32L58 96L51 101Z" fill="url(#greenwave-side)"></path>
        <path d="M28 30H44Q51 30 51 37V101Q51 108 44 108H28Q21 108 21 101V37Q21 30 28 30Z" fill="url(#greenwave-house)"></path><path d="M28 30H44Q51 30 51 37V101Q51 108 44 108H28Q21 108 21 101V37Q21 30 28 30Z" fill="url(#greenwave-lit)"></path><path d="M28 30H44Q51 30 51 37V101Q51 108 44 108H28Q21 108 21 101V37Q21 30 28 30Z" fill="none" stroke="url(#greenwave-rim)" stroke-width="2" stroke-linejoin="round"></path>
        
        
        <circle cx="36" cy="43" r="9.6" fill="url(#greenwave-r0)"></circle>
        <g data-h="0" data-c="r" opacity="0"><circle cx="36" cy="43" r="21.12" fill="url(#greenwave-rs)"></circle><circle cx="36" cy="43" r="9.6" fill="url(#greenwave-r1)"></circle></g>
        <ellipse cx="32.54" cy="39.16" rx="3.07" ry="1.73" transform="rotate(-32 32.54 39.16)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M23.26 39.26A13.06 13.63 0 0 1 48.74 39.26L45.74 40.82A9.98 9.98 0 0 0 26.26 40.82Z" fill="url(#greenwave-visor)"></path>
        <path d="M23.26 39.26A13.06 13.63 0 0 1 48.74 39.26L45.74 40.82A9.98 9.98 0 0 0 26.26 40.82Z" fill="url(#greenwave-lit)"></path>
        <circle cx="36" cy="69" r="9.6" fill="url(#greenwave-a0)"></circle>
        <g data-h="0" data-c="a" opacity="0"><circle cx="36" cy="69" r="21.12" fill="url(#greenwave-as)"></circle><circle cx="36" cy="69" r="9.6" fill="url(#greenwave-a1)"></circle></g>
        <ellipse cx="32.54" cy="65.16" rx="3.07" ry="1.73" transform="rotate(-32 32.54 65.16)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M23.26 65.26A13.06 13.63 0 0 1 48.74 65.26L45.74 66.82A9.98 9.98 0 0 0 26.26 66.82Z" fill="url(#greenwave-visor)"></path>
        <path d="M23.26 65.26A13.06 13.63 0 0 1 48.74 65.26L45.74 66.82A9.98 9.98 0 0 0 26.26 66.82Z" fill="url(#greenwave-lit)"></path>
        <circle cx="36" cy="95" r="9.6" fill="url(#greenwave-g0)"></circle>
        <g data-h="0" data-c="g" opacity="1"><circle cx="36" cy="95" r="21.12" fill="url(#greenwave-gs)"></circle><circle cx="36" cy="95" r="9.6" fill="url(#greenwave-g1)"></circle></g>
        <ellipse cx="32.54" cy="91.16" rx="3.07" ry="1.73" transform="rotate(-32 32.54 91.16)" fill="#fff" opacity="0.55"></ellipse>
        <path d="M23.26 91.26A13.06 13.63 0 0 1 48.74 91.26L45.74 92.82A9.98 9.98 0 0 0 26.26 92.82Z" fill="url(#greenwave-visor)"></path>
        <path d="M23.26 91.26A13.06 13.63 0 0 1 48.74 91.26L45.74 92.82A9.98 9.98 0 0 0 26.26 92.82Z" fill="url(#greenwave-lit)"></path>
      </g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'greenwave');
  // Green wave: three signal heads step back up the avenue (icon spike greenwave-1, A).
  // Play turns the heads amber, then red, one after another.
  // Then the green runs from the near head to the far one.
  // The heads swing a little on their hangers. Rest shows green again.
  {
    const svg = $('greenwave').querySelector('svg');
    const heads = [...svg.querySelectorAll('.head')];
    const sel = (h, c) => svg.querySelectorAll(`[data-h="${h}"][data-c="${c}"]`);
    let tl = null;
    toys.greenwave = {
      play() {
        if (tl) tl.kill();
        tl = gsap.timeline({ repeat: -1, repeatDelay: 0.3 });
        for (let h = 0; h < 3; h++) {
          tl.set(sel(h, 'g'), { opacity: 0 }, 0.2 + h * 0.22).set(sel(h, 'a'), { opacity: 1 }, 0.2 + h * 0.22)
            .set(sel(h, 'a'), { opacity: 0 }, 0.8 + h * 0.22).set(sel(h, 'r'), { opacity: 1 }, 0.8 + h * 0.22)
            .set(sel(h, 'r'), { opacity: 0 }, 1.9 + h * 0.34)
            .fromTo(sel(h, 'g'), { opacity: 0.2, scale: 0.7, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2.4)' }, 1.9 + h * 0.34);
        }
        // Each head swings once as its green comes on; near heads swing more.
        heads.forEach(g => tl.fromTo(g, { rotation: 0, svgOrigin: g.dataset.o }, { keyframes: { rotation: [-4 * (1 - g.dataset.n * 0.28), 2, 0] }, svgOrigin: g.dataset.o, duration: 0.9, ease: 'sine.inOut' }, 1.9 + g.dataset.n * 0.34));
        tl.to({}, { duration: 1.2 });
        return tl;
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        for (let h = 0; h < 3; h++) {
          gsap.to([...sel(h, 'r'), ...sel(h, 'a')], { opacity: 0, duration: 0.25, overwrite: true });
          gsap.to(sel(h, 'g'), { opacity: 1, scale: 1, duration: 0.3, overwrite: true });
        }
        heads.forEach(g => gsap.to(g, { rotation: 0, svgOrigin: g.dataset.o, duration: 0.5, ease: 'power2.out', overwrite: true }));
      },
    };
  }
  return toys["greenwave"];
}
