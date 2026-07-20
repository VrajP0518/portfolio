export type GameRandom = () => number;

export function createGameRandom(seed: number): GameRandom {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function chooseWeighted<T>(
  random: GameRandom,
  choices: Array<{ value: T; weight: number }>,
) {
  const total = choices.reduce((sum, choice) => sum + Math.max(0, choice.weight), 0);
  if (total <= 0) return choices[0]?.value;
  let cursor = random() * total;
  for (const choice of choices) {
    cursor -= Math.max(0, choice.weight);
    if (cursor <= 0) return choice.value;
  }
  return choices[choices.length - 1]?.value;
}
