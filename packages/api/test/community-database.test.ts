import { randomUUID } from "node:crypto";
import type { ReviewDraft } from "@fabula/contracts/community";
import { getDatabase } from "@fabula/db/connection";
import { edition, user, work } from "@fabula/db/schema";
import { createRouterClient } from "@orpc/server";
import { inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { communityRouter } from "../src/modules/community";

vi.mock("@fabula/auth/session", () => ({
  readSession: async (headers: Headers) => {
    const id = headers.get("x-reader");

    return id && { id: `session-${id}`, user: { id } };
  },
}));

const run = randomUUID().slice(0, 8);
const books = ["emma", "dracula", "ulysses", "walden"].map(
  (title) => `${run}-${title}`,
);
const [emma, dracula, ulysses, walden] = books as [
  string,
  string,
  string,
  string,
];
const readers: string[] = [];
const operation = () => ({ operationId: randomUUID() });

const contextOf = (id: string) => ({
  context: () => ({
    request: new Request("http://fabula.test", { headers: { "x-reader": id } }),
  }),
});

async function join() {
  const id = `${run}-${randomUUID()}`;

  readers.push(id);
  await getDatabase()
    .insert(user)
    .values({ id, name: "Reader", email: `${id}@example.test` });

  const community = createRouterClient(communityRouter, contextOf(id));
  return { id, community };
}

type Member = Awaited<ReturnType<typeof join>>;

const write = (
  { community }: Member,
  workId: string,
  draft: Partial<ReviewDraft> & { expectedRevision?: number } = {},
) =>
  community.reviews.save({
    workId,
    expectedRevision: null,
    rating: 4,
    state: "completed",
    body: "Worth reading.",
    hasSpoilers: false,
    ...draft,
    ...operation(),
  });

async function befriend(a: Member, b: Member) {
  await a.community.friends.add({ readerId: b.id, ...operation() });
  await b.community.friends.add({ readerId: a.id, ...operation() });
}

const code = (value: string) => ({ code: value });

describe.skipIf(!process.env.FABULA_TEST_DATABASE_URL)("the community", () => {
  beforeAll(async () => {
    await getDatabase()
      .insert(work)
      .values(
        books.map((id) => ({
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
        books.map((id) => ({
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

  afterAll(async () => {
    const database = getDatabase();

    await database.delete(user).where(inArray(user.id, readers));
    await database.delete(edition).where(inArray(edition.workId, books));
    await database.delete(work).where(inArray(work.id, books));
    await database.$client.end();
  });

  test("a friendship needs both, and either of them ends it", async () => {
    const [ada, bea] = [await join(), await join()];
    const relationTo = async (from: Member, to: Member) =>
      (await from.community.reader({ readerId: to.id })).relation;

    await ada.community.friends.add({ readerId: bea.id, ...operation() });
    expect(
      await ada.community.friends.add({
        readerId: bea.id,
        ...operation(),
      }),
    ).toBe("sent");
    expect(await relationTo(bea, ada)).toBe("received");
    expect(
      await bea.community.friends.add({
        readerId: ada.id,
        ...operation(),
      }),
    ).toBe("friends");
    expect((await ada.community.friends.list({})).items).toMatchObject([
      { id: bea.id, relation: "friends" },
    ]);

    await ada.community.friends.remove({
      readerId: bea.id,
      ...operation(),
    });
    expect(await relationTo(bea, ada)).toBe("none");
    await expect(
      ada.community.friends.add({ readerId: ada.id, ...operation() }),
    ).rejects.toMatchObject(code("CONFLICT"));
  });

  test("the list puts friends and like-minded readers first, each reader their own", async () => {
    const viewer = await join();
    const [friend, alike, stranger] = [
      await join(),
      await join(),
      await join(),
    ];

    await befriend(viewer, friend);
    for (const workId of [emma, ulysses, walden]) {
      await write(viewer, workId, { rating: 5 });
      await write(alike, workId, { rating: 5 });
    }
    await write(alike, dracula, { rating: 3 });
    await write(friend, dracula, { rating: 4 });
    await write(stranger, dracula, { rating: 5 });

    const list = (
      input: Partial<
        Parameters<Member["community"]["reviews"]["list"]>[0]
      > = {},
      { community } = viewer,
    ) => community.reviews.list({ workId: dracula, ...input });
    const authors = async (...input: Parameters<typeof list>) =>
      (await list(...input)).items.map(({ author }) => author.id);

    expect(await list()).toMatchObject({
      average: 4,
      count: 3,
      total: 3,
      items: [
        { author: { id: friend.id, isFriend: true }, isAlike: false },
        { author: { id: alike.id, isFriend: false }, isAlike: true },
        { author: { id: stranger.id } },
      ],
    });
    expect(await authors({ audience: "friends" })).toEqual([friend.id]);
    expect(await authors({ sort: "recent" })).toEqual([
      stranger.id,
      friend.id,
      alike.id,
    ]);
    expect(await authors({ pageSize: 1, page: 2 })).toEqual([alike.id]);
    expect(await list({}, stranger)).toMatchObject({ total: 2, count: 3 });
  });

  test("a report hides a review from who sent it, three from everybody", async () => {
    const author = await join();
    const { id } = await write(author, walden, { rating: 1 });
    const reporters = [await join(), await join(), await join()];
    const other = await join();
    const sees = async ({ community }: Member) =>
      (await community.reviews.ofReader({ readerId: author.id })).total;

    for (const [index, { community }] of reporters.entries()) {
      expect(await sees(other)).toBe(1);
      await community.reviews.report({ id, ...operation() });
      expect(await sees(reporters[index] ?? other)).toBe(0);
    }

    expect(await sees(other)).toBe(0);
    await expect(
      other.community.reviews.vote({ id, isUseful: true, ...operation() }),
    ).rejects.toMatchObject(code("NOT_FOUND"));
    expect(
      await author.community.reviews.mine({ workId: walden }),
    ).toMatchObject({ isHidden: true });
    expect(await sees(author)).toBe(1);

    await author.community.reviews.remove({
      id,
      expectedRevision: 1,
      ...operation(),
    });
    await write(author, walden, { rating: 1 });
    expect(await sees(other)).toBe(0);
  });
});
