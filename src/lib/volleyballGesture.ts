export const FULL_TURN = Math.PI * 2;

export interface SpinReading {
  turns: number;
  consistency: number;
  speed: number;
}

export function clamp(value: number, minimum = 0, maximum = 1) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function unwrapAngle(delta: number) {
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}

export function getSpinReading(netAngle: number, grossAngle: number, speed: number): SpinReading {
  return {
    turns: Math.abs(netAngle) / FULL_TURN,
    consistency: grossAngle > 0 ? clamp(Math.abs(netAngle) / grossAngle) : 0,
    speed: Math.max(0, speed),
  };
}

export function isSpinServe({ turns, consistency }: SpinReading) {
  return turns >= 0.65 && consistency >= 0.65;
}

function smoothstep(start: number, end: number, value: number) {
  const progress = clamp((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
}

export function getSpinStrength(reading: SpinReading) {
  if (!isSpinServe(reading)) return 0;

  const turnScore = smoothstep(0.65, 3, reading.turns);
  const speedScore = smoothstep(3.5, 12, reading.speed);
  const consistencyWeight = 0.65 + reading.consistency * 0.35;

  return clamp((turnScore * 0.65 + speedScore * 0.35) * consistencyWeight);
}

export function getDestinationIndex(strength: number, destinationCount: number) {
  if (destinationCount <= 1) return 0;
  return Math.round(Math.pow(clamp(strength), 0.85) * (destinationCount - 1));
}

export function getNextBallIndex(currentIndex: number, total: number) {
  if (total <= 1) return 0;
  return (currentIndex + 1) % total;
}
