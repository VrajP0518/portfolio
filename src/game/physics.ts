import { type BallState, type ContactIntent, GAME_HEIGHT, GAME_WIDTH } from './types';

export const NET_X = 0.5;
export const FLOOR_Y = 0.76;
export const GRAVITY = 1.55;

export interface CourtPoint {
  x: number;
  y: number;
  z: number;
}

export function clampCourtX(x: number, side: 'left' | 'right') {
  return side === 'left' ? Math.max(0.08, Math.min(0.44, x)) : Math.max(0.56, Math.min(0.92, x));
}

export function launchBall(
  ball: BallState,
  from: CourtPoint,
  to: CourtPoint,
  intent: ContactIntent,
  power = 1,
): BallState {
  const duration = intent === 'attack' || intent === 'special' ? 0.62 : 0.78;
  return {
    ...ball,
    x: from.x,
    y: from.y,
    z: from.z,
    vx: (to.x - from.x) / duration,
    vy: (to.y - from.y) / duration - 0.4 * power,
    vz: (to.z - from.z) / duration + (intent === 'attack' ? 0.95 * power : 0.55),
    spin: ball.spin + (intent === 'special' ? 12 : 5),
    lastContact: intent,
  };
}

export function stepBall(ball: BallState, deltaMs: number): BallState {
  const delta = Math.min(64, Math.max(0, deltaMs)) / 1000;
  return {
    ...ball,
    x: ball.x + ball.vx * delta,
    y: ball.y + ball.vy * delta,
    z: Math.max(0, ball.z + ball.vz * delta),
    vy: ball.vy + GRAVITY * delta,
    vz: ball.vz - GRAVITY * delta * 0.9,
    vx: ball.vx * (1 - delta * 0.035),
    spin: ball.spin + delta * 8,
  };
}

export function isNetCollision(previous: CourtPoint, current: CourtPoint) {
  return (previous.x < NET_X && current.x >= NET_X) || (previous.x > NET_X && current.x <= NET_X);
}

export function isFloorContact(point: CourtPoint) {
  return point.y >= FLOOR_Y && point.z <= 0.08;
}

export function isOutOfBounds(point: CourtPoint) {
  return point.x < 0.02 || point.x > 0.98 || point.y < 0.05 || point.y > 0.9;
}

export function projectCourtPoint(point: CourtPoint, width = GAME_WIDTH, height = GAME_HEIGHT) {
  const depth = 0.74 + Math.max(0, Math.min(1, point.y)) * 0.42;
  return {
    x: point.x * width,
    y: point.y * height - point.z * height * 0.42,
    scale: depth,
  };
}

export function courtPixels(point: CourtPoint) {
  return projectCourtPoint(point);
}
