import {
  MATCH_TIME_LIMIT_MS,
  WINNING_SCORE,
  type ContactIntent,
  type ContactQuality,
  type FaultType,
  type GameDifficulty,
  type MatchResult,
  type MatchState,
  type PlayerState,
  type Side,
} from './types';
import { createGameRandom, type GameRandom } from './random';
import { CPU_BASELINE_X, PLAYER_BASELINE_X, powerBandFor, SERVE_DEPTH } from './physics';

const playerStart: PlayerState = {
  x: PLAYER_BASELINE_X,
  y: 0,
  vy: 0,
  facing: 1,
  action: null,
  energy: 100,
};
const cpuStart: PlayerState = {
  x: CPU_BASELINE_X,
  y: 0,
  vy: 0,
  facing: -1,
  action: null,
  energy: 100,
};

export function createMatchState(
  seed = 0x51a7c0de,
  difficulty: GameDifficulty = 'normal',
): MatchState {
  return {
    phase: 'serve',
    serveSide: 'player',
    difficulty,
    playerScore: 0,
    cpuScore: 0,
    rally: 1,
    elapsedMs: 0,
    seed: seed >>> 0,
    player: { ...playerStart },
    cpu: { ...cpuStart },
    cpuState: 'observe',
    ball: {
      x: PLAYER_BASELINE_X,
      y: SERVE_DEPTH,
      z: 0.1,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      lastContact: null,
      lastContactSide: null,
      trajectory: null,
      contactCount: 0,
    },
    contactQuality: null,
    lastFault: null,
    lastPointWinner: null,
    attackCharge: { active: false, percent: 0, band: 'weak' },
    lastTrajectory: null,
    lastOutcome: 'in-play',
    muted: true,
    suddenDeath: false,
  };
}

export function randomForState(state: MatchState): GameRandom {
  // Advance the deterministic stream for every touch. Reusing only the rally
  // seed made one unlucky roll repeat for every CPU contact in a rally.
  return createGameRandom(
    (state.seed + state.rally * 2654435761 + state.ball.contactCount * 1013904223) >>> 0,
  );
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

export function expectedPlayerIntent(state: MatchState): ContactIntent | null {
  if (state.phase === 'serve' && state.serveSide === 'player') return 'serve';
  const phase = state.phase;
  if (phase === 'player-receive') return 'pass';
  if (phase === 'player-set') return 'set';
  if (phase === 'player-attack') return 'attack';
  return null;
}

export function expectedCpuIntent(state: MatchState): ContactIntent | null {
  if (state.phase === 'serve' && state.serveSide === 'cpu') return 'serve';
  const phase = state.phase;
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
  if (intent === 'serve') return 'player-receive';
  if (intent === 'pass') return 'cpu-set';
  if (intent === 'set') return 'cpu-attack';
  return 'player-receive';
}

export function applyContact(
  state: MatchState,
  side: Side,
  intent: ContactIntent,
  roll: number,
  _special = false,
): MatchState {
  const expected = side === 'player' ? expectedPlayerIntent(state) : expectedCpuIntent(state);
  const isSpecialAttack =
    side === 'player' && intent === 'special' && state.phase === 'player-attack';
  const isDirectAttack = side === 'player' && intent === 'attack' && state.phase === 'player-set';
  const isBlock = side === 'player' && intent === 'block' && state.phase === 'player-receive';
  if (expected !== intent && !isSpecialAttack && !isDirectAttack && !isBlock) {
    return state;
  }
  const quality = qualityForRoll(roll, state.rally === 1 || state.difficulty === 'practice');
  const fault = quality === 'fault' ? faultForContact(intent, roll) : null;
  const player = side === 'player' ? { ...state.player, action: intent } : state.player;
  const cpu = side === 'cpu' ? { ...state.cpu, action: intent } : state.cpu;
  if (fault)
    return resolvePoint(
      { ...state, player, cpu, contactQuality: quality, lastFault: fault, lastOutcome: 'out' },
      side === 'player' ? 'cpu' : 'player',
    );
  return {
    ...state,
    phase: nextPhaseAfterContact(side, intent),
    player,
    cpu,
    ball: { ...state.ball, lastContact: intent, lastContactSide: side },
    contactQuality: quality,
    lastFault: null,
    lastTrajectory: null,
    lastOutcome: 'in-play',
  };
}

export function resolvePoint(state: MatchState, winner: Side): MatchState {
  return {
    ...state,
    phase: 'point',
    playerScore: state.playerScore + (winner === 'player' ? 1 : 0),
    cpuScore: state.cpuScore + (winner === 'cpu' ? 1 : 0),
    lastPointWinner: winner,
    attackCharge: { active: false, percent: 0, band: 'weak' },
  };
}

export function updateAttackCharge(
  state: MatchState,
  active: boolean,
  percent: number,
): MatchState {
  const clamped = Math.max(0, Math.min(100, percent));
  return {
    ...state,
    attackCharge: { active, percent: clamped, band: powerBandFor(clamped) },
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
  const serveSide = state.lastPointWinner ?? state.serveSide;
  return {
    ...state,
    phase: 'serve',
    serveSide,
    rally: state.rally + 1,
    suddenDeath,
    contactQuality: null,
    lastFault: null,
    lastPointWinner: null,
    player: { ...state.player, action: null, x: PLAYER_BASELINE_X, y: 0, vy: 0 },
    cpu: { ...state.cpu, action: null, x: CPU_BASELINE_X, y: 0, vy: 0 },
    ball: {
      ...state.ball,
      x: serveSide === 'player' ? PLAYER_BASELINE_X : CPU_BASELINE_X,
      y: SERVE_DEPTH,
      z: 0.1,
      vx: 0,
      vy: 0,
      vz: 0,
      lastContact: null,
      lastContactSide: null,
      trajectory: null,
      contactCount: 0,
    },
    attackCharge: { active: false, percent: 0, band: 'weak' },
    lastTrajectory: null,
    lastOutcome: 'in-play',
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
  };
}
