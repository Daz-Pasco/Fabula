export const limits = {
  runsPerMinute: 10,
  runsPerDay: 50,

  steps: 5,
  toolCalls: 12,
  outputLength: 12_000,
  heldLength: 160,
  toolCallBytes: 64 * 1024,
  requestBytes: 48_000,
  seconds: 60,
  staleSeconds: 75,

  historyRuns: 10,
  historyLength: 20_000,
  pauseHours: 6,
  recalledLists: 3,

  notesLength: 1_500,
  notesSeconds: 12,
  notedRuns: 30,
  notedLength: 2_000,
  notesOverheadBytes: 3_000,

  proposalMinutes: 10,
  toolDataDays: 7,
} as const;
