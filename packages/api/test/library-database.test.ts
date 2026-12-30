import type { LibraryEntry } from "@fabula/contracts/library";
import { getDatabase } from "@fabula/db/connection";
import { edition, interaction, user, work } from "@fabula/db/schema";
import { createRouterClient } from "@orpc/server";
import { asc, eq, inArray, sql } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import { libraryRouter } from "../src/modules/library";

const testDatabase = process.env.FABULA_TEST_DATABASE_URL;

vi.mock("@fabula/auth/session", () => ({
  readSession: async (headers: Headers) => {
    const id = headers.get("x-reader");

    return id && { id: `session-${id}`, user: { id } };
  },
}));

const run = crypto.randomUUID().slice(0, 8);
const reader = `test-${run}`;
const stranger = `test-other-${run}`;
const [emma, dracula, ulysses] = ["Emma", "Dracula", "Ulysses"].map(
  (title) => `${run}-${title}`,
) as [string, string, string];

const libraryOf = (id?: string) =>
  createRouterClient(libraryRouter, {
    context: () => ({
      request: new Request("http://fabula.test", {
        headers: id ? { "x-reader": id } : {},
      }),
    }),
  });
const library = libraryOf(reader);
const newOperation = () => crypto.randomUUID();

const add = (workId: string) =>
  library.add({ workId, operationId: newOperation() });

const change = (
  { id, revision, state, rating }: LibraryEntry,
  values: Partial<Pick<LibraryEntry, "state" | "rating">>,
) => ({
  id,
  expectedRevision: revision,
  state,
  rating,
  ...values,
  operationId: newOperation(),
});

async function readSignals() {
  const rows = await getDatabase()
    .select({ kind: interaction.kind, value: interaction.value })
    .from(interaction)
    .where(eq(interaction.userId, reader))
    .orderBy(asc(interaction.id));

  return rows.map(({ kind, value }) => (value ? `${kind} ${value}` : kind));
}

const conflict = { code: "CONFLICT" };
const notFound = { code: "NOT_FOUND" };

describe.skipIf(!testDatabase)("the library in the database", () => {
  const removeReaders = () =>
    getDatabase()
      .delete(user)
      .where(inArray(user.id, [reader, stranger]));

  beforeAll(async () => {
    await getDatabase()
      .insert(work)
      .values(
        [emma, dracula, ulysses].map((id) => ({
          id,
          title: id,
          authors: ["Someone"],
          genres: [],
          year: 1900,
          search: sql`to_tsvector('simple', ${id})`,
        })),
      );
    await getDatabase()
      .insert(edition)
      .values(
        [emma, dracula, ulysses].map((id) => ({
          id,
          workId: id,
          title: id,
          language: "en",
          pages: 100,
          sourceUrl: "https://example.test/book",
          publisher: "Test",
          licenseUrl: "https://example.test/license",
          rightsNote: "",
          epubSha256: "0",
          coverSha256: "0",
          published: true,
        })),
      );
  });

  beforeEach(async () => {
    await removeReaders();
    await getDatabase()
      .insert(user)
      .values(
        [reader, stranger].map((id) => ({
          id,
          name: "Test",
          email: `${id}@example.test`,
        })),
      );
  });

  afterAll(async () => {
    await removeReaders();
    const works = [emma, dracula, ulysses];
    await getDatabase().delete(edition).where(inArray(edition.workId, works));
    await getDatabase().delete(work).where(inArray(work.id, works));
    await getDatabase().$client.end();
  });

  test("a book added from two tabs, or sent twice, is there once", async () => {
    const operationId = newOperation();
    const answers = await Promise.all([
      library.add({ workId: emma, operationId }),
      library.add({ workId: emma, operationId }),
      add(emma),
    ]);

    expect(new Set(answers.map(({ id }) => id)).size).toBe(1);
    expect((await library.list({})).total).toBe(1);
    expect(await readSignals()).toEqual(["wishlist"]);
  });

  test("of two tabs on the same version one saves, the other is told", async () => {
    const entry = await add(emma);
    const changes = [
      change(entry, { state: "reading" }),
      change(entry, { rating: 4 }),
    ];
    const outcomes = await Promise.allSettled(
      changes.map((one) => library.update(one)),
    );
    const refused = outcomes.findIndex(({ status }) => status === "rejected");
    const current = await library.detail({ id: entry.id });

    expect(outcomes.filter(({ status }) => status === "rejected")).toEqual([
      { status: "rejected", reason: expect.objectContaining(conflict) },
    ]);
    expect(current).toMatchObject({
      revision: 2,
      ...(refused === 1
        ? { state: "reading", rating: null }
        : { state: "wishlist", rating: 4 }),
    });
    await expect(
      library.remove({
        id: entry.id,
        expectedRevision: entry.revision,
        operationId: newOperation(),
      }),
    ).rejects.toMatchObject(conflict);
    expect(await library.detail({ id: entry.id })).toEqual(current);
    expect(await readSignals()).toHaveLength(2);
  });

  test("a save whose answer was lost leaves what came after it alone", async () => {
    const entry = await add(emma);
    const first = change(entry, { state: "reading" });
    const saved = await library.update(first);
    const later = await library.update(change(saved, { rating: 5 }));

    expect(await library.update(first)).toEqual(saved);
    expect(await library.detail({ id: entry.id })).toEqual(later);
    expect(await readSignals()).toEqual(["wishlist", "reading", "rating 5"]);

    await expect(
      library.update({ ...first, state: "completed" }),
    ).rejects.toMatchObject(conflict);

    const removal = {
      id: entry.id,
      expectedRevision: later.revision,
      operationId: newOperation(),
    };
    expect(await library.remove(removal)).toBeNull();
    expect(await library.remove(removal)).toBeNull();
    expect((await readSignals()).filter((one) => one === "removed")).toEqual([
      "removed",
    ]);
  });

  test("another reader finds nothing, not even through a receipt", async () => {
    const operationId = newOperation();
    const entry = await library.add({ workId: emma, operationId });
    const update = change(entry, { state: "reading" });
    const saved = await library.update(update);
    const other = libraryOf(stranger);
    const own = await other.add({ workId: dracula, operationId });

    expect(own.work.id).toBe(dracula);
    expect(await library.add({ workId: emma, operationId })).toEqual(saved);
    await expect(other.update(update)).rejects.toMatchObject(notFound);
    await expect(other.detail({ id: entry.id })).rejects.toMatchObject(
      notFound,
    );
    await expect(
      other.remove({
        id: entry.id,
        expectedRevision: saved.revision,
        operationId: newOperation(),
      }),
    ).rejects.toMatchObject(notFound);
    expect(await other.membership({ workIds: [emma, dracula] })).toEqual([
      dracula,
    ]);
    expect((await other.list({})).items).toEqual([own]);
    expect((await library.list({})).items).toEqual([saved]);

    await expect(libraryOf().list({})).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });
});
