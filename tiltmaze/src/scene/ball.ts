// The steel ball. It rides on the board.
import { Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { room } from '../env.ts';
import { BALL_R } from '../roll.ts';
import { board } from './board.ts';

export const steel = new MeshStandardMaterial({ color: 0xc2c8d0, metalness: 1, roughness: 0.3, envMap: room, envMapIntensity: 0.9 });
export const ball = new Mesh(new SphereGeometry(BALL_R, 40, 28), steel);
ball.castShadow = ball.receiveShadow = true;
board.add(ball);
