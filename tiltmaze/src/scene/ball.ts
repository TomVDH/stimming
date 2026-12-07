// The steel ball. It rides on the board.
import { Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { room } from '../env.ts';
import { BALL_R } from '../roll.ts';
import { board } from './board.ts';

const steel = new MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: 0.14, envMap: room, envMapIntensity: 1.3 });
export const ball = new Mesh(new SphereGeometry(BALL_R, 48, 32), steel);
ball.castShadow = ball.receiveShadow = true;
board.add(ball);
