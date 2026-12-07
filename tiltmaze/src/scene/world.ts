// The scene, the camera, the lights and the table top.
import { Color, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, SpotLight } from 'three';
import { TABLE, woodTexture } from './wood.ts';

const HAZE = 0x17110d;
export const scene = new Scene();
scene.background = new Color(HAZE);
// view.ts sets the haze range from the camera distance.
export const fog = new Fog(HAZE, 6, 14);
scene.fog = fog;
export const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 80);

export const fill = new HemisphereLight(0xb9c6dc, 0x3a2412, 0.55);
scene.add(fill);
// The desk lamp's light, from the far left.
export const lamp = new SpotLight(0xffc07e, 48, 0, 0.78, 0.85, 2);
lamp.position.set(-2.05, 2.9, -1.15);
lamp.target.position.set(0.15, 0, 0.2);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.camera.near = 1;
lamp.shadow.camera.far = 8;
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.012;
lamp.shadow.radius = 5;
scene.add(lamp, lamp.target);

// The table: planks that run left to right.
export const TABLE_Y = -0.56;
const planks = woodTexture(TABLE, 31, 1024, 1024);
const g = (planks.image as HTMLCanvasElement).getContext('2d')!;
g.fillStyle = 'rgba(0, 0, 0, 0.45)';
for (let i = 0; i < 6; i++) g.fillRect(0, i * 1024 / 6, 1024, 3);
planks.repeat.set(4, 3);
const table = new Mesh(new PlaneGeometry(28, 21), new MeshStandardMaterial({ map: planks, roughness: 0.55 }));
table.rotation.x = -Math.PI / 2;
table.position.y = TABLE_Y;
table.receiveShadow = true;
scene.add(table);
