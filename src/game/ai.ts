import { applyContact } from './matchLogic';
import { createGameRandom, type GameRandom } from './random';
import { clampCourtX } from './physics';
import { type ContactIntent, type CpuState, type MatchState } from './types';

export interface CpuDecision {
  state: CpuState;
  x: number;
  intent: ContactIntent | null;
  roll: number;
  power: number;
}

export function chooseCpuDecision(
  state: MatchState,
  random: GameRandom = createGameRandom(state.seed),
): CpuDecision {
  const roll = random();
  if (state.phase === 'cpu-receive') {
    return {
      state: 'receive',
      x: clampCourtX(state.ball.x, 'right'),
      intent: 'pass',
      roll,
      power: state.difficulty === 'practice' ? 48 : 55,
    };
  }
  if (state.phase === 'cpu-set') {
    return {
      state: 'set',
      x: 0.72,
      intent: 'set',
      roll,
      power: state.difficulty === 'practice' ? 48 : 55,
    };
  }
  if (state.phase === 'cpu-attack') {
    return {
      state: 'attack',
      x: 0.66,
      intent: 'attack',
      roll,
      power: state.difficulty === 'practice' ? 52 : 62,
    };
  }
  if (state.phase === 'player-attack') {
    return { state: 'block', x: 0.56, intent: 'block', roll, power: 48 };
  }
  return { state: 'observe', x: state.cpu.x, intent: null, roll, power: 0 };
}

export function applyCpuDecision(state: MatchState, decision: CpuDecision): MatchState {
  const cpu = { ...state.cpu, x: decision.x, action: decision.intent };
  if (!decision.intent) return { ...state, cpuState: decision.state, cpu };
  return applyContact(
    { ...state, cpuState: decision.state, cpu },
    'cpu',
    decision.intent,
    decision.roll,
  );
}
