import { describe, expect, it } from 'vitest';
import {
  FULL_TURN,
  getDestinationIndex,
  getNextBallIndex,
  getSpinReading,
  getSpinStrength,
  isSpinServe,
  unwrapAngle,
} from '../../src/lib/volleyballGesture';

describe('volleyball spin gesture', () => {
  it('unwraps angles across the -pi/pi boundary', () => {
    expect(unwrapAngle((-179 * Math.PI) / 180 - (179 * Math.PI) / 180)).toBeCloseTo(
      (2 * Math.PI) / 180,
    );
  });

  it('accepts a consistent circle and rejects direction-reversing scribbles', () => {
    const circle = getSpinReading(FULL_TURN, FULL_TURN, 6);
    const scribble = getSpinReading(0.1, FULL_TURN * 2, 10);

    expect(isSpinServe(circle)).toBe(true);
    expect(isSpinServe(scribble)).toBe(false);
  });

  it('makes faster, multi-turn serves stronger', () => {
    const controlled = getSpinStrength(getSpinReading(FULL_TURN * 0.75, FULL_TURN * 0.75, 4));
    const powerful = getSpinStrength(getSpinReading(FULL_TURN * 3, FULL_TURN * 3, 12));

    expect(powerful).toBeGreaterThan(controlled);
    expect(powerful).toBeCloseTo(1);
  });

  it('maps power progressively deeper into the available page stops', () => {
    expect(getDestinationIndex(0, 6)).toBe(0);
    expect(getDestinationIndex(0.5, 6)).toBeGreaterThan(0);
    expect(getDestinationIndex(1, 6)).toBe(5);
  });

  it('always replaces the served ball with the next variant', () => {
    expect(getNextBallIndex(0, 3)).toBe(1);
    expect(getNextBallIndex(1, 3)).toBe(2);
    expect(getNextBallIndex(2, 3)).toBe(0);
  });
});
