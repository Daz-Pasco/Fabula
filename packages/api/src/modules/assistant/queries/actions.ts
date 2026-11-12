import type { Transaction } from "@fabula/db/connection";
import { assistantAction, assistantRun } from "@fabula/db/schema";
import { fromNow } from "@fabula/db/time";
import { and, eq, gt, sql } from "drizzle-orm";
import { limits } from "../limits";

export async function insertAction(
  transaction: Transaction,
  action: Pick<
    typeof assistantAction.$inferInsert,
    "runId" | "change" | "summary"
  >,
) {
  await transaction.insert(assistantAction).values({
    ...action,
    expiresAt: fromNow({ minutes: limits.proposalMinutes }),
  });
}

export async function lockAction(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [row] = await transaction
    .select({ action: assistantAction, runState: assistantRun.state })
    .from(assistantAction)
    .innerJoin(assistantRun, eq(assistantRun.id, assistantAction.runId))
    .where(and(eq(assistantAction.id, id), eq(assistantRun.userId, userId)))
    .for("update", { of: [assistantRun, assistantAction] });

  return row;
}

export async function hasActionExpired(transaction: Transaction, id: string) {
  const open = await transaction.$count(
    assistantAction,
    and(
      eq(assistantAction.id, id),
      gt(assistantAction.expiresAt, sql<Date>`clock_timestamp()`),
    ),
  );

  return open === 0;
}

export async function saveDecision(
  transaction: Transaction,
  id: string,
  values: Pick<typeof assistantAction.$inferSelect, "state" | "summary">,
) {
  await transaction
    .update(assistantAction)
    .set(values)
    .where(eq(assistantAction.id, id));
}
