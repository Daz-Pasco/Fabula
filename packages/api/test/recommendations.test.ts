import type { WorkSummary } from "@fabula/contracts/catalog";
import { recommendationsSchema } from "@fabula/contracts/recommendations";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { zRankRequest } from "../src/integrations/recommender/generated/zod.gen";
import { recommendBooks } from "../src/modules/recommendations";

vi.hoisted(() => {
  process.env.RECOMMENDER_TIMEOUT_MS = "60";
});

const world = vi.hoisted(() => ({
  candidates: new Map<string, unknown>(),
  signals: {},
}));

vi.mock("@fabula/db/connection", () => ({
  snapshot: {},
  getDatabase: () => ({
    transaction: (work: (transaction: object) => unknown) => work({}),
  }),
}));

vi.mock("../src/modules/recommendations/candidates", () => ({
  readCandidates: async () => world,
}));

const book = (id: string): WorkSummary => ({
  id,
  title: `Title ${id}`,
  authors: ["Someone"],
  genres: ["Horror"],
  year: 1900,
  pages: 200,
  coverUrl: `/api/editions/${id}/cover`,
});

const ranker = vi.fn<typeof fetch>();
const input = { query: "", genre: "Horror", maxPages: 300, limit: 2 };
const recommend = async (signal?: AbortSignal) =>
  recommendationsSchema.parse(
    await recommendBooks({ id: "reader" }, input, signal),
  );

const answer = {
  catalogVersion: zRankRequest.shape.catalogVersion.value,
  modelVersion: "0".repeat(64),
  method: "tfidf",
  status: "ranked",
  coverage: { candidates: 3, covered: 3 },
  items: [
    { id: "c", score: 0.9, reasons: ["genres"] },
    { id: "a", score: 0.4, reasons: ["genres"] },
  ],
};

const editorial = (reason: string) => ({
  outcome: "editorial",
  reason,
  items: [{ work: book("a") }, { work: book("b") }],
});

beforeEach(() => {
  world.candidates = new Map(["a", "b", "c"].map((id) => [id, book(id)]));
  world.signals = {
    genres: ["Horror"],
    favoriteIds: [],
    positiveRatingIds: [],
  };
  ranker.mockReset();
  vi.stubGlobal("fetch", ranker);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("a valid ranking keeps its order, method, reasons and coverage", async () => {
  ranker.mockResolvedValue(Response.json(answer));

  expect(await recommend()).toEqual({
    outcome: "ranked",
    method: "tfidf",
    coverage: answer.coverage,
    items: [
      { work: book("c"), score: 0.9, reasons: ["genres"] },
      { work: book("a"), score: 0.4, reasons: ["genres"] },
    ],
  });
});

test("without a candidate nobody asks for a ranking", async () => {
  world.candidates = new Map();

  expect(await recommend()).toEqual({ outcome: "empty" });
  expect(ranker).not.toHaveBeenCalled();
});

test("without a signal the first candidates come by title, and it says why", async () => {
  ranker.mockResolvedValue(
    Response.json({
      ...answer,
      status: "no_signal",
      items: [],
    }),
  );

  expect(await recommend()).toEqual(editorial("no_signal"));
});

test("a ranking service that is away does not take the books away", async () => {
  ranker.mockRejectedValue(new TypeError("fetch failed"));

  expect(await recommend()).toEqual(editorial("unavailable"));
});

const neverAnswer: typeof fetch = (_url, init) =>
  new Promise((_resolve, reject) => {
    const signal = init?.signal;
    const stop = () => reject(signal?.reason);

    if (signal?.aborted) stop();
    else signal?.addEventListener("abort", stop);
  });

test("a late ranking stops at the deadline", async () => {
  ranker.mockImplementation(neverAnswer);
  const start = performance.now();

  expect(await recommend()).toEqual(editorial("unavailable"));
  expect(performance.now() - start).toBeLessThan(1_000);
});
