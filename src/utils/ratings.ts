export function averageFromScores(scores: number[]): number {
  if (scores.length === 0) return 0;
  const total = scores.reduce((sum, score) => sum + score, 0);
  return Math.round((total / scores.length) * 10) / 10;
}

export function starSplit(scores: number[]) {
  const split = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const score of scores) {
    if (score >= 1 && score <= 5) {
      split[score as 1 | 2 | 3 | 4 | 5] += 1;
    }
  }
  return split;
}
