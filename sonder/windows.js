// @ts-check
import { roomParty } from '../shared/megacity/near/rooms.js';

/** Shutters, held lights, parties and tower shows on both renderers. */
export function windowHands(book) {
  const party = { x: -1, y: -1, k: 0, end: 0 };
  const taps = { n: 0, at: 0, x: 0, y: 0, hit: null };
  return {
    party,
    step(life, stroke, clock, dt, now, background = null) {
      const to = clock < party.end ? 1 : 0;
      if (party.k !== to) {
        party.k = Math.max(0, Math.min(1, party.k + (to ? dt : -dt) / 0.5));
        roomParty(party.x, party.y, party.k);
      } else if (!party.k && background) roomParty(background.x, background.y, background.k);
      if (stroke?.kind !== 'tap' || !stroke.hit || stroke.held || now - stroke.t0 <= 420) return false;
      stroke.held = true;
      const h = stroke.hit;
      life.tap(h.slot, h.floor, h.col);
      return true;
    },
    press(life, hit, e, clock) {
      const now = performance.now();
      if (!taps.n || now - taps.at >= 380 || Math.hypot(e.clientX - taps.x, e.clientY - taps.y) >= 24) {
        taps.n = 0;
        taps.hit = hit;
      }
      taps.n++; taps.at = now; taps.x = e.clientX; taps.y = e.clientY;
      const { slot, floor, col } = taps.hit;
      if (taps.n === 1) life.blind(slot, floor, col, !life.shut(slot, floor, col));
      else if (taps.n === 2) {
        life.blind(slot, floor, col, false);
        party.x = book.planOwner(slot.x0 + col, slot.y0 + floor);
        party.y = slot.y0 + floor;
        party.end = clock + 9;
      } else if (taps.n === 3) { party.end = 0; life.show(slot, floor); }
    },
  };
}
