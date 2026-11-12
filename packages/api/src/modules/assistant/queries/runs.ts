import type { ChatClearing } from "@fabula/contracts/assistant";
import type { Transaction } from "@fabula/db/connection";
import { assistantRun } from "@fabula/db/schema";
import {
  and,
  desc,
  EmptyFilter,
  eq,
  gt,
  inArray,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";

const parts = {
  calls: { columns: { name: true }, orderBy: { id: "asc" } },
  actions: { orderBy: { createdAt: "asc" } },
} as const;

export function selectRun(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  return transaction.query.assistantRun.findFirst({
    where: { id, userId },
    with: parts,
  });
}

export type RunRow = NonNullable<Awaited<ReturnType<typeof selectRun>>>;

const place = ({
  createdAt,
  id,
}: Pick<typeof assistantRun, "createdAt" | "id">) => sql`(${createdAt}, ${id})`;

const placeOf = (transaction: Transaction, userId: string, id: string) =>
  transaction
    .select({ createdAt: assistantRun.createdAt, id: assistantRun.id })
    .from(assistantRun)
    .where(and(eq(assistantRun.userId, userId), eq(assistantRun.id, id)));

export function selectRuns(
  transaction: Transaction,
  userId: string,
  { before, limit }: { before: string | null; limit: number },
) {
  return transaction.query.assistantRun.findMany({
    where: {
      userId,
      RAW: before
        ? (run) => lt(place(run), placeOf(transaction, userId, before))
        : EmptyFilter,
    },
    with: parts,
    orderBy: { createdAt: "desc", id: "desc" },
    limit,
  });
}

export function selectRunsAfter(
  transaction: Transaction,
  userId: string,
  {
    after,
    order,
    limit,
  }: { after: string | null; order: "asc" | "desc"; limit: number },
) {
  return transaction.query.assistantRun.findMany({
    where: {
      userId,
      state: "completed",
      RAW: after
        ? (run) => gt(place(run), placeOf(transaction, userId, after))
        : EmptyFilter,
    },
    with: parts,
    orderBy: { createdAt: order, id: order },
    limit,
  });
}

export function selectRunsWithLists(
  transaction: Transaction,
  userId: string,
  limit: number,
) {
  return transaction.query.assistantRun.findMany({
    columns: { id: true, recommendations: true },
    where: {
      userId,
      RAW: (table) =>
        sql`${table.recommendations} @? '$[*] ? (@.selection.outcome != "empty")'`,
    },
    orderBy: { createdAt: "desc", id: "desc" },
    limit,
  });
}

export function deleteRuns(
  transaction: Transaction,
  userId: string,
  { through, inFlight }: ChatClearing,
) {
  const last = transaction
    .select({ createdAt: assistantRun.createdAt, id: assistantRun.id })
    .from(assistantRun)
    .where(
      and(eq(assistantRun.userId, userId), inArray(assistantRun.id, through)),
    )
    .orderBy(desc(assistantRun.createdAt), desc(assistantRun.id))
    .limit(1);

  return transaction
    .delete(assistantRun)
    .where(
      and(
        eq(assistantRun.userId, userId),
        or(
          lte(place(assistantRun), last),
          inFlight ? eq(assistantRun.id, inFlight) : undefined,
        ),
      ),
    )
    .returning({ id: assistantRun.id });
}

export async function runsExist(
  transaction: Transaction,
  userId: string,
  ids: string[],
) {
  const found = await transaction.$count(
    assistantRun,
    and(eq(assistantRun.userId, userId), inArray(assistantRun.id, ids)),
  );

  return found === ids.length;
}

export async function hasRuns(transaction: Transaction, userId: string) {
  const [run] = await transaction
    .select({ id: assistantRun.id })
    .from(assistantRun)
    .where(eq(assistantRun.userId, userId))
    .limit(1);

  return run !== undefined;
}
