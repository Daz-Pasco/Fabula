import { oc } from "@orpc/contract";
import { z } from "zod";
import { catalogFilter, workSummarySchema } from "../catalog/contract";

export const selectionSize = 12;

export const recommendationInput = catalogFilter.extend({
  limit: z.number().int().min(1).max(selectionSize).default(selectionSize),
});

export type RecommendationInput = z.output<typeof recommendationInput>;

const rankedWork = z.object({
  work: workSummarySchema,
  score: z.number(),
  reasons: z
    .array(z.enum(["genres", "favorites", "collaborative", "popularity"]))
    .min(1),
});

export type RankedWork = z.infer<typeof rankedWork>;

export const recommendationsSchema = z.discriminatedUnion("outcome", [
  z.object({ outcome: z.literal("empty") }),
  z.object({
    outcome: z.literal("ranked"),
    method: z.enum(["tfidf", "als", "rrf", "most_popular"]),
    coverage: z.object({
      candidates: z.number().int().nonnegative(),
      covered: z.number().int().nonnegative(),
    }),
    items: z.array(rankedWork).min(1),
  }),
  z.object({
    outcome: z.literal("editorial"),
    reason: z.enum([
      "no_signal",
      "no_matches",
      "unindexed_candidates",
      "unavailable",
    ]),
    items: z.array(z.object({ work: workSummarySchema })).min(1),
  }),
]);

export type Recommendations = z.infer<typeof recommendationsSchema>;

export const recommendationsContract = {
  list: oc.input(recommendationInput).output(recommendationsSchema),
};
