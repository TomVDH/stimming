// Menu icon: sequin. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
                <clipPath id="sequin-clip"><rect x="16" y="16" width="92" height="92"/></clipPath>
                <rect x="16" y="16" width="92" height="92" fill="oklch(0.16 0.012 300)"/>
                <g clip-path="url(#sequin-clip)">
                  <g id="sequin-field" fill="oklch(0.74 0.12 190)" stroke="oklch(0.16 0.012 300)" stroke-width="1.4">
                    <circle cx="5" cy="113" r="7.6"/>
                    <circle class="sq-b" cx="19" cy="113" r="7.6"/>
                    <circle cx="33" cy="113" r="7.6"/>
                    <circle cx="47" cy="113" r="7.6"/>
                    <circle cx="61" cy="113" r="7.6"/>
                    <circle cx="75" cy="113" r="7.6"/>
                    <circle cx="89" cy="113" r="7.6"/>
                    <circle cx="103" cy="113" r="7.6"/>
                    <circle cx="117" cy="113" r="7.6"/>
                    <circle class="sq-b" cx="12" cy="102" r="7.6"/>
                    <circle class="sq-b" cx="26" cy="102" r="7.6"/>
                    <circle cx="40" cy="102" r="7.6"/>
                    <circle cx="54" cy="102" r="7.6"/>
                    <circle cx="68" cy="102" r="7.6"/>
                    <circle cx="82" cy="102" r="7.6"/>
                    <circle cx="96" cy="102" r="7.6"/>
                    <circle cx="110" cy="102" r="7.6"/>
                    <circle cx="5" cy="91" r="7.6"/>
                    <circle class="sq-b" cx="19" cy="91" r="7.6"/>
                    <circle class="sq-b" cx="33" cy="91" r="7.6"/>
                    <circle cx="47" cy="91" r="7.6"/>
                    <circle cx="61" cy="91" r="7.6"/>
                    <circle cx="75" cy="91" r="7.6"/>
                    <circle cx="89" cy="91" r="7.6"/>
                    <circle cx="103" cy="91" r="7.6"/>
                    <circle cx="117" cy="91" r="7.6"/>
                    <circle cx="12" cy="80" r="7.6"/>
                    <circle class="sq-b" cx="26" cy="80" r="7.6"/>
                    <circle class="sq-b" cx="40" cy="80" r="7.6"/>
                    <circle class="sq-b" cx="54" cy="80" r="7.6"/>
                    <circle cx="68" cy="80" r="7.6"/>
                    <circle cx="82" cy="80" r="7.6"/>
                    <circle cx="96" cy="80" r="7.6"/>
                    <circle cx="110" cy="80" r="7.6"/>
                    <circle cx="5" cy="69" r="7.6"/>
                    <circle cx="19" cy="69" r="7.6"/>
                    <circle cx="33" cy="69" r="7.6"/>
                    <circle class="sq-b" cx="47" cy="69" r="7.6"/>
                    <circle class="sq-b" cx="61" cy="69" r="7.6"/>
                    <circle cx="75" cy="69" r="7.6"/>
                    <circle cx="89" cy="69" r="7.6"/>
                    <circle cx="103" cy="69" r="7.6"/>
                    <circle cx="117" cy="69" r="7.6"/>
                    <circle cx="12" cy="58" r="7.6"/>
                    <circle cx="26" cy="58" r="7.6"/>
                    <circle cx="40" cy="58" r="7.6"/>
                    <circle class="sq-b" cx="54" cy="58" r="7.6"/>
                    <circle class="sq-b" cx="68" cy="58" r="7.6"/>
                    <circle class="sq-b" cx="82" cy="58" r="7.6"/>
                    <circle cx="96" cy="58" r="7.6"/>
                    <circle cx="110" cy="58" r="7.6"/>
                    <circle cx="5" cy="47" r="7.6"/>
                    <circle cx="19" cy="47" r="7.6"/>
                    <circle cx="33" cy="47" r="7.6"/>
                    <circle cx="47" cy="47" r="7.6"/>
                    <circle cx="61" cy="47" r="7.6"/>
                    <circle class="sq-b" cx="75" cy="47" r="7.6"/>
                    <circle class="sq-b" cx="89" cy="47" r="7.6"/>
                    <circle cx="103" cy="47" r="7.6"/>
                    <circle cx="117" cy="47" r="7.6"/>
                    <circle cx="12" cy="36" r="7.6"/>
                    <circle cx="26" cy="36" r="7.6"/>
                    <circle cx="40" cy="36" r="7.6"/>
                    <circle cx="54" cy="36" r="7.6"/>
                    <circle cx="68" cy="36" r="7.6"/>
                    <circle class="sq-b" cx="82" cy="36" r="7.6"/>
                    <circle class="sq-b" cx="96" cy="36" r="7.6"/>
                    <circle class="sq-b" cx="110" cy="36" r="7.6"/>
                    <circle cx="5" cy="25" r="7.6"/>
                    <circle cx="19" cy="25" r="7.6"/>
                    <circle cx="33" cy="25" r="7.6"/>
                    <circle cx="47" cy="25" r="7.6"/>
                    <circle cx="61" cy="25" r="7.6"/>
                    <circle cx="75" cy="25" r="7.6"/>
                    <circle cx="89" cy="25" r="7.6"/>
                    <circle class="sq-b" cx="103" cy="25" r="7.6"/>
                    <circle class="sq-b" cx="117" cy="25" r="7.6"/>
                    <circle cx="12" cy="14" r="7.6"/>
                    <circle cx="26" cy="14" r="7.6"/>
                    <circle cx="40" cy="14" r="7.6"/>
                    <circle cx="54" cy="14" r="7.6"/>
                    <circle cx="68" cy="14" r="7.6"/>
                    <circle cx="82" cy="14" r="7.6"/>
                    <circle cx="96" cy="14" r="7.6"/>
                    <circle cx="110" cy="14" r="7.6"/>
                  </g>
                </g>
              `;

export function draw(svg) {
  const { gsap, $$, toys, loop } = context(svg, 'sequin');
  // A stroke runs up the field and flips a band of sequins, then flips them home.
  const sqB = [...$$('#sequin-field .sq-b')].sort((a, b) => a.getAttribute('cx') - b.getAttribute('cx'));
  const sqFlip = (tl, fill, at) => sqB.forEach((c, i) => tl
    .to(c, { scaleY: 0, transformOrigin: '50% 50%', duration: 0.07, ease: 'sine.in' }, at + i * 0.035)
    .set(c, { attr: { fill } }, at + i * 0.035 + 0.07)
    .to(c, { scaleY: 1, duration: 0.14, ease: 'back.out(3)' }, at + i * 0.035 + 0.07));
  toys.sequin = {
    play() {
      const tl = loop({ repeatDelay: 0.3 });
      sqFlip(tl, 'oklch(0.56 0.2 300)', 0);
      sqFlip(tl, 'oklch(0.74 0.12 190)', 1.6);
      return tl;
    },
    rest() { gsap.to(sqB, { scaleY: 1, attr: { fill: 'oklch(0.74 0.12 190)' }, duration: 0.3, overwrite: true }); },
  };
  return toys["sequin"];
}
