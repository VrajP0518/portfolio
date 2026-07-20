import { describe, expect, it } from 'vitest';
import { chooseArenaOutcome, createArenaRandom } from '../../src/lib/arenaRandom';

describe('arena random helpers', () => {
  it('is deterministic for a fixed seed', () => {
    const first = createArenaRandom(42);
    const second = createArenaRandom(42);
    expect([first(), first(), first()]).toEqual([second(), second(), second()]);
  });

  it('selects weighted outcomes from a seeded stream', () => {
    const random = createArenaRandom(7);
    const outcome = chooseArenaOutcome(random, [
      { value: 'clean', weight: 9 },
      { value: 'fault', weight: 1 },
    ]);
    expect(['clean', 'fault']).toContain(outcome);
  });
});
