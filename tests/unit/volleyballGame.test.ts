import { describe, expect, it } from 'vitest';
import {
  advanceAfterRally,
  applyMachineAction,
  applyPlayerAction,
  createGameState,
  getActionForPhase,
  nextBallIndex,
} from '../../src/lib/volleyballGame';

describe('volleyball game state machine', () => {
  it('moves a clean player rally through serve, pass, set, and attack', () => {
    let state = createGameState();
    state = applyPlayerAction(state, 'serve', 1);
    expect(state.phase).toBe('user-receive-window');
    expect(state.unlocked).toBe(1);
    state = applyPlayerAction(state, 'receive', 1);
    expect(state.phase).toBe('user-set-window');
    expect(state.unlocked).toBe(2);
    state = applyPlayerAction(state, 'set', 1);
    expect(state.phase).toBe('user-attack-window');
    state = applyPlayerAction(state, 'attack', 1);
    expect(state.phase).toBe('cpu-receive');
    expect(state.unlocked).toBe(4);
  });

  it('awards a point when the player misses a contact', () => {
    const result = applyPlayerAction(createGameState(), 'serve', 0);
    expect(result.phase).toBe('rally-result');
    expect(result.winner).toBe('machine');
    expect(result.machineScore).toBe(1);
    expect(result.fault).toBe('IN THE NET');
    expect(getActionForPhase(result.phase)).toBeNull();
  });

  it('allows weighted machine errors to award the player a point', () => {
    let state = createGameState();
    state = applyPlayerAction(state, 'serve', 1);
    state = applyPlayerAction(state, 'receive', 1);
    state = applyPlayerAction(state, 'set', 1);
    state = applyPlayerAction(state, 'attack', 1);
    state = applyMachineAction(state, 'receive', 0);
    expect(state.phase).toBe('rally-result');
    expect(state.winner).toBe('player');
    expect(state.playerScore).toBe(1);
    expect(state.machineErrors).toBe(1);
    expect(state.fault).toBe('MACHINE ERROR');
  });

  it('starts the next rally and cycles the ball after a point', () => {
    const result = applyPlayerAction(createGameState(2), 'serve', 0);
    const next = advanceAfterRally(result);
    expect(next.phase).toBe('ready-to-serve');
    expect(next.rallyNumber).toBe(2);
    expect(next.ballIndex).toBe(nextBallIndex(2));
  });
});
