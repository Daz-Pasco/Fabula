import type {
  RecommendationInput,
  Recommendations,
} from "@fabula/contracts/recommendations";
import { getDatabase, snapshot } from "@fabula/db/connection";
import { describeFailure } from "@fabula/db/errors";
import {
  RankingError,
  rankCandidates,
} from "../../integrations/recommender/client";
import { readCandidates } from "./candidates";

export async function recommendBooks(
  actor: { id: string },
  { limit, ...filter }: RecommendationInput,
  signal?: AbortSignal,
): Promise<Recommendations> {
  signal?.throwIfAborted();

  const { candidates, signals } = await getDatabase().transaction(
    (transaction) => readCandidates(transaction, actor.id, filter),
    snapshot,
  );

  if (!candidates.size) return { outcome: "empty" };

  const ranking = await rankCandidates(
    candidates,
    { ...signals, limit },
    signal,
  ).catch((error: unknown) => {
    signal?.throwIfAborted();
    console.error(
      "recommendations.rank",
      error instanceof RankingError ? error.message : describeFailure(error),
    );
    return { status: "unavailable" as const };
  });

  if (ranking.status === "ranked") {
    const { method, coverage, items } = ranking;
    return { outcome: "ranked", method, coverage, items };
  }

  return {
    outcome: "editorial",
    reason: ranking.status,
    items: [...candidates.values()].slice(0, limit).map((work) => ({ work })),
  };
}
