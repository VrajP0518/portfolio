import {
  MATCH_TIME_LIMIT_MS,
  WINNING_SCORE,
  type ContactIntent,
  type ContactQuality,
  type FaultType,
  type MatchResult,
  type MatchState,
  type PlayerState,
  type Side,
} from './types';
import { createGameRandom, type GameRandom } from './random';

const playerStart: PlayerState = {
  x: 0.2,
  y: 0,
  vy: 0,
  facing: 1,
  action: null,
  energy: 100,
};
const cpuStart: PlayerState = {
  x: 0.8,
  y: 0,
  vy: 0,
  facing: -1,
  action: null,
  energy: 100,
};

export function createMatchState(seed = 0x51a7c0de): MatchState {
  return {
    phase: 'serve',
    playerScore: 0,
    cpuScore: 0,
    rally: 1,
    elapsedMs: 0,
    seed: seed >>> 0,
    player: { ...playerStart },
    cpu: { ...cpuStart },
    cpuState: 'observe',
    ball: {
      x: 0.24,
      y: 0.58,
      z: 0.1,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      lastContact: null,
    },
    contactQuality: null,
    lastFault: null,
    lastPointWinner: null,
    specialMeter: 0,
    muted: true,
    suddenDeath: false,
  };
}

export function randomForState(state: MatchState): GameRandom {
  return createGameRandom((state.seed + state.rally * 2654435761) >>> 0);
}

export function qualityForRoll(roll: number, forgiving = false): ContactQuality {
  if (forgiving) return 'clean';
  if (roll < 0.14) return 'fault';
  if (roll < 0.33) return 'late';
  if (roll < 0.56) return 'weak';
  return 'clean';
}

export function faultForContact(intent: ContactIntent, roll: number): FaultType | null {
  if (intent === 'serve') return roll < 0.5 ? 'missed-serve' : 'out-of-bounds';
  if (intent === 'pass') return 'shanked-pass';
  if (intent === 'set') return 'bad-set';
  if (intent === 'block') return 'net-hit';
  return roll < 0.5 ? 'net-hit' : 'out-of-bounds';
}

export function expectedPlayerIntent(phase: MatchState['phase']): ContactIntent | null {
  if (phase === 'serve') return 'serve';
  if (phase === 'player-receive') return 'pass';
  if (phase === 'player-set') return 'set';
  if (phase === 'player-attack') return 'attack';
  return null;
}

export function expectedCpuIntent(phase: MatchState['phase']): ContactIntent | null {
  if (phase === 'cpu-receive') return 'pass';
  if (phase === 'cpu-set') return 'set';
  if (phase === 'cpu-attack') return 'attack';
  if (phase === 'player-attack') return 'block';
  return null;
}

function nextPhaseAfterContact(side: Side, intent: ContactIntent): MatchState['phase'] {
  if (side === 'player') {
    if (intent === 'serve') return 'cpu-receive';
    if (intent === 'pass') return 'player-set';
    if (intent === 'set') return 'player-attack';
    return 'cpu-receive';
  }
  if (intent === 'pass') return 'cpu-set';
  if (intent === 'set') return 'cpu-attack';
  return 'player-receive';
}

export function applyContact(
  state: MatchState,
  side: Side,
  intent: ContactIntent,
  roll: number,
  special = false,
): MatchState {
  const expected =
    side === 'player' ? expectedPlayerIntent(state.phase) : expectedCpuIntent(state.phase);
  const isSpecialAttack =
    side === 'player' && intent === 'special' && state.phase === 'player-attack';
  const isBlock = side === 'player' && intent === 'block' && state.phase === 'player-receive';
  if (expected !== intent && !isSpecialAttack && !isBlock) {
    return state;
  }
  const quality = qualityForRoll(roll, state.rally === 1);
  const fault = quality === 'fault' ? faultForContact(intent, roll) : null;
  const player = side === 'player' ? { ...state.player, action: intent } : state.player;
  const cpu = side === 'cpu' ? { ...state.cpu, action: intent } : state.cpu;
  const specialMeter = special
    ? Math.max(0, state.specialMeter - 100)
    : Math.min(100, state.specialMeter + 16);
  if (fault)
    return resolvePoint(
      { ...state, player, cpu, contactQuality: quality, lastFault: fault, specialMeter },
      side === 'player' ? 'cpu' : 'player',
    );
  return {
    ...state,
    phase: nextPhaseAfterContact(side, intent),
    player,
    cpu,
    ball: { ...state.ball, lastContact: intent },
    contactQuality: quality,
    lastFault: null,
    specialMeter,
  };
}

export function resolvePoint(state: MatchState, winner: Side): MatchState {
  return {
    ...state,
    phase: 'point',
    playerScore: state.playerScore + (winner === 'player' ? 1 : 0),
    cpuScore: state.cpuScore + (winner === 'cpu' ? 1 : 0),
    lastPointWinner: winner,
  };
}

export function isMatchOver(state: MatchState): boolean {
  const scoreGap = Math.abs(state.playerScore - state.cpuScore);
  const targetReached =
    Math.max(state.playerScore, state.cpuScore) >= WINNING_SCORE && scoreGap >= 2;
  const timedOut = state.elapsedMs >= MATCH_TIME_LIMIT_MS && state.playerScore !== state.cpuScore;
  return targetReached || timedOut;
}

export function advanceAfterPoint(state: MatchState): MatchState {
  if (state.phase !== 'point') return state;
  if (isMatchOver(state)) return { ...state, phase: 'result', suddenDeath: false };
  const suddenDeath =
    state.elapsedMs >= MATCH_TIME_LIMIT_MS && state.playerScore === state.cpuScore;
  return {
    ...state,
    phase: 'serve',
    rally: state.rally + 1,
    suddenDeath,
    contactQuality: null,
    lastFault: null,
    lastPointWinner: null,
    player: { ...state.player, action: null, x: 0.2 },
    cpu: { ...state.cpu, action: null, x: 0.8 },
    ball: { ...state.ball, x: 0.24, y: 0.58, z: 0.1, vx: 0, vy: 0, vz: 0, lastContact: null },
  };
}

export function resultForState(state: MatchState): MatchResult {
  return {
    winner:
      state.playerScore === state.cpuScore
        ? 'draw'
        : state.playerScore > state.cpuScore
          ? 'player'
          : 'cpu',
    playerScore: state.playerScore,
    cpuScore: state.cpuScore,
    rallies: state.rally,
    durationMs: state.elapsedMs,
  };
}

export function tickMatch(state: MatchState, deltaMs: number): MatchState {
  if (state.phase === 'result' || state.phase === 'paused') return state;
  return {
    ...state,
    elapsedMs: Math.min(MATCH_TIME_LIMIT_MS, state.elapsedMs + Math.max(0, deltaMs)),
    specialMeter: Math.min(100, state.specialMeter + Math.max(0, deltaMs) * 0.004),
  };
}
