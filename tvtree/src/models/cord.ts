import { CylinderGeometry, TorusGeometry } from 'three';

/* ---------- cords and hooks ---------- */
// One unit-tall cord; each set stretches it to length.
export const cordGeometry = () => new CylinderGeometry(0.0055, 0.0055, 1, 6, 1, true).translate(0, 0.5, 0);
// A steel ring wraps the branch at radius r.
export const hookGeometry = (r: number) => new TorusGeometry(r, 0.007, 8, 28);
