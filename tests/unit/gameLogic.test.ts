import { describe, expect, it } from 'vitest';
import { chooseCpuDecision } from '../../src/game/ai';
import {
  advanceAfterPoint,
  applyContact,
  createMatchState,
  isMatchOver,
  qualityForRoll,
  resolvePoint,
} from '../../src/game/matchLogic';
import {
  isFloorContact,
  isNetCollision,
  isOutOfBounds,
  launchBall,
  stepBall,
} from '../../src/game/physics';
import { createGameRandom } from '../../src/game/random';
import type { MatchState } from '../../src/game/types';

describe('pixel volleyball match logic', () => {
  it('walks a guided serve through the player and CPU rally phases', () => {
    let state = createMatchState(7);
    state = applyContact(state, 'player', 'serve', 0.9);
    expect(state.phase).toBe('cpu-receive');
    state = applyContact(state, 'cpu', 'pass', 0.9);
    expect(state.phase).toBe('cpu-set');
    state = applyContact(state, 'cpu', 'set', 0.9);
    expect(state.phase).toBe('cpu-attack');
    state = applyContact(state, 'cpu', 'attack', 0.9);
    expect(state.phase).toBe('player-receive');
    state = applyContact(state, 'player', 'pass', 0.9);
    state = applyContact(state, 'player', 'set', 0.9);
    expect(applyContact(state, 'player', 'attack', 0.9).phase).toBe('cpu-receive');
  });

  it('resolves faults and uses the opposite point winner', () => {
    const state = { ...createMatchState(7), rally: 2 };
    const next = applyContact(state, 'player', 'serve', 0.01);
    expect(next.phase).toBe('point');
    expect(next.cpuScore).toBe(1);
    expect(next.lastFault).toBe('missed-serve');
  });

  it('requires a two-point lead at the target score', () => {
    const state = { ...createMatchState(), playerScore: 7, cpuScore: 6 };
    expect(isMatchOver(state)).toBe(false);
    expect(isMatchOver({ ...state, playerScore: 8 })).toBe(true);
  });

  it('resets a non-terminal point for the next serve', () => {
    const next = advanceAfterPoint(resolvePoint(createMatchState(), 'player'));
    expect(next.phase).toBe('serve');
    expect(next.rally).toBe(2);
    expect(next.playerScore).toBe(1);
  });

  it('keeps seeded CPU decisions reproducible', () => {
    const state = { ...createMatchState(3), phase: 'cpu-attack' as const };
    expect(chooseCpuDecision(state, createGameRandom(99))).toEqual(
      chooseCpuDecision(state, createGameRandom(99)),
    );
  });

  it('classifies contact quality and special meter usage', () => {
    expect(qualityForRoll(0.01)).toBe('fault');
    expect(qualityForRoll(0.9)).toBe('clean');
    let state: MatchState = { ...createMatchState(), phase: 'player-attack', specialMeter: 100 };
    state = applyContact(state, 'player', 'special', 0.9, true);
    expect(state.specialMeter).toBe(0);
  });
});

describe('pixel volleyball physics', () => {
  it('launches and advances a ball through an arc', () => {
    const ball = launchBall(
      createMatchState().ball,
      { x: 0.2, y: 0.6, z: 0.1 },
      { x: 0.75, y: 0.55, z: 0.1 },
      'attack',
    );
    const next = stepBall(ball, 100);
    expect(next.x).toBeGreaterThan(ball.x);
    expect(next.spin).toBeGreaterThan(ball.spin);
  });

  it('detects net, floor, and out-of-bounds contacts', () => {
    expect(isNetCollision({ x: 0.45, y: 0.4, z: 0.2 }, { x: 0.55, y: 0.4, z: 0.2 })).toBe(true);
    expect(isFloorContact({ x: 0.3, y: 0.76, z: 0.01 })).toBe(true);
    expect(isOutOfBounds({ x: 1.02, y: 0.5, z: 0 })).toBe(true);
  });
});
