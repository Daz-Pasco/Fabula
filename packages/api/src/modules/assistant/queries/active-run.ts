import type {
  RunFailureCode,
  RunRecommendation,
} from "@fabula/contracts/assistant";
import type { Transaction } from "@fabula/db/connection";
import { assistantRun } from "@fabula/db/schema";
import { ago } from "@fabula/db/time";
import { and, eq, lt, sql } from "drizzle-orm";
import { limits } from "../limits";

const activeRun = (id: string) =>
  and(eq(assistantRun.id, id), eq(assistantRun.state, "active"));

export async function selectActiveRun(
  transaction: Transaction,
  userId: string,
) {
  const [active] = await transaction
    .select({ id: assistantRun.id })
    .from(assistantRun)
    .where(
      and(eq(assistantRun.userId, userId), eq(assistantRun.state, "active")),
    );

  return active;
}

export async function insertRun(
  transaction: Transaction,
  run: Pick<typeof assistantRun.$inferInsert, "id" | "userId" | "input">,
) {
  await transaction.insert(assistantRun).values(run);
}

export async function expireRuns(transaction: Transaction, userId: string) {
  await transaction
    .update(assistantRun)
    .set({ state: "interrupted", failure: "expired" })
    .where(
      and(
        eq(assistantRun.userId, userId),
        eq(assistantRun.state, "active"),
        lt(assistantRun.createdAt, ago({ seconds: limits.staleSeconds })),
      ),
    );
}

export async function lockActiveRun(transaction: Transaction, id: string) {
  const locked = await transaction
    .select({ id: assistantRun.id })
    .from(assistantRun)
    .where(activeRun(id))
    .for("update");

  return locked.length > 0;
}

export async function countUse(
  transaction: Transaction,
  id: string,
  counter: "steps" | "toolCalls",
) {
  const column = assistantRun[counter];
  const [run] = await transaction
    .update(assistantRun)
    .set({ [counter]: sql`${column} + 1` })
    .where(activeRun(id))
    .returning({ used: column });

  return run?.used;
}

export async function saveRecommendation(
  transaction: Transaction,
  runId: string,
  recommendation: RunRecommendation,
) {
  await transaction
    .update(assistantRun)
    .set({
      recommendations: sql`${assistantRun.recommendations} || ${sql.param([recommendation], assistantRun.recommendations)}::jsonb`,
    })
    .where(eq(assistantRun.id, runId));
}

export async function closeRun(
  transaction: Transaction,
  id: string,
  values: {
    state: "completed" | "interrupted" | "failed";
    failure: RunFailureCode | null;
    output: string;
  },
) {
  await transaction.update(assistantRun).set(values).where(activeRun(id));
}
