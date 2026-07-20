export type GamePhase =
  | 'closed'
  | 'intro'
  | 'ready-to-serve'
  | 'serve-flight'
  | 'user-receive-window'
  | 'user-set-window'
  | 'user-attack-window'
  | 'cpu-receive'
  | 'cpu-set'
  | 'cpu-attack'
  | 'rally-result'
  | 'scoreboard-reveal'
  | 'next-rally'
  | 'match-end';

export type PlayerAction = 'serve' | 'receive' | 'set' | 'attack';
export type RallyWinner = 'player' | 'machine';

export interface VolleyballGameState {
  phase: GamePhase;
  playerScore: number;
  machineScore: number;
  rallyNumber: number;
  playerContacts: number;
  machineContacts: number;
  playerErrors: number;
  machineErrors: number;
  unlocked: number;
  ballIndex: number;
  winner: RallyWinner | null;
  lastAction: PlayerAction | null;
  lastResult: RallyWinner | null;
  fault: string | null;
}

export const MATCH_TARGET = 5;

export const createGameState = (ballIndex = 0): VolleyballGameState => ({
  phase: 'ready-to-serve',
  playerScore: 0,
  machineScore: 0,
  rallyNumber: 1,
  playerContacts: 0,
  machineContacts: 0,
  playerErrors: 0,
  machineErrors: 0,
  unlocked: 0,
  ballIndex: ((ballIndex % 3) + 3) % 3,
  winner: null,
  lastAction: null,
  lastResult: null,
  fault: null,
});

export const nextBallIndex = (index: number) => (index + 1) % 3;

const playerPhaseFor: Record<PlayerAction, GamePhase> = {
  serve: 'ready-to-serve',
  receive: 'user-receive-window',
  set: 'user-set-window',
  attack: 'user-attack-window',
};

const successThresholds: Record<PlayerAction, number> = {
  serve: 0.14,
  receive: 0.2,
  set: 0.18,
  attack: 0.22,
};

function isSuccessful(action: PlayerAction, roll: number) {
  return Number.isFinite(roll) && roll >= successThresholds[action];
}

function faultForAction(action: PlayerAction | undefined, winner: RallyWinner, roll = 0) {
  if (!action) return winner === 'player' ? 'MACHINE ERROR' : 'POINT MACHINE';
  if (winner === 'player') return 'MACHINE ERROR';
  if (action === 'serve') return roll < 0.07 ? 'IN THE NET' : 'SERVE OUT';
  if (action === 'receive') return roll < 0.1 ? 'OVERPASS' : 'SHANK';
  if (action === 'set') return roll < 0.1 ? 'SET TOO TIGHT' : 'BAD SET';
  return roll < 0.1 ? 'LONG' : 'IN THE NET';
}

function setRallyResult(
  state: VolleyballGameState,
  winner: RallyWinner,
  action?: PlayerAction,
  roll = 0,
) {
  return {
    ...state,
    phase: 'rally-result' as const,
    winner,
    unlocked: winner === 'player' ? Math.max(state.unlocked, 5) : state.unlocked,
    lastAction: action ?? state.lastAction,
    lastResult: winner,
    fault: faultForAction(action, winner, roll),
    playerScore: state.playerScore + (winner === 'player' ? 1 : 0),
    machineScore: state.machineScore + (winner === 'machine' ? 1 : 0),
    playerErrors: state.playerErrors + (winner === 'machine' && action ? 1 : 0),
  };
}

export function applyPlayerAction(
  state: VolleyballGameState,
  action: PlayerAction,
  roll: number,
): VolleyballGameState {
  if (state.phase !== playerPhaseFor[action]) return state;

  const nextContacts = state.playerContacts + 1;
  if (!isSuccessful(action, roll)) {
    return setRallyResult(
      { ...state, playerContacts: nextContacts, lastAction: action },
      'machine',
      action,
      roll,
    );
  }

  const unlocked = Math.max(
    state.unlocked,
    action === 'serve' ? 1 : action === 'receive' ? 2 : action === 'set' ? 3 : 4,
  );
  const nextPhase: GamePhase =
    action === 'serve'
      ? 'user-receive-window'
      : action === 'receive'
        ? 'user-set-window'
        : action === 'set'
          ? 'user-attack-window'
          : 'cpu-receive';

  return {
    ...state,
    phase: nextPhase,
    playerContacts: nextContacts,
    unlocked,
    lastAction: action,
    winner: null,
    lastResult: null,
    fault: null,
  };
}

export function applyMachineAction(
  state: VolleyballGameState,
  action: 'receive' | 'set' | 'attack',
  roll: number,
): VolleyballGameState {
  const phase: Record<typeof action, GamePhase> = {
    receive: 'cpu-receive',
    set: 'cpu-set',
    attack: 'cpu-attack',
  };
  if (state.phase !== phase[action]) return state;

  const machineContacts = state.machineContacts + 1;
  const machineThreshold = action === 'receive' ? 0.16 : action === 'set' ? 0.13 : 0.19;
  if (!Number.isFinite(roll) || roll < machineThreshold) {
    return setRallyResult(
      {
        ...state,
        machineContacts,
        machineErrors: state.machineErrors + 1,
      },
      'player',
    );
  }

  return {
    ...state,
    phase:
      action === 'receive' ? 'cpu-set' : action === 'set' ? 'cpu-attack' : 'user-receive-window',
    machineContacts,
    winner: null,
    lastResult: null,
    fault: null,
  };
}

export function advanceAfterRally(state: VolleyballGameState): VolleyballGameState {
  if (state.phase !== 'rally-result') return state;
  const matchWon =
    Math.max(state.playerScore, state.machineScore) >= MATCH_TARGET &&
    Math.abs(state.playerScore - state.machineScore) >= 2;
  if (matchWon) {
    return {
      ...state,
      phase: 'match-end',
      winner: state.playerScore > state.machineScore ? 'player' : 'machine',
    };
  }
  return {
    ...state,
    phase: 'ready-to-serve',
    rallyNumber: state.rallyNumber + 1,
    playerContacts: 0,
    machineContacts: 0,
    winner: null,
    lastAction: null,
    lastResult: null,
    fault: null,
    ballIndex: nextBallIndex(state.ballIndex),
  };
}

export function getActionForPhase(phase: GamePhase): PlayerAction | null {
  if (phase === 'ready-to-serve') return 'serve';
  if (phase === 'user-receive-window') return 'receive';
  if (phase === 'user-set-window') return 'set';
  if (phase === 'user-attack-window') return 'attack';
  return null;
}

export function getActionLabel(action: PlayerAction | null) {
  return action === 'receive'
    ? 'Pass'
    : action
      ? action.charAt(0).toUpperCase() + action.slice(1)
      : 'Continue';
}
