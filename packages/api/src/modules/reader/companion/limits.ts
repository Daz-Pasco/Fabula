export const limits = {
  questionsPerMinute: 8,
  questionsPerDay: 50,

  expansionSeconds: 10,
  context: 60_000,
  requestBytes: 200_000,
  claims: 8,
  terms: 24,

  passages: 4,
} as const;

export const supportThreshold = 0.95;
