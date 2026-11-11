import { getRecommenderEnvironment } from "@fabula/env/recommender";
import type {
  MethodName,
  RankData,
  RankedWork,
  RankRequest,
  RankResponse,
  Reason,
} from "./generated/types.gen";
import { zRankRequest, zRankResponse } from "./generated/zod.gen";

const path: RankData["url"] = "/v1/rank";

const catalogVersion = zRankRequest.shape.catalogVersion.value;

const possibleReasons: Record<MethodName, readonly Reason[]> = {
  tfidf: ["genres", "favorites"],
  als: ["collaborative"],
  rrf: ["genres", "favorites", "collaborative"],
  most_popular: ["popularity"],
};

function isCoverageCoherent({
  status,
  method,
  coverage,
}: Pick<RankResponse, "status" | "method" | "coverage">) {
  const isPartial = coverage.covered < coverage.candidates;

  return status === "unindexed_candidates"
    ? isPartial
    : coverage.covered > 0 && (!isPartial || method === "als");
}

const zCoherentResponse = zRankResponse.refine(
  ({ status, method, coverage, items }) =>
    (status === "ranked") === items.length > 0 &&
    isCoverageCoherent({ status, method, coverage }) &&
    items.length <= coverage.covered &&
    coverage.covered <= coverage.candidates &&
    items.every(({ reasons }) =>
      reasons.every((reason) => possibleReasons[method].includes(reason)),
    ) &&
    items.every(
      ({ score }, place) => score <= (items[place - 1]?.score ?? score),
    ),
);

type Signals = Omit<RankRequest, "catalogVersion" | "candidateIds">;

const holds: Record<Reason, (signals: Signals) => boolean> = {
  genres: ({ genres }) => genres.length > 0,
  favorites: ({ favoriteIds }) => favoriteIds.length > 0,
  collaborative: ({ favoriteIds, positiveRatingIds }) =>
    favoriteIds.length + positiveRatingIds.length > 0,
  popularity: () => true,
};

export class RankingError extends Error {
  override name = "RankingError";
}

export async function rankCandidates<Work>(
  candidates: ReadonlyMap<string, Work>,
  signals: Signals,
  signal?: AbortSignal,
) {
  const environment = getRecommenderEnvironment();
  const deadline = AbortSignal.timeout(environment.RECOMMENDER_TIMEOUT_MS);
  const request: RankRequest = {
    ...signals,
    catalogVersion,
    candidateIds: [...candidates.keys()],
  };
  const response = await fetch(new URL(path, environment.RECOMMENDER_URL), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-service-key": environment.RECOMMENDER_SECRET,
    },
    body: JSON.stringify(request),
    redirect: "error",
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
  });

  if (!response.ok) {
    await response.body?.cancel();
    throw new RankingError(`The recommender answered ${response.status}`);
  }

  const { items, ...ranking } = zCoherentResponse.parse(await response.json());

  if (
    items.length > signals.limit ||
    ranking.coverage.candidates !== candidates.size
  ) {
    throw new RankingError("The recommender counted the works wrong");
  }
  if (
    !items.every((item) => item.reasons.every((why) => holds[why](signals)))
  ) {
    throw new RankingError("The recommender gave a reason that is not true");
  }

  return { ...ranking, items: matchCandidates(candidates, items) };
}

function matchCandidates<Work>(
  candidates: ReadonlyMap<string, Work>,
  items: RankedWork[],
) {
  const matched = new Set<string>();

  return items.map(({ id, score, reasons }) => {
    const work = candidates.get(id);

    if (!work || matched.has(id)) {
      throw new RankingError("The recommender returned an unexpected work");
    }

    matched.add(id);
    return { work, score, reasons };
  });
}
