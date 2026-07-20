import { describe, expect, it } from 'vitest';
import {
  crossedArenaNet,
  createArenaTrajectory,
  getArenaDepthScale,
  isArenaFloorContact,
  isArenaOut,
  sampleArenaTrajectory,
} from '../../src/lib/arenaPhysics';

describe('arena physics helpers', () => {
  it('creates a readable arcing trajectory', () => {
    const trajectory = createArenaTrajectory({ x: 0.2, y: 0.7 }, { x: 0.8, y: 0.3 }, 400, 0.2);
    const midpoint = sampleArenaTrajectory(trajectory, 200);
    expect(midpoint.progress).toBe(0.5);
    expect(midpoint.x).toBeGreaterThan(0.4);
    expect(midpoint.y).toBeLessThan(0.5);
  });

  it('detects net crossing, floor contact, and out of bounds', () => {
    expect(crossedArenaNet({ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 })).toBe(true);
    expect(isArenaFloorContact({ x: 0.5, y: 0.9 })).toBe(true);
    expect(isArenaOut({ x: 1.2, y: 0.4 })).toBe(true);
  });

  it('scales the ball with depth', () => {
    expect(getArenaDepthScale(0.85)).toBeGreaterThan(getArenaDepthScale(0.15));
  });
});
