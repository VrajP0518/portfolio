export type ArenaRandom = () => number;

export function createArenaRandom(seed = 0x51a7c0de): ArenaRandom {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function chooseArenaOutcome<T>(
  random: ArenaRandom,
  outcomes: Array<{ value: T; weight: number }>,
) {
  const total = outcomes.reduce((sum, outcome) => sum + Math.max(0, outcome.weight), 0);
  if (total <= 0) return outcomes[0]?.value;
  let cursor = random() * total;
  for (const outcome of outcomes) {
    cursor -= Math.max(0, outcome.weight);
    if (cursor <= 0) return outcome.value;
  }
  return outcomes[outcomes.length - 1]?.value;
}
