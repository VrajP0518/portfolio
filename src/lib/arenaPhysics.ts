export interface ArenaPoint {
  x: number;
  y: number;
}

export interface ArenaBall {
  position: ArenaPoint;
  velocity: ArenaPoint;
  radius: number;
  spin: number;
}

export interface ArenaTrajectory {
  from: ArenaPoint;
  to: ArenaPoint;
  arc: number;
  duration: number;
  elapsed: number;
}

export const ARENA_GRAVITY = 1.35;
export const NET_X = 0.5;

export function clampArenaPoint(point: ArenaPoint, margin = 0) {
  return {
    x: Math.max(margin, Math.min(1 - margin, point.x)),
    y: Math.max(margin, Math.min(1 - margin, point.y)),
  };
}

export function projectArenaPoint(point: ArenaPoint, width: number, height: number) {
  return { x: point.x * width, y: point.y * height };
}

export function createArenaTrajectory(
  from: ArenaPoint,
  to: ArenaPoint,
  duration = 420,
  arc = 0.12,
): ArenaTrajectory {
  return { from, to, arc, duration: Math.max(1, duration), elapsed: 0 };
}

export function sampleArenaTrajectory(trajectory: ArenaTrajectory, elapsed = trajectory.elapsed) {
  const progress = Math.max(0, Math.min(1, elapsed / trajectory.duration));
  const eased = progress * progress * (3 - 2 * progress);
  return {
    x: trajectory.from.x + (trajectory.to.x - trajectory.from.x) * eased,
    y:
      trajectory.from.y +
      (trajectory.to.y - trajectory.from.y) * eased -
      Math.sin(progress * Math.PI) * trajectory.arc,
    progress,
  };
}

export function stepArenaBall(ball: ArenaBall, deltaMs: number): ArenaBall {
  const delta = Math.max(0, Math.min(deltaMs, 64)) / 1000;
  return {
    ...ball,
    position: {
      x: ball.position.x + ball.velocity.x * delta,
      y: ball.position.y + ball.velocity.y * delta,
    },
    velocity: {
      x: ball.velocity.x * (1 - delta * 0.04),
      y: ball.velocity.y + ARENA_GRAVITY * delta,
    },
    spin: ball.spin + delta * 8,
  };
}

export function isArenaOut(point: ArenaPoint, margin = 0.04) {
  return point.x < -margin || point.x > 1 + margin || point.y < -margin || point.y > 1 + margin;
}

export function crossedArenaNet(from: ArenaPoint, to: ArenaPoint) {
  return (from.x < NET_X && to.x >= NET_X) || (from.x > NET_X && to.x <= NET_X);
}

export function isArenaFloorContact(point: ArenaPoint, floor = 0.86) {
  return point.y >= floor;
}

export function getArenaDepthScale(y: number) {
  return 0.72 + Math.max(0, Math.min(1, y)) * 0.46;
}
