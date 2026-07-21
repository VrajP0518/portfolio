import {
  type BallState,
  type ContactIntent,
  type ContactTiming,
  GAME_HEIGHT,
  GAME_WIDTH,
  type PlayerState,
  type PowerBand,
  type Side,
  type TrajectoryType,
} from './types';

export const NET_X = 0.5;
export const FLOOR_Y = 0.76;
export const NET_HEIGHT = 0.28;
export const GRAVITY = 1.28;
export const PLAYER_BASELINE_X = 0.14;
export const CPU_BASELINE_X = 0.86;
export const SERVE_DEPTH = 0.72;
export const ATTACK_CHARGE_DURATION_MS = 1400;
export const AIR_RESISTANCE = 0.025;
export const CONTACT_RADIUS_X = 0.13;
export const CONTACT_RADIUS_Y = 0.2;
export const MAX_ATTACK_CHARGE = 100;
export const COURT_BOUNDS = {
  minX: 0.035,
  maxX: 0.965,
  minY: 0.08,
  maxY: 0.88,
} as const;

export interface CourtPoint {
  x: number;
  y: number;
  z: number;
}

export interface TrajectoryPlan {
  from: CourtPoint;
  to: CourtPoint;
  duration: number;
  intent: ContactIntent;
  type: TrajectoryType;
  power: number;
  band: PowerBand;
}

export function clampCourtX(x: number, side: 'left' | 'right') {
  return side === 'left' ? Math.max(0.08, Math.min(0.44, x)) : Math.max(0.56, Math.min(0.92, x));
}

export function clampPower(percent: number) {
  return Math.max(0, Math.min(MAX_ATTACK_CHARGE, percent));
}

export function powerBandFor(percent: number): PowerBand {
  const value = clampPower(percent);
  if (value <= 35) return 'weak';
  if (value <= 75) return 'sweet-spot';
  if (value <= 88) return 'aggressive';
  return 'overhit';
}

export function createTrajectoryPlan(
  side: Side,
  intent: ContactIntent,
  from: CourtPoint,
  power = 65,
  airborne = false,
): TrajectoryPlan {
  const charge = clampPower(power);
  const band = powerBandFor(charge);
  const normalizedPower = charge / MAX_ATTACK_CHARGE;
  const opponentX = side === 'player' ? 0.72 : 0.28;
  const netApproachX = side === 'player' ? 0.49 : 0.51;
  const overhitX = side === 'player' ? 1.08 : -0.08;

  if (intent === 'serve') {
    return {
      from,
      to: { x: opponentX, y: 0.62, z: 0.12 },
      duration: 0.9,
      intent,
      type: 'serve',
      power: normalizedPower,
      band,
    };
  }

  if (intent === 'pass') {
    return {
      from,
      // A defensive dig should buy time without becoming a runaway lob. Keep
      // the entire arc on the receiver's side and finish below the attack
      // window so the setter can choose the next touch deliberately.
      to: { x: side === 'player' ? 0.36 : 0.64, y: 0.5, z: 0.28 },
      duration: 0.78,
      intent,
      type: 'pass',
      power: normalizedPower,
      band,
    };
  }

  if (intent === 'set') {
    return {
      from,
      to: { x: netApproachX, y: 0.42, z: 0.58 },
      // Give the setter time to send the ball up and back down into the
      // attack window instead of leaving it on a permanently rising arc.
      duration: 0.9,
      intent,
      type: 'set',
      power: normalizedPower,
      band,
    };
  }

  if (intent === 'attack' || intent === 'special') {
    const grounded = !airborne;
    const overhit = band === 'overhit' && !grounded;
    return {
      from,
      to: {
        x: overhit ? overhitX : grounded ? netApproachX : opponentX,
        y: grounded ? 0.62 : 0.68,
        z: grounded ? 0.08 : 0.08,
      },
      duration: grounded ? 0.58 : Math.max(0.45, 0.64 - normalizedPower * 0.12),
      intent: 'attack',
      type: overhit ? 'overhit' : grounded ? 'grounded-spike' : 'jump-spike',
      power: normalizedPower,
      band,
    };
  }

  return {
    from,
    to: { x: side === 'player' ? 0.58 : 0.42, y: 0.56, z: 0.42 },
    duration: 0.5,
    intent,
    type: 'block',
    power: normalizedPower,
    band,
  };
}

export function launchBall(ball: BallState, plan: TrajectoryPlan): BallState {
  const duration = Math.max(0.25, plan.duration);
  return {
    ...ball,
    x: plan.from.x,
    y: plan.from.y,
    z: plan.from.z,
    vx: (plan.to.x - plan.from.x) / duration,
    vy: (plan.to.y - plan.from.y) / duration,
    vz: (plan.to.z - plan.from.z) / duration + (GRAVITY * duration) / 2,
    spin: ball.spin + (plan.type.includes('spike') ? 11 : 5),
    lastContact: plan.intent,
    trajectory: plan.type,
    contactCount: ball.contactCount + 1,
  };
}

export function stepBall(ball: BallState, deltaMs: number): BallState {
  const delta = Math.min(64, Math.max(0, deltaMs)) / 1000;
  const dragMultiplier = 1 - delta * AIR_RESISTANCE;
  const spinCurve = Math.sign(ball.vx) * Math.min(0.018, ball.spin * delta * 0.0008);

  return {
    ...ball,
    x: ball.x + ball.vx * delta + spinCurve,
    y: ball.y + ball.vy * delta,
    z: Math.max(0, ball.z + ball.vz * delta),
    vx: ball.vx * dragMultiplier,
    vy: ball.vy * dragMultiplier,
    vz: ball.vz - GRAVITY * delta,
    spin: Math.max(0, ball.spin - delta * 4),
  };
}

export function isNetCollision(previous: CourtPoint, current: CourtPoint) {
  const crossed =
    (previous.x < NET_X && current.x >= NET_X) || (previous.x > NET_X && current.x <= NET_X);
  return crossed && current.z < NET_HEIGHT;
}

export function isFloorContact(point: CourtPoint) {
  return point.z <= 0.08 && point.y >= COURT_BOUNDS.minY && point.y <= COURT_BOUNDS.maxY;
}

export function isOutOfBounds(point: CourtPoint) {
  return (
    point.x < COURT_BOUNDS.minX ||
    point.x > COURT_BOUNDS.maxX ||
    point.y < COURT_BOUNDS.minY ||
    point.y > COURT_BOUNDS.maxY
  );
}

export function canContact(
  ball: BallState,
  player: PlayerState,
  side: Side,
  intent: ContactIntent,
) {
  if (intent === 'serve') return true;
  const setupContact = intent === 'set' || intent === 'attack';
  const incoming = setupContact
    ? (side === 'player' ? ball.x < NET_X : ball.x > NET_X) && Math.abs(ball.vx) > 0.02
    : side === 'player'
      ? ball.vx < -0.02
      : ball.vx > 0.02;
  const horizontalReach = Math.abs(ball.x - player.x) <= CONTACT_RADIUS_X;
  const depthReach = Math.abs(ball.y - 0.58) <= CONTACT_RADIUS_Y;
  const jumpReach = Math.max(0, player.y) * 0.55;
  const verticalReach = ball.z >= 0.05 && ball.z <= 0.38 + jumpReach;
  return incoming && horizontalReach && depthReach && verticalReach;
}

export function attackTimingFor(ball: BallState, player: PlayerState): ContactTiming {
  const onPlayerSide = ball.x < NET_X;
  const horizontalReach = Math.abs(ball.x - player.x) <= CONTACT_RADIUS_X;
  const depthReach = Math.abs(ball.y - 0.58) <= CONTACT_RADIUS_Y;
  if (!onPlayerSide || !horizontalReach || !depthReach) return 'unavailable';

  const idealHeight = Math.max(0.3, Math.min(0.72, 0.36 + Math.max(0, player.y) * 0.24));
  const heightError = ball.z - idealHeight;
  if (heightError > 0.08) return 'early';
  if (heightError < -0.08) return 'late';
  return 'sweet-spot';
}

export function projectCourtPoint(point: CourtPoint, width = GAME_WIDTH, height = GAME_HEIGHT) {
  const depth = 0.68 + Math.max(0, Math.min(1, point.y)) * 0.48;
  return {
    x: point.x * width,
    y: point.y * height - point.z * height * 0.52,
    scale: depth,
  };
}

export function courtPixels(point: CourtPoint) {
  return projectCourtPoint(point);
}
