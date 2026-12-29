import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CatalogFilter } from "@fabula/contracts/catalog";
import { getDatabase } from "@fabula/db/connection";
import {
  assistantRun,
  edition,
  favoriteWork,
  interaction,
  libraryEntry,
  preferences,
  user,
  work,
} from "@fabula/db/schema";
import { createRouterClient } from "@orpc/server";
import { eq, inArray, sql } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import { zRankRequest } from "../src/integrations/recommender/generated/zod.gen";
import { readMessages } from "../src/modules/assistant/chat";
import { openLiveRun } from "../src/modules/assistant/live-run";
import { getRecommendations } from "../src/modules/assistant/tools/get-recommendations";
import { preferencesRouter } from "../src/modules/preferences";
import { recommendationsRouter } from "../src/modules/recommendations";

const testDatabase = process.env.FABULA_TEST_DATABASE_URL;

vi.mock("@fabula/auth/session", () => ({
  readSession: async (headers: Headers) => {
    const id = headers.get("x-reader");

    return id && { id: `session-${id}`, user: { id } };
  },
}));

const run = crypto.randomUUID().slice(0, 8);
const reader = { id: `test-${run}` };
const horror = `Horror ${run}`;
const satire = `Satire ${run}`;

const books = {
  dracula: { genres: [horror], editions: [586] },
  frankenstein: { genres: [horror, satire], editions: [584, 284] },
  machine: { genres: [horror], editions: [119] },
  poe: { genres: [horror], editions: [300] },
  retired: { genres: [horror], editions: [90], published: false },
  wit: { genres: [satire], editions: [150] },
} satisfies Record<
  string,
  { genres: string[]; editions: number[]; published?: boolean }
>;
type Book = keyof typeof books;

const idOf = (book: string) => `${run}-${book}`;
const ids = (...names: Book[]) => names.map(idOf);

const context = {
  request: new Request("http://fabula.test", {
    headers: { "x-reader": reader.id },
  }),
};
const client = {
  preferences: createRouterClient(preferencesRouter, { context }),
  recommendations: createRouterClient(recommendationsRouter, { context }),
};

const ranker = vi.fn<typeof fetch>(async () =>
  Promise.reject(new TypeError("fetch failed")),
);

const sentRequests = () =>
  ranker.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));

async function readIds(filter: Partial<CatalogFilter>) {
  const selection = await client.recommendations.list({
    genre: horror,
    ...filter,
  });

  return selection.outcome === "empty"
    ? []
    : selection.items.map((item) => item.work.id);
}

const savePreferences = (genres: string[], expectedRevision: number) =>
  client.preferences.update({
    operationId: crypto.randomUUID(),
    expectedRevision,
    genres,
    favoriteWorkIds: ids("wit"),
  });

const removeReader = () =>
  getDatabase().delete(user).where(eq(user.id, reader.id));

describe.skipIf(!testDatabase)("the choice of the books", () => {
  let root: string;

  beforeAll(async () => {
    vi.stubGlobal("fetch", ranker);
    vi.spyOn(console, "error").mockImplementation(() => {});

    for (const [name, book] of Object.entries(books)) {
      const {
        genres,
        editions,
        published = true,
      }: { genres: string[]; editions: number[]; published?: boolean } = book;

      await getDatabase()
        .insert(work)
        .values({
          id: idOf(name),
          title: name,
          authors: ["Someone"],
          genres,
          year: 1900,
          search: sql`to_tsvector('simple', ${name})`,
        });
      await getDatabase()
        .insert(edition)
        .values(
          editions.map((pages, place) => ({
            id: `${idOf(name)}-${place}`,
            workId: idOf(name),
            title: name,
            language: "en",
            pages,
            sourceUrl: "https://example.test/book",
            publisher: "Test",
            licenseUrl: "https://example.test/license",
            rightsNote: "",
            epubSha256: "0",
            coverSha256: "0",
            published,
          })),
        );
    }

    root = await mkdtemp(join(tmpdir(), "fabula-catalog-"));
    vi.stubEnv("FABULA_CATALOG_ROOT", root);
    return async () => {
      vi.unstubAllEnvs();
      await rm(root, { recursive: true, force: true });
    };
  });

  beforeEach(async () => {
    ranker.mockClear();
    await removeReader();
    await getDatabase()
      .insert(user)
      .values({
        id: reader.id,
        name: "Test",
        email: `${reader.id}@example.test`,
      });
  });

  afterAll(async () => {
    const works = Object.keys(books).map(idOf);

    await removeReader();
    await getDatabase().delete(edition).where(inArray(edition.workId, works));
    await getDatabase().delete(work).where(inArray(work.id, works));
    await getDatabase().$client.end();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const unlikeCatalog = ` ${horror.toUpperCase()} `;
  const upTo300 = ids("frankenstein", "machine", "poe");
  const short = { id: idOf("frankenstein"), pages: 284 };

  test.each([
    {
      when: "the ranking answers",
      genre: horror,
      asked: unlikeCatalog,
      candidates: upTo300,
      ranking: {
        catalogVersion: zRankRequest.shape.catalogVersion.value,
        modelVersion: "0".repeat(64),
        method: "tfidf",
        status: "ranked",
        coverage: { candidates: 3, covered: 3 },
        items: [
          { id: idOf("poe"), score: 0.9, reasons: ["genres", "favorites"] },
          { id: idOf("frankenstein"), score: 0.7, reasons: ["genres"] },
        ],
      },
      expected: {
        outcome: "ranked",
        method: "tfidf",
        items: [{ work: { id: idOf("poe"), pages: 300 } }, { work: short }],
      },
    },
    {
      when: "the ranking is away",
      genre: horror,
      asked: unlikeCatalog,
      candidates: upTo300,
      expected: {
        outcome: "editorial",
        reason: "unavailable",
        items: [
          { work: short },
          { work: { id: idOf("machine") } },
          { work: { id: idOf("poe") } },
        ],
      },
    },
  ])(
    "up to 300 pages Home and the chat give the same books when $when",
    async ({ genre, asked, candidates, ranking, expected }) => {
      const runId = crypto.randomUUID();
      await getDatabase()
        .insert(assistantRun)
        .values({ id: runId, userId: reader.id, input: "Up to 300 pages" });
      await savePreferences([horror], 1);
      if (ranking) {
        ranker
          .mockResolvedValueOnce(Response.json(ranking))
          .mockResolvedValueOnce(Response.json(ranking));
      }
      const filter = { query: "", genre, maxPages: 300 };
      const home = await client.recommendations.list(filter);
      expect(home).toMatchObject(expected);

      const { live, close } = openLiveRun({ id: runId, actor: reader });
      try {
        const tool = getRecommendations(live);
        const chat = await tool.execute(
          tool.inputSchema.parse({ ...filter, genre: asked }),
        );
        expect(chat).toMatchObject({ outcome: home.outcome });
      } finally {
        close();
      }

      const { runs } = await getDatabase().transaction((transaction) =>
        readMessages(transaction, reader.id, null),
      );
      const saved = [{ filter, selection: home }];
      expect(live.recommendations).toEqual(saved);
      expect(runs[0]?.recommendations).toEqual(saved);
      expect(sentRequests().map(({ candidateIds }) => candidateIds)).toEqual(
        candidates ? [candidates, candidates] : [],
      );
    },
  );

  test("text, genre and length hold together", async () => {
    expect(await readIds({ query: "machine" })).toEqual(ids("machine"));
    expect(await readIds({ query: "machine", genre: satire })).toEqual([]);
    expect(await readIds({ query: "machine", maxPages: 100 })).toEqual([]);
    expect(await readIds({ genre: ` ${horror.toUpperCase()} ` })).toEqual(
      ids("dracula", "frankenstein", "machine", "poe"),
    );
    expect(await readIds({ genre: `No ${horror}` })).toEqual([]);
  });

  test("the books the reader knows stay out, those they wait for stay in", async () => {
    const userId = reader.id;
    const [dracula, frankenstein, machine, poe] = ids(
      "dracula",
      "frankenstein",
      "machine",
      "poe",
    ) as [string, string, string, string];
    const origin = "reader" as const;

    await getDatabase().insert(preferences).values({ userId, revision: 2 });
    await getDatabase()
      .insert(favoriteWork)
      .values({ userId, workId: dracula, position: 0 });
    await getDatabase()
      .insert(libraryEntry)
      .values([
        { userId, workId: machine, state: "wishlist" },
        { userId, workId: poe, state: "completed", rating: 5 },
      ]);
    await getDatabase()
      .insert(interaction)
      .values([
        { userId, workId: frankenstein, kind: "completed", origin },
        { userId, workId: frankenstein, kind: "removed", origin },
        { userId, workId: machine, kind: "wishlist", origin },
        { userId, workId: poe, kind: "completed", origin },
        { userId, workId: poe, kind: "rating", value: 5, origin },
      ]);

    expect(await readIds({})).toEqual([machine]);
    expect(sentRequests()).toMatchObject([
      {
        candidateIds: [machine],
        favoriteIds: [dracula],
        positiveRatingIds: [poe],
      },
    ]);
  });
});
