import type { ContactIntent, CpuState, Side } from './types';

export type AthleteAnimation =
  'idle' | 'run' | 'jump' | 'pass' | 'set' | 'spike' | 'block' | 'land' | 'fault' | 'celebrate';

interface AnimationFrames {
  frames: number[];
  rate: number;
}

export const ATHLETE_SPRITESHEET = {
  frameWidth: 256,
  frameHeight: 256,
} as const;

const PLAYER_ANIMATIONS: Record<AthleteAnimation, AnimationFrames> = {
  idle: { frames: [0], rate: 700 },
  run: { frames: [1, 0], rate: 160 },
  jump: { frames: [2], rate: 180 },
  pass: { frames: [3], rate: 130 },
  set: { frames: [4], rate: 160 },
  spike: { frames: [5], rate: 110 },
  block: { frames: [6], rate: 150 },
  land: { frames: [4], rate: 120 },
  fault: { frames: [0], rate: 500 },
  celebrate: { frames: [3, 0], rate: 220 },
};

const CPU_ANIMATIONS: Record<AthleteAnimation, AnimationFrames> = {
  idle: { frames: [8], rate: 700 },
  run: { frames: [9, 8], rate: 160 },
  jump: { frames: [10], rate: 180 },
  pass: { frames: [11], rate: 130 },
  set: { frames: [12], rate: 160 },
  spike: { frames: [13], rate: 110 },
  block: { frames: [14], rate: 150 },
  land: { frames: [15], rate: 120 },
  fault: { frames: [8], rate: 500 },
  celebrate: { frames: [14, 8], rate: 220 },
};

export function animationFrames(side: Side, animation: AthleteAnimation) {
  return (side === 'player' ? PLAYER_ANIMATIONS : CPU_ANIMATIONS)[animation];
}

export function animationForState(
  side: Side,
  y: number,
  action: ContactIntent | null,
  cpuState: CpuState = 'observe',
): AthleteAnimation {
  if (action === 'attack' || action === 'special') return 'spike';
  if (action === 'block' || cpuState === 'block') return 'block';
  if (y > 0.04) return 'jump';
  if (action === 'pass') return 'pass';
  if (action === 'set') return 'set';
  if (cpuState === 'move' || cpuState === 'receive') return 'run';
  return side === 'player' ? 'idle' : 'idle';
}
