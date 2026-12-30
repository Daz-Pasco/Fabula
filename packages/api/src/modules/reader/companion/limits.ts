export const limits = {
  questionsPerMinute: 8,
  questionsPerDay: 50,

  expansionSeconds: 10,
  context: 40_000,
  aroundSelection: 1_500,
  requestBytes: 200_000,
  outputTokens: 8_192,
  claims: 8,
  attempts: 2,
  terms: 24,

  passages: 4,
  credits: 4_000,
} as const;
