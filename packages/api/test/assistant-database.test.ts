import { getDatabase } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import {
  assistantAction,
  assistantRun,
  preferences,
  user,
} from "@fabula/db/schema";
import { ago, fromNow } from "@fabula/db/time";
import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { decideAction } from "../src/modules/assistant/decide";

const testDatabase = process.env.FABULA_TEST_DATABASE_URL;

const reader = { id: `test-${crypto.randomUUID()}` };

async function addRun(
  minutesAgo: number,
  values: Partial<typeof assistantRun.$inferInsert> = {},
) {
  const id = values.id ?? crypto.randomUUID();
  await getDatabase()
    .insert(assistantRun)
    .values({
      id,
      userId: reader.id,
      state: "completed",
      input: `Sent ${minutesAgo} minutes ago`,
      createdAt: new Date(Date.now() - minutesAgo * 60_000),
      ...values,
    });

  return id;
}

const decide = (proposalId: string, decision: "approve" | "reject") =>
  getDatabase().transaction((transaction) =>
    decideAction(transaction, reader.id, { proposalId, decision }),
  );

async function addProposal(
  runId: string,
  expiresAt = fromNow({ minutes: 10 }),
) {
  const [proposal] = await getDatabase()
    .insert(assistantAction)
    .values({
      runId,
      change: {
        kind: "preferences",
        expectedRevision: 2,
        genres: [],
        favoriteWorkIds: [],
      },
      summary: { kind: "preferences", genres: [] },
      expiresAt,
    })
    .returning({ id: assistantAction.id });

  return proposal?.id ?? "";
}

async function readRevision() {
  const [row] = await getDatabase()
    .select({ revision: preferences.revision })
    .from(preferences)
    .where(eq(preferences.userId, reader.id));

  return row?.revision;
}

describe.skipIf(!testDatabase)("the chat in the database", () => {
  const removeReader = () =>
    getDatabase().delete(user).where(eq(user.id, reader.id));

  beforeEach(async () => {
    await removeReader();
    await getDatabase()
      .insert(user)
      .values({
        id: reader.id,
        name: "Test",
        email: `${reader.id}@example.test`,
      });
    await getDatabase()
      .insert(preferences)
      .values({ userId: reader.id, genres: ["Adventure"], revision: 2 });
  });

  afterAll(async () => {
    await removeReader();
    await getDatabase().$client.end();
  });

  test("two tabs that decide together get one outcome and one change", async () => {
    const proposalId = await addProposal(await addRun(1));

    const outcomes = await Promise.all([
      decide(proposalId, "approve"),
      decide(proposalId, "approve"),
    ]);

    expect(outcomes.map(({ state }) => state)).toEqual([
      "executed",
      "executed",
    ]);
    expect(await readRevision()).toBe(3);
    expect(await decide(proposalId, "reject")).toMatchObject({
      state: "executed",
    });
  });

  test("rejecting a proposal leaves the interests unchanged even after a late approval", async () => {
    const proposalId = await addProposal(await addRun(1));

    const rejected = await decide(proposalId, "reject");
    expect(rejected.state).toBe("rejected");
    expect(await decide(proposalId, "approve")).toEqual(rejected);
    expect(await readRevision()).toBe(2);
  });

  test("a proposal waits for its answer, and its time is the server's", async () => {
    const early = await addProposal(await addRun(0, { state: "active" }));
    await expect(decide(early, "approve")).rejects.toBeInstanceOf(
      ConflictError,
    );

    const late = await addProposal(await addRun(20), ago({ seconds: 1 }));
    expect(await decide(late, "approve")).toMatchObject({ state: "expired" });
    expect(await readRevision()).toBe(2);
  });
});
