// The scene, the camera and the room light. The press lives in frame.ts.
// The lamp (lamp.ts) leads; the shop (room.ts) stands round it.
// The bed top is y 0; the press faces +z.
import { Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, Scene } from 'three';

export const scene = new Scene();
scene.background = new Color(0x0c0d0f);
// Far parts of the shop fade into the dark.
scene.fog = new Fog(0x0c0d0f, 8, 22);
export const camera = new PerspectiveCamera(30, 16 / 9, 0.1, 60);

// A dim shop: a faint cool fill, and a high window behind on the right for a rim.
export const fill = new HemisphereLight(0xb8c4d4, 0x1e1a16, 0.22);
export const rim = new DirectionalLight(0xbcd0ff, 0.45);
rim.position.set(4, 4, -4);
scene.add(fill, rim);
