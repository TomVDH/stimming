// Menu icon: Galaxy's MENU 6 tile from 2026-11-02.
import { context } from './kit.js';

export const attrs = { viewBox: '0 0 128 128', 'data-box': '7 7 114 114' };

export const markup = '';

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'galaxy');
  const art = $('galaxy').querySelector('svg');
  const arms = [];
  const dust = [];
  const points = [];
  for (let arm = 0; arm < 3; arm++) {
    const pts = [];
    for (let t = 0; t <= 2.6; t += 0.08) {
      const r = Math.min(52, 10 * Math.exp(0.7 * t));
      const a = t + arm * Math.PI * 2 / 3;
      pts.push([64 + r * Math.cos(a), 64 + r * Math.sin(a)]);
    }
    arms.push(`<path d="M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}" fill="none" stroke="url(#gx-arm)" stroke-width="7" stroke-linecap="round"/>`);
    for (let i = 3; i < pts.length - 1; i += 2) {
      const [x, y] = pts[i];
      const seed = arm * 100 + i;
      const dx = Math.sin(seed * 12.9898) * 1.1;
      const dy = Math.cos(seed * 7.233) * 1.1;
      dust.push(`<circle cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${(0.45 + (seed % 5) * 0.12).toFixed(2)}" fill="oklch(0.94 0.05 82)" opacity="0.72"/>`);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.399;
    const r = 49 + (i % 2) * 7;
    points.push(`<circle cx="${(64 + r * Math.cos(a)).toFixed(1)}" cy="${(64 + r * Math.sin(a)).toFixed(1)}" r="${i % 2 ? 1.1 : 0.7}" fill="#f5e7bf" opacity="0.8"/>`);
  }
  art.innerHTML = `<defs>
    <radialGradient id="gx-core" cx="50%" cy="50%" r="50%"><stop stop-color="#fff7d1"/><stop offset="0.38" stop-color="#f0bd75"/><stop offset="1" stop-color="#e87858" stop-opacity="0"/></radialGradient>
    <linearGradient id="gx-arm" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0bd75"/><stop offset="0.48" stop-color="#91a8da"/><stop offset="1" stop-color="#64c8bb"/></linearGradient>
  </defs><g class="gx-spin">${arms.join('')}${dust.join('')}${points.join('')}</g>
  <circle cx="64" cy="64" r="9" fill="url(#gx-core)"/><circle cx="64" cy="64" r="2.4" fill="#fff4d2"/>`;

  const spin = art.querySelector('.gx-spin');
  const state = { angle: 0, lastAngle: null, velocity: 0 };
  let inertia = null;
  const setAngle = () => spin.setAttribute('transform', `rotate(${state.angle.toFixed(2)} 64 64)`);
  const track = p => {
    if (!p) return;
    const a = Math.atan2(p[1] - 64, p[0] - 64);
    if (state.lastAngle !== null) {
      let delta = a - state.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      state.velocity = delta * 180 / Math.PI;
      state.angle += state.velocity;
      setAngle();
    }
    state.lastAngle = a;
  };
  toys.galaxy = {
    enter(p) { inertia?.kill(); inertia = null; state.lastAngle = null; track(p || [64, 18]); },
    move: track,
    leave() {
      state.lastAngle = null;
      inertia?.kill();
      inertia = gsap.to(state, { angle: state.angle + state.velocity * 5, velocity: 0, duration: 1.8, ease: 'power3.out', overwrite: true, onUpdate: setAngle, onComplete() { inertia = null; } });
    },
  };
  return toys.galaxy;
}
