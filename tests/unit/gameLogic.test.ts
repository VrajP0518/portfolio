import { describe, expect, it } from 'vitest';
import { chooseCpuDecision } from '../../src/game/ai';
import {
  advanceAfterPoint,
  applyContact,
  createMatchState,
  isMatchOver,
  qualityForRoll,
  randomForState,
  resolvePoint,
  updateAttackCharge,
} from '../../src/game/matchLogic';
import {
  canContact,
  attackTimingFor,
  CPU_BASELINE_X,
  COURT_BOUNDS,
  createTrajectoryPlan,
  GRAVITY,
  isFloorContact,
  isNetCollision,
  isOutOfBounds,
  launchBall,
  NET_HEIGHT,
  powerBandFor,
  PLAYER_BASELINE_X,
  SERVE_DEPTH,
  stepBall,
} from '../../src/game/physics';
import { createGameRandom } from '../../src/game/random';
import type { MatchState } from '../../src/game/types';

describe('Court//Break match logic', () => {
  it('walks a legal player rally through serve, pass, set, and attack', () => {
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

  it('resolves a missed contact for the opposite side', () => {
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
    expect(next.attackCharge.percent).toBe(0);
    expect(next.player.x).toBe(PLAYER_BASELINE_X);
    expect(next.player.y).toBe(0);
    expect(next.cpu.x).toBe(CPU_BASELINE_X);
    expect(next.ball.y).toBe(SERVE_DEPTH);
    expect(next.serveSide).toBe('player');
    expect(advanceAfterPoint(resolvePoint(createMatchState(), 'cpu')).serveSide).toBe('cpu');
    expect(advanceAfterPoint(resolvePoint(createMatchState(), 'cpu')).ball.x).toBe(CPU_BASELINE_X);
  });

  it('allows the machine to serve after it wins a point', () => {
    const state = advanceAfterPoint(resolvePoint(createMatchState(), 'cpu'));
    const next = applyContact(state, 'cpu', 'serve', 0.9);
    expect(next.phase).toBe('player-receive');
    expect(next.serveSide).toBe('cpu');
  });

  it('makes practice mode forgiving without changing normal match rules', () => {
    const normal = { ...createMatchState(7), rally: 2 };
    const practice = { ...createMatchState(7, 'practice'), rally: 2 };
    expect(applyContact(normal, 'player', 'serve', 0.01).phase).toBe('point');
    expect(applyContact(practice, 'player', 'serve', 0.01).phase).toBe('cpu-receive');
  });

  it('keeps seeded CPU decisions reproducible', () => {
    const state = { ...createMatchState(3), phase: 'cpu-attack' as const };
    expect(chooseCpuDecision(state, createGameRandom(99))).toEqual(
      chooseCpuDecision(state, createGameRandom(99)),
    );
  });

  it('advances the seeded contact stream between touches', () => {
    const state = createMatchState(3);
    expect(randomForState(state)()).not.toBe(
      randomForState({ ...state, ball: { ...state.ball, contactCount: 1 } })(),
    );
  });

  it('classifies the attack power bands and emits charge state', () => {
    expect(powerBandFor(20)).toBe('weak');
    expect(powerBandFor(65)).toBe('sweet-spot');
    expect(powerBandFor(80)).toBe('aggressive');
    expect(powerBandFor(100)).toBe('overhit');
    const state = updateAttackCharge(createMatchState(), true, 80);
    expect(state.attackCharge).toMatchObject({ active: true, percent: 80, band: 'aggressive' });
  });
});

describe('Court//Break physics', () => {
  it('creates a grounded spike trajectory that is deliberately below the net', () => {
    const plan = createTrajectoryPlan('player', 'attack', { x: 0.38, y: 0.58, z: 0.15 }, 65, false);
    expect(plan.type).toBe('grounded-spike');
    expect(plan.to.x).toBeLessThan(0.5);
  });

  it('starts every player serve from the baseline contact point', () => {
    const plan = createTrajectoryPlan(
      'player',
      'serve',
      { x: PLAYER_BASELINE_X, y: SERVE_DEPTH, z: 0.16 },
      65,
    );
    expect(plan.from).toEqual({ x: PLAYER_BASELINE_X, y: SERVE_DEPTH, z: 0.16 });
    expect(plan.to.x).toBeGreaterThan(0.5);
    expect(plan.to.z).toBeGreaterThanOrEqual(NET_HEIGHT);
  });

  it('creates a jumping spike that targets the opponent court', () => {
    const plan = createTrajectoryPlan('player', 'attack', { x: 0.42, y: 0.58, z: 0.55 }, 65, true);
    expect(plan.type).toBe('jump-spike');
    expect(plan.to.x).toBeGreaterThan(0.5);
  });

  it('keeps standard CPU touches inside the playable court', () => {
    const from = { x: 0.72, y: 0.58, z: 0.2 };
    const pass = createTrajectoryPlan('cpu', 'pass', from, 55);
    const set = createTrajectoryPlan('cpu', 'set', from, 55);
    const attack = createTrajectoryPlan('cpu', 'attack', from, 62, true);
    expect(isOutOfBounds(pass.to)).toBe(false);
    expect(isOutOfBounds(set.to)).toBe(false);
    expect(isOutOfBounds(attack.to)).toBe(false);
    expect(attack.type).toBe('jump-spike');
    const setEndVerticalVelocity =
      (set.to.z - set.from.z) / set.duration +
      (GRAVITY * set.duration) / 2 -
      GRAVITY * set.duration;
    expect(setEndVerticalVelocity).toBeLessThan(0);
  });

  it('keeps a bump/pass high and safe', () => {
    const plan = createTrajectoryPlan('player', 'pass', { x: 0.24, y: 0.58, z: 0.15 }, 55);
    expect(plan.type).toBe('pass');
    expect(plan.to.z).toBeGreaterThan(0.3);
    expect(plan.to.z).toBeLessThan(0.45);
    expect(plan.to.x).toBeLessThan(0.5);
    expect(plan.to.x).toBe(plan.from.x);
  });

  it('sets toward a near-net attack pocket with bounded variation', () => {
    const plan = createTrajectoryPlan(
      'player',
      'set',
      { x: 0.29, y: 0.52, z: 0.38 },
      55,
      false,
      0.02,
    );
    expect(plan.to.x).toBeGreaterThan(0.4);
    expect(plan.to.x).toBeLessThan(0.5);
    expect(createTrajectoryPlan('player', 'set', plan.from, 55, false, -0.02).to.x).not.toBe(
      plan.to.x,
    );
  });

  it('allows a controlled second-ball attack after a dig', () => {
    const state = {
      ...createMatchState(),
      phase: 'player-set' as const,
      ball: {
        ...createMatchState().ball,
        x: 0.36,
        y: 0.5,
        z: 0.32,
        vx: 0.18,
      },
    };
    expect(applyContact(state, 'player', 'attack', 0.9).phase).toBe('cpu-receive');
  });

  it('classifies the airborne attack timing window', () => {
    const player = { ...createMatchState().player, x: 0.42, y: 0.8 };
    const ball = { ...createMatchState().ball, x: 0.42, y: 0.58, z: 0.55, vx: 0.1 };
    expect(attackTimingFor(ball, player)).toBe('sweet-spot');
    expect(attackTimingFor({ ...ball, z: 0.72 }, player)).toBe('early');
    expect(attackTimingFor({ ...ball, z: 0.35 }, player)).toBe('late');
  });

  it('makes maximum airborne power an out-of-bounds trajectory', () => {
    const plan = createTrajectoryPlan('player', 'attack', { x: 0.42, y: 0.58, z: 0.55 }, 100, true);
    expect(plan.type).toBe('overhit');
    expect(isOutOfBounds(plan.to)).toBe(true);
  });

  it('detects net, floor, and out-of-bounds contacts', () => {
    expect(isNetCollision({ x: 0.45, y: 0.4, z: 0.2 }, { x: 0.55, y: 0.4, z: 0.2 })).toBe(true);
    expect(isNetCollision({ x: 0.45, y: 0.4, z: 0.4 }, { x: 0.55, y: 0.4, z: 0.4 })).toBe(false);
    expect(isFloorContact({ x: 0.3, y: 0.76, z: 0.01 })).toBe(true);
    expect(isFloorContact({ x: 0.42, y: 0.48, z: 0.01 })).toBe(true);
    expect(isOutOfBounds({ x: 1.02, y: 0.5, z: 0 })).toBe(true);
    expect(isOutOfBounds({ x: COURT_BOUNDS.minX - 0.001, y: 0.5, z: 0 })).toBe(true);
  });

  it('requires an incoming ball to be inside the contact window', () => {
    const ball = launchBall(
      createMatchState().ball,
      createTrajectoryPlan('cpu', 'attack', { x: 0.8, y: 0.58, z: 0.15 }, 62, false),
    );
    const player = { ...createMatchState().player, x: 0.24 };
    expect(canContact({ ...ball, x: 0.24, z: 0.2 }, player, 'player', 'pass')).toBe(true);
    expect(canContact({ ...ball, x: 0.8, z: 0.2 }, player, 'player', 'pass')).toBe(false);
  });

  it('keeps a settled pass or set contactable after horizontal motion stops', () => {
    const state = {
      ...createMatchState(),
      phase: 'player-attack' as const,
      ball: {
        ...createMatchState().ball,
        x: 0.44,
        y: 0.42,
        z: 0.58,
        vx: 0,
        lastContact: 'set' as const,
        lastContactSide: 'player' as const,
        trajectory: 'set' as const,
      },
      player: { ...createMatchState().player, x: 0.42, y: 0.6 },
    };
    expect(canContact(state.ball, state.player, 'player', 'attack')).toBe(true);
  });

  it("allows setters to receive their own side's setup arc", () => {
    const playerPass = launchBall(
      createMatchState().ball,
      createTrajectoryPlan('player', 'pass', { x: 0.24, y: 0.58, z: 0.15 }, 55),
    );
    const cpuPass = launchBall(
      createMatchState().ball,
      createTrajectoryPlan('cpu', 'pass', { x: 0.72, y: 0.58, z: 0.15 }, 55),
    );
    const settledPlayerPass = { ...playerPass, lastContactSide: 'player' as const };
    const settledCpuPass = { ...cpuPass, lastContactSide: 'cpu' as const };
    expect(playerPass.vx).toBe(0);
    expect(cpuPass.vx).toBe(0);
    expect(
      canContact(
        { ...settledPlayerPass, x: 0.3, y: 0.54, z: 0.25 },
        { ...createMatchState().player, x: 0.3 },
        'player',
        'set',
      ),
    ).toBe(true);
    expect(
      canContact(
        { ...settledCpuPass, x: 0.65, y: 0.54, z: 0.25 },
        { ...createMatchState().cpu, x: 0.65 },
        'cpu',
        'set',
      ),
    ).toBe(true);
  });

  it('advances a launched ball and decays spin', () => {
    const ball = launchBall(
      createMatchState().ball,
      createTrajectoryPlan('player', 'pass', { x: 0.2, y: 0.58, z: 0.15 }, 55),
    );
    const next = stepBall(ball, 100);
    expect(next.x).toBe(ball.x);
    expect(next.spin).toBeLessThan(ball.spin);
  });

  it('keeps TypeScript consumers compatible with a concrete MatchState', () => {
    const state: MatchState = createMatchState();
    expect(qualityForRoll(0.9)).toBe('clean');
    expect(state.lastOutcome).toBe('in-play');
  });
});
