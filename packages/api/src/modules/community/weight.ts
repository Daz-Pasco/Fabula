import type { ReviewDraft } from "@fabula/contracts/community";

interface ReviewFactors {
  isFriend: boolean;
  state: ReviewDraft["state"];
  useful: number;
  shared: number;
  distance: number | null;
  authorUseful: number;
}

export const votesToCount = 3;

const minShared = 3;
const fullReputation = 5;

function affinity({ shared, distance }: ReviewFactors) {
  if (shared < minShared || distance === null) return 1;

  return 1.5 - distance / 4;
}

export const isAlike = (factors: ReviewFactors) => affinity(factors) >= 1.25;

export function weigh(factors: ReviewFactors) {
  const { isFriend, state, useful, authorUseful } = factors;
  const relation = isFriend ? 3 : 1;
  const reading = state === "completed" ? 1 : 0.6;
  const usefulness = Math.min(2, 1 + Math.log2(1 + useful) / 4);
  const reputation =
    1 + 0.3 * (Math.min(authorUseful, fullReputation) / fullReputation);

  return relation * reading * affinity(factors) * usefulness * reputation;
}
