export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const WINNING_SCORE = 7;
export const MATCH_TIME_LIMIT_MS = 180_000;

export type Side = 'player' | 'cpu';
export type GamePhase =
  | 'title'
  | 'serve'
  | 'cpu-receive'
  | 'cpu-set'
  | 'cpu-attack'
  | 'player-receive'
  | 'player-set'
  | 'player-attack'
  | 'point'
  | 'paused'
  | 'result';

export type ContactIntent = 'serve' | 'pass' | 'set' | 'attack' | 'block' | 'special';
export type ContactQuality = 'clean' | 'weak' | 'late' | 'fault';
export type FaultType =
  'missed-serve' | 'shanked-pass' | 'bad-set' | 'net-hit' | 'blocked-attack' | 'out-of-bounds';

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  lastContact: ContactIntent | null;
}

export interface PlayerState {
  x: number;
  y: number;
  vy: number;
  facing: 1 | -1;
  action: ContactIntent | null;
  energy: number;
}

export type CpuState =
  'observe' | 'move' | 'receive' | 'set' | 'approach' | 'attack' | 'block' | 'recover';

export interface MatchState {
  phase: GamePhase;
  playerScore: number;
  cpuScore: number;
  rally: number;
  elapsedMs: number;
  seed: number;
  player: PlayerState;
  cpu: PlayerState;
  cpuState: CpuState;
  ball: BallState;
  contactQuality: ContactQuality | null;
  lastFault: FaultType | null;
  lastPointWinner: Side | null;
  specialMeter: number;
  muted: boolean;
  suddenDeath: boolean;
}

export interface MatchResult {
  winner: Side | 'draw';
  playerScore: number;
  cpuScore: number;
  rallies: number;
  durationMs: number;
}

export type GameEvent =
  | { type: 'phase'; phase: GamePhase }
  | { type: 'contact'; side: Side; intent: ContactIntent; quality: ContactQuality }
  | { type: 'point'; winner: Side; fault: FaultType | null }
  | { type: 'score'; player: number; cpu: number }
  | { type: 'match-complete'; result: MatchResult }
  | { type: 'pause'; paused: boolean };
